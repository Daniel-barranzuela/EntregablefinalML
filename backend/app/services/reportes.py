"""Generación de reportes PDF y Excel"""
import io
from datetime import datetime
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib import colors
from reportlab.lib.units import cm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

AZUL      = colors.HexColor("#1a3a5c")
AZUL_LITE = colors.HexColor("#dbeafe")
VERDE     = colors.HexColor("#16a34a")
ROJO      = colors.HexColor("#dc2626")
NARANJA   = colors.HexColor("#e8a020")
GRIS      = colors.HexColor("#f1f5f9")


def _header_style():
    s = getSampleStyleSheet()
    return ParagraphStyle("titulo", parent=s["Heading1"],
        fontSize=14, textColor=AZUL, spaceAfter=4, alignment=TA_CENTER)

def _sub_style():
    s = getSampleStyleSheet()
    return ParagraphStyle("sub", parent=s["Normal"],
        fontSize=9, textColor=colors.grey, alignment=TA_CENTER, spaceAfter=12)


def reporte_tramites_pdf(tramites: list) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=landscape(A4),
                            leftMargin=1.5*cm, rightMargin=1.5*cm,
                            topMargin=2*cm, bottomMargin=1.5*cm)
    elems = []
    s = getSampleStyleSheet()
    elems.append(Paragraph("MUNICIPALIDAD PROVINCIAL DE YAU", _header_style()))
    elems.append(Paragraph(f"Reporte de Trámites — {datetime.now().strftime('%d/%m/%Y %H:%M')}", _sub_style()))

    headers = ["Código","Tipo de Trámite","Ciudadano","Estado","Prioridad ML","Creado"]
    data = [headers]
    for t in tramites:
        data.append([
            t.get("codigo",""),
            (t.get("tipo","") or "")[:30],
            (t.get("ciudadano","") or "")[:25],
            t.get("estado","").upper(),
            t.get("prioridad_ml","").upper(),
            t.get("fecha",""),
        ])

    col_ws = [3.5*cm, 6*cm, 5.5*cm, 3*cm, 3*cm, 3.5*cm]
    tbl = Table(data, colWidths=col_ws, repeatRows=1)
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), AZUL),
        ("TEXTCOLOR",  (0,0), (-1,0), colors.white),
        ("FONTNAME",   (0,0), (-1,0), "Helvetica-Bold"),
        ("FONTSIZE",   (0,0), (-1,0), 9),
        ("ALIGN",      (0,0), (-1,-1), "CENTER"),
        ("VALIGN",     (0,0), (-1,-1), "MIDDLE"),
        ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.white, GRIS]),
        ("FONTSIZE",   (0,1), (-1,-1), 8),
        ("GRID",       (0,0), (-1,-1), 0.5, colors.HexColor("#e2e8f0")),
        ("ROWHEIGHT",  (0,0), (-1,-1), 20),
    ]))
    elems.append(tbl)
    elems.append(Spacer(1, 0.5*cm))
    elems.append(Paragraph(f"Total de trámites: {len(tramites)}", s["Normal"]))
    doc.build(elems)
    return buf.getvalue()


def reporte_tramites_excel(tramites: list) -> bytes:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Trámites"

    azul  = "1a3a5c"
    gris  = "f1f5f9"
    verde = "dcfce7"
    rojo  = "fee2e2"

    ws.merge_cells("A1:F1")
    ws["A1"] = "MUNICIPALIDAD PROVINCIAL DE YAU — REPORTE DE TRÁMITES"
    ws["A1"].font = Font(bold=True, size=13, color="FFFFFF")
    ws["A1"].fill = PatternFill("solid", fgColor=azul)
    ws["A1"].alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[1].height = 28

    ws.merge_cells("A2:F2")
    ws["A2"] = f"Generado: {datetime.now().strftime('%d/%m/%Y %H:%M')}"
    ws["A2"].font = Font(size=9, italic=True, color="666666")
    ws["A2"].alignment = Alignment(horizontal="center")

    headers = ["Código","Tipo de Trámite","Ciudadano","Estado","Prioridad ML","Fecha Creación"]
    for col, h in enumerate(headers, 1):
        c = ws.cell(row=4, column=col, value=h)
        c.font = Font(bold=True, color="FFFFFF", size=10)
        c.fill = PatternFill("solid", fgColor="2563a8")
        c.alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[4].height = 22

    for row_i, t in enumerate(tramites, 5):
        row_data = [t.get("codigo",""), t.get("tipo",""), t.get("ciudadano",""),
                    t.get("estado","").upper(), t.get("prioridad_ml","").upper(), t.get("fecha","")]
        fill_color = gris if row_i % 2 == 0 else "ffffff"
        for col, val in enumerate(row_data, 1):
            c = ws.cell(row=row_i, column=col, value=val)
            c.fill = PatternFill("solid", fgColor=fill_color)
            c.alignment = Alignment(horizontal="center", vertical="center")
            c.font = Font(size=9)
        # Color por prioridad
        estado = t.get("estado","")
        if estado == "aprobado":
            ws.cell(row=row_i, column=4).fill = PatternFill("solid", fgColor=verde)
        elif estado == "rechazado":
            ws.cell(row=row_i, column=4).fill = PatternFill("solid", fgColor=rojo)

    for col, width in zip("ABCDEF", [16, 30, 25, 14, 14, 18]):
        ws.column_dimensions[col].width = width

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def reporte_postulantes_pdf(postulaciones: list, convocatoria: str) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=2*cm, rightMargin=2*cm,
                            topMargin=2*cm, bottomMargin=1.5*cm)
    elems = []
    s = getSampleStyleSheet()
    elems.append(Paragraph("MUNICIPALIDAD PROVINCIAL DE YAU", _header_style()))
    elems.append(Paragraph(f"Ranking de Postulantes — {convocatoria}", _sub_style()))
    elems.append(Paragraph(f"Generado: {datetime.now().strftime('%d/%m/%Y %H:%M')}", _sub_style()))

    headers = ["Pos.","Postulante","DNI","Puntaje ML","Experiencia","Estado"]
    data = [headers]
    for i, p in enumerate(postulaciones, 1):
        data.append([
            str(i),
            (p.get("nombre",""))[:30],
            p.get("dni",""),
            f"{p.get('puntaje',0):.1f} pts",
            f"{p.get('experiencia',0)} años",
            p.get("estado","").upper(),
        ])

    tbl = Table(data, colWidths=[1.5*cm, 6.5*cm, 2.5*cm, 2.8*cm, 2.8*cm, 3*cm], repeatRows=1)
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), AZUL),
        ("TEXTCOLOR",  (0,0), (-1,0), colors.white),
        ("FONTNAME",   (0,0), (-1,0), "Helvetica-Bold"),
        ("FONTSIZE",   (0,0), (-1,0), 9),
        ("ALIGN",      (0,0), (-1,-1), "CENTER"),
        ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.white, GRIS]),
        ("FONTSIZE",   (0,1), (-1,-1), 8.5),
        ("GRID",       (0,0), (-1,-1), 0.5, colors.HexColor("#e2e8f0")),
    ]))
    elems.append(tbl)
    doc.build(elems)
    return buf.getvalue()
