"""Run with: pytest. Set TEST_DATABASE_URL to an empty test database to check Postgres as well."""

import asyncio
import os
from datetime import timedelta

os.environ.setdefault("LLM_API_KEY", "test")

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from pydantic import ValidationError

import main
from config import SiteSettings
from db import Database, clean_url
from report_models import AIAdvice
from usage_limits import MemoryUsageStore, PostgresUsageStore, guest_key, today

DB_URL = os.environ.get("TEST_DATABASE_URL")
DAY = today()
PROFILE = {
    "business_name": "Ali Auto Detailing", "category": "car detailing", "city": "Houston",
    "review_count": 8, "rating": 4.3, "replies_in_last_10": 1, "posts_last_30_days": 0,
    "photo_count": 6, "profile_age_months": 5, "services_added": False, "description_added": True,
    "hours_added": True, "website_added": True, "social_links_added": False, "booking_link_added": False,
}


@pytest.fixture(params=["memory", pytest.param("postgres", marks=pytest.mark.skipif(not DB_URL, reason="no TEST_DATABASE_URL"))])
def store(request):
    if request.param == "memory":
        return MemoryUsageStore()
    db = Database(DB_URL)
    usage = PostgresUsageStore(db)

    async def reset():
        await usage.setup()
        async with db.connect() as conn:
            await conn.execute("TRUNCATE audit_usage")

    asyncio.run(reset())
    return usage


def test_guest_limit_refund_and_new_day(store):
    async def run():
        assert await store.reserve("a", DAY, 2, 100) is None
        assert await store.reserve("a", DAY, 2, 100) is None
        assert await store.reserve("a", DAY, 2, 100) == "visitor_limit"
        assert await store.reserve("b", DAY, 2, 100) is None
        assert await store.reserve("a", DAY + timedelta(days=1), 2, 100) is None
        await store.refund("a", DAY)
        assert await store.reserve("a", DAY, 2, 100) is None

    asyncio.run(run())


def test_site_limit_does_not_use_up_the_guests_audits(store):
    async def run():
        assert await store.reserve("a", DAY, 2, 1) is None
        assert await store.reserve("b", DAY, 2, 1) == "site_limit"
        assert await store.reserve("b", DAY, 1, 5) is None
        assert await store.reserve("c", DAY, 0, 5) == "visitor_limit"

    asyncio.run(run())


def test_parallel_requests_cannot_pass_the_limit(store):
    async def run():
        results = await asyncio.gather(*(store.reserve("a", DAY, 3, 100) for _ in range(20)))
        assert results.count(None) == 3

    asyncio.run(run())


def test_guest_key_hides_the_ip_and_groups_ipv6():
    assert "1.2.3.4" not in guest_key("1.2.3.4", "s")
    assert guest_key("1.2.3.4", "s") != guest_key("1.2.3.5", "s")
    assert guest_key("2001:db8::1", "s") == guest_key("2001:db8::2", "s")
    assert guest_key("unknown", "s")


def test_neon_url_is_cleaned():
    assert clean_url("postgresql://u:p@h/db?sslmode=require&channel_binding=require") == "postgresql://u:p@h/db?sslmode=require"


def test_vercel_needs_a_database_and_a_secret(monkeypatch):
    for name in ("DATABASE_URL", "IP_HASH_SECRET"):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("VERCEL", "1")
    with pytest.raises(ValidationError, match="DATABASE_URL, IP_HASH_SECRET"):
        SiteSettings(_env_file=None)
    monkeypatch.setenv("DATABASE_URL", "postgresql://x")
    monkeypatch.setenv("IP_HASH_SECRET", "x")
    monkeypatch.setenv("ALLOWED_ORIGINS", "https://a.app/, https://b.app")
    assert SiteSettings(_env_file=None).origins == ["https://a.app", "https://b.app"]


@pytest.fixture
def client(monkeypatch):
    async def advice(*_):
        return AIAdvice(summary="ok", gap_advice=[], top_priorities=[])

    monkeypatch.setattr(main, "get_advice", advice)
    monkeypatch.setattr(main.site, "guest_daily_limit", 2)
    monkeypatch.setattr(main.site, "database_url", None)
    with TestClient(main.app) as test_client:
        yield test_client


def test_api_blocks_after_the_limit_but_pdf_download_still_works(client):
    report = client.post("/audit", json=PROFILE).json()
    assert client.post("/audit/pdf", json=PROFILE).status_code == 200
    blocked = client.post("/audit", json=PROFILE, headers={"Origin": "http://localhost:5173", "X-Forwarded-For": "9.9.9.9"})
    assert blocked.status_code == 429
    assert blocked.json()["detail"]["code"] == "guest_limit"
    assert "access-control-allow-origin" in blocked.headers
    assert client.post("/report/pdf", json=report).status_code == 200


def test_failed_and_invalid_audits_are_not_counted(client, monkeypatch):
    working = main.get_advice

    async def broken(*_):
        raise HTTPException(502, "broken")

    monkeypatch.setattr(main, "get_advice", broken)
    for _ in range(3):
        assert client.post("/audit", json=PROFILE).status_code == 502
        assert client.post("/audit", json=PROFILE | {"rating": 9}).status_code == 422
    monkeypatch.setattr(main, "get_advice", working)
    assert client.post("/audit", json=PROFILE).status_code == 200


def test_database_outage_gives_503(client):
    client.app.state.usage = PostgresUsageStore(Database("postgresql://x@127.0.0.1:1/x"))
    assert client.post("/audit", json=PROFILE).status_code == 503
