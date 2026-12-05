"""Gera três sínteses A4 anotáveis. Executar com Python e ReportLab."""
from html import escape
from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.enums import TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph
from unidades_em_foco import FOCOS, ROOT, nome_pdf

W, H = A4
M = 17 * mm
LARGURA = W - 2 * M
TINTA = '#21211E'
TONS = {'m1': ('#F1EBDD','#813B2B'), 'm4': ('#E4EDEE','#315A69'), 'm7': ('#ECEDE8','#4C533A')}


def par(pdf, x, y, texto, largura, tamanho=11, fonte='Times-Roman', tinta=TINTA, entrelinha=None, *, prosa=False):
    estilo = ParagraphStyle('leitura', fontName=fonte, fontSize=tamanho,
                            leading=entrelinha or tamanho*1.28, textColor=colors.HexColor(tinta),
                            alignment=TA_JUSTIFY if prosa else TA_LEFT, justifyLastLine=0, justifyBreaks=0)
    obj = Paragraph(escape(texto).replace('\n','<br/>'), estilo)
    _, alto = obj.wrap(largura, H)
    obj.drawOn(pdf, x, y-alto)
    return y-alto


def linha(pdf, x, y, largura, tinta='#A59F93'):
    pdf.setStrokeColor(colors.HexColor(tinta))
    pdf.setLineWidth(.55)
    pdf.line(x,y,x+largura,y)


def pautar(pdf, y, destino, legenda):
    y = par(pdf,M,y,legenda,LARGURA,10,'Helvetica-Bold') - 7*mm
    if y-destino < 14*mm:
        raise ValueError(f'Pouco espaço para escrever: {legenda}')
    while y >= destino:
        linha(pdf,M,y,LARGURA)
        y -= 7*mm


def escrever_pdf(modulo, uid, d, destino):
    papel, acento = TONS[modulo]
    ano = 10 + (int(modulo[1:])-1)//3
    pdf = Canvas(str(destino), pagesize=A4, invariant=1, pageCompression=1)
    pdf.setTitle(f'{d["breve"]} · Síntese para anotar')
    pdf.setAuthor('Português · EPI')
    base = f'https://pedrohfernandes-klk.github.io/pt/{modulo}/estudo/'

    def cabecalho(titulo, pagina):
        y = H-M
        linha(pdf,M,y,LARGURA,acento)
        y = par(pdf,M,y-8,f'PORTUGUÊS  ·  {ano}.º ANO  ·  {modulo.upper()}  ·  UNIDADE {uid[1:]}',LARGURA,9,'Helvetica-Bold',acento)-8
        y = par(pdf,M,y,titulo,LARGURA,23,'Helvetica-Bold',entrelinha=25)-4
        y = par(pdf,M,y,d['tema'],LARGURA,10,'Helvetica')-14
        linha(pdf,M,13*mm,LARGURA)
        pdf.setFillColor(colors.HexColor(TINTA))
        pdf.setFont('Helvetica',8)
        pdf.drawString(M,9*mm,'Português · EPI   /   '+('Rever a aula no caderno' if pagina==1 else 'Rever a construção da resposta'))
        pdf.linkURL(base+'#'+uid+('-texto-da-aula' if pagina==1 else '-resposta-escrita'),(M,7*mm,M+160,13*mm),relative=0)
        pdf.drawRightString(W-M,9*mm,f'{pagina} / 2')
        return y

    y = cabecalho(d['titulo'],1)
    metade = LARGURA*.48
    gap = 5*mm
    yl = par(pdf,M,y,'PASSAGEM',metade-gap,9,'Helvetica-Bold',acento)-9
    yr = par(pdf,M+metade+gap,y,'LEITURA',LARGURA-metade-gap,9,'Helvetica-Bold',acento)-9
    if len(d['textos'])==1:
        grupos = [(d['textos'][0], d['quadro'])]
    else:
        grupos = [(t,[p]) for t,p in zip(d['textos'],d['quadro'])]
    for texto, pares in grupos:
        topo = yl
        yl = par(pdf,M,yl,'\n'.join(texto['linhas']),metade-gap,13,'Times-Roman',
                 prosa=texto.get('forma') == 'prosa')-5
        yl = par(pdf,M,yl,texto['autor']+' · '+texto['obra'],metade-gap,8.5,'Helvetica')-6
        pdf.linkURL(texto['url'],(M,yl,M+metade-gap,topo),relative=0)
        for termo, leitura in pares:
            yr = par(pdf,M+metade+gap,yr,termo,LARGURA-metade-gap,11,'Helvetica-Bold')-2
            yr = par(pdf,M+metade+gap,yr,leitura,LARGURA-metade-gap,11,prosa=True)-8
        y = min(yl,yr)-4
        linha(pdf,M,y,LARGURA)
        yl = yr = y-9
    y = par(pdf,M,y-10,d['glosa'],LARGURA,9,'Helvetica',prosa=True)-12
    y = par(pdf,M,y,'Para guardar',LARGURA,12,'Helvetica-Bold',acento)-4
    y = par(pdf,M,y,d['lembrar'],LARGURA,12,prosa=True)-16
    pautar(pdf,y,22*mm,'Uma palavra que sublinhei e o que ela me permitiu ler')
    pdf.showPage()

    y = cabecalho('Do excerto à resposta',2)
    y = par(pdf,M,y,d['problema'],LARGURA,13,'Helvetica-Bold',prosa=True)-10
    y = par(pdf,M,y,'Primeira tentativa',LARGURA,10,'Helvetica-Bold',acento)-3
    y = par(pdf,M,y,d['rascunho'],LARGURA,12,'Times-Italic',prosa=True)-4
    y = par(pdf,M,y,d['diagnostico'],LARGURA,prosa=True)-12
    for i,(rotulo,passo) in enumerate(d['passos'],1):
        y = par(pdf,M,y,f'{i}. {rotulo}',LARGURA,10,'Helvetica-Bold',acento)-2
        y = par(pdf,M,y,passo,LARGURA,prosa=True)-7
    y = par(pdf,M,y-3,'Uma resposta possível',LARGURA,10,'Helvetica-Bold',acento)-3
    y = par(pdf,M,y,d['modelo'],LARGURA,11.5,prosa=True)-12
    y = par(pdf,M,y,'Experimenta outra leitura',LARGURA,10,'Helvetica-Bold',acento)-3
    y = par(pdf,M,y,d['transferencia'],LARGURA,prosa=True)-9
    pautar(pdf,y,30*mm,'A minha resposta')
    par(pdf,M,27*mm,d['revisao'],LARGURA,8.5,'Helvetica',prosa=True)
    pdf.showPage()
    pdf.save()


if __name__ == '__main__':
    for chave, dados in FOCOS.items():
        mod, un = chave.split('-')
        escrever_pdf(mod, un, dados, ROOT / mod / 'estudo' / nome_pdf(mod, un))
