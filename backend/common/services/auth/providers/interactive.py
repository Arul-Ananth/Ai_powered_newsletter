from __future__ import annotations

from sqlmodel import Session

from backend.common.config import AuthMode
from backend.common.models.schemas import UserLogin, UserSignup
from backend.common.models.sql import User
from backend.common.services.auth.auth_utils import verify_password
from backend.common.services.auth.store import (
    EXTENSION_SESSION_TRANSPORT,
    INTERACTIVE_PROVIDER,
    SESSION_TRANSPORT,
    create_session_token,
    create_user_with_password_identity,
    get_identity_by_email,
    resolve_session_token,
)
from backend.common.services.auth.types import AuthContext, AuthPrincipal


def _build_auth_context(*, user: User, identity, transport: str) -> AuthContext:
    principal = AuthPrincipal(
        user_id=user.id,
        identity_id=identity.id,
        provider=identity.provider,
        subject=identity.subject,
        auth_mode=AuthMode.INTERACTIVE.value,
        transport=transport,
        user=user,
    )
    return AuthContext(
        principal=principal,
        authenticated=True,
        auth_mode=AuthMode.INTERACTIVE.value,
        provider=identity.provider,
        transport=transport,
    )


def signup(session: Session, user_data: UserSignup) -> tuple[AuthContext, str]:
    user, identity = create_user_with_password_identity(
        session,
        full_name=user_data.full_name,
        email=user_data.email,
        password=user_data.password,
    )
    raw_token = create_session_token(
        session,
        user=user,
        identity=identity,
        remember_session=user_data.remember_session,
    )
    return _build_auth_context(user=user, identity=identity, transport=SESSION_TRANSPORT), raw_token


def login(session: Session, user_data: UserLogin) -> tuple[AuthContext, str]:
    identity = get_identity_by_email(session, INTERACTIVE_PROVIDER, user_data.email)
    if identity is None or not identity.password_hash:
        raise ValueError("Invalid credentials")
    if not verify_password(user_data.password, identity.password_hash):
        raise ValueError("Invalid credentials")

    user = session.get(User, identity.user_id)
    if user is None:
        raise ValueError("Invalid credentials")

    raw_token = create_session_token(
        session,
        user=user,
        identity=identity,
        remember_session=user_data.remember_session,
    )
    return _build_auth_context(user=user, identity=identity, transport=SESSION_TRANSPORT), raw_token


def create_extension_token(session: Session, *, user: User, identity) -> str:
    return create_session_token(
        session,
        user=user,
        identity=identity,
        remember_session=True,
        transport=EXTENSION_SESSION_TRANSPORT,
    )


def resolve_interactive_context(session: Session, raw_token: str | None) -> AuthContext:
    if not raw_token:
        return AuthContext(
            principal=None,
            authenticated=False,
            auth_mode=AuthMode.INTERACTIVE.value,
            provider=None,
            transport=SESSION_TRANSPORT,
        )

    resolved = resolve_session_token(session, raw_token)
    if resolved is None:
        return AuthContext(
            principal=None,
            authenticated=False,
            auth_mode=AuthMode.INTERACTIVE.value,
            provider=None,
            transport=SESSION_TRANSPORT,
        )

    auth_session, identity, user = resolved
    return _build_auth_context(user=user, identity=identity, transport=auth_session.transport)
