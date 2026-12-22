import pytest

from tests.conftest import auth_headers


def offer_payload(enterprise_id: int, **overrides) -> dict:
    data = {
        "title": "PFE - Ingénieur DevOps",
        "description": "Mise en place de pipelines CI/CD et conteneurisation.",
        "offer_type": "pfe",
        "location": "Casablanca",
        "duration": "6 mois",
        "skills": "Docker, Kubernetes, GitHub Actions",
        "enterprise_id": enterprise_id,
    }
    data.update(overrides)
    return data


@pytest.fixture
def offer(client, admin, enterprise):
    r = client.post("/api/offers/", json=offer_payload(enterprise.id), headers=auth_headers(admin))
    assert r.status_code == 201
    return r.json()


# --- Gestion des offres -----------------------------------------------------
def test_admin_creates_offer(offer, enterprise):
    assert offer["enterprise"]["name"] == enterprise.name
    assert offer["has_applied"] is False
    assert offer["applications_count"] == 0


def test_recruiter_can_create_offer(client, recruiter, enterprise):
    r = client.post("/api/offers/", json=offer_payload(enterprise.id), headers=auth_headers(recruiter))
    assert r.status_code == 201


def test_student_cannot_create_offer(client, student, enterprise):
    r = client.post("/api/offers/", json=offer_payload(enterprise.id), headers=auth_headers(student))
    assert r.status_code == 403


def test_create_offer_unknown_enterprise(client, admin):
    r = client.post("/api/offers/", json=offer_payload(999), headers=auth_headers(admin))
    assert r.status_code == 404


def test_create_offer_invalid_type(client, admin, enterprise):
    r = client.post("/api/offers/", json=offer_payload(enterprise.id, offer_type="cdi"), headers=auth_headers(admin))
    assert r.status_code == 422


def test_update_offer(client, admin, offer):
    r = client.put(f"/api/offers/{offer['id']}", json={"duration": "4 mois"}, headers=auth_headers(admin))
    assert r.status_code == 200
    assert r.json()["duration"] == "4 mois"


def test_delete_offer(client, admin, student, offer):
    assert client.delete(f"/api/offers/{offer['id']}", headers=auth_headers(admin)).status_code == 204
    assert client.get(f"/api/offers/{offer['id']}", headers=auth_headers(student)).status_code == 404


# --- Consultation & filtres -------------------------------------------------
def test_list_requires_auth(client):
    assert client.get("/api/offers/").status_code == 401


def test_list_filters(client, admin, student, enterprise):
    headers = auth_headers(admin)
    client.post("/api/offers/", json=offer_payload(enterprise.id), headers=headers)
    client.post("/api/offers/", json=offer_payload(
        enterprise.id, title="Stage - Data Analyst", offer_type="stage",
        skills="Python, SQL", description="Analyse de données et tableaux de bord."), headers=headers)

    s = auth_headers(student)
    assert len(client.get("/api/offers/", headers=s).json()) == 2
    assert [o["title"] for o in client.get("/api/offers/?offer_type=stage", headers=s).json()] == ["Stage - Data Analyst"]
    assert len(client.get("/api/offers/?q=capgemini", headers=s).json()) == 2
    assert len(client.get("/api/offers/?skills=docker", headers=s).json()) == 1
    assert len(client.get(f"/api/offers/?enterprise_id={enterprise.id + 1}", headers=s).json()) == 0


def test_inactive_offer_hidden_from_students(client, admin, student, offer):
    client.put(f"/api/offers/{offer['id']}", json={"is_active": False}, headers=auth_headers(admin))
    assert client.get("/api/offers/", headers=auth_headers(student)).json() == []
    assert client.get(f"/api/offers/{offer['id']}", headers=auth_headers(student)).status_code == 404
    admin_list = client.get("/api/offers/?include_inactive=true", headers=auth_headers(admin)).json()
    assert len(admin_list) == 1


# --- Candidature Express ----------------------------------------------------
def test_apply_without_cv_returns_400(client, student, offer):
    r = client.post(f"/api/offers/{offer['id']}/apply", headers=auth_headers(student))
    assert r.status_code == 400
    assert "CV" in r.json()["detail"]


def test_apply_success_then_duplicate_409(client, student_with_cv, offer):
    headers = auth_headers(student_with_cv)
    r = client.post(f"/api/offers/{offer['id']}/apply", json={"message": "Très motivé"}, headers=headers)
    assert r.status_code == 201
    assert r.json()["status"] == "pending"
    assert r.json()["cv_url"] == student_with_cv.cv_url

    assert client.post(f"/api/offers/{offer['id']}/apply", headers=headers).status_code == 409

    listed = client.get("/api/offers/", headers=headers).json()[0]
    assert listed["has_applied"] is True
    assert listed["application_status"] == "pending"
    assert listed["applications_count"] == 1


def test_admin_cannot_apply(client, admin, offer):
    assert client.post(f"/api/offers/{offer['id']}/apply", headers=auth_headers(admin)).status_code == 403


def test_apply_to_inactive_offer(client, admin, student_with_cv, offer):
    client.put(f"/api/offers/{offer['id']}", json={"is_active": False}, headers=auth_headers(admin))
    r = client.post(f"/api/offers/{offer['id']}/apply", headers=auth_headers(student_with_cv))
    assert r.status_code == 400


def test_my_applications_and_withdraw(client, student_with_cv, offer):
    headers = auth_headers(student_with_cv)
    client.post(f"/api/offers/{offer['id']}/apply", headers=headers)

    mine = client.get("/api/offers/my-applications", headers=headers).json()
    assert len(mine) == 1
    assert mine[0]["offer"]["title"] == offer["title"]

    assert client.delete(f"/api/offers/{offer['id']}/apply", headers=headers).status_code == 204
    assert client.get("/api/offers/my-applications", headers=headers).json() == []
    assert client.delete(f"/api/offers/{offer['id']}/apply", headers=headers).status_code == 404


def test_recruiter_reviews_applications(client, recruiter, student_with_cv, offer):
    client.post(f"/api/offers/{offer['id']}/apply", headers=auth_headers(student_with_cv))

    # Un étudiant ne voit pas les candidatures des autres
    assert client.get(f"/api/offers/{offer['id']}/applications",
                      headers=auth_headers(student_with_cv)).status_code == 403

    headers = auth_headers(recruiter)
    apps = client.get(f"/api/offers/{offer['id']}/applications", headers=headers).json()
    assert apps[0]["user"]["email"] == student_with_cv.email

    r = client.patch(f"/api/offers/applications/{apps[0]['id']}", json={"status": "accepted"}, headers=headers)
    assert r.status_code == 200
    assert r.json()["status"] == "accepted"

    # Une candidature déjà traitée ne peut plus être retirée
    r = client.delete(f"/api/offers/{offer['id']}/apply", headers=auth_headers(student_with_cv))
    assert r.status_code == 400


def test_update_status_invalid_and_unknown(client, admin):
    headers = auth_headers(admin)
    assert client.patch("/api/offers/applications/999", json={"status": "accepted"}, headers=headers).status_code == 404
    assert client.patch("/api/offers/applications/1", json={"status": "hired"}, headers=headers).status_code == 422
