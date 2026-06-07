import os
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.db.models import get_db, Convocatoria, Postulacion, Usuario
from app.schemas.schemas import (
    ConvocatoriaCreate, ConvocatoriaOut, PostulacionOut,
    PostulacionUpdate, MisPostulacionOut
)
from app.api.deps import get_current_user, require_admin
from app.ml.engine import puntuar_cv
from app.services.notificaciones import crear_notificacion
from app.core.config import settings
import pdfplumber
import io

router = APIRouter(prefix="/convocatorias", tags=["Convocatorias"])
cliente_router = APIRouter(prefix="/cliente", tags=["Cliente"])


# ── Público ───────────────────────────────────────────────────────
@router.get("", response_model=List[ConvocatoriaOut])
def listar(estado: Optional[str]=None, db: Session=Depends(get_db)):
    q = db.query(Convocatoria)
    if estado: q = q.filter(Convocatoria.estado==estado)
    else:      q = q.filter(Convocatoria.estado=="activa")
    return q.order_by(Convocatoria.creado_en.desc()).all()

@router.get("/{conv_id}", response_model=ConvocatoriaOut)
def detalle(conv_id: int, db: Session=Depends(get_db)):
    c = db.query(Convocatoria).filter(Convocatoria.id==conv_id).first()
    if not c: raise HTTPException(404,"Convocatoria no encontrada")
    return c


# ── Admin ─────────────────────────────────────────────────────────
@router.post("", response_model=ConvocatoriaOut, status_code=201)
def crear(data: ConvocatoriaCreate, db: Session=Depends(get_db), _=Depends(require_admin)):
    c = Convocatoria(**data.model_dump())
    db.add(c); db.commit(); db.refresh(c)
    return c

@router.patch("/{conv_id}", response_model=ConvocatoriaOut)
def actualizar(conv_id: int, data: dict, db: Session=Depends(get_db), _=Depends(require_admin)):
    c = db.query(Convocatoria).filter(Convocatoria.id==conv_id).first()
    if not c: raise HTTPException(404,"Convocatoria no encontrada")
    for k, v in data.items():
        if hasattr(c, k): setattr(c, k, v)
    db.commit(); db.refresh(c)
    return c

@router.delete("/{conv_id}")
def eliminar(conv_id: int, db: Session=Depends(get_db), _=Depends(require_admin)):
    c = db.query(Convocatoria).filter(Convocatoria.id==conv_id).first()
    if not c: raise HTTPException(404)
    c.estado = "cancelada"
    db.commit()
    return {"ok": True}


# ── Postulaciones ─────────────────────────────────────────────────
@router.post("/{conv_id}/postular", status_code=201)
async def postular(
    conv_id: int, 
    cv: UploadFile = File(...),
    experiencia: int = Form(0),  # Cambiado a Form para procesar peticiones multipart de React con éxito
    estudios: str = Form(""),
    cursos: str = Form(""),
    db: Session = Depends(get_db), 
    current = Depends(get_current_user)
):
    conv = db.query(Convocatoria).filter(Convocatoria.id==conv_id).first()
    if not conv: raise HTTPException(404,"Convocatoria no encontrada")
    if conv.estado != "activa": raise HTTPException(400,"La convocatoria no está activa")
    if datetime.utcnow() > conv.fecha_cierre:
        raise HTTPException(400,"La convocatoria está cerrada")

    ya = db.query(Postulacion).filter(
        Postulacion.convocatoria_id==conv_id,
        Postulacion.usuario_id==current.id).first()
    if ya: raise HTTPException(400,"Ya postulaste a esta convocatoria")

    if cv.content_type != "application/pdf":
        raise HTTPException(400,"El CV debe ser un archivo PDF")

    # Guardar CV físicamente en el servidor municipal
    upload_dir = settings.UPLOAD_DIR / "cvs" / str(conv_id)
    upload_dir.mkdir(parents=True, exist_ok=True)
    ruta = upload_dir / f"{current.dni}_{cv.filename}"
    content = await cv.read()
    with open(ruta,"wb") as f: f.write(content)

    # Extraer texto real del archivo PDF usando pdfplumber en lugar de simulación
    cv_texto = _extraer_texto_cv(content, estudios, cursos, experiencia)

    # ML — TF-IDF scoring enlazado con la analítica completa de engine.py
    resultado_ml = puntuar_cv(
        cv_texto=cv_texto, 
        requisitos=conv.requisitos or "", 
        palabras_clave=conv.palabras_clave or "",
        experiencia_num=experiencia,
        estudios_input=estudios,
        cursos_input=cursos
    )

    post = Postulacion(
        convocatoria_id=conv_id, usuario_id=current.id,
        cv_ruta=str(ruta), cv_texto=cv_texto,
        experiencia=experiencia, estudios=estudios, cursos=cursos,
        puntaje_ml=resultado_ml["puntaje"],
        estado="postulado",
    )
    db.add(post); db.flush()

    # Recalcular puestos del ranking CAS
    _recalcular_ranking(db, conv_id)

    crear_notificacion(db, current.id, "Postulación registrada",
        f"Tu postulación a '{conv.titulo}' fue registrada. Puntaje ML: {resultado_ml['puntaje']:.1f}/100",
        "success")
    db.commit()
    
    return {
        "ok": True, 
        "puntaje_ml": resultado_ml["puntaje"],
        "detalle": resultado_ml["detalle"],
        "similitud": resultado_ml["similitud"],
        "kw_encontradas": resultado_ml["kw_encontradas"],
    }


