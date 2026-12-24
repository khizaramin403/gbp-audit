"""Shared Postgres access."""

from contextlib import asynccontextmanager
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

import asyncpg

# What a database outage can raise
STORE_ERRORS = (OSError, TimeoutError, asyncpg.PostgresError, asyncpg.InterfaceError)
# Two copies of the app creating the same table at the same moment
CREATE_RACE_ERRORS = (asyncpg.UniqueViolationError, asyncpg.DuplicateTableError)


def clean_url(url: str) -> str:
    # Neon adds channel_binding to its URLs, which asyncpg would send on as an unknown server setting
    parts = urlsplit(url)
    query = [(k, v) for k, v in parse_qsl(parts.query) if k != "channel_binding"]
    return urlunsplit(parts._replace(query=urlencode(query)))


class Database:
    def __init__(self, url: str) -> None:
        self._url = clean_url(url)

    @asynccontextmanager
    async def connect(self):
        # One short connection per call: idle ones do not survive between serverless requests.
        # Pooled URLs (PgBouncer) cannot keep prepared statements, so the cache is off.
        conn = await asyncpg.connect(self._url, statement_cache_size=0, timeout=10, command_timeout=10)
        try:
            yield conn
        finally:
            await conn.close()
