from tests.conftest import auth_headers


def test_student_cannot_scan(client, student):
    r = client.post("/api/badge/scan", json={"qr_token": student.qr_code_token}, headers=auth_headers(student))
    assert r.status_code == 403


def test_scan_unknown_token(client, recruiter):
    r = client.post("/api/badge/scan", json={"qr_token": "EMSI-2026-inconnu"}, headers=auth_headers(recruiter))
    assert r.status_code == 404


def test_recruiter_scans_student_and_lists_scans(client, recruiter, student):
    headers = auth_headers(recruiter)
    r = client.post("/api/badge/scan", json={"qr_token": student.qr_code_token, "notes": "Profil intéressant"},
                    headers=headers)
    assert r.status_code == 200
    assert r.json()["student"]["email"] == student.email

    scans = client.get("/api/badge/my-scans", headers=headers).json()
    assert len(scans) == 1
    assert scans[0]["student_email"] == student.email
    assert scans[0]["notes"] == "Profil intéressant"


def test_search_student_requires_role(client, student):
    assert client.get("/api/badge/search-student?email=emsi", headers=auth_headers(student)).status_code == 403


def test_admin_search_student(client, admin, student):
    r = client.get("/api/badge/search-student?email=ETUDIANT", headers=auth_headers(admin))
    assert r.status_code == 200
    assert [s["email"] for s in r.json()] == [student.email]
