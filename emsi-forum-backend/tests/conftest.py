"""Fixtures partagées : base SQLite isolée, client HTTP et utilisateurs de test.

Les variables d'environnement sont définies AVANT l'import de l'application,
car `src.core.config.Settings` les lit au chargement du module.
"""
import os
import shutil
import tempfile

_TMP_DIR = tempfile.mkdtemp(prefix="emsi-tests-")
os.environ["DATABASE_URL"] = f"sqlite:///{os.path.join(_TMP_DIR, 'test.db')}"
os.environ["SECRET_KEY"] = "test-secret-key-not-for-production"
os.environ["ALGORITHM"] = "HS256"
os.environ["ACCESS_TOKEN_EXPIRE_MINUTES"] = "60"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from src.core.database import Base, SessionLocal, engine  # noqa: E402
from src.core.security import create_access_token, get_password_hash  # noqa: E402
from src.main import app  # noqa: E402
from src.models.enterprise import Enterprise  # noqa: E402
from src.models.user import User  # noqa: E402

PASSWORD = "Password123$"


@pytest.fixture(autouse=True)
def reset_database():
    """Chaque test démarre avec une base vide."""
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


@pytest.fixture
def db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


def _create_user(db, email: str, role: str, **extra) -> User:
    user = User(
        email=email,
        hashed_password=get_password_hash(PASSWORD),
        first_name=extra.pop("first_name", "Test"),
        last_name=extra.pop("last_name", role.capitalize()),
        role=role,
        qr_code_token=f"EMSI-2026-{email}",
        **extra,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def auth_headers(user: User) -> dict:
    return {"Authorization": f"Bearer {create_access_token({'sub': user.email})}"}


@pytest.fixture
def student(db):
    return _create_user(db, "etudiant@emsi-edu.ma", "student", filiere="IIR", promo="2026")


@pytest.fixture
def student_with_cv(db):
    return _create_user(db, "cv@emsi-edu.ma", "student", cv_url="/uploads/cvs/CV_Test.pdf")


@pytest.fixture
def admin(db):
    return _create_user(db, "admin@emsi.ma", "admin")


@pytest.fixture
def recruiter(db):
    return _create_user(db, "rh@entreprise.ma", "recruiter")


@pytest.fixture
def enterprise(db):
    ent = Enterprise(name="Capgemini Maroc", category="Diamond", description="ESN")
    db.add(ent)
    db.commit()
    db.refresh(ent)
    return ent


def pytest_sessionfinish(session, exitstatus):
    engine.dispose()
    shutil.rmtree(_TMP_DIR, ignore_errors=True)
