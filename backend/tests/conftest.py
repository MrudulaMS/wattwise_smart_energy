import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

os.environ["ENVIRONMENT"] = "test"
os.environ["ENABLE_LOCAL_DEV_AUTH"] = "true"
os.environ["LOCAL_JWT_SECRET"] = "test-only-secret-key"

from app.core.config import get_settings
from app.core.security import create_local_dev_token
from app.database.session import Base, get_db
from app.main import create_app


@pytest.fixture()
def db_session() -> Generator[Session, None, None]:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    get_settings.cache_clear()
    app = create_app()

    def override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def user_a_headers() -> dict[str, str]:
    settings = get_settings()
    token = create_local_dev_token(
        user_id="11111111-1111-1111-1111-111111111111",
        email="usera@example.com",
        display_name="User A",
        settings=settings,
    )
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def user_b_headers() -> dict[str, str]:
    settings = get_settings()
    token = create_local_dev_token(
        user_id="22222222-2222-2222-2222-222222222222",
        email="userb@example.com",
        display_name="User B",
        settings=settings,
    )
    return {"Authorization": f"Bearer {token}"}
