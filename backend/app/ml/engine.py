"""
Motor de Machine Learning — Municipalidad Yau
  1. Priorización de trámites   : Decision Tree + Random Forest + Logistic Regression
  2. Selección de currículos     : TF-IDF + Cosine Similarity (NLP)
  3. Detección de errores        : Reglas + ML sobre campos del trámite
"""
import json, os, joblib, re
import numpy as np
import pandas as pd
from pathlib import Path
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, f1_score
from sklearn.preprocessing import LabelEncoder

ML_DIR = Path(__file__).parent

TIPOS = [
    "Licencia de Funcionamiento", "Certificado de Posesión",
    "Permiso de Construcción", "Reclamo Ciudadano",
    "Solicitud Administrativa", "Constancia de Residencia",
    "Partida de Nacimiento", "Autorización de Eventos",
]
TIPO_ENC = {t: i for i, t in enumerate(TIPOS)}
AREAS = ["Gerencia de Desarrollo Económico","Gerencia de Catastro","Gerencia de Obras",
         "Secretaría General","Gerencia de Registro Civil","Gerencia de Seguridad Ciudadana"]
AREA_ENC = {a: i for i, a in enumerate(AREAS)}

FEATURES = ["tipo_enc","area_enc","n_documentos","dias_espera","monto","urgencia","reincidente"]

# ─────────────────────────────────────────────────────────────────
# 1. GENERAR DATASET DE PRIORIZACIÓN
# ─────────────────────────────────────────────────────────────────
def generar_dataset(n=1500):
    np.random.seed(42)
    tipo_arr  = np.random.choice(TIPOS, n, p=[.14,.10,.13,.12,.15,.12,.12,.12])
    area_arr  = [_tipo_to_area(t) for t in tipo_arr]
    n_docs    = np.random.randint(1, 12, n)
    dias      = np.random.randint(0, 45, n)
    monto     = np.where(np.isin(tipo_arr,["Licencia de Funcionamiento","Permiso de Construcción"]),
                         np.random.randint(100,25000,n), np.random.randint(0,500,n))
    urgencia  = np.random.randint(1, 6, n)
    reinc     = np.random.binomial(1, .25, n)

    base = np.array([_tipo_score(t) for t in tipo_arr])
    score = base + urgencia*.07 + (n_docs/12)*.08 + (monto>5000).astype(float)*.10
    score += (dias>14).astype(float)*.12 + reinc*.05 + np.random.normal(0,.04,n)
    score = np.clip(score, .01, .99)

    prioridad = np.where(score>=.70,"alta", np.where(score>=.40,"media","baja"))
    df = pd.DataFrame({
        "tipo_enc":    [TIPO_ENC[t] for t in tipo_arr],
        "area_enc":    [AREA_ENC.get(a,0) for a in area_arr],
        "n_documentos": n_docs, "dias_espera": dias, "monto": monto,
        "urgencia": urgencia, "reincidente": reinc,
        "score": np.round(score,4), "prioridad": prioridad,
    })
    path = ML_DIR / "tramites_dataset.csv"
    df.to_csv(path, index=False)
    return df

def _tipo_to_area(tipo):
    m = {"Licencia de Funcionamiento":"Gerencia de Desarrollo Económico",
         "Certificado de Posesión":"Gerencia de Catastro",
         "Permiso de Construcción":"Gerencia de Obras",
         "Reclamo Ciudadano":"Secretaría General",
         "Solicitud Administrativa":"Secretaría General",
         "Constancia de Residencia":"Gerencia de Registro Civil",
         "Partida de Nacimiento":"Gerencia de Registro Civil",
         "Autorización de Eventos":"Gerencia de Seguridad Ciudadana"}
    return m.get(tipo,"Secretaría General")

def _tipo_score(tipo):
    m = {"Permiso de Construcción":.68,"Licencia de Funcionamiento":.60,
         "Reclamo Ciudadano":.55,"Autorización de Eventos":.52,
         "Certificado de Posesión":.42,"Solicitud Administrativa":.38,
         "Constancia de Residencia":.25,"Partida de Nacimiento":.18}
    return m.get(tipo,.40)

