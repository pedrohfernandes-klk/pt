"""Reúne relações textuais dos cadernos no índice de esquemas e nos anos do curso."""
import argparse
import json
import re
from html import escape
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
FONTES = SITE / "scripts" / "introducoes"
ASSUNTOS = {
    "m1-u1": "Martim Codax", "m1-u2": "Fernão Lopes",
    "m2-u1": "A postura de Pêro Marques", "m2-u2": "O aparte do Moço",
    "m3-u1": "A lírica de Camões", "m3-u2": "Os Lusíadas",
    "m4-u1": "O sermão de Vieira", "m4-u2": "Frei Luís de Sousa",
    "m4-u3": "O sal na pregação de Vieira", "m5-u1": "Amor de Perdição",
    "m5-u2": "Os Maias", "m6-u1": "Antero de Quental", "m6-u2": "Cesário Verde",
    "m7-u1": "Autopsicografia", "m7-u2": "Alberto Caeiro", "m7-u3": "Mensagem",
    "m8-u1": "Eugénio de Andrade", "m8-u2": "George",
    "m9-u1": "Blimunda e Baltasar", "m9-u2": "Os trabalhadores de Mafra"
}
MARCA = re.compile(r"<!-- leituras-em-dialogo:[\w-]+ -->.*?<!-- /leituras-em-dialogo -->", re.S)


def liga(k):
    m, u = k.split("-")
    return f'../../{m}/estudo/#{u}-dialogo'


def mapa(relacoes):
    linhas = []
    for r in relacoes:
        a, b = r["unidades"]
        m, u = a.split("-")
        n, v = b.split("-")
        linhas.append(
            '<li><div class="par-obras"><span>' + escape(ASSUNTOS[a]) +
            '</span><span class="traco-par" aria-hidden="true"></span><span>' +
            escape(ASSUNTOS[b]) + '</span></div><h3><a href="' + liga(a) + '">' +
            escape(r["titulo"]) + '</a></h3><p>Módulo ' + m[1:] + ', unidade ' + u[1:] +
            ' · Módulo ' + n[1:] + ', unidade ' + v[1:] + '</p></li>')
    return ('<section id="em-dialogo" class="arquivo-dialogos" aria-labelledby="dialogos-titulo">' +
            '<h2 id="dialogos-titulo">Leituras em diálogo</h2><p>Escolhe uma pergunta. No caderno, ' +
            'compara as duas passagens, testa a tua interpretação e abre a obra que quiseres seguir.</p>' +
            '<ul>' + ''.join(linhas) + '</ul></section>')


def inserir(s, alvo, chave, html):
    if s.count(alvo) != 1:
        raise ValueError(f"{chave}: esperava uma ocorrência de {alvo!r}")
    return s.replace(alvo, f'<!-- leituras-em-dialogo:{chave} -->' + html +
                     '<!-- /leituras-em-dialogo -->' + alvo)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verificar", action="store_true")
    args = parser.parse_args()
    relacoes = json.loads((FONTES / 'relacoes.json').read_text(encoding="utf-8"))
    for pos in ('obras/percursos/index.html','index.html','1/index.html','2/index.html','3/index.html'):
        p = SITE / pos
        origem = p.read_bytes().decode('utf-8')
        s = MARCA.sub('', origem)
        if pos.startswith('obras/'):
            s = inserir(s, '</head>', 'estilo', '<link rel="stylesheet" href="../../assets/leituras-em-dialogo.css">')
            s = inserir(s, '<a href="#ano-10">', 'saltar', '<a href="#em-dialogo">Comparar duas obras</a>')
            s = inserir(s, '</main>', 'mapa', mapa(relacoes))
        elif pos == 'index.html':
            s = inserir(s, '<a href="atlas/">', 'inicio', '<a href="obras/percursos/#em-dialogo">Comparar duas obras</a>')
        else:
            s = inserir(s, '<p id="exame-fim-de-ano">', 'ano', '<p><a href="../obras/percursos/#em-dialogo">Comparar obras de anos diferentes</a></p>')
        if s != origem:
            if args.verificar:
                raise SystemExit(f"É preciso gerar {pos}")
            p.write_bytes(s.encode('utf-8'))


if __name__ == "__main__":
    main()
