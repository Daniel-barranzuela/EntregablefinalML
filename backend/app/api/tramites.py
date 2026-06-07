import os, random, string
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy.orm import Session
from app.db.models import get_db, Tramite, TipoTramite, Documento, HistorialTramite, Usuario
from app.schemas.schemas import TramiteCreate, TramiteOut, TramiteUpdate, TipoTramiteOut
from app.api.deps import get_current_user, require_admin
from app.ml.engine import predecir_prioridad, detectar_errores
from app.services.notificaciones import crear_notificacion
from app.core.config import settings

router = APIRouter(prefix="/tramites", tags=["Trámites"])

ESTADOS_VALIDOS = ["registrado","evaluacion","observado","aprobado","rechazado","finalizado"]

def _codigo(db):
    yr = datetime.now().year
    while True:
        c = f"T-{yr}-{''.join(random.choices(string.digits,k=4))}"
        if not db.query(Tramite).filter(Tramite.codigo==c).first(): return c


# ── Tipos de trámite (público) ────────────────────────────────────
@router.get("/tipos", response_model=List[TipoTramiteOut])
def listar_tipos(db: Session = Depends(get_db)):
    return db.query(TipoTramite).filter(TipoTramite.activo==True).all()

@router.get("/tipos/{tipo_id}", response_model=TipoTramiteOut)
def detalle_tipo(tipo_id: int, db: Session = Depends(get_db)):
    t = db.query(TipoTramite).filter(TipoTramite.id==tipo_id).first()
    if not t: raise HTTPException(404,"Tipo no encontrado")
    return t


# ── Estadísticas (admin) ──────────────────────────────────────────
@router.get("/estadisticas")
def estadisticas(db: Session = Depends(get_db), _=Depends(require_admin)):
    from app.ml.engine import get_metricas
    total = db.query(Tramite).count()
    m = get_metricas()
    return {
        "total": total,
        "por_estado": {
            e: db.query(Tramite).filter(Tramite.estado==e).count()
            for e in ESTADOS_VALIDOS
        },
        "por_prioridad": {
            p: db.query(Tramite).filter(Tramite.prioridad_ml==p).count()
            for p in ["alta","media","baja"]
        },
        "modelos": m.get("modelos",{}),
        "features": m.get("features",[]),
    }


# ── CRUD Trámites ─────────────────────────────────────────────────
@router.get("", response_model=List[TramiteOut])
def listar(estado: Optional[str]=None, prioridad: Optional[str]=None,
           skip: int=0, limit: int=50,
           db: Session=Depends(get_db), current=Depends(get_current_user)):
    q = db.query(Tramite)
    if current.rol == "cliente":
        q = q.filter(Tramite.usuario_id==current.id)
    if estado:    q = q.filter(Tramite.estado==estado)
    if prioridad: q = q.filter(Tramite.prioridad_ml==prioridad)
    return q.order_by(Tramite.creado_en.desc()).offset(skip).limit(limit).all()


@router.post("", response_model=TramiteOut, status_code=201)
def crear(data: TramiteCreate, db: Session=Depends(get_db),
          current=Depends(get_current_user)):
    tipo = db.query(TipoTramite).filter(TipoTramite.id==data.tipo_id).first()
    if not tipo: raise HTTPException(400,"Tipo de trámite no existe")

    # ML — Detección de errores
    err = detectar_errores(tipo.nombre, 0, data.descripcion,
                            data.monto, data.docs_completos)

    # ML — Priorización (3 modelos)
    ml = predecir_prioridad(tipo.nombre, tipo.area or "Secretaría General",
                             0, 0, data.monto, data.urgencia, int(data.reincidente))

    t = Tramite(
        codigo=_codigo(db), usuario_id=current.id, tipo_id=data.tipo_id,
        asunto=data.asunto, descripcion=data.descripcion,
        estado="registrado",
        prioridad_ml=ml["prioridad"],
        score_dt=ml["dt"]["score"], score_rf=ml["rf"]["score"], score_lr=ml["lr"]["score"],
        n_documentos=0,
        tiene_errores=err["tiene_errores"],
        errores_ml=str(err["errores"] + err["advertencias"]),
    )
    db.add(t); db.flush()

    h = HistorialTramite(tramite_id=t.id, usuario_id=current.id,
        accion="Creación", estado_ant="", estado_new="registrado",
        detalle=f"Trámite creado. Prioridad ML: {ml['prioridad'].upper()}")
    db.add(h)

    crear_notificacion(db, current.id, "Trámite registrado",
        f"Tu trámite {t.codigo} fue registrado con prioridad {ml['prioridad'].upper()}.",
        "success")
    db.commit(); db.refresh(t)
    return t


