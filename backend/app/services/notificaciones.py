from sqlalchemy.orm import Session
from app.db.models import Notificacion

def crear_notificacion(db: Session, usuario_id: int, titulo: str, mensaje: str, tipo: str = "info"):
    n = Notificacion(usuario_id=usuario_id, titulo=titulo, mensaje=mensaje, tipo=tipo)
    db.add(n)
    db.flush()
    return n
