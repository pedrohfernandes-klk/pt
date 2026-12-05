"""Produz uma folha de estudo por lição, grupo da prova e sessão de exame."""
from html import unescape
import json
from pathlib import Path
import re
import sys
from urllib.parse import quote
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.pagesizes import A4
from sinteses_unidades_foco import ROOT, W, H, M, LARGURA, par, linha, pautar, mm

PUBLIC='https://pedrohfernandes-klk.github.io/pt/'
EXTERNOS={'m3-f18':'assets/pt-lessons/m3-f18.js','m4-f28':'m4/recursos/tpc-entrada.js',
          **{f'm9-f{n}':f'm9/recursos/f{n}.js' for n in (11,12,13)}}

def texto(raw):
    raw=unescape(re.sub('<[^>]*>',' ',raw))
    raw=re.sub(r'\{([^{}|]+)\|[^{}]+\}',r'\1',raw)
    return ' '.join(raw.replace('_','').replace('\u2060','').replace('‑','-').split())

def paginas(item, cards):
    questions=[]
    step=0
    for card in cards:
        if card['t']=='ler': step+=1
        question,reading=card.get('p'),card.get('f')
        if not isinstance(question,str) or not isinstance(reading,str): continue
        if not (9<len(question)<330 and 35<len(reading)<800): continue
        if any(s in question.lower() for s in ('destas opções','opção correta','opção certa','qual destas','qual dos seguintes','destes títulos')): continue
        questions.append((step,texto(question),texto(reading)))
    if not questions: raise ValueError(f'Sem explicação em {item["id"]}')
    first=questions[0]
    second=next((x for x in questions[len(questions)//2:] if x[0]!=first[0] and x[2]!=first[2]),None)
    kind='prova' if item['id'].startswith('2') else 'licao'
    href=PUBLIC+'aula/?'+kind+'='+quote(item['id'],safe='')
    return [(f'Momento {q[0]} · questão da lição',q[1],q[2],href+'#passo-'+str(q[0])) for q in (first,second) if q]

def pagina_comparada(pdf, comparison, label, href):
    question,first,revised,reason=comparison
    y=H-M
    linha(pdf,M,y,LARGURA,'#145a50')
    y=par(pdf,M,y-12,label+'  /  COMPARAR DUAS RESPOSTAS',LARGURA,9,'Helvetica-Bold','#145a50')-10
    y=par(pdf,M,y,question,LARGURA,19,'Times-Bold',entrelinha=22)-14
    for heading,body in [('Primeira versão',first),('Segunda versão',revised),('Comentário',reason)]:
        y=par(pdf,M,y,heading,LARGURA,10,'Helvetica-Bold','#145a50')-5
        y=par(pdf,M,y,body,LARGURA,12,'Times-Roman',prosa=True)-12
    pautar(pdf,y,23*mm,'Como escreveria a minha resposta?')
    par(pdf,M,18*mm,'Reencontrar esta comparação na aula',LARGURA,9,'Helvetica-Bold','#145a50')
    pdf.linkURL(href,(M,13*mm,M+220,20*mm),relative=0)
    pdf.showPage()

def pagina_docente(pdf, entry, label, base):
    step,question,reading,writing=entry
    y=H-M
    linha(pdf,M,y,LARGURA,'#145a50')
    y=par(pdf,M,y-12,label+' · LEITURA COMENTADA',LARGURA,9,'Helvetica-Bold','#145a50')-10
    y=par(pdf,M,y,question,LARGURA,20,'Times-Bold',entrelinha=24)-16
    for heading,body in [('Ler a passagem',reading),('Uma resposta possível',writing)]:
        y=par(pdf,M,y,heading,LARGURA,11,'Helvetica-Bold','#145a50')-5
        y=par(pdf,M,y,body,LARGURA,13,'Times-Roman',entrelinha=17,prosa=True)-14
    pautar(pdf,y,23*mm,'Que palavra ou expressão do texto sustenta a minha resposta?')
    par(pdf,M,18*mm,'Reencontrar esta passagem e o quadro na aula',LARGURA,9,'Helvetica-Bold','#145a50')
    pdf.linkURL(base.split('#')[0]+f'#passo-{step}',(M,13*mm,M+220,20*mm),relative=0)
    pdf.showPage()

def gerar(path,title,label,parts,base,finish,comparison=None,comparison_link=None,teacher=None):
    path.parent.mkdir(parents=True,exist_ok=True)
    pdf=Canvas(str(path),pagesize=A4,invariant=1,pageCompression=1)
    pdf.setAuthor('Português · EPI');pdf.setTitle(title+' · Síntese para anotar')
    y=H-M
    linha(pdf,M,y,LARGURA,'#145a50')
    y=par(pdf,M,y-12,label,LARGURA,9,'Helvetica-Bold','#145a50')-8
    y=par(pdf,M,y,title,LARGURA,21,'Times-Bold',entrelinha=24)-12
    for small,question,reading,href in parts:
        top=y
        y=par(pdf,M,y,small,LARGURA,9,'Helvetica-Bold','#145a50')-4
        pdf.linkURL(href,(M,y,M+LARGURA,top),relative=0)
        y=par(pdf,M,y,question,LARGURA,12,'Helvetica-Bold',prosa=True)-5
        y=par(pdf,M,y,reading,LARGURA,12,'Times-Roman',prosa=True)-12
        linha(pdf,M,y,LARGURA);y-=12
    pautar(pdf,y,23*mm,finish)
    par(pdf,M,18*mm,'Reabrir a aula e os textos de origem',LARGURA,9,'Helvetica-Bold','#145a50')
    pdf.linkURL(base,(M,13*mm,M+220,20*mm),relative=0)
    pdf.showPage()
    if comparison:
        pagina_comparada(pdf,comparison,label,comparison_link)
    if teacher:
        pagina_docente(pdf,teacher,label,base)
    pdf.save()

def gerar_arquivo():
    data=json.loads((ROOT/'exame/aula/arquivo.json').read_text(encoding='utf-8'))
    for key,item in data['aulas'].items():
        phase=data['provas'][key.rsplit('-',1)[0]]
        label=f"PROVA 639 · {phase['ano']} · {phase['fase']}.ª FASE · GRUPO {item['group']}"
        href=PUBLIC+'exame/aula/?arquivo='+key
        path=ROOT/'exame/aula/sinteses'/f'{key}.pdf'
        path.parent.mkdir(parents=True,exist_ok=True)
        pdf=Canvas(str(path),pagesize=A4,invariant=1,pageCompression=1)
        pdf.setTitle(item['title']+' · Síntese para anotar')
        pdf.setAuthor('Português · EPI')
        pages=[
            (item['title'],[('O que vamos ler',item['focus']),('Questão para a turma',item['q']),('Ler e interpretar',item['guide'])],1,'Indício que quero conservar da aula'),
            ('Comparar duas respostas',[('Primeira versão',item['first']),('Segunda versão',item['revised']),('O que mudou',item['why']),('Rever com os critérios',item['check'])],2,'A minha resposta depois da discussão'),
        ]
        if 'composicao' in item:
            headings=[f"Abertura · {item['palavras']} palavras no texto completo",'Desenvolvimento','Desenvolvimento','Conclusão']
            pages.append(('Uma composição por inteiro',list(zip(headings,item['composicao'])),4,'Uma escolha de escrita que quero experimentar'))
        for title,sections,step,prompt in pages:
            y=H-M
            linha(pdf,M,y,LARGURA,'#145a50')
            y=par(pdf,M,y-12,label,LARGURA,9,'Helvetica-Bold','#145a50')-10
            y=par(pdf,M,y,title,LARGURA,20,'Times-Bold',entrelinha=24)-14
            for heading,body in sections:
                y=par(pdf,M,y,heading,LARGURA,10,'Helvetica-Bold','#145a50')-4
                y=par(pdf,M,y,body,LARGURA,12,'Times-Roman',entrelinha=15,prosa=True)-10
            if step == 1 and item.get('quadro'):
                y=par(pdf,M,y,'Quadro de leitura',LARGURA,11,'Helvetica-Bold','#145a50')-5
                division=LARGURA*.39
                for index,(left,right) in enumerate(item['quadro']):
                    font='Helvetica-Bold' if index==0 else 'Helvetica'
                    left_y=par(pdf,M+4,y,left,division-10,9,font,entrelinha=12)
                    right_y=par(pdf,M+division+4,y,right,LARGURA-division-10,9,font,entrelinha=12,prosa=index>0)
                    y=min(left_y,right_y)-4
                    linha(pdf,M,y,LARGURA,'#a1aca4')
                    y-=7
            pautar(pdf,y,23*mm,prompt)
            par(pdf,M,18*mm,'Reencontrar esta passagem e o quadro na aula',LARGURA,9,'Helvetica-Bold','#145a50')
            pdf.linkURL(href+f'#passo-{step}',(M,13*mm,M+220,20*mm),relative=0)
            pdf.showPage()
        pdf.save()

def main():
    cache={}
    if len(sys.argv)>1:
        for path in Path(sys.argv[1]).glob('*.json'): cache.update(json.loads(path.read_text(encoding='utf-8')))
    data=json.loads((ROOT/'aula/catalogo.json').read_text(encoding='utf-8'))
    comparisons=json.loads((ROOT/'exame/aula/comparar.json').read_text(encoding='utf-8'))
    teachers=json.loads((ROOT/'aula/notas-docentes.json').read_text(encoding='utf-8'))
    for item in data:
        ident=item['id'];key=item['path'].rstrip('/')
        cards=cache.get(key)
        if cards is None:
            source=(ROOT/EXTERNOS.get(ident,item['path']+'index.html')).read_text(encoding='utf-8')
            start=re.search(r'\bCARTOES\s*=\s*(?=\[)',source)
            cards=json.JSONDecoder().raw_decode(source[start.end():])[0]
        parts=paginas(item,cards)
        name=ident.replace('/','-')
        gerar(ROOT/'aula/sinteses'/f'{name}.pdf',texto(item['title']),'PORTUGUÊS · '+ident.upper(),parts,parts[0][-1],'Uma passagem que sustenta a minha resposta',comparisons.get(ident),parts[0][-1].split('#')[0]+f'#passo-{sum(c["t"]=="ler" and bool(c.get("html")) for c in cards)+1}',teachers.get(ident))
    sessions=json.loads((ROOT/'assets/exame/sessoes.json').read_text(encoding='utf-8'))['sessions']
    notes=json.loads((ROOT/'exame/aula/leituras.json').read_text(encoding='utf-8'))
    for s in sessions:
        key=s['id'];guide=notes[key];href=PUBLIC+'exame/aula/?sessao='+key
        step=len(s['source'].get('passages') or [None])+1
        parts=[('Ler com a turma',guide[0],guide[1],href+'#passo-1'),
               ('Construir a resposta',texto(s['writing']['prompt']),guide[2],href+f'#passo-{step}')]
        gerar(ROOT/'exame/aula/sinteses'/f'{key}.pdf',texto(s['title']),'PREPARAÇÃO DE EXAME · '+key.upper(),parts,href,'A minha resposta e o indício em que se apoia',comparisons[key],href+f'#passo-{step+2}')
    gerar_arquivo()
    print(f'{len(data)} sínteses de lição ou grupo e {len(sessions)} sínteses de exame.')

if __name__=='__main__': main()
