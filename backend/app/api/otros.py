from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from datetime import datetime

from app.db.models import get_db, Usuario, Tramite, Convocatoria, Postulacion, Notificacion, Noticia
from app.schemas.schemas import UsuarioOut, AdminUsuarioUpdate, NotificacionOut, NoticiaOut
from app.api.deps import get_current_user, require_admin
from app.core.security import hash_password

# ── Admin: usuarios ───────────────────────────────────────────────
admin_router = APIRouter(prefix="/admin", tags=["Admin"])

@admin_router.get("/usuarios", response_model=List[UsuarioOut])
def listar_usuarios(db: Session=Depends(get_db), _=Depends(require_admin)):
    return db.query(Usuario).order_by(Usuario.creado_en.desc()).all()

@admin_router.post("/usuarios", response_model=UsuarioOut, status_code=201)
def crear_admin(data: dict, db: Session=Depends(get_db), _=Depends(require_admin)):
    if db.query(Usuario).filter(Usuario.correo==data["correo"]).first():
        raise HTTPException(400,"Correo ya registrado")
    u = Usuario(
        nombres=data["nombres"], apellidos=data["apellidos"],
        dni=data["dni"], correo=data["correo"],
        telefono=data.get("telefono",""), direccion=data.get("direccion",""),
        password=hash_password(data["password"]), rol="admin",
    )
    db.add(u); db.commit(); db.refresh(u)
    return u

@admin_router.patch("/usuarios/{uid}/toggle")
def toggle_usuario(uid: int, db: Session=Depends(get_db), _=Depends(require_admin)):
    u = db.query(Usuario).filter(Usuario.id==uid).first()
    if not u: raise HTTPException(404)
    u.activo = not u.activo
    db.commit()
    return {"activo": u.activo}

@admin_router.patch("/usuarios/{uid}", response_model=UsuarioOut)
def actualizar_usuario(uid: int, data: AdminUsuarioUpdate, db: Session=Depends(get_db), _=Depends(require_admin)):
    u = db.query(Usuario).filter(Usuario.id==uid).first()
    if not u: raise HTTPException(404)
    if data.nombres is not None:   u.nombres   = data.nombres
    if data.apellidos is not None: u.apellidos = data.apellidos
    if data.dni is not None:       u.dni       = data.dni
    if data.correo is not None:
        if db.query(Usuario).filter(Usuario.correo==data.correo, Usuario.id!=uid).first():
            raise HTTPException(400, "Correo ya registrado")
        u.correo = data.correo
    if data.telefono is not None:  u.telefono  = data.telefono
    if data.direccion is not None: u.direccion = data.direccion
    if data.password is not None:  u.password  = hash_password(data.password)
    if data.rol is not None:       u.rol       = data.rol
    if data.activo is not None:    u.activo    = data.activo
    db.commit(); db.refresh(u)
    return u

@admin_router.get("/dashboard")
def dashboard_admin(db: Session=Depends(get_db), _=Depends(require_admin)):
    from app.ml.engine import get_metricas
    m = get_metricas()
    total_t = db.query(Tramite).count()
    return {
        "total_tramites":       total_t,
        "pendientes":           db.query(Tramite).filter(Tramite.estado.in_(["registrado","evaluacion"])).count(),
        "urgentes":             db.query(Tramite).filter(Tramite.prioridad_ml=="alta", Tramite.estado.in_(["registrado","evaluacion","observado"])).count(),
        "aprobados":            db.query(Tramite).filter(Tramite.estado=="aprobado").count(),
        "observados":           db.query(Tramite).filter(Tramite.estado=="observado").count(),
        "rechazados":           db.query(Tramite).filter(Tramite.estado=="rechazado").count(),
        "total_usuarios":       db.query(Usuario).filter(Usuario.rol=="cliente").count(),
        "convocatorias_activas":db.query(Convocatoria).filter(Convocatoria.estado=="activa").count(),
        "ml_rf_accuracy":       m.get("modelos",{}).get("rf",{}).get("accuracy",0),
        "ml_dt_accuracy":       m.get("modelos",{}).get("dt",{}).get("accuracy",0),
        "ml_lr_accuracy":       m.get("modelos",{}).get("lr",{}).get("accuracy",0),
        "ml_rf_f1":             m.get("modelos",{}).get("rf",{}).get("f1",0),
        "tramites_por_estado": {
            e: db.query(Tramite).filter(Tramite.estado==e).count()
            for e in ["registrado","evaluacion","observado","aprobado","rechazado","finalizado"]
        },
        "tramites_por_prioridad": {
            p: db.query(Tramite).filter(Tramite.prioridad_ml==p).count()
            for p in ["alta","media","baja"]
        },
    }

@admin_router.post("/reentrenar-ml")
def reentrenar(_=Depends(require_admin)):
    from app.ml.engine import generar_dataset, entrenar_modelos, _cache
    generar_dataset()
    m = entrenar_modelos()
    _cache.clear()
    return {"ok": True, "metricas": m}


