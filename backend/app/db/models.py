from sqlalchemy import (
    create_engine, Column, Integer, String, Float, DateTime,
    Boolean, Text, ForeignKey, Enum
)
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime
import enum
from app.core.config import settings

engine = create_engine(settings.DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# ── Enums ────────────────────────────────────────────────────────
class RolEnum(str, enum.Enum):
    cliente   = "cliente"
    admin     = "admin"

class EstadoTramite(str, enum.Enum):
    registrado  = "registrado"
    evaluacion  = "evaluacion"
    observado   = "observado"
    aprobado    = "aprobado"
    rechazado   = "rechazado"
    finalizado  = "finalizado"

class PrioridadEnum(str, enum.Enum):
    alta  = "alta"
    media = "media"
    baja  = "baja"

class EstadoConvocatoria(str, enum.Enum):
    borrador  = "borrador"
    activa    = "activa"
    cerrada   = "cerrada"
    cancelada = "cancelada"


# ── Modelos ──────────────────────────────────────────────────────
class Usuario(Base):
    __tablename__ = "usuarios"
    id         = Column(Integer, primary_key=True, index=True)
    nombres    = Column(String(100), nullable=False)
    apellidos  = Column(String(100), nullable=False)
    dni        = Column(String(8), unique=True, index=True, nullable=False)
    correo     = Column(String(150), unique=True, index=True, nullable=False)
    telefono   = Column(String(15))
    direccion  = Column(String(255))
    password   = Column(String(255), nullable=False)
    rol        = Column(String(20), default="cliente")
    activo     = Column(Boolean, default=True)
    creado_en  = Column(DateTime, default=datetime.utcnow)

    tramites        = relationship("Tramite", back_populates="usuario", cascade="all, delete-orphan")
    postulaciones   = relationship("Postulacion", back_populates="usuario", cascade="all, delete-orphan")
    notificaciones  = relationship("Notificacion", back_populates="usuario", cascade="all, delete-orphan")


class TipoTramite(Base):
    __tablename__ = "tipos_tramite"
    id             = Column(Integer, primary_key=True)
    nombre         = Column(String(150), nullable=False)
    descripcion    = Column(Text)
    requisitos     = Column(Text)          # JSON string
    documentos_req = Column(Text)          # JSON string
    tiempo_dias    = Column(Integer, default=7)
    area           = Column(String(100))
    costo          = Column(Float, default=0.0)
    activo         = Column(Boolean, default=True)

    tramites = relationship("Tramite", back_populates="tipo")


class Tramite(Base):
    __tablename__ = "tramites"
    id              = Column(Integer, primary_key=True, index=True)
    codigo          = Column(String(20), unique=True, index=True)
    usuario_id      = Column(Integer, ForeignKey("usuarios.id"))
    tipo_id         = Column(Integer, ForeignKey("tipos_tramite.id"))
    asunto          = Column(String(255))
    descripcion     = Column(Text)
    estado          = Column(String(30), default="registrado")
    prioridad_ml    = Column(String(10), default="media")
    score_dt        = Column(Float, default=0.0)   # Decision Tree
    score_rf        = Column(Float, default=0.0)   # Random Forest
    score_lr        = Column(Float, default=0.0)   # Logistic Regression
    n_documentos    = Column(Integer, default=0)
    tiene_errores   = Column(Boolean, default=False)
    errores_ml      = Column(Text, default="")
    observacion     = Column(Text, default="")
    creado_en       = Column(DateTime, default=datetime.utcnow)
    actualizado_en  = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    usuario    = relationship("Usuario", back_populates="tramites")
    tipo       = relationship("TipoTramite", back_populates="tramites")
    documentos = relationship("Documento", back_populates="tramite", cascade="all, delete-orphan")
    historial  = relationship("HistorialTramite", back_populates="tramite", cascade="all, delete-orphan")


class Documento(Base):
    __tablename__ = "documentos"
    id          = Column(Integer, primary_key=True)
    tramite_id  = Column(Integer, ForeignKey("tramites.id"))
    nombre      = Column(String(255))
    ruta        = Column(String(500))
    tipo_mime   = Column(String(100))
    tamano      = Column(Integer)
    subido_en   = Column(DateTime, default=datetime.utcnow)

    tramite = relationship("Tramite", back_populates="documentos")


class HistorialTramite(Base):
    __tablename__ = "historial_tramites"
    id          = Column(Integer, primary_key=True)
    tramite_id  = Column(Integer, ForeignKey("tramites.id"))
    usuario_id  = Column(Integer, ForeignKey("usuarios.id"))
    accion      = Column(String(100))
    estado_ant  = Column(String(30))
    estado_new  = Column(String(30))
    detalle     = Column(Text)
    fecha       = Column(DateTime, default=datetime.utcnow)

    tramite = relationship("Tramite", back_populates="historial")


class Convocatoria(Base):
    __tablename__ = "convocatorias"
    id              = Column(Integer, primary_key=True, index=True)
    titulo          = Column(String(200), nullable=False)
    tipo            = Column(String(50))   # CAS, administrativo, temporal
    cargo           = Column(String(150))
    area            = Column(String(100))
    descripcion     = Column(Text)
    requisitos      = Column(Text)
    palabras_clave  = Column(Text)         # para TF-IDF
    remuneracion    = Column(Float)
    vacantes        = Column(Integer, default=1)
    fecha_inicio    = Column(DateTime)
    fecha_cierre    = Column(DateTime)
    estado          = Column(String(20), default="activa")
    creado_en       = Column(DateTime, default=datetime.utcnow)

    postulaciones = relationship("Postulacion", back_populates="convocatoria", cascade="all, delete-orphan")


class Postulacion(Base):
    __tablename__ = "postulaciones"
    id              = Column(Integer, primary_key=True, index=True)
    convocatoria_id = Column(Integer, ForeignKey("convocatorias.id"))
    usuario_id      = Column(Integer, ForeignKey("usuarios.id"))
    cv_ruta         = Column(String(500))
    cv_texto        = Column(Text, default="")   # texto extraído del CV
    experiencia     = Column(Integer, default=0)  # años
    estudios        = Column(String(100))
    cursos          = Column(Text)
    puntaje_ml      = Column(Float, default=0.0)
    ranking         = Column(Integer, default=0)
    estado          = Column(String(30), default="postulado")
    observacion     = Column(Text, default="")
    creado_en       = Column(DateTime, default=datetime.utcnow)

    convocatoria = relationship("Convocatoria", back_populates="postulaciones")
    usuario      = relationship("Usuario", back_populates="postulaciones")


class Notificacion(Base):
    __tablename__ = "notificaciones"
    id          = Column(Integer, primary_key=True)
    usuario_id  = Column(Integer, ForeignKey("usuarios.id"))
    titulo      = Column(String(200))
    mensaje     = Column(Text)
    tipo        = Column(String(30), default="info")  # info, success, warning, error
    leida       = Column(Boolean, default=False)
    creado_en   = Column(DateTime, default=datetime.utcnow)

    usuario = relationship("Usuario", back_populates="notificaciones")


class Noticia(Base):
    __tablename__ = "noticias"
    id          = Column(Integer, primary_key=True)
    titulo      = Column(String(200))
    resumen     = Column(Text)
    contenido   = Column(Text)
    imagen_url  = Column(String(500), default="")
    activo      = Column(Boolean, default=True)
    creado_en   = Column(DateTime, default=datetime.utcnow)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
