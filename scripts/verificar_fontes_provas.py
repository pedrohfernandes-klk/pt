"""Verifica as páginas do enunciado e as chaves da versão 1 contra os PDFs definitivos do EduQA."""
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import re
import subprocess
from urllib.request import urlopen

ROOT=Path(__file__).resolve().parents[1]
DATA=json.loads((ROOT/'exame/aula/arquivo.json').read_text(encoding='utf-8'))

def paginas(url):
    with urlopen(url,timeout=30) as response:
        pdf=response.read()
    assert pdf.startswith(b'%PDF')
    result=subprocess.run(['pdftotext','-layout','-','-'],input=pdf,stdout=subprocess.PIPE,check=True)
    return result.stdout.decode('utf-8').split('\f')

def conferir(chave):
    docs=DATA['provas'][chave]
    prova=paginas(docs['enunciado'])
    criterios=paginas(docs['criterios'])
    print(chave, 'documentos do EduQA',len(prova)-1,len(criterios)-1,flush=True)
    for group in ('i','ii','iii'):
        item=DATA['aulas'][f'{chave}-{group}']
        pag=item['page']
        if group=='iii':
            assert re.search(r'GRUPO\s+III',prova[pag-1],re.I),(chave,'composição',pag)
        else:
            assert re.search(r'^\s*'+item['item']+r'\.\s',prova[pag-1],re.M),(chave,group,pag)
        cp=item['criteriaPage']
        if group=='ii':
            rows=[(idx+1,line.strip()) for idx,page in enumerate(criterios) for line in page.splitlines()
                  if re.search(r'^\s*'+item['item']+r'\.\s+\([A-D]\)\s+\([A-D]\)',line)]
            letter=re.search(r'(?:indica|dá|é|assinala) ([A-D])\b',item['check'])
            print(chave,'chave oficial',rows,'página indicada',cp,flush=True)
            assert letter and any(idx==cp and '('+letter[1]+')'==re.search(r'\([A-D]\)',line)[0] for idx,line in rows),(chave,item['check'],rows)
        else:
            matches=[i+1 for i,p in enumerate(criterios) if re.search(r'GRUPO\s+'+group.upper()+r'\b',p)]
            print(chave,'critérios',group,matches,'página indicada',cp,flush=True)
            assert cp in matches,(chave,group,matches,cp)

if __name__=='__main__':
    with ThreadPoolExecutor(max_workers=3) as pool:
        results=list(pool.map(conferir,DATA['provas']))
