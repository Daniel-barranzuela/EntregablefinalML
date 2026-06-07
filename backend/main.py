"""
API Principal — Sistema de Gestión Municipal con ML
Municipalidad Provincial de Yau
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.routing import APIRouter
import sys, os

sys.path.insert(0, os.path.dirname(__file__))

from app.core.config import settings
from app.db.models import Base, engine, SessionLocal
from app.db.seed import seed
from app.api.auth import router as auth_router
from app.api.tramites import router as tramites_router
from app.api.convocatorias import router as conv_router, cliente_router
from app.api.otros import (admin_router, notif_router,
                            noticias_router, reportes_router, publico_router)

app = FastAPI(
    title="Municipalidad Provincial de Yau — API",
    description="Sistema automatizado de gestión documental con Machine Learning",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000","http://localhost:5173","http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Router raíz /api — los sub-routers ya tienen su propio prefix
api_router = APIRouter(prefix="/api")
api_router.include_router(auth_router)
api_router.include_router(tramites_router)
api_router.include_router(conv_router)
api_router.include_router(admin_router)
api_router.include_router(notif_router)
api_router.include_router(noticias_router)
api_router.include_router(reportes_router)
api_router.include_router(publico_router)
api_router.include_router(cliente_router)

app.include_router(api_router)

# Servir uploads estáticos
uploads_dir = settings.UPLOAD_DIR
uploads_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(uploads_dir)), name="uploads")


@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)

    # Migración segura: agregar columna 'observacion' a postulaciones si no existe
    # SQLite no soporta ALTER TABLE con create_all(), se hace manualmente
    with engine.connect() as conn:
        try:
            conn.execute(
                __import__('sqlalchemy').text(
                    "ALTER TABLE postulaciones ADD COLUMN observacion TEXT DEFAULT ''"
                )
            )
            conn.commit()
            print("  [migración] Columna 'observacion' agregada a postulaciones.")
        except Exception:
            pass  # La columna ya existe, no hacer nada

    db = SessionLocal()
    try:
        seed(db, Base, engine)
    finally:
        db.close()

    from app.ml.engine import ML_DIR
    if not (ML_DIR / "modelo_rf.pkl").exists():
        from app.ml.engine import generar_dataset, entrenar_modelos
        print("Entrenando modelos ML...")
        generar_dataset()
        entrenar_modelos()

    print("\n" + "="*50)
    print("  MUNICIPALIDAD YAU — API v2.0")
    print("="*50)
    print("  http://127.0.0.1:8000/docs")
    print("  Admin:   admin@municipalidadyau.gob.pe / Admin123!")
    print("  Cliente: c.quispe@gmail.com / Cliente123!")
    print("="*50 + "\n")


@app.get("/")
def root():
    return {"sistema": "Municipalidad Yau API", "version": "2.0", "docs": "/docs"}

@app.get("/health")
def health():
    return {"status": "ok"}
