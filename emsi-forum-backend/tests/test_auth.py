from tests.conftest import PASSWORD


def test_root_is_online(client):
    r = client.get("/")
    assert r.status_code == 200
    assert "en ligne" in r.json()["message"]


def test_signup_success(client):
    r = client.post("/api/auth/signup", json={
        "email": "nouveau@emsi-edu.ma", "password": "Secret123$",
        "first_name": "Nora", "last_name": "Alami",
    })
    assert r.status_code == 200
    body = r.json()
    assert body["email"] == "nouveau@emsi-edu.ma"
    assert body["role"] == "student"
    assert "hashed_password" not in body


def test_signup_rejects_non_school_email(client):
    r = client.post("/api/auth/signup", json={
        "email": "pirate@gmail.com", "password": "x", "first_name": "A", "last_name": "B",
    })
    assert r.status_code == 400


def test_signup_rejects_duplicate_email(client, student):
    r = client.post("/api/auth/signup", json={
        "email": student.email, "password": "x", "first_name": "A", "last_name": "B",
    })
    assert r.status_code == 400
    assert "déjà" in r.json()["detail"]


def test_signup_rejects_invalid_payload(client):
    r = client.post("/api/auth/signup", json={"email": "pas-un-email"})
    assert r.status_code == 422


def test_login_success_returns_token(client, student):
    r = client.post("/api/auth/login", data={"username": student.email, "password": PASSWORD})
    assert r.status_code == 200
    assert r.json()["token_type"] == "bearer"
    assert r.json()["access_token"]


def test_login_wrong_password(client, student):
    r = client.post("/api/auth/login", data={"username": student.email, "password": "mauvais"})
    assert r.status_code == 401


def test_login_unknown_user(client):
    r = client.post("/api/auth/login", data={"username": "inconnu@emsi-edu.ma", "password": "x"})
    assert r.status_code == 401


def test_protected_route_without_token(client):
    assert client.get("/api/profile/").status_code == 401


def test_protected_route_with_invalid_token(client):
    r = client.get("/api/profile/", headers={"Authorization": "Bearer token.invalide.xyz"})
    assert r.status_code == 401


def test_microsoft_auth_requires_code(client):
    r = client.post("/api/auth/microsoft", json={})
    assert r.status_code == 400
