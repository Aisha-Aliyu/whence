"""Checks every request and response pass through, before any route runs.

- JSON bodies must say how long they are and stay under a small limit, so a
  huge body cannot fill the server's memory. Chunked bodies are refused,
  because their real length is only known once they have arrived. Uploads
  stream through their own, larger limit in documents.py, so only the upload
  route skips this check.
- Every response says not to sniff its type, not to cache it and not to send a
  referrer, because API answers hold private data.
"""

import re

from starlette.datastructures import Headers, MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.errors import SAFE_HEADERS, error_response

UPLOAD = re.compile(
    r"/v1/workspaces/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"
    r"/documents/?",
    re.IGNORECASE,
)


class Guard:
    def __init__(self, app: ASGIApp, max_json_bytes: int) -> None:
        self.app = app
        self.max_json_bytes = max_json_bytes

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        method, path = scope["method"], scope["path"]
        upload = method == "POST" and UPLOAD.fullmatch(path)
        if method in ("POST", "PATCH", "PUT") and not upload:
            headers = Headers(scope=scope)
            length = headers.get("content-length")
            refusal = None
            if length is None or "transfer-encoding" in headers:
                refusal = (411, "length_required", "Send the body with its length.")
            elif not length.isdigit() or int(length) > self.max_json_bytes:
                refusal = (413, "body_too_large", "The request is too large.")
            if refusal:
                await error_response(*refusal)(scope, receive, send)
                return

        async def send_with_headers(message: Message) -> None:
            if message["type"] == "http.response.start":
                MutableHeaders(scope=message).update(SAFE_HEADERS)
            await send(message)

        await self.app(scope, receive, send_with_headers)
