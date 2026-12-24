"""Login and saved audits. Run with: pytest. Set TEST_DATABASE_URL to check Postgres as well."""

import asyncio
import base64
import os
import time

os.environ.setdefault("LLM_API_KEY", "test")

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient

import main
from auth import ClerkAuth, issuer_from_key
from db import Database
from report_models import AIAdvice
from saved_audits import MemoryAuditStore, PostgresAuditStore
from test_usage_limits import DB_URL, PROFILE

ISSUER = "https://demo.clerk.accounts.dev"
CLERK_KEY = "pk_test_" + base64.b64encode(b"demo.clerk.accounts.dev$").decode()
SITE = "http://localhost:5173"
PRIVATE_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
OTHER_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)


def headers(user="user_a", key=PRIVATE_KEY, algorithm="RS256", **changes):
    now = int(time.time())
    claims = {"sub": user, "iss": ISSUER, "azp": SITE, "iat": now, "nbf": now, "exp": now + 60} | changes
    claims = {name: value for name, value in claims.items() if value is not None}
    return {"Authorization": "Bearer " + jwt.encode(claims, key, algorithm, headers={"kid": "k1"})}


@pytest.fixture(params=["memory", pytest.param("postgres", marks=pytest.mark.skipif(not DB_URL, reason="no TEST_DATABASE_URL"))])
def client(request, monkeypatch):
    async def advice(*_):
        return AIAdvice(summary="Summary with 'quotes' and ünïcode", gap_advice=[], top_priorities=["One"])

    class Keys:
        def get_signing_key_from_jwt(self, token):
            jwt.get_unverified_header(token)             # raises for text that is not a token
            return type("Key", (), {"key": PRIVATE_KEY.public_key()})

    monkeypatch.setattr(main, "get_advice", advice)
    monkeypatch.setattr(main.site, "database_url", None)
    monkeypatch.setattr(main.site, "clerk_publishable_key", CLERK_KEY)
    monkeypatch.setattr(main.site, "guest_daily_limit", 1)
    monkeypatch.setattr(main.site, "user_daily_limit", 3)
    with TestClient(main.app) as test_client:
        main.app.state.auth = ClerkAuth(CLERK_KEY, [SITE])
        main.app.state.auth._keys = Keys()
        main.app.state.audits = MemoryAuditStore()
        if request.param == "postgres":
            db = Database(DB_URL)
            main.app.state.audits = PostgresAuditStore(db)

            async def reset():
                await main.app.state.audits.setup()
                async with db.connect() as conn:
                    await conn.execute("TRUNCATE saved_audits")

            asyncio.run(reset())
        yield test_client


def test_audits_are_saved_listed_opened_and_deleted(client):
    responses = [client.post("/audit", json=PROFILE | {"city": city}, headers=headers() | {"Origin": SITE}) for city in ("Austin", "Dallas", "Waco")]
    ids = [r.headers["X-Audit-Id"] for r in responses]
    assert "X-Audit-Id" in responses[0].headers["access-control-expose-headers"]

    page = client.get("/audits?limit=2", headers=headers()).json()
    assert [a["city"] for a in page["items"]] == ["Waco", "Dallas"] and page["has_more"]
    page = client.get("/audits?limit=2&offset=2", headers=headers()).json()
    assert [a["city"] for a in page["items"]] == ["Austin"] and not page["has_more"]

    assert client.get(f"/audits/{ids[0]}", headers=headers()).json()["report"] == responses[0].json()
    assert client.delete(f"/audits/{ids[0]}", headers=headers()).status_code == 204
    assert client.get(f"/audits/{ids[0]}", headers=headers()).status_code == 404
    assert client.delete("/audits", headers=headers()).status_code == 204
    assert client.get("/audits", headers=headers()).json()["items"] == []


def test_users_cannot_touch_each_others_audits(client):
    audit_id = client.post("/audit", json=PROFILE, headers=headers("user_a")).headers["X-Audit-Id"]
    other = headers("user_b")
    assert client.get("/audits", headers=other).json()["items"] == []
    assert client.get(f"/audits/{audit_id}", headers=other).status_code == 404
    assert client.delete(f"/audits/{audit_id}", headers=other).status_code == 404
    assert client.delete("/audits", headers=other).status_code == 204
    assert client.get(f"/audits/{audit_id}", headers=headers("user_a")).status_code == 200


def test_guests_and_users_have_separate_limits(client):
    guest = client.post("/audit", json=PROFILE)
    assert guest.status_code == 200 and "X-Audit-Id" not in guest.headers
    assert client.post("/audit", json=PROFILE).json()["detail"]["code"] == "guest_limit"
    for _ in range(3):
        assert client.post("/audit", json=PROFILE, headers=headers()).status_code == 200
    assert client.post("/audit", json=PROFILE, headers=headers()).json()["detail"]["code"] == "user_limit"
    assert client.post("/audit", json=PROFILE, headers=headers("user_b")).status_code == 200


def test_saved_audits_need_a_sign_in(client):
    for method, path in (("GET", "/audits"), ("DELETE", "/audits"), ("GET", "/audits/00000000-0000-0000-0000-000000000000")):
        assert client.request(method, path).status_code == 401


@pytest.mark.parametrize("bad", [
    {"exp": 1}, {"exp": None}, {"sub": None}, {"nbf": 9_999_999_999}, {"iss": "https://evil.example"},
    {"azp": "https://evil.example"}, {"key": OTHER_KEY}, {"key": "x" * 32, "algorithm": "HS256"}, {"key": None, "algorithm": "none"},
])
def test_bad_tokens_are_refused(client, bad):
    assert client.get("/audits", headers=headers(**bad)).status_code == 401
    assert client.post("/audit", json=PROFILE, headers=headers(**bad)).status_code == 401


def test_odd_authorization_headers_are_refused(client):
    for value in ("Bearer", "Bearer nonsense", "Basic abc"):
        assert client.get("/audits", headers={"Authorization": value}).status_code == 401
    assert client.get("/audits", headers=headers(azp=None)).status_code == 200


def test_report_is_returned_even_when_saving_fails(client):
    main.app.state.audits = PostgresAuditStore(Database("postgresql://x@127.0.0.1:1/x"))
    response = client.post("/audit", json=PROFILE, headers=headers())
    assert response.status_code == 200 and "X-Audit-Id" not in response.headers
    assert client.get("/audits", headers=headers()).status_code == 503


def test_clerk_key_is_checked():
    assert issuer_from_key(CLERK_KEY) == ISSUER
    for bad in ("sk_test_abc", "pk_test_", "pk_test_???", "nonsense"):
        with pytest.raises(ValueError):
            issuer_from_key(bad)
