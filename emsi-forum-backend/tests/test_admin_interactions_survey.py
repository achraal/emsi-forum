from tests.conftest import auth_headers


def test_kpis_forbidden_for_student(client, student):
    assert client.get("/api/admin/kpis", headers=auth_headers(student)).status_code == 403


def test_interactions_survey_and_kpis(client, admin, student, enterprise):
    s = auth_headers(student)

    # Interactions : création puis mise à jour (pas de doublon)
    r = client.post("/api/interactions/", json={"enterprise_id": enterprise.id, "visited": True, "cv_dropped": False},
                    headers=s)
    assert r.status_code == 200
    r = client.post("/api/interactions/", json={"enterprise_id": enterprise.id, "visited": True, "cv_dropped": True},
                    headers=s)
    assert r.json()["cv_dropped"] is True
    assert len(client.get("/api/interactions/", headers=s).json()) == 1

    # Enquête de satisfaction : vide puis soumise puis modifiée
    assert client.get("/api/survey/", headers=s).json() is None
    assert client.post("/api/survey/", json={"rating": 3, "feedback": "Bien"}, headers=s).status_code == 200
    client.post("/api/survey/", json={"rating": 5, "feedback": "Super"}, headers=s)
    assert client.get("/api/survey/", headers=s).json()["rating"] == 5

    # KPIs administrateur
    kpis = client.get("/api/admin/kpis", headers=auth_headers(admin)).json()
    assert kpis["total_students"] == 1
    assert kpis["total_cvs_dropped"] == 1
    assert kpis["average_forum_rating"] == 5
    assert kpis["top_enterprises"] == [{"name": enterprise.name, "visits": 1}]


def test_announcements(client, admin, student):
    assert client.post("/api/announcements/", json={"title": "T", "message": "M"},
                       headers=auth_headers(student)).status_code == 403
    assert client.post("/api/announcements/", json={"title": "Keynote", "message": "14h amphi"},
                       headers=auth_headers(admin)).status_code == 200
    items = client.get("/api/announcements/", headers=auth_headers(student)).json()
    assert [a["title"] for a in items] == ["Keynote"]

    r = client.put("/api/announcements/token", json={"token": "ExponentPushToken[x]"}, headers=auth_headers(student))
    assert r.status_code == 200
