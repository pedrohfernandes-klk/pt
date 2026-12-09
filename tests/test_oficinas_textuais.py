import json
import unittest
from html.parser import HTMLParser
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class Pagina(HTMLParser):
    def __init__(self, caminho):
        super().__init__()
        self.ids = []
        self.ligacoes = []
        self.formas = []
        self.unidade = None
        self.feed(caminho.read_text(encoding='utf-8'))

    def handle_starttag(self, tag, attrs):
        atributos = dict(attrs)
        ident = atributos.get('id', '')
        if tag == 'section' and ident in ('u1', 'u2', 'u3'):
            self.unidade = ident
        if tag == 'section' and atributos.get('data-unidade'):
            self.unidade = atributos['data-unidade']
        if tag == 'blockquote':
            for classe in atributos.get('class', '').split():
                if classe in ('excerto-prosa', 'excerto-verso', 'excerto-teatro'):
                    self.formas.append((self.unidade, classe.removeprefix('excerto-')))
        if 'id' in atributos:
            self.ids.append(atributos['id'])
        if tag == 'a' and 'href' in atributos:
            self.ligacoes.append(atributos['href'])


class OficinasTextuais(unittest.TestCase):
    def test_passagens_da_farsa_e_regresso_da_projecao(self):
        edicao = Pagina(ROOT / 'obras/ler/ines/peca.html')
        aula = Pagina(ROOT / 'm2/estudo/aula/index.html')
        for uid in ('u1', 'u2'):
            with self.subTest(unidade=uid):
                convite = 'escrita-m2-' + uid
                painel = uid + '-escrita-cena'
                self.assertEqual(edicao.ids.count(convite), 1)
                self.assertIn('../../../m2/estudo/aula/#' + painel, edicao.ligacoes)
                self.assertEqual(aula.ids.count(painel), 1)
                self.assertIn('../../../obras/ler/ines/peca.html#' + convite, aula.ligacoes)

    def test_percursos_fontes_e_fichas(self):
        oficinas = json.loads((ROOT / 'scripts/oficinas_textuais.json').read_text(encoding='utf-8'))
        self.assertEqual(len(oficinas), 20)
        for codigo, item in oficinas.items():
            with self.subTest(unidade=codigo):
                mod, uid = codigo.split('-')
                pasta = ROOT / mod / 'estudo'
                caderno = Pagina(pasta / 'index.html')
                aula = Pagina(pasta / 'aula/index.html')
                self.assertEqual(caderno.ids.count(uid + '-oficina-de-leitura'), 1)
                self.assertEqual(caderno.ids.count(uid + '-diagrama'), 1)
                self.assertEqual(aula.ids.count(uid + '-oficina'), 1)
                self.assertIn('aula/#' + uid + '-oficina', caderno.ligacoes)
                # Cada excerto conserva a forma literária indicada na fonte, nas duas vistas.
                for pagina in (caderno, aula):
                    self.assertIn((uid, item['forma']), pagina.formas)
                self.assertTrue(item['materia']['paginas'])
                self.assertTrue(item['imagens'])
                for doc in item['imagens']:
                    for chave in ('imagem', 'miniatura', 'ampliada'):
                        if chave in doc:
                            self.assertTrue((ROOT / doc[chave]).is_file(), doc[chave])
                    self.assertTrue(doc['alt'].strip())
                    self.assertTrue(doc['credito'].strip())
                    self.assertTrue(doc['fonte'].startswith('https://'))
                pdf = f'oficina-{codigo}.pdf'
                self.assertIn(f'../../{mod}/estudo/{pdf}', caderno.ligacoes)
                self.assertTrue((pasta / pdf).read_bytes().startswith(b'%PDF-'))


if __name__ == '__main__':
    unittest.main()
