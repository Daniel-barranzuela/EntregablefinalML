"""Datos iniciales para la base de datos"""
import json
from datetime import datetime, timedelta
from app.core.security import hash_password

def seed(db, Base, engine):
    from app.db.models import (
        Usuario, TipoTramite, Tramite, Convocatoria,
        Noticia, Notificacion, HistorialTramite, Documento
    )
    Base.metadata.create_all(bind=engine)

    if db.query(Usuario).count() > 0:
        return

    # ── Usuarios ──────────────────────────────────────────────
    admin = Usuario(
        nombres="Admin", apellidos="Sistema",
        dni="00000001", correo="admin@municipalidadyau.gob.pe",
        telefono="01-234-5678", direccion="Plaza de Armas s/n, Yau",
        password=hash_password("Admin123!"), rol="admin", activo=True,
    )
    admin2 = Usuario(
        nombres="Rosa", apellidos="Condori Lima",
        dni="00000002", correo="rcondori@municipalidadyau.gob.pe",
        telefono="987654321", direccion="Jr. Lima 123, Yau",
        password=hash_password("Admin123!"), rol="admin", activo=True,
    )
    c1 = Usuario(
        nombres="Carlos", apellidos="Quispe Mamani",
        dni="45123890", correo="c.quispe@gmail.com",
        telefono="987001122", direccion="Jr. Huancayo 456, Yau",
        password=hash_password("Cliente123!"), rol="cliente", activo=True,
    )
    c2 = Usuario(
        nombres="María", apellidos="Torres Vega",
        dni="47890234", correo="m.torres@gmail.com",
        telefono="987003344", direccion="Av. Principal 789, Yau",
        password=hash_password("Cliente123!"), rol="cliente", activo=True,
    )
    c3 = Usuario(
        nombres="Luis", apellidos="Huanca Flores",
        dni="43210567", correo="l.huanca@gmail.com",
        telefono="987005566", direccion="Calle Los Pinos 321, Yau",
        password=hash_password("Cliente123!"), rol="cliente", activo=True,
    )
    c4 = Usuario(
        nombres="Ana", apellidos="Paredes Cruz",
        dni="41567890", correo="a.paredes@gmail.com",
        telefono="987007788", direccion="Jr. Libertad 654, Yau",
        password=hash_password("Cliente123!"), rol="cliente", activo=True,
    )
    for u in [admin, admin2, c1, c2, c3, c4]:
        db.add(u)
    db.flush()

    # ── Tipos de Trámite ──────────────────────────────────────
    tipos = [
        TipoTramite(nombre="Licencia de Funcionamiento",
            descripcion="Autorización para operar un establecimiento comercial en el territorio municipal.",
            requisitos=json.dumps(["DNI vigente","Contrato de arrendamiento","Memoria descriptiva","Plano de distribución"]),
            documentos_req=json.dumps(["DNI","RUC","Contrato","Plano","Solicitud"]),
            tiempo_dias=15, area="Gerencia de Desarrollo Económico", costo=150.0),
        TipoTramite(nombre="Certificado de Posesión",
            descripcion="Constancia que acredita la posesión de un inmueble en el distrito.",
            requisitos=json.dumps(["DNI vigente","Declaración jurada","Recibo de servicios"]),
            documentos_req=json.dumps(["DNI","Declaración jurada","Recibo servicios"]),
            tiempo_dias=7, area="Gerencia de Catastro", costo=30.0),
        TipoTramite(nombre="Permiso de Construcción",
            descripcion="Autorización para ejecutar obras de construcción, ampliación o remodelación.",
            requisitos=json.dumps(["DNI vigente","Planos firmados por ingeniero","Memoria descriptiva","Presupuesto de obra"]),
            documentos_req=json.dumps(["DNI","Planos","Memoria","Presupuesto","Pago de tasas"]),
            tiempo_dias=30, area="Gerencia de Obras", costo=500.0),
        TipoTramite(nombre="Reclamo Ciudadano",
            descripcion="Presentación formal de quejas o reclamos ante la municipalidad.",
            requisitos=json.dumps(["DNI vigente","Descripción del reclamo","Evidencias si las hubiera"]),
            documentos_req=json.dumps(["DNI","Escrito de reclamo"]),
            tiempo_dias=5, area="Secretaría General", costo=0.0),
        TipoTramite(nombre="Solicitud Administrativa",
            descripcion="Solicitudes generales dirigidas a la administración municipal.",
            requisitos=json.dumps(["DNI vigente","Escrito de solicitud"]),
            documentos_req=json.dumps(["DNI","Solicitud firmada"]),
            tiempo_dias=10, area="Secretaría General", costo=0.0),
        TipoTramite(nombre="Constancia de Residencia",
            descripcion="Documento que certifica el lugar de residencia del ciudadano.",
            requisitos=json.dumps(["DNI vigente","Recibo de agua o luz"]),
            documentos_req=json.dumps(["DNI","Recibo de servicios"]),
            tiempo_dias=3, area="Gerencia de Registro Civil", costo=10.0),
        TipoTramite(nombre="Partida de Nacimiento",
            descripcion="Copia certificada del acta de nacimiento registrada en la municipalidad.",
            requisitos=json.dumps(["DNI del solicitante","Datos del nacido"]),
            documentos_req=json.dumps(["DNI"]),
            tiempo_dias=2, area="Gerencia de Registro Civil", costo=5.0),
        TipoTramite(nombre="Autorización de Eventos",
            descripcion="Permiso para realizar eventos públicos o privados en espacios municipales.",
            requisitos=json.dumps(["DNI vigente","Plan del evento","Carta de compromiso"]),
            documentos_req=json.dumps(["DNI","Plan evento","Carta compromiso","Pago"]),
            tiempo_dias=10, area="Gerencia de Seguridad Ciudadana", costo=200.0),
    ]
    for t in tipos:
        db.add(t)
    db.flush()

    # ── Trámites de ejemplo ───────────────────────────────────
    tramites_data = [
        dict(codigo="T-2024-0001", usuario_id=c1.id, tipo_id=tipos[0].id,
             asunto="Solicito licencia para bodega", estado="evaluacion",
             prioridad_ml="alta", score_rf=0.91, score_dt=0.88, score_lr=0.85,
             n_documentos=4, descripcion="Apertura de bodega en Av. Principal 123"),
        dict(codigo="T-2024-0002", usuario_id=c2.id, tipo_id=tipos[1].id,
             asunto="Certificado de posesión predio rural", estado="aprobado",
             prioridad_ml="media", score_rf=0.62, score_dt=0.59, score_lr=0.61,
             n_documentos=2, descripcion="Predio de 500m2 en zona sur"),
        dict(codigo="T-2024-0003", usuario_id=c3.id, tipo_id=tipos[2].id,
             asunto="Ampliación segundo piso vivienda", estado="observado",
             prioridad_ml="alta", score_rf=0.87, score_dt=0.83, score_lr=0.79,
             n_documentos=5, descripcion="Ampliación de 80m2"),
        dict(codigo="T-2024-0004", usuario_id=c4.id, tipo_id=tipos[5].id,
             asunto="Constancia de residencia para SUNAT", estado="finalizado",
             prioridad_ml="baja", score_rf=0.22, score_dt=0.25, score_lr=0.28,
             n_documentos=1, descripcion="Necesito constancia para trámite bancario"),
        dict(codigo="T-2024-0005", usuario_id=c1.id, tipo_id=tipos[3].id,
             asunto="Reclamo por servicio de limpieza", estado="registrado",
             prioridad_ml="media", score_rf=0.55, score_dt=0.51, score_lr=0.53,
             n_documentos=1, descripcion="Falta de recojo de basura por 2 semanas"),
    ]
    tramites_objs = []
    for td in tramites_data:
        t = Tramite(**td)
        db.add(t)
        tramites_objs.append(t)
    db.flush()

    # Historial
    for tr in tramites_objs:
        h = HistorialTramite(
            tramite_id=tr.id, usuario_id=admin.id,
            accion="Registro inicial", estado_ant="", estado_new=tr.estado,
            detalle="Trámite registrado en el sistema"
        )
        db.add(h)

    # ── Convocatorias ─────────────────────────────────────────
    convs = [
        Convocatoria(
            titulo="CAS N°001-2024 — Especialista en Gestión Municipal",
            tipo="CAS", cargo="Especialista en Gestión Municipal",
            area="Gerencia Municipal", estado="activa",
            descripcion="Se requiere profesional con experiencia en gestión pública y conocimiento de normativa municipal.",
            requisitos="Título universitario en Administración, Derecho o afines. Mínimo 3 años de experiencia en gestión pública.",
            palabras_clave="administración gestión pública municipal normativa presupuesto planificación",
            remuneracion=3500.0, vacantes=1,
            fecha_inicio=datetime.utcnow(),
            fecha_cierre=datetime.utcnow() + timedelta(days=20),
        ),
        Convocatoria(
            titulo="CAS N°002-2024 — Ingeniero de Obras",
            tipo="CAS", cargo="Ingeniero de Obras",
            area="Gerencia de Obras", estado="activa",
            descripcion="Profesional para supervisar obras de infraestructura municipal.",
            requisitos="Ingeniero Civil colegiado. Mínimo 5 años de experiencia en obras públicas. Conocimiento de AutoCAD.",
            palabras_clave="ingeniería civil obras infraestructura construcción autocad proyectos supervisión",
            remuneracion=4200.0, vacantes=2,
            fecha_inicio=datetime.utcnow(),
            fecha_cierre=datetime.utcnow() + timedelta(days=15),
        ),
        Convocatoria(
            titulo="Administrativo N°001-2024 — Asistente de Trámite Documentario",
            tipo="administrativo", cargo="Asistente Administrativo",
            area="Secretaría General", estado="activa",
            descripcion="Apoyo en la gestión de trámite documentario y archivo institucional.",
            requisitos="Técnico o universitario en Administración o Secretariado. Conocimiento de ofimática.",
            palabras_clave="administración secretariado ofimática documentos archivo trámites atención",
            remuneracion=1800.0, vacantes=3,
            fecha_inicio=datetime.utcnow(),
            fecha_cierre=datetime.utcnow() + timedelta(days=10),
        ),
    ]
    for c in convs:
        db.add(c)
    db.flush()

    # ── Noticias ──────────────────────────────────────────────
    noticias = [
        Noticia(titulo="Municipalidad implementa nuevo sistema digital de trámites",
                resumen="La Municipalidad Provincial de Yau moderniza su gestión con tecnología ML.",
                contenido="Con el objetivo de mejorar la atención ciudadana, la Municipalidad Provincial de Yau ha implementado un sistema automatizado de gestión documental basado en Machine Learning, reduciendo los tiempos de atención en un 60%.",
                activo=True),
        Noticia(titulo="Convocatorias CAS 2024 ya están disponibles",
                resumen="Se publicaron 3 nuevas convocatorias laborales para profesionales.",
                contenido="La Municipalidad Provincial de Yau informa que se encuentran disponibles las convocatorias CAS N°001 y N°002-2024, así como convocatorias administrativas. Los interesados pueden postular a través del portal institucional.",
                activo=True),
        Noticia(titulo="Campaña de licencias de funcionamiento sin costo adicional",
                resumen="Durante julio, las renovaciones de licencias no tendrán recargo.",
                contenido="La Gerencia de Desarrollo Económico comunica que durante el mes de julio se realizará una campaña especial de regularización de licencias de funcionamiento sin costo adicional para los comerciantes del distrito.",
                activo=True),
    ]
    for n in noticias:
        db.add(n)

    # ── Notificaciones ────────────────────────────────────────
    db.add(Notificacion(usuario_id=c1.id, titulo="Trámite registrado",
        mensaje="Tu trámite T-2024-0001 fue registrado exitosamente.", tipo="success"))
    db.add(Notificacion(usuario_id=c1.id, titulo="Nueva convocatoria disponible",
        mensaje="Se publicó CAS N°001-2024. ¡Postula ahora!", tipo="info"))
    db.add(Notificacion(usuario_id=c3.id, titulo="Trámite observado",
        mensaje="Tu trámite T-2024-0003 tiene observaciones. Revisa los detalles.", tipo="warning"))

    db.commit()
    print("✓ Base de datos inicializada con datos de demostración.")
    print("  Admin:   admin@municipalidadyau.gob.pe / Admin123!")
    print("  Cliente: c.quispe@gmail.com / Cliente123!")