@router.get("/{conv_id}/postulaciones", response_model=List[PostulacionOut])
def ranking_postulaciones(conv_id: int, db: Session=Depends(get_db), _=Depends(require_admin)):
    return (db.query(Postulacion)
            .filter(Postulacion.convocatoria_id==conv_id)
            .order_by(Postulacion.puntaje_ml.desc()).all())


@router.get("/{conv_id}/ranking")
def ranking_publico(conv_id: int, db: Session=Depends(get_db), _=Depends(require_admin)):
    posts = (db.query(Postulacion, Usuario)
             .join(Usuario, Postulacion.usuario_id==Usuario.id)
             .filter(Postulacion.convocatoria_id==conv_id)
             .order_by(Postulacion.puntaje_ml.desc()).all())
    return [
        {"ranking": i+1,
         "postulacion_id": p.id,
         "nombre": f"{u.nombres} {u.apellidos}",
         "dni": u.dni,
         "puntaje": round(p.puntaje_ml,2),
         "experiencia": p.experiencia,
         "estudios": p.estudios,
         "estado": p.estado,
         "observacion": p.observacion or ""}
        for i, (p, u) in enumerate(posts)
    ]


def _recalcular_ranking(db, conv_id):
    posts = (db.query(Postulacion)
             .filter(Postulacion.convocatoria_id==conv_id)
             .order_by(Postulacion.puntaje_ml.desc()).all())
    for i, p in enumerate(posts):
        p.ranking = i + 1


def _extraer_texto_cv(content: bytes, estudios: str, cursos: str, experiencia: int) -> str:
    """
    Extrae el texto lingüístico real del archivo PDF subido utilizando la librería pdfplumber.
    Mantiene un mecanismo de contingencia estructurado basado en texto si el PDF viene escaneado como imagen.
    """
    partes = []
    
    # 1. Intentar extracción real de texto desde los metadatos y capas del PDF
    try:
        with pdfplumber.open(io.BytesIO(content)) as pdf:
            texto_completo = ""
            for pagina in pdf.pages:
                texto_pag = pagina.extract_text()
                if texto_pag:
                    texto_completo += texto_pag + " "
            
            if texto_completo.strip():
                partes.append(texto_completo)
    except Exception as e:
        print(f"Advertencia en extracción PDF: {e}")

    # 2. Inyección semántica de soporte basada en el formulario para potenciar la vectorización TF-IDF
    if estudios: partes.append(f"estudios titulacion {estudios}")
    if cursos:   partes.append(f"cursos certificaciones {cursos}")
    if experiencia > 0: partes.append(f"experiencia laboral laboral {experiencia} años")
    
    return " ".join(partes)


# ── Admin: Gestionar postulación (estado + observación) ──────────────────────
ESTADOS_POSTULACION = ["postulado", "en_revision", "aprobado", "rechazado"]

