from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from src.api.deps import get_current_recruiter_or_admin, get_current_user
from src.core.database import get_db
from src.models.enterprise import Enterprise
from src.models.offer import Application, Offer
from src.models.user import User
from src.schemas.offer import (
    ApplicationResponse,
    ApplicationStatusUpdate,
    ApplyRequest,
    OfferCreate,
    OfferResponse,
    OfferType,
    OfferUpdate,
)

router = APIRouter(prefix="/offers", tags=["Offers"])


def _get_offer_or_404(db: Session, offer_id: int) -> Offer:
    offer = db.query(Offer).filter(Offer.id == offer_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offre introuvable.")
    return offer


def _ensure_enterprise_exists(db: Session, enterprise_id: int) -> None:
    if not db.query(Enterprise.id).filter(Enterprise.id == enterprise_id).first():
        raise HTTPException(status_code=404, detail="Entreprise introuvable.")


def _to_response(offer: Offer, user_app: Optional[Application], count: int) -> OfferResponse:
    data = OfferResponse.model_validate(offer)
    data.has_applied = user_app is not None
    data.application_status = user_app.status if user_app else None
    data.applications_count = count
    return data


def _serialize(db: Session, offers: List[Offer], user: User) -> List[OfferResponse]:
    """Ajoute à chaque offre l'état de candidature de l'utilisateur et le nombre de candidats."""
    ids = [o.id for o in offers]
    if not ids:
        return []
    user_apps = {
        a.offer_id: a
        for a in db.query(Application)
        .filter(Application.user_id == user.id, Application.offer_id.in_(ids))
        .all()
    }
    counts = dict(
        db.query(Application.offer_id, func.count(Application.id))
        .filter(Application.offer_id.in_(ids))
        .group_by(Application.offer_id)
        .all()
    )
    return [_to_response(o, user_apps.get(o.id), counts.get(o.id, 0)) for o in offers]


# ---------------------------------------------------------------------------
# Consultation
# ---------------------------------------------------------------------------
@router.get("/", response_model=List[OfferResponse])
def list_offers(
    offer_type: Optional[OfferType] = Query(None, description="stage | pfe | emploi"),
    enterprise_id: Optional[int] = None,
    q: Optional[str] = Query(None, description="Recherche titre / description / entreprise"),
    skills: Optional[str] = Query(None, description="Compétences séparées par des virgules"),
    include_inactive: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Offer).join(Enterprise, Offer.enterprise_id == Enterprise.id)

    # Les offres désactivées ne sont visibles que par les recruteurs/admins
    if not (include_inactive and current_user.role in ("admin", "recruiter")):
        query = query.filter(Offer.is_active.is_(True))
    if offer_type:
        query = query.filter(Offer.offer_type == offer_type)
    if enterprise_id:
        query = query.filter(Offer.enterprise_id == enterprise_id)
    if q:
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Offer.title.ilike(pattern),
                Offer.description.ilike(pattern),
                Enterprise.name.ilike(pattern),
            )
        )
    if skills:
        for skill in [s.strip() for s in skills.split(",") if s.strip()]:
            query = query.filter(Offer.skills.ilike(f"%{skill}%"))

    offers = query.order_by(Offer.created_at.desc(), Offer.id.desc()).all()
    return _serialize(db, offers, current_user)


@router.get("/my-applications", response_model=List[ApplicationResponse])
def my_applications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Application)
        .filter(Application.user_id == current_user.id)
        .order_by(Application.created_at.desc(), Application.id.desc())
        .all()
    )


@router.get("/{offer_id}", response_model=OfferResponse)
def get_offer(
    offer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    offer = _get_offer_or_404(db, offer_id)
    if not offer.is_active and current_user.role not in ("admin", "recruiter"):
        raise HTTPException(status_code=404, detail="Offre introuvable.")
    return _serialize(db, [offer], current_user)[0]


# ---------------------------------------------------------------------------
# Gestion des offres (Admin / Recruteur)
# ---------------------------------------------------------------------------
@router.post("/", response_model=OfferResponse, status_code=status.HTTP_201_CREATED)
def create_offer(
    payload: OfferCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_recruiter_or_admin),
):
    _ensure_enterprise_exists(db, payload.enterprise_id)
    offer = Offer(**payload.model_dump(), created_by_id=current_user.id)
    db.add(offer)
    db.commit()
    db.refresh(offer)
    return _to_response(offer, None, 0)


@router.put("/{offer_id}", response_model=OfferResponse)
def update_offer(
    offer_id: int,
    payload: OfferUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_recruiter_or_admin),
):
    offer = _get_offer_or_404(db, offer_id)
    data = payload.model_dump(exclude_unset=True)
    if data.get("enterprise_id") is not None:
        _ensure_enterprise_exists(db, data["enterprise_id"])
    for key, value in data.items():
        setattr(offer, key, value)
    db.commit()
    db.refresh(offer)
    return _serialize(db, [offer], current_user)[0]


@router.delete("/{offer_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_offer(
    offer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_recruiter_or_admin),
):
    offer = _get_offer_or_404(db, offer_id)
    db.delete(offer)
    db.commit()
    return None


# ---------------------------------------------------------------------------
# Candidature Express
# ---------------------------------------------------------------------------
@router.post("/{offer_id}/apply", response_model=ApplicationResponse, status_code=status.HTTP_201_CREATED)
def apply_to_offer(
    offer_id: int,
    payload: Optional[ApplyRequest] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "student":
        raise HTTPException(status_code=403, detail="Seuls les étudiants peuvent postuler.")

    offer = _get_offer_or_404(db, offer_id)
    if not offer.is_active:
        raise HTTPException(status_code=400, detail="Cette offre n'est plus active.")

    if not current_user.cv_url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Aucun CV trouvé. Veuillez déposer votre CV depuis votre profil avant de postuler.",
        )

    existing = (
        db.query(Application)
        .filter(Application.user_id == current_user.id, Application.offer_id == offer_id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Vous avez déjà postulé à cette offre.")

    application = Application(
        user_id=current_user.id,
        offer_id=offer_id,
        cv_url=current_user.cv_url,
        message=payload.message if payload else None,
    )
    db.add(application)
    try:
        db.commit()
    except IntegrityError:
        # Double clic simultané : la contrainte d'unicité protège la base
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Vous avez déjà postulé à cette offre.")
    db.refresh(application)
    return application


@router.delete("/{offer_id}/apply", status_code=status.HTTP_204_NO_CONTENT)
def withdraw_application(
    offer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    application = (
        db.query(Application)
        .filter(Application.user_id == current_user.id, Application.offer_id == offer_id)
        .first()
    )
    if not application:
        raise HTTPException(status_code=404, detail="Candidature introuvable.")
    if application.status != "pending":
        raise HTTPException(status_code=400, detail="Cette candidature a déjà été traitée.")
    db.delete(application)
    db.commit()
    return None


@router.get("/{offer_id}/applications", response_model=List[ApplicationResponse])
def offer_applications(
    offer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_recruiter_or_admin),
):
    _get_offer_or_404(db, offer_id)
    return (
        db.query(Application)
        .filter(Application.offer_id == offer_id)
        .order_by(Application.created_at.desc(), Application.id.desc())
        .all()
    )


@router.patch("/applications/{application_id}", response_model=ApplicationResponse)
def update_application_status(
    application_id: int,
    payload: ApplicationStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_recruiter_or_admin),
):
    application = db.query(Application).filter(Application.id == application_id).first()
    if not application:
        raise HTTPException(status_code=404, detail="Candidature introuvable.")
    application.status = payload.status
    db.commit()
    db.refresh(application)
    return application