# ── Notificaciones ────────────────────────────────────────────────
notif_router = APIRouter(prefix="/notificaciones", tags=["Notificaciones"])

@notif_router.get("", response_model=List[NotificacionOut])
def mis_notificaciones(db: Session=Depends(get_db), current=Depends(get_current_user)):
    return (db.query(Notificacion)
            .filter(Notificacion.usuario_id==current.id)
            .order_by(Notificacion.creado_en.desc()).limit(30).all())

@notif_router.patch("/{nid}/leer")
def marcar_leida(nid: int, db: Session=Depends(get_db), current=Depends(get_current_user)):
    n = db.query(Notificacion).filter(Notificacion.id==nid, Notificacion.usuario_id==current.id).first()
    if not n: raise HTTPException(404)
    n.leida = True; db.commit()
    return {"ok": True}

@notif_router.patch("/leer-todas")
def leer_todas(db: Session=Depends(get_db), current=Depends(get_current_user)):
    db.query(Notificacion).filter(Notificacion.usuario_id==current.id, Notificacion.leida==False).update({"leida": True})
    db.commit()
    return {"ok": True}


# ── Noticias (público) ────────────────────────────────────────────
noticias_router = APIRouter(prefix="/noticias", tags=["Noticias"])

@noticias_router.get("", response_model=List[NoticiaOut])
def listar_noticias(db: Session=Depends(get_db)):
    return db.query(Noticia).filter(Noticia.activo==True).order_by(Noticia.creado_en.desc()).all()


# ── Reportes ──────────────────────────────────────────────────────
reportes_router = APIRouter(prefix="/reportes", tags=["Reportes"])

@reportes_router.get("/tramites/pdf")
def reporte_tramites_pdf(db: Session=Depends(get_db), _=Depends(require_admin)):
    from app.services.reportes import reporte_tramites_pdf as gen_pdf
    tramites = db.query(Tramite).order_by(Tramite.creado_en.desc()).all()
    data = [{"codigo": t.codigo,
             "tipo": t.tipo.nombre if t.tipo else "",
             "ciudadano": f"{t.usuario.nombres} {t.usuario.apellidos}" if t.usuario else "",
             "estado": t.estado, "prioridad_ml": t.prioridad_ml,
             "fecha": t.creado_en.strftime("%d/%m/%Y")} for t in tramites]
    pdf = gen_pdf(data)
    return Response(content=pdf, media_type="application/pdf",
                    headers={"Content-Disposition": "attachment; filename=tramites.pdf"})

@reportes_router.get("/tramites/excel")
def reporte_tramites_excel(db: Session=Depends(get_db), _=Depends(require_admin)):
    from app.services.reportes import reporte_tramites_excel as gen_xls
    tramites = db.query(Tramite).order_by(Tramite.creado_en.desc()).all()
    data = [{"codigo": t.codigo,
             "tipo": t.tipo.nombre if t.tipo else "",
             "ciudadano": f"{t.usuario.nombres} {t.usuario.apellidos}" if t.usuario else "",
             "estado": t.estado, "prioridad_ml": t.prioridad_ml,
             "fecha": t.creado_en.strftime("%d/%m/%Y")} for t in tramites]
    xls = gen_xls(data)
    return Response(content=xls,
                    media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    headers={"Content-Disposition": "attachment; filename=tramites.xlsx"})

@reportes_router.get("/postulantes/{conv_id}/pdf")
def reporte_postulantes_pdf(conv_id: int, db: Session=Depends(get_db), _=Depends(require_admin)):
    from app.services.reportes import reporte_postulantes_pdf as gen_pdf
    conv = db.query(Convocatoria).filter(Convocatoria.id==conv_id).first()
    if not conv: raise HTTPException(404)
    posts = (db.query(Postulacion, Usuario)
             .join(Usuario, Postulacion.usuario_id==Usuario.id)
             .filter(Postulacion.convocatoria_id==conv_id)
             .order_by(Postulacion.puntaje_ml.desc()).all())
    data = [{"nombre": f"{u.nombres} {u.apellidos}", "dni": u.dni,
             "puntaje": p.puntaje_ml, "experiencia": p.experiencia,
             "estado": p.estado} for p, u in posts]
    pdf = gen_pdf(data, conv.titulo)
    return Response(content=pdf, media_type="application/pdf",
                    headers={"Content-Disposition": f"attachment; filename=ranking_{conv_id}.pdf"})


# ── Público: estadísticas generales ──────────────────────────────
publico_router = APIRouter(prefix="/publico", tags=["Público"])

@publico_router.get("/estadisticas")
def estadisticas_publicas(db: Session=Depends(get_db)):
    return {
        "tramites_atendidos": db.query(Tramite).filter(Tramite.estado.in_(["aprobado","finalizado"])).count(),
        "ciudadanos_registrados": db.query(Usuario).filter(Usuario.rol=="cliente").count(),
        "convocatorias_activas": db.query(Convocatoria).filter(Convocatoria.estado=="activa").count(),
        "tramites_totales": db.query(Tramite).count(),
    }
