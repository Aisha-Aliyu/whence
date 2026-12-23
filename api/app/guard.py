"""Checks every request and response pass through, before any route runs.

- JSON bodies must say how long they are and stay under a small limit, so a
  huge body cannot fill the server's memory. Uploads stream through their own,
  larger limit in documents.py.
- Every response says not to sniff its type, not to cache it and not to send a
  referrer, because API answers hold private data.
"""

from starlette.datastructures import Headers, MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.errors import error_response

HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
}


class Guard:
    def __init__(self, app: ASGIApp, max_json_bytes: int) -> None:
        self.app = app
        self.max_json_bytes = max_json_bytes

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        if scope["method"] in ("POST", "PATCH", "PUT") and not scope["path"].endswith(
            "/documents"
        ):
            length = Headers(scope=scope).get("content-length")
            refusal = None
            if length is None:
                refusal = (411, "length_required", "Send the body with its length.")
            elif not length.isdigit() or int(length) > self.max_json_bytes:
                refusal = (413, "body_too_large", "The request is too large.")
            if refusal:
                response = error_response(*refusal)
                response.headers.update(HEADERS)
                await response(scope, receive, send)
                return

        async def send_with_headers(message: Message) -> None:
            if message["type"] == "http.response.start":
                MutableHeaders(scope=message).update(HEADERS)
            await send(message)

        await self.app(scope, receive, send_with_headers)
