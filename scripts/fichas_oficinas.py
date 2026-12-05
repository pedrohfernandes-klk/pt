"""Gera as fichas A4. Na raiz do projeto: python scripts/fichas_oficinas.py (ReportLab)."""
import json
from io import BytesIO
from pathlib import Path
from tempfile import NamedTemporaryFile
from xml.sax.saxutils import escape

from reportlab.lib.colors import Color
from reportlab.lib.enums import TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph


ROOT = Path(__file__).resolve().parents[1]
W, H = A4
M = 19 * mm
WIDTH = W - 2 * M
SERIF = "PTSerif"
SANS = "Helvetica"
BOLD = "Helvetica-Bold"
BLACK = 0.06


def paragraph(pdf, top, text, *, x=M, width=WIDTH, size=11.4, leading=15,
              font=SERIF, justify=True):
    style = ParagraphStyle(
        "ficha", fontName=font, fontSize=size, leading=leading,
        alignment=TA_JUSTIFY if justify else TA_LEFT, justifyLastLine=0,
        textColor=Color(BLACK, BLACK, BLACK), splitLongWords=False,
    )
    block = Paragraph(escape(text), style)
    _, height = block.wrap(width, H)
    pdf.setFillGray(BLACK)
    block.drawOn(pdf, x, top - height)
    return top - height


def caption(pdf, top, label, size=11):
    return paragraph(pdf, top, label, size=size, leading=size + 3,
                     font=BOLD, justify=False)


def rule(pdf, x1, y1, x2, y2, *, gray=0.60, weight=0.5):
    pdf.setStrokeGray(gray)
    pdf.setLineWidth(weight)
    pdf.line(x1, y1, x2, y2)


def head(pdf, code, reverse, title):
    module, unit = (int(part[1:]) for part in code.split("-"))
    year = 10 + (module - 1) // 3
    pdf.setFillGray(BLACK)
    pdf.setFont(BOLD, 9.5)
    pdf.drawString(M, H-42, f"PORTUGUÊS  /  {year}.º ANO")
    pdf.setFont(SANS, 9.5)
    pdf.drawRightString(W-M, H-42, f"Módulo {module}  ·  Unidade {unit}")
    rule(pdf, M, H-50, W-M, H-50, gray=0.15, weight=0.8)
    name = "Rever a leitura" if reverse else title
    y = paragraph(pdf, H-64, name, size=24, leading=28, justify=False)
    if reverse:
        return paragraph(pdf, y-3, title, size=11, leading=14,
                         font=SANS, justify=False) - 16
    pdf.setFont(SANS, 9)
    pdf.drawString(M, y-22, "Nome")
    rule(pdf, M+32, y-23, W-M-122, y-23)
    pdf.drawString(W-M-106, y-22, "Data")
    rule(pdf, W-M-81, y-23, W-M, y-23)
    return y-43


def foot(pdf, code, page_number):
    module, unit = code.split("-")
    url = f"https://pedrohfernandes-klk.github.io/pt/{module}/estudo/#{unit}-oficina-de-leitura"
    rule(pdf, M, 44, W-M, 44, gray=0.45)
    pdf.setFont(SANS, 8.5)
    pdf.setFillGray(0.25)
    label = "Português · EPI   /   Abrir a oficina no site"
    pdf.drawString(M, 29, label)
    pdf.linkURL(url, (M, 25, M+pdf.stringWidth(label, SANS, 8.5), 39))
    side = "Leitura e escrita" if page_number == 1 else "Consulta e revisão"
    pdf.drawRightString(W-M, 29, f"{side}   ·   {page_number}/2")


