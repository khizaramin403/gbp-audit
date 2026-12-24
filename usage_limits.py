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

from db import CREATE_RACE_ERRORS, Database

LimitName = Literal["visitor_limit", "site_limit"]
SITE_KEY = "site"
KEEP_DAYS = 7


def today() -> date:
    return datetime.now(UTC).date()


def guest_key(ip: str, secret: str) -> str:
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

    async def reserve(self, visitor: str, day: date, visitor_limit: int, site_limit: int) -> LimitName | None:
        """Counts one audit. Returns the limit that blocked it, or None when it may run."""

    async def refund(self, visitor: str, day: date) -> None:
        """Gives the audit back after it failed."""


class MemoryUsageStore:
    def __init__(self) -> None:
        self._counts: Counter[tuple[str, date]] = Counter()

    async def setup(self) -> None:
        pass

    async def reserve(self, visitor: str, day: date, visitor_limit: int, site_limit: int) -> LimitName | None:
        # No await in here, so two requests cannot interleave
        if self._counts[visitor, day] >= visitor_limit:
            return "visitor_limit"
        if self._counts[SITE_KEY, day] >= site_limit:
            return "site_limit"
        self._counts[visitor, day] += 1
        self._counts[SITE_KEY, day] += 1
        return None

    async def refund(self, visitor: str, day: date) -> None:
        for key in (visitor, SITE_KEY):
            self._counts[key, day] = max(0, self._counts[key, day] - 1)


class PostgresUsageStore:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def setup(self) -> None:
        async with self._db.connect() as conn:
            try:
                await conn.execute(
                    """CREATE TABLE IF NOT EXISTS audit_usage (
                           visitor text NOT NULL,
                           day date NOT NULL,
                           count integer NOT NULL,
                           PRIMARY KEY (visitor, day)
                       )"""
                )
            except CREATE_RACE_ERRORS:
                pass
            await conn.execute("DELETE FROM audit_usage WHERE day < $1::date - $2::int", today(), KEEP_DAYS)

    async def reserve(self, visitor: str, day: date, visitor_limit: int, site_limit: int) -> LimitName | None:
        async with self._db.connect() as conn:
            transaction = conn.transaction()
            await transaction.start()
            for key, limit, name in (
                (visitor, visitor_limit, "visitor_limit"),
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

    async def refund(self, visitor: str, day: date) -> None:
        async with self._db.connect() as conn:
            # Same order as reserve (visitor first), so the two can never deadlock
            for key in (visitor, SITE_KEY):
                await conn.execute(
                    "UPDATE audit_usage SET count = count - 1 WHERE visitor = $1 AND day = $2 AND count > 0",
                    key, day,
                )
