from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from src.core.database import Base

OFFER_TYPES = ("stage", "pfe", "emploi")
APPLICATION_STATUSES = ("pending", "reviewed", "accepted", "rejected")


class Offer(Base):
    __tablename__ = "offers"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    # "stage" | "pfe" | "emploi"
    offer_type = Column(String, index=True, nullable=False, default="pfe")
    location = Column(String, nullable=True)
    duration = Column(String, nullable=True)  # ex: "6 mois"
    skills = Column(Text, nullable=True)  # compétences séparées par des virgules
    is_active = Column(Boolean, default=True, nullable=False)

    enterprise_id = Column(
        Integer, ForeignKey("enterprises.id", ondelete="CASCADE"), nullable=False, index=True
    )
    created_by_id = Column(Integer, ForeignKey("user.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    enterprise = relationship("Enterprise", lazy="joined")
    applications = relationship(
        "Application", back_populates="offer", cascade="all, delete-orphan", passive_deletes=True
    )


class Application(Base):
    __tablename__ = "applications"
    __table_args__ = (UniqueConstraint("user_id", "offer_id", name="uq_application_user_offer"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("user.id", ondelete="CASCADE"), nullable=False, index=True)
    offer_id = Column(Integer, ForeignKey("offers.id", ondelete="CASCADE"), nullable=False, index=True)
    # "pending" | "reviewed" | "accepted" | "rejected"
    status = Column(String, default="pending", nullable=False)
    # Copie du lien du CV au moment de la candidature
    cv_url = Column(String, nullable=False)
    message = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    offer = relationship("Offer", back_populates="applications", lazy="joined")
    user = relationship("User", lazy="joined")
