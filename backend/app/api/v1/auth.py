"""Authentication API Router.

Handles user registration, login, refresh token exchange, active logout revocation, and user profile.
"""
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
import jwt

from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
)
from app.core.deps import get_current_user
from app.core.rate_limit import check_rate_limit
from app.models.user import User
from app.models.session import RefreshSession
from app.schemas.user import (
    UserRegisterRequest,
    UserLoginRequest,
    UserResetPasswordRequest,
    UserResponse,
    TokenResponse,
)

router = APIRouter(tags=["Authentication"])


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user account",
)
async def register(
    payload: UserRegisterRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    # 1. Rate Limiting Check
    await check_rate_limit(request, max_requests=25, window_seconds=60, action_key="register")

    # 2. Check if user already exists
    existing_query = select(User).where(User.email == payload.email)
    existing_result = await db.execute(existing_query)
    if existing_result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists.",
        )

    # 3. Hash password with Argon2id and create user
    hashed = hash_password(payload.password)
    user = User(
        email=payload.email,
        password_hash=hashed,
        full_name=payload.full_name,
        is_active=True,
    )
    db.add(user)
    await db.flush()  # Populate user.id

    # 4. Create Refresh Session & Tokens
    jti = str(uuid.uuid4())
    refresh_expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    session = RefreshSession(
        user_id=user.id,
        jti=jti,
        is_revoked=False,
        expires_at=refresh_expires_at,
    )
    db.add(session)
    await db.commit()
    await db.refresh(user)

    access_token = create_access_token(subject=str(user.id))
    refresh_token = create_refresh_token(subject=str(user.id), jti=jti)

    # 5. Set HttpOnly Cookie for Refresh Token
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        samesite=settings.COOKIE_SAMESITE,
        secure=settings.COOKIE_SECURE if settings.ENVIRONMENT.lower() == "production" else False,
        domain=settings.COOKIE_DOMAIN,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 3600,
        path="/api/v1/auth",
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse.model_validate(user),
    )


@router.post(
    "/login",
    response_model=TokenResponse,
    status_code=status.HTTP_200_OK,
    summary="Authenticate user and issue tokens",
)
async def login(
    payload: UserLoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    # 1. Rate Limiting Check
    await check_rate_limit(request, max_requests=25, window_seconds=60, action_key="login")

    # 2. Query user by normalized email
    query = select(User).where(User.email == payload.email)
    result = await db.execute(query)
    user = result.scalar_one_or_none()

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email or password is incorrect.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account has been deactivated. Please contact support.",
        )

    # 3. Create Refresh Session & Tokens
    jti = str(uuid.uuid4())
    refresh_expires_at = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    session = RefreshSession(
        user_id=user.id,
        jti=jti,
        is_revoked=False,
        expires_at=refresh_expires_at,
    )
    db.add(session)
    await db.commit()
    await db.refresh(user)

    access_token = create_access_token(subject=str(user.id))
    refresh_token = create_refresh_token(subject=str(user.id), jti=jti)

    # 4. Set HttpOnly Cookie for Refresh Token
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        samesite=settings.COOKIE_SAMESITE,
        secure=settings.COOKIE_SECURE if settings.ENVIRONMENT.lower() == "production" else False,
        domain=settings.COOKIE_DOMAIN,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 3600,
        path="/api/v1/auth",
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse.model_validate(user),
    )


@router.post(
    "/reset-password",
    status_code=status.HTTP_200_OK,
    summary="Reset user password",
    description="Updates password for an existing account with Argon2id hashing.",
)
async def reset_password(
    request: Request,
    payload: UserResetPasswordRequest,
    db: AsyncSession = Depends(get_db),
):
    await check_rate_limit(request, max_requests=10, window_seconds=60, action_key="reset_password")
    
    query = select(User).where(User.email == payload.email)
    result = await db.execute(query)
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No account found with this email address.",
        )
    user.password_hash = hash_password(payload.new_password)
    await db.commit()
    return {"message": "Password updated successfully. You can now log in with your new password."}


@router.post(
    "/refresh",
    response_model=TokenResponse,
    status_code=status.HTTP_200_OK,
    summary="Exchange valid refresh token for a new access token",
)
async def refresh_token_endpoint(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    # 1. Extract refresh token from cookie
    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token cookie not provided.",
        )

    # 2. Decode refresh token
    try:
        payload = decode_token(refresh_token)
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh session has expired. Please log in again.",
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token.",
        )

    if payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type.",
        )

    jti = payload.get("jti")
    user_id_str = payload.get("sub")
    if not jti or not user_id_str:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed refresh token.",
        )

    # 3. Check active session in DB
    session_query = select(RefreshSession).where(
        RefreshSession.jti == jti,
        RefreshSession.is_revoked == False,
    )
    session_res = await db.execute(session_query)
    session = session_res.scalar_one_or_none()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session has been revoked or is no longer valid.",
        )

    # 4. Fetch user
    user_query = select(User).where(User.id == uuid.UUID(user_id_str))
    user_res = await db.execute(user_query)
    user = user_res.scalar_one_or_none()

    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account no longer active.",
        )

    # 5. Issue new access token
    new_access_token = create_access_token(subject=str(user.id))

    return TokenResponse(
        access_token=new_access_token,
        token_type="bearer",
        user=UserResponse.model_validate(user),
    )


@router.post(
    "/logout",
    status_code=status.HTTP_200_OK,
    summary="Revoke session and clear refresh token cookie",
)
async def logout(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> dict:
    refresh_token = request.cookies.get("refresh_token")
    if refresh_token:
        try:
            payload = decode_token(refresh_token)
            jti = payload.get("jti")
            if jti:
                # Active server-side revocation
                query = select(RefreshSession).where(RefreshSession.jti == jti)
                res = await db.execute(query)
                session = res.scalar_one_or_none()
                if session:
                    session.is_revoked = True
                    await db.commit()
        except Exception:
            pass  # Fail gracefully on expired/invalid token during logout

    # Clear HttpOnly cookie
    response.delete_cookie(
        key="refresh_token",
        path="/api/v1/auth",
        httponly=True,
        samesite="lax",
    )
    return {"success": True, "message": "Logged out successfully"}


@router.get(
    "/me",
    response_model=UserResponse,
    status_code=status.HTTP_200_OK,
    summary="Get current authenticated user profile",
)
async def get_me(current_user: User = Depends(get_current_user)) -> UserResponse:
    return UserResponse.model_validate(current_user)
