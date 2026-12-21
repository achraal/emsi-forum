from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

OfferType = Literal["stage", "pfe", "emploi"]
ApplicationStatus = Literal["pending", "reviewed", "accepted", "rejected"]


class OfferBase(BaseModel):
    title: str = Field(..., min_length=3)
    description: str = Field(..., min_length=10)
    offer_type: OfferType = "pfe"
    location: Optional[str] = None
    duration: Optional[str] = None
    skills: Optional[str] = None
    enterprise_id: int


class OfferCreate(OfferBase):
    pass


class OfferUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=3)
    description: Optional[str] = Field(None, min_length=10)
    offer_type: Optional[OfferType] = None
    location: Optional[str] = None
    duration: Optional[str] = None
    skills: Optional[str] = None
    enterprise_id: Optional[int] = None
    is_active: Optional[bool] = None


class EnterpriseMini(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    logo_url: Optional[str] = None
    category: Optional[str] = None


class OfferResponse(OfferBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    is_active: bool
    created_at: Optional[datetime] = None
    enterprise: Optional[EnterpriseMini] = None
    # Champs calculés selon l'utilisateur connecté
    has_applied: bool = False
    application_status: Optional[ApplicationStatus] = None
    applications_count: int = 0


class ApplyRequest(BaseModel):
    message: Optional[str] = Field(None, max_length=1000)


class ApplicationStatusUpdate(BaseModel):
    status: ApplicationStatus


class ApplicantMini(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    first_name: str
    last_name: str
    filiere: Optional[str] = None
    promo: Optional[str] = None
    skills: Optional[str] = None


class OfferMini(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    offer_type: str
    enterprise: Optional[EnterpriseMini] = None


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    offer_id: int
    user_id: int
    status: ApplicationStatus
    cv_url: str
    message: Optional[str] = None
    created_at: Optional[datetime] = None
    offer: Optional[OfferMini] = None
    user: Optional[ApplicantMini] = None
