from __future__ import annotations

from fastapi import Request

from backend.common.config import settings

AUTHORIZATION_PREFIX = "Bearer "


def extract_bearer_token(request: Request) -> str | None:
    authorization = request.headers.get("Authorization", "")
    if not authorization.startswith(AUTHORIZATION_PREFIX):
        return None
    token = authorization[len(AUTHORIZATION_PREFIX) :].strip()
    return token or None


def extract_cookie_token(request: Request) -> str | None:
    token = request.cookies.get(settings.AUTH_COOKIE_NAME, "").strip()
    return token or None


def extract_auth_token(request: Request) -> str | None:
    return extract_bearer_token(request) or extract_cookie_token(request)
