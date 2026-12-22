import os

from tests.conftest import auth_headers

PDF_BYTES = b"%PDF-1.4\n%test\n"


def test_get_profile(client, student):
    r = client.get("/api/profile/", headers=auth_headers(student))
    assert r.status_code == 200
    assert r.json()["email"] == student.email


def test_update_profile(client, student):
    r = client.put("/api/profile/", json={"skills": "Python, Docker", "github_url": "https://github.com/x"},
                   headers=auth_headers(student))
    assert r.status_code == 200
    assert r.json()["skills"] == "Python, Docker"
    # Les champs non envoyés restent inchangés
    assert r.json()["filiere"] == "IIR"


def test_upload_cv_rejects_non_pdf(client, student):
    r = client.post("/api/profile/upload-cv", headers=auth_headers(student),
                    files={"file": ("cv.txt", b"hello", "text/plain")})
    assert r.status_code == 400


def test_upload_download_and_delete_cv(client, student):
    headers = auth_headers(student)
    r = client.post("/api/profile/upload-cv", headers=headers,
                    files={"file": ("cv.pdf", PDF_BYTES, "application/pdf")})
    assert r.status_code == 200
    cv_url = r.json()["cv_url"]
    assert cv_url.startswith("/uploads/cvs/CV_")
    assert os.path.exists(cv_url.lstrip("/"))

    r = client.get("/api/profile/cv/download", headers=headers)
    assert r.status_code == 200
    assert r.content == PDF_BYTES

    r = client.delete("/api/profile/delete-cv", headers=headers)
    assert r.status_code == 200
    assert r.json()["cv_url"] is None
    assert not os.path.exists(cv_url.lstrip("/"))


def test_download_cv_when_none(client, student):
    assert client.get("/api/profile/cv/download", headers=auth_headers(student)).status_code == 404


def test_my_qr_token(client, student):
    r = client.get("/api/profile/my-qr-token", headers=auth_headers(student))
    assert r.status_code == 200
    assert r.json()["qr_code_token"] == student.qr_code_token