@router.get("/{tramite_id}", response_model=TramiteOut)
def detalle(tramite_id: int, db: Session=Depends(get_db),
            current=Depends(get_current_user)):
    t = db.query(Tramite).filter(Tramite.id==tramite_id).first()
    if not t: raise HTTPException(404,"Trámite no encontrado")
    if current.rol == "cliente" and t.usuario_id != current.id:
        raise HTTPException(403,"Sin acceso")
    return t


@router.patch("/{tramite_id}", response_model=TramiteOut)
def actualizar(tramite_id: int, data: TramiteUpdate, db: Session=Depends(get_db),
               current=Depends(require_admin)):
    t = db.query(Tramite).filter(Tramite.id==tramite_id).first()
    if not t: raise HTTPException(404,"Trámite no encontrado")

    if data.estado and data.estado not in ESTADOS_VALIDOS:
        raise HTTPException(400,f"Estado inválido. Opciones: {ESTADOS_VALIDOS}")

    estado_ant = t.estado
    if data.estado:     t.estado = data.estado
    if data.observacion is not None: t.observacion = data.observacion
    if data.prioridad_ml: t.prioridad_ml = data.prioridad_ml
    t.actualizado_en = datetime.utcnow()

    h = HistorialTramite(tramite_id=t.id, usuario_id=current.id,
        accion=f"Actualización por admin",
        estado_ant=estado_ant, estado_new=t.estado,
        detalle=data.observacion or f"Estado cambiado a {t.estado}")
    db.add(h)

    msgs = {"aprobado":("Trámite aprobado","Tu trámite fue aprobado.","success"),
            "rechazado":("Trámite rechazado","Tu trámite fue rechazado.","error"),
            "observado":("Trámite observado",f"Tu trámite tiene observaciones: {data.observacion}","warning"),
            "finalizado":("Trámite finalizado","Tu trámite fue finalizado.","success")}
    if data.estado in msgs:
        tit, msg, tipo = msgs[data.estado]
        crear_notificacion(db, t.usuario_id, tit, msg, tipo)

    db.commit(); db.refresh(t)
    return t


# ── Upload documentos ─────────────────────────────────────────────
@router.post("/{tramite_id}/documentos")
async def subir_documento(tramite_id: int, archivo: UploadFile = File(...),
                           db: Session=Depends(get_db), current=Depends(get_current_user)):
    t = db.query(Tramite).filter(Tramite.id==tramite_id).first()
    if not t: raise HTTPException(404,"Trámite no encontrado")
    if current.rol=="cliente" and t.usuario_id!=current.id:
        raise HTTPException(403,"Sin acceso")

    tipos_ok = ["application/pdf","image/jpeg","image/png","image/jpg",
                "application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
    if archivo.content_type not in tipos_ok:
        raise HTTPException(400,"Tipo de archivo no permitido. Use PDF, JPG, PNG o DOCX.")

    upload_dir = settings.UPLOAD_DIR / "documentos" / str(tramite_id)
    upload_dir.mkdir(parents=True, exist_ok=True)
    ruta = upload_dir / archivo.filename
    content = await archivo.read()
    with open(ruta,"wb") as f: f.write(content)

    doc = Documento(tramite_id=tramite_id, nombre=archivo.filename,
                    ruta=str(ruta), tipo_mime=archivo.content_type, tamano=len(content))
    db.add(doc)
    t.n_documentos += 1

    # Re-evaluar errores ML con nuevo conteo de docs
    tipo = db.query(TipoTramite).filter(TipoTramite.id==t.tipo_id).first()
    err = detectar_errores(tipo.nombre if tipo else "", t.n_documentos,
                            t.descripcion or "", 0, True)
    t.tiene_errores = err["tiene_errores"]
    t.errores_ml = str(err["errores"])

    db.commit()
    return {"ok": True, "nombre": archivo.filename, "n_documentos": t.n_documentos}


# ── Predecir (sin guardar) ────────────────────────────────────────
@router.post("/predecir")
def predecir(data: dict, _=Depends(get_current_user)):
    from app.schemas.schemas import PrediccionRequest
    return predecir_prioridad(
        tipo=data.get("tipo",""), area=data.get("area","Secretaría General"),
        n_docs=data.get("n_documentos",1), dias=data.get("dias_espera",0),
        monto=data.get("monto",0), urgencia=data.get("urgencia",3),
        reincidente=int(data.get("reincidente",False))
    )