# ─────────────────────────────────────────────────────────────────
# 2. ENTRENAR 3 MODELOS DE PRIORIZACIÓN
# ─────────────────────────────────────────────────────────────────
def entrenar_modelos():
    csv = ML_DIR / "tramites_dataset.csv"
    if not csv.exists():
        generar_dataset()
    df = pd.read_csv(csv)

    le = LabelEncoder()
    y  = le.fit_transform(df["prioridad"])   # baja=0, alta=1, media=2
    X  = df[FEATURES]

    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=.2, random_state=42, stratify=y)

    dt = DecisionTreeClassifier(max_depth=8, random_state=42)
    rf = RandomForestClassifier(n_estimators=200, max_depth=10, random_state=42, n_jobs=-1)
    lr = LogisticRegression(max_iter=1000, random_state=42)

    metricas = {}
    for nombre, modelo in [("dt",dt),("rf",rf),("lr",lr)]:
        modelo.fit(X_tr, y_tr)
        pred = modelo.predict(X_te)
        metricas[nombre] = {
            "accuracy": round(accuracy_score(y_te, pred),4),
            "f1":       round(f1_score(y_te, pred, average="weighted"),4),
        }
        joblib.dump(modelo, ML_DIR / f"modelo_{nombre}.pkl")

    joblib.dump(le, ML_DIR / "label_encoder.pkl")

    meta = {"modelos": metricas, "features": FEATURES,
            "tipos": TIPOS, "tipo_enc": TIPO_ENC,
            "areas": AREAS, "area_enc": AREA_ENC,
            "clases": list(le.classes_)}
    with open(ML_DIR / "metricas.json","w",encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)

    print("✓ Modelos entrenados:")
    for k,v in metricas.items():
        print(f"  {k.upper()}: accuracy={v['accuracy']:.2%}  f1={v['f1']:.2%}")
    return metricas

# ─────────────────────────────────────────────────────────────────
# 3. PREDICCIÓN DE PRIORIDAD
# ─────────────────────────────────────────────────────────────────
_cache = {}

def _load(name):
    if name not in _cache:
        p = ML_DIR / f"{name}.pkl"
        if not p.exists():
            entrenar_modelos()
        _cache[name] = joblib.load(p)
    return _cache[name]

def predecir_prioridad(tipo:str, area:str, n_docs:int, dias:int,
                       monto:float, urgencia:int, reincidente:int) -> dict:
    dt = _load("modelo_dt")
    rf = _load("modelo_rf")
    lr = _load("modelo_lr")
    le = _load("label_encoder")

    row = pd.DataFrame([[
        TIPO_ENC.get(tipo,0), AREA_ENC.get(area,0),
        n_docs, dias, monto, urgencia, reincidente
    ]], columns=FEATURES)

    def pred(m):
        idx = m.predict(row)[0]
        prob = m.predict_proba(row)[0]
        return le.classes_[idx], float(max(prob))

    dt_p, dt_s = pred(dt)
    rf_p, rf_s = pred(rf)
    lr_p, lr_s = pred(lr)

    # Voting mayoritario
    votos = [dt_p, rf_p, lr_p]
    final = max(set(votos), key=votos.count)

    return {
        "prioridad": final,
        "dt": {"prioridad": dt_p, "score": round(dt_s,4)},
        "rf": {"prioridad": rf_p, "score": round(rf_s,4)},
        "lr": {"prioridad": lr_p, "score": round(lr_s,4)},
        "score_rf": round(rf_s,4),
    }

