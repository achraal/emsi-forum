from tests.conftest import auth_headers

PAYLOAD = {"name": "Inetum", "category": "Gold", "description": "ESN internationale"}


def test_list_requires_auth(client):
    assert client.get("/api/enterprises/").status_code == 401


def test_list_enterprises(client, student, enterprise):
    r = client.get("/api/enterprises/", headers=auth_headers(student))
    assert r.status_code == 200
    assert [e["name"] for e in r.json()] == ["Capgemini Maroc"]


def test_student_cannot_create(client, student):
    assert client.post("/api/enterprises/", json=PAYLOAD, headers=auth_headers(student)).status_code == 403


def test_admin_crud(client, admin):
    headers = auth_headers(admin)
    r = client.post("/api/enterprises/", json=PAYLOAD, headers=headers)
    assert r.status_code == 201
    ent_id = r.json()["id"]

    r = client.put(f"/api/enterprises/{ent_id}", json={"category": "Diamond"}, headers=headers)
    assert r.status_code == 200
    assert r.json()["category"] == "Diamond"
    assert r.json()["name"] == "Inetum"

    assert client.delete(f"/api/enterprises/{ent_id}", headers=headers).status_code == 204
    assert client.get("/api/enterprises/", headers=headers).json() == []


def test_update_and_delete_unknown_enterprise(client, admin):
    headers = auth_headers(admin)
    assert client.put("/api/enterprises/999", json={"name": "X"}, headers=headers).status_code == 404
    assert client.delete("/api/enterprises/999", headers=headers).status_code == 404


def test_upload_logo_rejects_bad_format(client, admin):
    r = client.post("/api/enterprises/upload-logo", headers=auth_headers(admin),
                    files={"file": ("logo.exe", b"MZ", "application/octet-stream")})
    assert r.status_code == 400

