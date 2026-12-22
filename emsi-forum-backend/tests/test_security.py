"""Tests des correctifs de sécurité (EMSI-14) : path traversal et CORS restreint."""
import os

from tests.conftest import auth_headers


def test_upload_logo_sanitizes_filename(client, admin):
    r = client.post("/api/enterprises/upload-logo", headers=auth_headers(admin),
                    files={"file": ("../../evil name.png", b"\x89PNG", "image/png")})
    assert r.status_code == 200
    url = r.json()["logo_url"]
    assert url.startswith("/uploads/logos/logo_")
    assert ".." not in url and " " not in url
    path = url.lstrip("/")
    assert os.path.exists(path)
    os.remove(path)


def test_cors_allows_configured_origin(client):
    r = client.options("/api/offers/", headers={
        "Origin": "http://localhost:8081", "Access-Control-Request-Method": "GET"})
    assert r.headers.get("access-control-allow-origin") == "http://localhost:8081"


def test_cors_rejects_unknown_origin(client):
    r = client.options("/api/offers/", headers={
        "Origin": "https://site-malveillant.example", "Access-Control-Request-Method": "GET"})
    assert "access-control-allow-origin" not in r.headers
