"""The request guard, the docs switch, the workspace limit and the configurable
Workers AI address."""

from uuid import UUID

import httpx
from fastapi.testclient import TestClient

from app.embeddings import CloudflareEmbedder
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
