from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.models import get_db, Usuario
from app.schemas.schemas import RegisterSchema, LoginSchema, TokenSchema, UsuarioOut, UsuarioUpdate
from app.core.security import hash_password, verify_password, create_access_token
from app.api.deps import get_current_user

router = APIRouter(prefix="/auth", tags=["Autenticación"])


@router.post("/registro", response_model=UsuarioOut, status_code=201)
def registro(data: RegisterSchema, db: Session = Depends(get_db)):
    if db.query(Usuario).filter(Usuario.correo == data.correo).first():
        raise HTTPException(400, "El correo ya está registrado.")
    if db.query(Usuario).filter(Usuario.dni == data.dni).first():
        raise HTTPException(400, "El DNI ya está registrado.")
    u = Usuario(
        nombres=data.nombres, apellidos=data.apellidos, dni=data.dni,
        correo=data.correo, telefono=data.telefono, direccion=data.direccion,
        password=hash_password(data.password), rol="cliente",
    )
    db.add(u); db.commit(); db.refresh(u)
    return u


@router.post("/login", response_model=TokenSchema)
def login(data: LoginSchema, db: Session = Depends(get_db)):
    u = db.query(Usuario).filter(Usuario.correo == data.correo).first()
    if not u or not verify_password(data.password, u.password):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Credenciales inválidas.")
    if not u.activo:
        raise HTTPException(403, "Cuenta desactivada.")
    token = create_access_token({"sub": str(u.id), "rol": u.rol})
    return TokenSchema(access_token=token, token_type="bearer",
                       rol=u.rol, nombres=f"{u.nombres} {u.apellidos}", id=u.id)


@router.get("/me", response_model=UsuarioOut)
def perfil(current: Usuario = Depends(get_current_user)):
    return current


@router.patch("/me", response_model=UsuarioOut)
def actualizar_perfil(data: UsuarioUpdate, db: Session = Depends(get_db),
                      current: Usuario = Depends(get_current_user)):
    if data.nombres:    current.nombres   = data.nombres
    if data.apellidos:  current.apellidos = data.apellidos
    if data.telefono:   current.telefono  = data.telefono
    if data.direccion:  current.direccion = data.direccion
    if data.password:   current.password  = hash_password(data.password)
    db.commit(); db.refresh(current)
    return current