# ─────────────────────────────────────────────────────────────────
# 4. SELECCIÓN DE CURRÍCULOS — TF-IDF + Cosine Similarity
# ─────────────────────────────────────────────────────────────────
def puntuar_cv(
    cv_texto: str, 
    requisitos: str, 
    palabras_clave: str, 
    experiencia_num: int = 0, 
    estudios_input: str = "", 
    cursos_input: str = ""
) -> dict:
    """
    Analiza un CV usando TF-IDF combinando el texto extraído del PDF 
    con los campos estructurados del formulario de postulación.
    """
    # Combinamos todo el espectro de texto disponible del postulante
    texto_postulante = f"{cv_texto} {cursos_input} {estudios_input}".strip().lower()
    texto_requisitos = f"{requisitos} {palabras_clave}".strip().lower()

    if not texto_postulante or not texto_postulante.strip():
        return {"puntaje": 0.0, "similitud": 0.0, "detalle": "CV y formulario sin contenido"}

    corpus = [texto_postulante, texto_requisitos]
    try:
        # Vectorizador por palabras y bigramas para capturar frases compuestas
        vec   = TfidfVectorizer(ngram_range=(1,2), stop_words=None, min_df=1)
        tfidf = vec.fit_transform(corpus)
        sim   = float(cosine_similarity(tfidf[0:1], tfidf[1:2])[0][0])
    except Exception:
        sim = 0.0

    # ─── BONIFICACIÓN 1: COBERTURA DE KEYWORDS ───
    bonus = 0.0
    kw_list = [k.strip().lower() for k in palabras_clave.replace(",", " ").split() if len(k.strip()) > 2]
    
    if kw_list:
        encontradas = [k for k in kw_list if k in texto_postulante]
        cobertura = len(encontradas) / len(kw_list)
    else:
        encontradas = []
        cobertura = 0.0
        
    bonus += cobertura * 0.20  # Máximo de 20 puntos adicionales por keywords válidas

    # ─── BONIFICACIÓN 2: AÑOS DE EXPERIENCIA (FORMULARIO + REGEX) ───
    # Búsqueda preventiva por expresión regular en texto por si el PDF es legible
    exp_match = re.findall(r'(\d+)\s*a[ñn]os?\s*(?:de\s*)?experiencia', texto_postulante)
    exp_regex = max([int(x) for x in exp_match], default=0)
    
    # Prevalencia del campo entero mapeado explícitamente desde la UI
    exp_años = max(experiencia_num, exp_regex)
    
    if exp_años >= 5: bonus += 0.15
    elif exp_años >= 3: bonus += 0.10
    elif exp_años >= 1: bonus += 0.05

    # ─── BONIFICACIÓN 3: NIVEL DE ESTUDIOS ───
    estudios_evaluar = f"{estudios_input.lower()} {texto_postulante}"
    
    if any(p in estudios_evaluar for p in ["doctorado","phd","doctor"]): bonus += 0.10
    elif any(p in estudios_evaluar for p in ["maestría","magíster","master"]): bonus += 0.08
    elif any(p in estudios_evaluar for p in ["bachiller","licenciado","título universitario","universitario"]): bonus += 0.06
    elif any(p in estudios_evaluar for p in ["técnico","instituto","cetpro"]): bonus += 0.04

    # Ponderación y escalado final (tope 100)
    puntaje_raw = min(sim + bonus, 1.0)
    puntaje = round(puntaje_raw * 100, 2)

    return {
        "puntaje":      puntaje,
        "similitud":    round(sim * 100, 2),
        "cobertura_kw": round(cobertura * 100, 1),
        "exp_años":     exp_años,
        "kw_encontradas": list(set(encontradas))[:8],
        "detalle": f"Similitud TF-IDF: {sim:.2%} | Cobertura keywords: {cobertura:.0%} | Experiencia: {exp_años} años",
    }

# ─────────────────────────────────────────────────────────────────
# 5. DETECCIÓN DE ERRORES EN TRÁMITES
# ─────────────────────────────────────────────────────────────────
def detectar_errores(tipo:str, n_docs:int, descripcion:str,
                     monto:float, docs_completos:bool) -> dict:
    errores = []
    advertencias = []

    min_docs = {"Permiso de Construcción":4,"Licencia de Funcionamiento":4,
                "Certificado de Posesión":2,"Autorización de Eventos":3}
    req = min_docs.get(tipo, 1)
    if n_docs < req:
        errores.append(f"Documentación incompleta: se requieren al menos {req} documentos para '{tipo}'.")

    if not descripcion or len(descripcion.strip()) < 20:
        errores.append("La descripción del trámite es muy corta o está vacía.")

    if tipo in ["Permiso de Construcción","Licencia de Funcionamiento"] and monto <= 0:
        advertencias.append("El monto indicado es 0. Verifique si aplica alguna tasa.")

    palabras_vagas = ["asunto","cosa","algo","ver","etc","revisar"]
    if descripcion and any(p in descripcion.lower() for p in palabras_vagas):
        advertencias.append("La descripción contiene términos poco específicos. Sea más detallado.")

    if not docs_completos:
        errores.append("El solicitante indicó que la documentación no está completa.")

    return {
        "tiene_errores":  len(errores) > 0,
        "errores":        errores,
        "advertencias":   advertencias,
        "total_problemas": len(errores) + len(advertencias),
    }

# ─────────────────────────────────────────────────────────────────
# 6. MÉTRICAS DEL MODELO
# ─────────────────────────────────────────────────────────────────
def get_metricas() -> dict:
    p = ML_DIR / "metricas.json"
    if not p.exists():
        entrenar_modelos()
    with open(p, encoding="utf-8") as f:
        return json.load(f)

# Auto-entrenar si no existen los modelos pkl correspondientes
if not (ML_DIR / "modelo_rf.pkl").exists():
    generar_dataset()
    entrenar_modelos()