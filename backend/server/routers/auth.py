from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlmodel import Session

from backend.common.config import AuthMode, settings
from backend.common.database import get_session
from backend.common.models.schemas import AuthStatus, ExtensionTokenResponse, MessageResponse, UserLogin, UserSignup
from backend.common.models.sql import AuthIdentity
from backend.common.services.auth.providers.interactive import (
    create_extension_token,
    login as interactive_login,
    signup as interactive_signup,
)
from backend.common.services.auth.resolver import get_auth_context, get_current_principal
from backend.common.services.auth.store import revoke_session_token
from backend.common.services.auth.transports import extract_auth_token
from backend.common.services.auth.types import AuthContext, AuthPrincipal

router = APIRouter(tags=["Auth"])


def _status_from_context(
    auth_context: AuthContext,
    *,
    message: str,
    session_token: str | None = None,
) -> AuthStatus:
    principal = auth_context.principal
    return AuthStatus(
        message=message,
        user_id=principal.user_id if principal else None,
        full_name=principal.user.full_name if principal else None,
        email=principal.user.email if principal else None,
        trusted_lan_mode=auth_context.auth_mode == AuthMode.TRUSTED_LAN.value,
        auth_mode=auth_context.auth_mode,
        authenticated=auth_context.authenticated,
        provider=auth_context.provider,
        requires_login=auth_context.auth_mode != AuthMode.TRUSTED_LAN.value,
        session_token=session_token,
    )


def _apply_sensitive_cache_headers(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"


def _set_session_cookie(response: Response, request: Request, *, token: str, remember_session: bool) -> None:
    max_age = settings.AUTH_SESSION_REMEMBER_DAYS * 86400 if remember_session else None
    secure_cookie = request.url.scheme == "https"
    domain = settings.AUTH_COOKIE_DOMAIN.strip() or None
    response.set_cookie(
        key=settings.AUTH_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=secure_cookie,
        samesite=settings.AUTH_COOKIE_SAMESITE,
        max_age=max_age,
        expires=max_age,
        path="/",
        domain=domain,
    )


def _clear_session_cookie(response: Response) -> None:
    domain = settings.AUTH_COOKIE_DOMAIN.strip() or None
    response.delete_cookie(
        key=settings.AUTH_COOKIE_NAME,
        path="/",
        domain=domain,
        samesite=settings.AUTH_COOKIE_SAMESITE,
    )


@router.get("/status", response_model=AuthStatus)
def get_status(
    response: Response,
    auth_context: AuthContext = Depends(get_auth_context),
):
    _apply_sensitive_cache_headers(response)
    if auth_context.auth_mode == AuthMode.TRUSTED_LAN.value:
        return _status_from_context(
            auth_context,
            message="Trusted LAN mode is active.",
        )
    if auth_context.authenticated:
        return _status_from_context(auth_context, message="Authenticated session restored.")
    return _status_from_context(auth_context, message="Authentication required.")


@router.post("/signup", status_code=201, response_model=AuthStatus)
def signup(
    user_data: UserSignup,
    request: Request,
    response: Response,
    session: Session = Depends(get_session),
):
    try:
        auth_context, raw_token = interactive_signup(session, user_data)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    _apply_sensitive_cache_headers(response)
    _set_session_cookie(response, request, token=raw_token, remember_session=user_data.remember_session)
    return _status_from_context(
        auth_context,
        message="Account created. Session started.",
        session_token=raw_token,
    )


@router.post("/login", response_model=AuthStatus)
def login(
    user_data: UserLogin,
    request: Request,
    response: Response,
    auth_context: AuthContext = Depends(get_auth_context),
    session: Session = Depends(get_session),
):
    _apply_sensitive_cache_headers(response)
    if settings.auth_mode() == AuthMode.TRUSTED_LAN:
        return _status_from_context(
            auth_context,
            message="Trusted LAN mode is enabled. Browser login is not required.",
        )

    try:
        login_context, raw_token = interactive_login(session, user_data)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc

    _set_session_cookie(response, request, token=raw_token, remember_session=user_data.remember_session)
    return _status_from_context(
        login_context,
        message="Credentials verified.",
        session_token=raw_token,
    )


@router.post("/logout", response_model=MessageResponse)
def logout(
    request: Request,
    response: Response,
    session: Session = Depends(get_session),
):
    _apply_sensitive_cache_headers(response)
    _clear_session_cookie(response)
    if settings.auth_mode() == AuthMode.INTERACTIVE:
        token = extract_auth_token(request)
        if token:
            revoke_session_token(session, token)
    return MessageResponse(message="Signed out")


@router.post("/extension-token", response_model=ExtensionTokenResponse)
def issue_extension_token(
    response: Response,
    principal: AuthPrincipal = Depends(get_current_principal),
    session: Session = Depends(get_session),
):
    _apply_sensitive_cache_headers(response)
    identity = session.get(AuthIdentity, principal.identity_id)
    if identity is None:
        raise HTTPException(status_code=404, detail="Identity not found")

    token = create_extension_token(session, user=principal.user, identity=identity)
    expires_at = datetime.utcnow() + timedelta(days=settings.AUTH_SESSION_REMEMBER_DAYS)
    return ExtensionTokenResponse(token=token, expires_at=expires_at.isoformat())
