"""Daily audit limits, so visitors cannot use up the AI quota.

Counts live in Postgres when DATABASE_URL is set. Without it they live in memory, which only suits
local development: a serverless host runs several short-lived copies that share no memory.
"""

import hashlib
import hmac
import ipaddress
from collections import Counter
from datetime import UTC, date, datetime
from typing import Literal, Protocol
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

import asyncpg

LimitName = Literal["guest_limit", "site_limit"]
# What a database outage can raise
STORE_ERRORS = (OSError, TimeoutError, asyncpg.PostgresError, asyncpg.InterfaceError)
SITE_KEY = "site"
KEEP_DAYS = 7


def today() -> date:
    return datetime.now(UTC).date()


def visitor_key(ip: str, secret: str) -> str:
    try:
        address = ipaddress.ip_address(ip)
        if address.version == 6:                         # one home gets a whole /64 block, so count it as one
            ip = str(ipaddress.ip_network(f"{address}/64", strict=False))
    except ValueError:
        pass                                             # not an IP address: use the text as it is
    # Store a keyed hash, never the IP address itself
    return "guest:" + hmac.new(secret.encode(), ip.encode(), hashlib.sha256).hexdigest()


class UsageStore(Protocol):
    async def setup(self) -> None: ...

    async def reserve(self, visitor: str, day: date, guest_limit: int, site_limit: int) -> LimitName | None:
        """Counts one audit. Returns the limit that blocked it, or None when it may run."""

    async def refund(self, visitor: str, day: date) -> None:
        """Gives the audit back after it failed."""


class MemoryUsageStore:
    def __init__(self) -> None:
        self._counts: Counter[tuple[str, date]] = Counter()

    async def setup(self) -> None:
        pass

    async def reserve(self, visitor: str, day: date, guest_limit: int, site_limit: int) -> LimitName | None:
        # No await in here, so two requests cannot interleave
        if self._counts[visitor, day] >= guest_limit:
            return "guest_limit"
        if self._counts[SITE_KEY, day] >= site_limit:
            return "site_limit"
        self._counts[visitor, day] += 1
        self._counts[SITE_KEY, day] += 1
        return None

    async def refund(self, visitor: str, day: date) -> None:
        for key in (visitor, SITE_KEY):
            self._counts[key, day] = max(0, self._counts[key, day] - 1)


def _clean_url(url: str) -> str:
    # Neon adds channel_binding to its URLs, which asyncpg would send on as an unknown server setting
    parts = urlsplit(url)
    query = [(k, v) for k, v in parse_qsl(parts.query) if k != "channel_binding"]
    return urlunsplit(parts._replace(query=urlencode(query)))


class PostgresUsageStore:
    def __init__(self, url: str) -> None:
        self._url = _clean_url(url)

    async def _connect(self) -> asyncpg.Connection:
        # One short connection per call: idle ones do not survive between serverless requests.
        # Pooled URLs (PgBouncer) cannot keep prepared statements, so the cache is off.
        return await asyncpg.connect(self._url, statement_cache_size=0, timeout=10, command_timeout=10)

    async def setup(self) -> None:
        conn = await self._connect()
        try:
            try:
                await conn.execute(
                    """CREATE TABLE IF NOT EXISTS audit_usage (
                           visitor text NOT NULL,
                           day date NOT NULL,
                           count integer NOT NULL,
                           PRIMARY KEY (visitor, day)
                       )"""
                )
            except (asyncpg.UniqueViolationError, asyncpg.DuplicateTableError):
                pass                                     # another copy created it at the same moment
            await conn.execute("DELETE FROM audit_usage WHERE day < $1::date - $2::int", today(), KEEP_DAYS)
        finally:
            await conn.close()

    async def reserve(self, visitor: str, day: date, guest_limit: int, site_limit: int) -> LimitName | None:
        conn = await self._connect()
        try:
            transaction = conn.transaction()
            await transaction.start()
            for key, limit, name in (
                (visitor, guest_limit, "guest_limit"),
                (SITE_KEY, site_limit, "site_limit"),
            ):
                # One statement checks and counts, so parallel requests cannot slip past the limit
                counted = await conn.fetchval(
                    """INSERT INTO audit_usage AS u (visitor, day, count)
                       SELECT $1::text, $2::date, 1 WHERE $3::int > 0
                       ON CONFLICT (visitor, day) DO UPDATE SET count = u.count + 1 WHERE u.count < $3::int
                       RETURNING count""",
                    key, day, limit,
                )
                if counted is None:
                    await transaction.rollback()
                    return name
            await transaction.commit()
            return None
        finally:
            await conn.close()

    async def refund(self, visitor: str, day: date) -> None:
        conn = await self._connect()
        try:
            # Same order as reserve (guest first), so the two can never deadlock
            for key in (visitor, SITE_KEY):
                await conn.execute(
                    "UPDATE audit_usage SET count = count - 1 WHERE visitor = $1 AND day = $2 AND count > 0",
                    key, day,
                )
        finally:
            await conn.close()