def front(pdf, code, data):
    y = head(pdf, code, False, data["titulo"])
    y = caption(pdf, y, data["autor"], 10.5)
    y = paragraph(pdf, y-2, data["obra"], size=10, leading=13, font=SANS) - 12
    start = y
    for stanza in data["excertos"]:
        for line in stanza:
            y = paragraph(pdf, y, line, x=M+12, width=WIDTH-12,
                          size=13.0, leading=18)
        y -= 6
    rule(pdf, M, start-1, M, y+6, gray=0.32, weight=1.5)
    y = caption(pdf, y-9, "Discutir")
    y = paragraph(pdf, y-2, data["discussao"]) - 15
    y = caption(pdf, y, "Escrever")
    y = paragraph(pdf, y-3, data["enunciado"], size=12, leading=16) - 7

    # 8 mm entre pautas deixa espaço para ascendentes e descendentes manuscritas.
    bottom = 65
    step = 8 * mm
    count = int((y-bottom) // step)
    if count < 8:
        raise ValueError(f"{code}: espaço para apenas {count} linhas de resposta")
    for index in range(count):
        baseline = bottom + step * index
        rule(pdf, M, baseline, W-M, baseline, gray=0.70, weight=0.4)
    foot(pdf, code, 1)
    pdf.showPage()


def diagram(pdf, top, data):
    y = caption(pdf, top, data["titulo"], 11.5) - 6
    parts = data["partes"]
    gap = 14
    column = (WIDTH - gap*(len(parts)-1)) / len(parts)
    ends = []
    centers = []
    for i, (label, proof) in enumerate(parts):
        x = M + i*(column+gap)
        centers.append(x + column/2)
        rule(pdf, x, y, x+column, y, gray=0.30, weight=0.7)
        label = f"{i+1}. {label}" if data["tipo"] == "sequencia" else label
        pos = paragraph(pdf, y-6, label, x=x, width=column, size=9.8,
                        leading=12.4, font=BOLD, justify=False)
        ends.append(paragraph(pdf, pos-3, proof, x=x, width=column, size=10.4,
                              leading=13.2))
    y = min(ends) - 7
    for x in centers:
        rule(pdf, x, y, x, y-4, gray=0.45)
    rule(pdf, centers[0], y-4, centers[-1], y-4, gray=0.45)
    rule(pdf, W/2, y-4, W/2, y-9, gray=0.45)
    pdf.setFont(SANS, 9.3)
    pdf.setFillGray(0.2)
    pdf.drawCentredString(W/2, y-21, data["relacao"])
    return paragraph(pdf, y-25, data["conclusao"], size=11.1, leading=14.5)


def back(pdf, code, data):
    y = head(pdf, code, True, data["titulo"])
    y = caption(pdf, y, "Nota de leitura")
    y = paragraph(pdf, y-3, data["nota"]) - 15
    materia = data.get("materia")
    if materia:
        y = caption(pdf, y, materia["conceito"])
        y = paragraph(pdf, y-3, materia["explicacao"]) - 12
    y = diagram(pdf, y, data["diagrama"]) - 13
    y = caption(pdf, y, "Pista de revisão")
    y = paragraph(pdf, y-3, data["pista"]) - 13
    y = caption(pdf, y, "Uma resposta possível")
    y = paragraph(pdf, y-3, data["modelo"]) - 13
    y = caption(pdf, y, "Critérios de revisão") - 4
    for item in data["criterios"]:
        pdf.setStrokeGray(0.25)
        pdf.setLineWidth(0.65)
        pdf.rect(M, y-10, 7.5, 7.5, stroke=1, fill=0)
        y = paragraph(pdf, y, item, x=M+15, width=WIDTH-15,
                      size=10.7, leading=14) - 4
    y -= 9
    rule(pdf, M, y, W-M, y, gray=0.55)
    y = paragraph(pdf, y-6, data["manual"], size=9.2, leading=12.5) - 4
    if materia:
        y = paragraph(pdf, y, materia["paginas"], size=9.2, leading=12.5) - 4
    ref = "Consultar a referência do texto"
    pdf.setFont(SANS, 8.8)
    pdf.drawString(M, y-8, ref)
    end = M+pdf.stringWidth(ref, SANS, 8.8)
    rule(pdf, M, y-9.5, end, y-9.5, gray=0.40, weight=0.45)
    pdf.linkURL(data["fonte"], (M, y-12, end, y+2))
    if y-12 < 55:
        raise ValueError(f"{code}: a matéria de revisão excede a área de impressão")
    foot(pdf, code, 2)
    pdf.showPage()


def main():
    pdfmetrics.registerFont(TTFont(SERIF, str(ROOT/"assets/fontes/PTSerif-Regular.ttf")))
    source = ROOT/"scripts/oficinas_textuais.json"
    for code, data in json.loads(source.read_text(encoding="utf-8")).items():
        buffer = BytesIO()
        pdf = Canvas(buffer, pagesize=A4, invariant=1, pageCompression=1,
                     lang="pt-PT")
        pdf.setTitle(data["titulo"])
        pdf.setAuthor("Português · EPI")
        pdf.setSubject("Oficina de leitura e escrita para impressão em frente e verso")
        front(pdf, code, data)
        back(pdf, code, data)
        pdf.save()
        module = code.split("-")[0]
        dest = ROOT/module/"estudo"/f"oficina-{code}.pdf"
        with NamedTemporaryFile(dir=dest.parent, delete=False) as save:
            save.write(buffer.getvalue())
        Path(save.name).replace(dest)


if __name__ == "__main__":
    main()
