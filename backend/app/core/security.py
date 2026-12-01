import hashlib
import hmac
import secrets
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from functools import lru_cache

import jwt
from fastapi import HTTPException, status
from jwt import PyJWKClient

from app.core.config import Settings, get_settings


@dataclass(frozen=True)
class AuthenticatedUser:
    user_id: str
    email: str | None
    display_name: str | None
    auth_provider: str


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return f"pbkdf2_sha256${salt}${digest.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        scheme, salt, hex_digest = stored_hash.split("$", 2)
        if scheme != "pbkdf2_sha256":
            return False
        candidate = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000
        ).hex()
        return hmac.compare_digest(candidate, hex_digest)
    except ValueError:
        return False


def create_local_dev_token(user_id: str, email: str, display_name: str, settings: Settings) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "email": email,
        "display_name": display_name,
        "iss": "wattwise-local-dev",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(days=7)).timestamp()),
    }
    return jwt.encode(payload, settings.LOCAL_JWT_SECRET, algorithm="HS256")


@lru_cache(maxsize=4)
def _get_jwks_client(jwks_url: str) -> PyJWKClient:
    return PyJWKClient(jwks_url)


def verify_bearer_token(token: str, settings: Settings | None = None) -> AuthenticatedUser:
    cfg = settings or get_settings()
    mode = cfg.auth_mode

    if mode == "unconfigured":
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication is not configured on the server.",
        )

    if mode == "local_dev":
        try:
            payload = jwt.decode(
                token,
                cfg.LOCAL_JWT_SECRET,
                algorithms=["HS256"],
                issuer="wattwise-local-dev",
            )
            user_id = payload.get("sub")
            if not user_id:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid authentication token.",
                )
            return AuthenticatedUser(
                user_id=str(user_id),
                email=payload.get("email"),
                display_name=payload.get("display_name"),
                auth_provider="local_dev",
            )
        except jwt.ExpiredSignatureError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Your session has expired. Please sign in again.",
            ) from exc
        except jwt.InvalidTokenError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication token.",
            ) from exc

    # Supabase JWT Verification (Production & Supabase Dev)
    try:
        header = jwt.get_unverified_header(token)
        alg = header.get("alg", "HS256")

        if alg.startswith("HS") and cfg.SUPABASE_JWT_SECRET.strip():
            payload = jwt.decode(
                token,
                cfg.SUPABASE_JWT_SECRET.strip(),
                algorithms=["HS256"],
                options={"verify_aud": False},
            )
        elif cfg.resolved_jwks_url:
            jwks_client = _get_jwks_client(cfg.resolved_jwks_url)
            signing_key = jwks_client.get_signing_key_from_jwt(token)
            payload = jwt.decode(
                token,
                signing_key.key,
                algorithms=["RS256", "ES256"],
                options={"verify_aud": False},
            )
        elif cfg.SUPABASE_JWT_SECRET.strip():
            payload = jwt.decode(
                token,
                cfg.SUPABASE_JWT_SECRET.strip(),
                algorithms=["HS256"],
                options={"verify_aud": False},
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Supabase token verification key is not configured.",
            )

        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token missing user subject.",
            )

        meta = payload.get("user_metadata") or {}
        display_name = meta.get("display_name") or payload.get("email", "").split("@")[0] or "Homeowner"
        return AuthenticatedUser(
            user_id=str(user_id),
            email=payload.get("email"),
            display_name=display_name,
            auth_provider="supabase",
        )
    except jwt.ExpiredSignatureError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your session has expired. Please sign in again.",
        ) from exc
    except jwt.PyJWKClientError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to verify Supabase signing key. Check SUPABASE_URL on the server.",
        ) from exc
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials.",
        ) from exc
