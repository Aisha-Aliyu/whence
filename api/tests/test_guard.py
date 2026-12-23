"""The request guard, the docs switch, the workspace limit and the configurable
Workers AI address."""

from uuid import UUID, uuid4

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.embeddings import CloudflareEmbedder
from app.settings import Settings
from tests.conftest import Headers, make_client
from tests.test_embeddings import answer


def test_interactive_docs_are_off_unless_asked_for(offline_client: TestClient) -> None:
    for path in ("/docs", "/openapi.json", "/redoc"):
        assert offline_client.get(path).status_code == 404, path


def test_every_response_says_not_to_cache_or_sniff_it(
    offline_client: TestClient,
) -> None:
    response = offline_client.get("/healthz")
    assert response.headers["cache-control"] == "no-store"
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["referrer-policy"] == "no-referrer"


def test_json_bodies_must_be_small_and_say_how_long_they_are(
    offline_client: TestClient, auth: Headers, users: tuple[UUID, UUID]
) -> None:
    alice, _ = users
    huge = b'{"name": "' + b"x" * 70_000 + b'"}'
    too_big = offline_client.post("/v1/workspaces", content=huge, headers=auth(alice))
    assert too_big.status_code == 413
    assert too_big.json()["error"]["code"] == "body_too_large"
    streamed = offline_client.post(
        "/v1/workspaces", content=iter([b'{"name": "Team"}']), headers=auth(alice)
    )
    assert streamed.status_code == 411
    # A chunked body can be longer than the length it states.
    chunked = auth(alice) | {"transfer-encoding": "chunked"}
    small = b'{"name": "Team"}'
    assert (
        offline_client.post("/v1/workspaces", content=small, headers=chunked)
    ).status_code == 411
    # Only the upload route skips the limit, and only for POST.
    renamed = offline_client.patch(
        "/v1/workspaces/documents", content=huge, headers=auth(alice)
    )
    assert renamed.status_code == 413


def test_uploads_skip_the_json_limit(
    offline_client: TestClient, auth: Headers, users: tuple[UUID, UUID]
) -> None:
    alice, _ = users
    path = f"/v1/workspaces/{uuid4()}/documents"
    big = b"x" * 70_000
    upload = offline_client.post(path, content=big, headers=auth(alice))
    assert upload.status_code not in (411, 413)
    slash = offline_client.post(
        f"{path}/", content=big, headers=auth(alice), follow_redirects=False
    )
    assert slash.status_code == 307


def test_an_unexpected_error_still_carries_the_headers(
    offline_client: TestClient,
) -> None:
    app = offline_client.app
    assert isinstance(app, FastAPI)

    def boom() -> None:
        raise RuntimeError("boom")

    app.add_api_route("/boom", boom)
    response = TestClient(app, raise_server_exceptions=False).get("/boom")
    assert response.status_code == 500
    assert response.json()["error"]["code"] == "internal_error"
    assert response.headers["cache-control"] == "no-store"
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["referrer-policy"] == "no-referrer"


def test_workspace_creation_is_limited_per_user(
    database_url: str, auth: Headers, users: tuple[UUID, UUID]
) -> None:
    alice, bob = users
    with make_client(database_url, workspaces_per_hour=1) as app:
        make = {"name": "Team"}
        assert (
            app.post("/v1/workspaces", json=make, headers=auth(alice)).status_code
            == 201
        )
        refused = app.post("/v1/workspaces", json=make, headers=auth(alice))
        assert refused.status_code == 429
        assert int(refused.headers["retry-after"]) > 0
        assert (
            app.post("/v1/workspaces", json=make, headers=auth(bob)).status_code == 201
        )


def test_the_workers_ai_address_can_point_at_a_local_fake() -> None:
    sent: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        sent.append(request)
        return answer(request)

    embedder = CloudflareEmbedder(
        "account",
        "token",
        base_url="http://127.0.0.1:9999/client/v4",
        transport=httpx.MockTransport(handler),
    )
    embedder.embed(["a"])
    assert str(sent[0].url).startswith(
        "http://127.0.0.1:9999/client/v4/accounts/account/"
    )


def test_the_workers_ai_address_is_cloudflare_or_this_machine() -> None:
    def settings(url: str) -> Settings:
        return Settings(
            database_url="postgresql://localhost/x",
            supabase_url="https://example.supabase.co",
            cloudflare_api_base=url,
        )

    local = "http://127.0.0.1:54321/client/v4"
    assert settings(f"{local}/").cloudflare_api_base == local
    for url in (
        "https://evil.example/client/v4",
        "http://127.0.0.1@evil.example/client/v4",
        "http://localhost.evil.example/client/v4",
        "https://api.cloudflare.com.evil.example/client/v4",
    ):
        with pytest.raises(ValidationError):
            settings(url)


def test_readiness_checks_are_limited_for_everyone(database_url: str) -> None:
    with make_client(database_url, readyz_per_minute=1) as app:
        assert app.get("/readyz").status_code == 200
        refused = app.get("/readyz")
        assert refused.status_code == 429
        assert int(refused.headers["retry-after"]) > 0
        assert app.get("/healthz").status_code == 200
