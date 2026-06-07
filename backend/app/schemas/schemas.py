from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Any
from datetime import datetime


# ── Auth ──────────────────────────────────────────────────────────
class RegisterSchema(BaseModel):
    nombres: str
    apellidos: str
    dni: str = Field(min_length=8, max_length=8)
    correo: str
    telefono: Optional[str] = ""
    direccion: Optional[str] = ""
    password: str = Field(min_length=6)

class LoginSchema(BaseModel):
    correo: str
    password: str

class TokenSchema(BaseModel):
    access_token: str
    token_type: str = "bearer"
    rol: str
    nombres: str
    id: int

class UsuarioOut(BaseModel):
    id: int
    nombres: str
    apellidos: str
    dni: str
    correo: str
    telefono: Optional[str]
    direccion: Optional[str]
    rol: str
    activo: bool
    creado_en: datetime
    class Config: from_attributes = True

class UsuarioUpdate(BaseModel):
    nombres: Optional[str] = None
    apellidos: Optional[str] = None
    telefono: Optional[str] = None
    direccion: Optional[str] = None
    password: Optional[str] = None

class AdminUsuarioUpdate(BaseModel):
    nombres: Optional[str] = None
    apellidos: Optional[str] = None
    dni: Optional[str] = None
    correo: Optional[str] = None
    telefono: Optional[str] = None
    direccion: Optional[str] = None
    password: Optional[str] = None
    rol: Optional[str] = None
    activo: Optional[bool] = None


# ── Trámites ──────────────────────────────────────────────────────
class TipoTramiteOut(BaseModel):
    id: int
    nombre: str
    descripcion: Optional[str]
    requisitos: Optional[str]
    documentos_req: Optional[str]
    tiempo_dias: int
    area: Optional[str]
    costo: float
    class Config: from_attributes = True

class TramiteCreate(BaseModel):
    tipo_id: int
    asunto: str = Field(min_length=5)
    descripcion: str = Field(min_length=10)
    urgencia: int = Field(ge=1, le=5, default=3)
    monto: float = Field(ge=0, default=0)
    reincidente: bool = False
    docs_completos: bool = True

class TramiteUpdate(BaseModel):
    estado: Optional[str] = None
    observacion: Optional[str] = None
    prioridad_ml: Optional[str] = None

class DocumentoOut(BaseModel):
    id: int
    nombre: str
    tipo_mime: Optional[str]
    tamano: Optional[int]
    subido_en: datetime
    class Config: from_attributes = True

class HistorialOut(BaseModel):
    id: int
    accion: str
    estado_ant: Optional[str]
    estado_new: Optional[str]
    detalle: Optional[str]
    fecha: datetime
    class Config: from_attributes = True

class TramiteOut(BaseModel):
    id: int
    codigo: str
    tipo_id: int
    asunto: str
    descripcion: Optional[str]
    estado: str
    prioridad_ml: str
    score_dt: float
    score_rf: float
    score_lr: float
    n_documentos: int
    tiene_errores: bool
    errores_ml: Optional[str]
    observacion: Optional[str]
    creado_en: datetime
    actualizado_en: datetime
    tipo: Optional[TipoTramiteOut] = None
    documentos: List[DocumentoOut] = []
    historial: List[HistorialOut] = []
    class Config: from_attributes = True


# ── Convocatorias ─────────────────────────────────────────────────
class ConvocatoriaCreate(BaseModel):
    titulo: str
    tipo: str
    cargo: str
    area: str
    descripcion: str
    requisitos: str
    palabras_clave: str
    remuneracion: float = 0
    vacantes: int = 1
    fecha_inicio: datetime
    fecha_cierre: datetime

class ConvocatoriaOut(BaseModel):
    id: int
    titulo: str
    tipo: str
    cargo: str
    area: str
    descripcion: str
    requisitos: str
    palabras_clave: str
    remuneracion: float
    vacantes: int
    fecha_inicio: datetime
    fecha_cierre: datetime
    estado: str
    creado_en: datetime
    class Config: from_attributes = True


# ── Postulaciones ─────────────────────────────────────────────────
class PostulacionCreate(BaseModel):
    convocatoria_id: int
    experiencia: int = 0
    estudios: str = ""
    cursos: str = ""

class PostulacionUpdate(BaseModel):
    estado: Optional[str] = None
    observacion: Optional[str] = None

class PostulacionOut(BaseModel):
    id: int
    convocatoria_id: int
    usuario_id: int
    experiencia: int
    estudios: Optional[str]
    cursos: Optional[str]
    puntaje_ml: float
    ranking: int
    estado: str
    observacion: Optional[str] = ""
    creado_en: datetime
    usuario: Optional[UsuarioOut] = None
    class Config: from_attributes = True

class MisPostulacionOut(BaseModel):
    id: int
    convocatoria_id: int
    titulo_puesto: str
    area: str
    tipo: str
    remuneracion: float
    puntaje_ml: float
    ranking: int
    estado: str
    observacion: Optional[str] = ""
    fecha_postulacion: datetime
    class Config: from_attributes = True


# ── Notificaciones ────────────────────────────────────────────────
class NotificacionOut(BaseModel):
    id: int
    titulo: str
    mensaje: str
    tipo: str
    leida: bool
    creado_en: datetime
    class Config: from_attributes = True


# ── Noticias ──────────────────────────────────────────────────────
class NoticiaOut(BaseModel):
    id: int
    titulo: str
    resumen: Optional[str]
    contenido: Optional[str]
    creado_en: datetime
    class Config: from_attributes = True


# ── Dashboard / Estadísticas ──────────────────────────────────────
class StatsAdmin(BaseModel):
    total_tramites: int
    pendientes: int
    urgentes: int
    aprobados: int
    observados: int
    total_usuarios: int
    convocatorias_activas: int
    precision_rf: float
    precision_dt: float
    precision_lr: float

class PrediccionRequest(BaseModel):
    tipo: str
    area: str
    n_documentos: int = 1
    dias_espera: int = 0
    monto: float = 0
    urgencia: int = 3
    reincidente: bool = False
