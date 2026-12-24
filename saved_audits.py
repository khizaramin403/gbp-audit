"""Audits kept for signed-in users. Every query is limited to one user's own rows."""

from datetime import UTC, datetime
from typing import Literal, Protocol
from uuid import UUID, uuid4

from pydantic import BaseModel

from db import CREATE_RACE_ERRORS, Database
from report_models import AuditReport

SUMMARY_FIELDS = {"business_name", "category", "city", "score", "label"}


class AuditSummary(BaseModel):
    id: UUID
    created_at: datetime
    business_name: str
    category: str
    city: str
    score: int
    label: Literal["weak", "average", "strong"]


class SavedAudit(BaseModel):
    id: UUID
    created_at: datetime
    report: AuditReport


class AuditPage(BaseModel):
    items: list[AuditSummary]
    has_more: bool


class AuditStore(Protocol):
    async def setup(self) -> None: ...

    async def save(self, user_id: str, report: AuditReport) -> UUID: ...

    async def page(self, user_id: str, limit: int, offset: int) -> AuditPage: ...

    async def get(self, user_id: str, audit_id: UUID) -> SavedAudit | None: ...

    async def delete(self, user_id: str, audit_id: UUID) -> bool: ...

    async def delete_all(self, user_id: str) -> None: ...


class MemoryAuditStore:
    """For local development without a database. Everything is lost on restart."""

    def __init__(self) -> None:
        self._audits: dict[str, dict[UUID, SavedAudit]] = {}

    async def setup(self) -> None:
        pass

    async def save(self, user_id: str, report: AuditReport) -> UUID:
        saved = SavedAudit(id=uuid4(), created_at=datetime.now(UTC), report=report)
        self._audits.setdefault(user_id, {})[saved.id] = saved
        return saved.id

    async def page(self, user_id: str, limit: int, offset: int) -> AuditPage:
        newest_first = list(reversed(self._audits.get(user_id, {}).values()))
        items = [
            AuditSummary(id=a.id, created_at=a.created_at, **a.report.model_dump(include=SUMMARY_FIELDS))
            for a in newest_first[offset : offset + limit]
        ]
        return AuditPage(items=items, has_more=len(newest_first) > offset + limit)

    async def get(self, user_id: str, audit_id: UUID) -> SavedAudit | None:
        return self._audits.get(user_id, {}).get(audit_id)

    async def delete(self, user_id: str, audit_id: UUID) -> bool:
        return self._audits.get(user_id, {}).pop(audit_id, None) is not None

    async def delete_all(self, user_id: str) -> None:
        self._audits.pop(user_id, None)


class PostgresAuditStore:
    def __init__(self, db: Database) -> None:
        self._db = db

    async def setup(self) -> None:
        async with self._db.connect() as conn:
            for statement in (
                """CREATE TABLE IF NOT EXISTS saved_audits (
                       id uuid PRIMARY KEY,
                       user_id text NOT NULL,
                       created_at timestamptz NOT NULL DEFAULT now(),
                       report jsonb NOT NULL
                   )""",
                "CREATE INDEX IF NOT EXISTS saved_audits_user ON saved_audits (user_id, created_at DESC, id)",
            ):
                try:
                    await conn.execute(statement)
                except CREATE_RACE_ERRORS:
                    pass

    async def save(self, user_id: str, report: AuditReport) -> UUID:
        audit_id = uuid4()
        async with self._db.connect() as conn:
            await conn.execute(
                "INSERT INTO saved_audits (id, user_id, report) VALUES ($1, $2, $3::jsonb)",
                audit_id, user_id, report.model_dump_json(),
            )
        return audit_id

    async def page(self, user_id: str, limit: int, offset: int) -> AuditPage:
        async with self._db.connect() as conn:
            rows = await conn.fetch(
                """SELECT id, created_at, report->>'business_name' AS business_name, report->>'category' AS category,
                          report->>'city' AS city, (report->>'score')::int AS score, report->>'label' AS label
                   FROM saved_audits WHERE user_id = $1
                   ORDER BY created_at DESC, id LIMIT $2 OFFSET $3""",
                user_id, limit + 1, offset,              # one extra row tells whether there are more
            )
        return AuditPage(items=[AuditSummary(**dict(row)) for row in rows[:limit]], has_more=len(rows) > limit)

    async def get(self, user_id: str, audit_id: UUID) -> SavedAudit | None:
        async with self._db.connect() as conn:
            row = await conn.fetchrow(
                "SELECT created_at, report::text AS report FROM saved_audits WHERE user_id = $1 AND id = $2",
                user_id, audit_id,
            )
        if row is None:
            return None
        return SavedAudit(id=audit_id, created_at=row["created_at"], report=AuditReport.model_validate_json(row["report"]))

    async def delete(self, user_id: str, audit_id: UUID) -> bool:
        async with self._db.connect() as conn:
            status = await conn.execute("DELETE FROM saved_audits WHERE user_id = $1 AND id = $2", user_id, audit_id)
        return status == "DELETE 1"

    async def delete_all(self, user_id: str) -> None:
        async with self._db.connect() as conn:
            await conn.execute("DELETE FROM saved_audits WHERE user_id = $1", user_id)
