"""Confere as referências do arquivo oficial usadas nas aulas de provas anteriores."""
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen

BASE='https://arquivo-provas.s3.eu-west-1.amazonaws.com/index.html'
ROOT=Path(__file__).resolve().parents[1]

def read(url):
    request=Request(url,headers={'User-Agent':'Portugues-EPI/1.0 (verificacao de referencias pedagogicas)'})
    with urlopen(request,timeout=18) as response:
        return response.read(12_000_000).decode('utf-8','replace')

def inspect_archive():
    html=read(BASE)
    class Links(HTMLParser):
        def __init__(self):
            super().__init__()
            self.scripts=[]
        def handle_starttag(self,tag,attrs):
            args=dict(attrs)
            if tag=='script' and args.get('src'): self.scripts.append(args['src'])
    links=Links()
    links.feed(html)
    sources=[(BASE,html)]
    for src in links.scripts:
        target=urljoin(BASE,src)
        if urlsplit(target).netloc==urlsplit(BASE).netloc:
            sources.append((target,read(target)))
    for ref,body in sources:
        refs=set(re.findall(r"""["']([^"'<>\n]{1,250}?(?:\.json|\.csv|\.pdf)(?:\?[^"']*)?)["']""",body,re.I))
        datarefs=[x for x in refs if not '.pdf' in x.lower()]
        relevant=[x for x in refs if '639' in x and any(str(y) in x for y in range(2023,2026))]
        print('Arquivo EduQA:',ref,'· recursos de dados:',sorted(datarefs)[:12])
        for item in sorted(relevant)[:35]: print('Português 639:',urljoin(ref,item))
        if not (datarefs or relevant):
            for m in list(re.finditer(r'\b(?:fetch\(|\.json\b|\.pdf\b)',body,re.I))[:7]:
                print('Referência documental:',re.sub(r'\s+',' ',body[max(0,m.start()-65):m.end()+100]))

if __name__=='__main__':
    data=json.loads((ROOT/'exame/aula/arquivo.json').read_text(encoding='utf-8'))
    assert len(data['provas'])==6
    try:
        inspect_archive()
    except (OSError,ValueError) as error:
        print('Não foi possível consultar o catálogo externo:',error)
