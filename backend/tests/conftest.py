import os

os.environ.update(DATABASE_URL=os.environ.get("TEST_DATABASE_URL", "sqlite://"), TEACHER_KEY="test-key", LLM_API_KEY="fake")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool

from app import db

if db.engine.dialect.name == "sqlite":  # keep one in-memory database for all threads
    db.engine = db.create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    db.Session.configure(bind=db.engine)

from app import main


@pytest.fixture
def client():
    db.Base.metadata.drop_all(db.engine)
    with TestClient(main.app) as c:
        yield c


@pytest.fixture
def teacher(client):
    client.headers["X-Teacher-Key"] = "test-key"
    return client