@router.patch("/{conv_id}/postulaciones/{post_id}", response_model=PostulacionOut)
def gestionar_postulacion(
    conv_id: int,
    post_id: int,
    data: PostulacionUpdate,
    db: Session = Depends(get_db),
    current = Depends(require_admin)
):
    post = db.query(Postulacion).filter(
        Postulacion.id == post_id,
        Postulacion.convocatoria_id == conv_id
    ).first()
    if not post:
        raise HTTPException(404, "Postulación no encontrada")

    if data.estado and data.estado not in ESTADOS_POSTULACION:
        raise HTTPException(400, f"Estado inválido. Opciones: {ESTADOS_POSTULACION}")

    estado_ant = post.estado
    if data.estado:
        post.estado = data.estado
    if data.observacion is not None:
        post.observacion = data.observacion

    # Notificación al ciudadano según el nuevo estado
    msgs = {
        "en_revision": ("Postulación en revisión",
                        "Tu postulación está siendo revisada por el equipo de Recursos Humanos.",
                        "info"),
        "aprobado":    ("\U0001f389 Postulación Aprobada",
                        "\u00a1Felicitaciones! Tu postulación ha sido aprobada.",
                        "success"),
        "rechazado":   ("Postulación Rechazada",
                        f"Tu postulación fue rechazada. Motivo: {data.observacion or 'Sin especificar'}",
                        "error"),
    }
    if data.estado and data.estado in msgs:
        tit, msg, tipo = msgs[data.estado]
        crear_notificacion(db, post.usuario_id, tit, msg, tipo)

    db.commit()
    db.refresh(post)
    return post


# ── Admin: Ver/descargar CV del postulante ─────────────────────────────────
@router.get("/{conv_id}/postulaciones/{post_id}/cv")
def descargar_cv(
    conv_id: int,
    post_id: int,
    db: Session = Depends(get_db),
    _ = Depends(require_admin)
):
    post = db.query(Postulacion).filter(
        Postulacion.id == post_id,
        Postulacion.convocatoria_id == conv_id
    ).first()
    if not post:
        raise HTTPException(404, "Postulación no encontrada")
    if not post.cv_ruta or not os.path.exists(post.cv_ruta):
        raise HTTPException(404, "Archivo CV no encontrado en el servidor")

    usuario = db.query(Usuario).filter(Usuario.id == post.usuario_id).first()
    nombre_archivo = f"CV_{usuario.apellidos}_{usuario.nombres}.pdf" if usuario else "CV.pdf"
    return FileResponse(
        path=post.cv_ruta,
        media_type="application/pdf",
        filename=nombre_archivo,
        headers={"Content-Disposition": f"inline; filename={nombre_archivo}"}
    )


# ── Cliente: Mis postulaciones ───────────────────────────────────────────────
@cliente_router.get("/postulaciones", response_model=List[MisPostulacionOut])
def mis_postulaciones(
    db: Session = Depends(get_db),
    current = Depends(get_current_user)
):
    postulaciones = (
        db.query(Postulacion)
        .filter(Postulacion.usuario_id == current.id)
        .order_by(Postulacion.creado_en.desc())
        .all()
    )
    resultado = []
    for p in postulaciones:
        conv = db.query(Convocatoria).filter(Convocatoria.id == p.convocatoria_id).first()
        resultado.append(MisPostulacionOut(
            id=p.id,
            convocatoria_id=p.convocatoria_id,
            titulo_puesto=conv.titulo if conv else "Sin título",
            area=conv.area if conv else "",
            tipo=conv.tipo if conv else "",
            remuneracion=conv.remuneracion if conv else 0.0,
            puntaje_ml=p.puntaje_ml,
            ranking=p.ranking,
            estado=p.estado,
            observacion=p.observacion or "",
            fecha_postulacion=p.creado_en,
        ))
    return resultado


# ── Cliente: Cancelar/eliminar postulación ───────────────────────────────────
@cliente_router.delete("/postulaciones/{post_id}")
def cancelar_postulacion(
    post_id: int,
    db: Session = Depends(get_db),
    current = Depends(get_current_user)
):
    post = db.query(Postulacion).filter(
        Postulacion.id == post_id,
        Postulacion.usuario_id == current.id
    ).first()
    if not post:
        raise HTTPException(404, "Postulación no encontrada")
    if post.estado != "postulado":
        raise HTTPException(
            400,
            "Solo puedes cancelar postulaciones en estado 'postulado'. "
            "Una vez en revisión, contacta con la municipalidad."
        )
    # Recalcular rankings tras eliminar
    conv_id = post.convocatoria_id
    db.delete(post)
    db.flush()
    _recalcular_ranking(db, conv_id)
    db.commit()
    return {"ok": True, "mensaje": "Postulación cancelada correctamente"}