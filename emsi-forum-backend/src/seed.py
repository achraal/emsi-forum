"""Ajoute les colonnes du plan et les exposants. Relançable sans créer de doublons.
Lancer : python -m src.seed"""
from sqlalchemy import text
from src.main import app  # noqa: F401  (charge les modèles et crée les tables)
from src.core.database import SessionLocal, engine
from src.core.init_db import init_db
from src.models.enterprise import Enterprise
from src.models.offer import Offer

# (entreprise, titre, type, lieu, durée, compétences, description)
SAMPLE_OFFERS = [
    ("Capgemini Maroc", "PFE - Développeur Full Stack Java/Angular", "pfe", "Casablanca", "6 mois",
     "Java, Spring Boot, Angular, Docker",
     "Conception et développement d'une plateforme web de gestion de projets au sein d'une équipe agile."),
    ("CGI", "PFE - Ingénieur DevOps / Cloud", "pfe", "Rabat", "6 mois",
     "Docker, Kubernetes, GitHub Actions, Terraform",
     "Mise en place de pipelines CI/CD et industrialisation du déploiement d'applications sur le cloud."),
    ("Attijariwafa bank", "Stage - Data Analyst", "stage", "Casablanca", "2 mois",
     "Python, SQL, Power BI",
     "Analyse de données clients et création de tableaux de bord décisionnels pour la direction digitale."),
    ("Inetum", "PFE - Data Scientist / IA Générative", "pfe", "Casablanca", "6 mois",
     "Python, LLM, RAG, FastAPI",
     "Développement d'un assistant conversationnel basé sur un pipeline RAG pour la documentation interne."),
    ("Orange Business Services", "Stage - Administrateur Réseaux & Sécurité", "stage", "Casablanca", "3 mois",
     "Réseaux, Linux, Cybersécurité",
     "Participation à la supervision et à la sécurisation de l'infrastructure réseau d'entreprise."),
]

# nom:x:y  (pixels sur assets/map.jpeg, image de 876x744)
STANDS = """CFG Bank:340:22,Viseo:453:22,AHK:665:22,DEKRA:718:22,Aberdeen:810:22,Siemens:258:73,
Banque Populaire:163:134,BLK:59:200,EMSI Recherche:59:272,Crédit du Maroc:59:367,Sopra Banking Software:209:325,
Leoni:253:325,Nestlé:208:567,S2M:253:567,RED TIC:253:648,Attijariwafa bank:395:118,Atos:508:118,Docaposte:590:118,
Intersig:652:118,Orange Business Services:724:118,Sanlam:395:160,Inetum:508:160,Colas:590:160,Robobat:650:160,TGCC:725:160,
Vinci Energies:394:305,Leyton:508:305,GPC:589:305,Mobiblanc:650:305,Capgemini Maroc:723:305,SII:394:347,ES-Tec:508:347,
CIH Bank:589:347,EXE-CO:650:347,RMA:723:347,Al Barid Bank:394:438,AtlantaSanad:508:438,Segula Technologies:600:438,
Schneider Electric:672:438,CGI:734:438,AXA:394:480,Omnishore:508:480,Arrow:600:480,Dachser:672:480,HPS:734:480,
Novancy:394:572,Société Générale:508:572,Wafa IMA Assistance:586:572,IT Road:672:572,APTMK4:734:572,
Bank of Africa:394:613,Exakis Nelite:508:613,Zen Networks:640:613,Cype:682:613,Circet Maroc:734:613,
Wafa Assurance:325:706,Bank Assafa:418:706,Akkodis:501:706,Centrelec:583:706,Syntax:664:706,Jobgate:727:706,
Across:768:706,Attalleq:841:78,Natalion:841:214,CRIT:841:376,Auto Nejma:841:655"""


def main():
    with engine.begin() as conn:  # create_all n'ajoute pas de colonnes à une table existante
        for col in ("map_pos_x", "map_pos_y"):
            conn.execute(text(f"ALTER TABLE enterprises ADD COLUMN IF NOT EXISTS {col} DOUBLE PRECISION"))
    with SessionLocal() as db:
        init_db(db)
        for item in STANDS.replace("\n", "").split(","):
            name, x, y = item.split(":")
            ent = db.query(Enterprise).filter(Enterprise.name == name).first()
            if not ent:
                ent = Enterprise(name=name)
                db.add(ent)
            ent.map_pos_x = round(int(x) / 876 * 100, 2)
            ent.map_pos_y = round(int(y) / 744 * 100, 2)
        db.commit()

        # Offres de démonstration (uniquement si la table est vide)
        if not db.query(Offer).first():
            for ent_name, title, kind, location, duration, skills, desc in SAMPLE_OFFERS:
                ent = db.query(Enterprise).filter(Enterprise.name == ent_name).first()
                if ent:
                    db.add(Offer(title=title, offer_type=kind, location=location, duration=duration,
                                 skills=skills, description=desc, enterprise_id=ent.id))
            db.commit()
            print("Offres de démonstration ajoutées.")
    print("Stands à jour.")


if __name__ == "__main__":
    main()
