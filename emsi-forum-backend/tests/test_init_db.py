from src.core.init_db import init_db
from src.models.enterprise import Enterprise
from src.models.user import User


def test_init_db_creates_admin_and_sample_once(db):
    init_db(db)
    init_db(db)  # relançable sans doublon
    admins = db.query(User).filter(User.role == "admin").all()
    assert [a.email for a in admins] == ["admin@emsi.ma"]
    assert db.query(Enterprise).count() == 1
