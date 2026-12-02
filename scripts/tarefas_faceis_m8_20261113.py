#!/usr/bin/env python3
"""13/11/2026: as duas tarefas do M8 (m8-u1 e m8-u2) «mais fáceis de fazer», com tudo o que fala delas a usar as mesmas palavras.

O docente aprovou o molde das tarefas «mais fáceis de fazer», publicado no M3 (pedido #201, camada tarefas_faceis_m3_20261112) e
levado ao M1 (#203), ao M5 (#204), ao M6 (#205) e ao M7 (#206, camada tarefas_faceis_m7_20261113). Esta camada leva o mesmo molde ao
M8. Cada tarefa é a mesma (as mesmas ordens, os mesmos temas A e B, o mesmo total de palavras, os mesmos critérios da grelha); muda
só a forma.

Constrói scripts/tarefas_faceis_m8_20261113.json, a camada literal tarefas_faceis_m8_20261113, que se aplica com
scripts/aplicar_trocas.py; o manifesto fica em tests/fixtures/tarefas-faceis-m8-edits-20261113.json:

  python3 scripts/tarefas_faceis_m8_20261113.py
  python3 scripts/aplicar_trocas.py scripts/tarefas_faceis_m8_20261113.json \\
      --manifesto tests/fixtures/tarefas-faceis-m8-edits-20261113.json \\
      --base-commit f8959def7249a79865345782c813e3e49553acff --nota "…"

Fica no topo da pilha (scripts/verificar_camadas.py, LAYERS[0]), por cima das tarefas do M7 mais fáceis de fazer
(tarefas_faceis_m7_20261113), com a qual partilha um ficheiro: os dados das grelhas (docs/pedagogia/grelhas-tarefas-20261027.json),
que também partilha com as camadas das tarefas do M6, do M5, do M1 e do M3. Partilha ficheiros também com a revisão dos enunciados
(tarefas_claras_20261110), com a decisão 152 no M8 (cuidado_m8_20261112) e com as camadas mais antigas do índice, do mapa, do guia e
do portefólio: todas a desfazem primeiro.

Ficheiros (13):
- os dados: docs/pedagogia/tarefas-escolha/m8-u1.json e m8-u2.json (a chave nova «facil», de onde sai a página; as chaves antigas
  ficam como estavam, para a leitura histórica das camadas de baixo) e docs/pedagogia/grelhas-tarefas-20261027.json
  («autoavaliacao_so_tua», «correcao_estreita» e «trocas_aluno» nas grelhas da m8-u1 e da m8-u2: «plano» onde dizia «núcleo» e
  «núcleo de planificação», «duas linhas finais» onde dizia «síntese», «a letra do tema», «onde leste os poemas» ou «o conto» onde
  dizia «a edição consultada», «posição» onde a grelha da m8-u2 dizia «tese», e a frase do que não conta para as palavras);
- as páginas: tarefas/m8-u1/ e tarefas/m8-u2/ (enunciado, grelha/ e correcao/);
- as páginas do módulo que falam da aula de tarefa: m8/guia-da-tarefa-m8/ (10 minutos de leitura e 55 de produção em vez de 5 e 60,
  no texto e nos quatro blocos; «plano» em vez de «núcleo»; a frase do que não conta para as palavras; os poemas leem-se antes da aula,
  onde os cartões «O texto» e «Outra leitura» das lições F04 e F05 dizem, e não «nas lições F04 e F05», que só citam alguns versos; sem a «Autoavaliação» que se copiava para o Teams e sem «pergunta ao teu
  par de trabalho»: a regra passa a chamar-se «Dois antes de mim»), m8/portefolio-do-modulo-m8/ (saem «autoavaliação /20» e
  «trabalho de equipa», sem nada no lugar; «plano» e «duas linhas finais» onde dizia «núcleo» e «duas linhas de síntese»),
  m8/index.html («tema A ou B, plano, texto» onde dizia «planificação, tema A ou B», três vezes) e m8/mapa-do-modulo-m8/ («As duas
  linhas finais fazem parte da entrega» onde dizia «A síntese faz parte da entrega»).

Os aquecimentos da m8-u1 e da m8-u2 (dados e páginas) não mudam: já diziam «Dez minutos», não falam do núcleo nem dos 60 minutos, e
os seus casos inventados (a janela que bebe ou mede a manhã; Inês e o convite) são os que os exemplos do enunciado novo usam.

DIREITOS DE AUTOR (decisão do docente para todo o M8): os textos destas duas tarefas ainda têm direitos de autor e não se copiam para
a página. As datas vêm das lições: Eugénio de Andrade morre em 2005 (lição F04, «Linha de vida»), Ana Luísa Amaral em 2022 (lição
F05, «Linha de vida») e Maria Judite de Carvalho em 1998 (lição F08, «O essencial»: 1921–1998). Cada texto tem um bloco «Onde está o
texto» com as citações curtas que as lições do M8 já publicam, letra a letra, e a linha de fonte, sem número de página. 14/11/2026:
a linha de fonte só diz «lê-se no manual» onde uma lição o confirma («As Palavras»: a lição F04 manda usar «a edição do manual»;
«George»: a lição F12 manda usar «a passagem do manual»); para «Adeus», «Prece no Mediterrâneo» e «A verdade histórica» diz que
cartão da lição F04 ou F05 indica onde ler o poema completo. O primeiro cartão da m8-u1 manda ler os poemas antes da aula, como
o enunciado de antes e o guia:
- m8-u1, Texto 1, «As Palavras»: «São como um cristal, / as palavras.» (lição F04, «Para entender»);
- m8-u1, Texto 2, «Adeus»: os dois versos do cartão «Outra leitura» da lição F04;
- m8-u1, Texto 3, «Prece no Mediterrâneo»: «Em vez de peixes, Senhor, / dai-nos a paz» (lição F05, «O essencial»);
- m8-u1, Texto 4, «A verdade histórica»: os quatro versos do cartão «Outra leitura» da lição F05;
- m8-u2, Texto 1, «George»: o recorte de 25 palavras do cartão «Lê de perto» da lição F16.
Nada veio de fora das lições e não há imagens. O dossiê antigo de cada tarefa (as ligações para as publicações dos poemas e para a
DGE, e as condições de consulta) deixa de aparecer na página: as condições passaram a alíneas e a linhas de ajuda do plano e do
texto; as ligações continuam nas lições F04, F05 e F16, para onde a página remete. A chave «dossie» fica nos dados, igual.

Decisões do docente (as mesmas do M3, do M1, do M5, do M6 e do M7): «com consulta» quer dizer lições do site, caderno e dicionário, e
diz-se uma vez, no primeiro cartão; tempos 10 (aquecimento), 10 (leitura), 55 (produção) e 15 (revisão e entrega), 90 no total; os
versos e as passagens citados ou copiados não contam para as palavras (a mesma frase no enunciado, na grelha e no guia); a
autoavaliação da grelha é só para o aluno e não se entrega; o aquecimento é o primeiro passo, com uma só ligação; quando o enunciado
troca uma palavra por outra mais simples, a grelha, a correção, o guia, o índice e o mapa usam a mesma; o apoio (exemplos com outro
caso) fica em desdobrável fechado no ecrã e não sai em papel; a verificação final tem no máximo 10 perguntas de sim ou não.

Os exemplos (regra do docente: sempre com outro caso, sem frases dos textos da tarefa, sem dar feita nenhuma alínea): na m8-u1, os
dois textos inventados do aquecimento («A janela bebe a manhã.» e «A janela mede a manhã.»); na m8-u2, o caso inventado do
aquecimento (Inês e o convite para cantar). 14/11/2026: as frases dos exemplos não
repetem nenhuma resposta do aquecimento (nem a resposta certa da pergunta opcional, que é também um cartão do aquecimento): a
objeção do exemplo da m8-u2 é outra («ensaiar em voz baixa» como receio), e nenhuma frase do aquecimento aparece já preenchida.

O molde ganhou chaves opcionais (scripts/tarefa_facil.py): num bloco «onde_esta», «citacoes» (e «nomes» e «lista» opcionais); no
material de um tema e no material dos dois temas, «onde» (uma lista de blocos). A folha assets/task-textos.css ganhou as regras das
citações (versão facil-12, que só as duas páginas do M8 pedem). As páginas do M3, do M1, do M5, do M6 e do M7 saem iguais, byte a
byte.

O que NÃO muda: as outras tarefas, as suas grelhas, correções e aquecimentos (saem dos mesmos geradores, iguais byte a byte); os
critérios, os níveis, os exemplos e os pontos das grelhas da m8-u1 e da m8-u2 (as trocas de palavras fazem-se só ao escrever as
páginas); os aquecimentos do M8; as lições.

O script tira as trocas da diferença entre a base (cada ficheiro com esta camada desfeita pelo manifesto; antes de haver manifesto,
o ficheiro no commit de base, lido com git) e a árvore: pode voltar a correr depois de a camada estar aplicada e dá o mesmo JSON.
Para mudar uma página ou os dados por baixo desta camada: muda-se a árvore, voltam a gerar-se as páginas e corre-se «python3
scripts/tarefas_faceis_m8_20261113.py --base-do-commit» (a base lê-se do commit de base, porque o manifesto antigo já não confere), e
depois scripts/aplicar_trocas.py, que reescreve o manifesto. Confere, antes de escrever: que os geradores, com os dados da árvore,
dão as páginas da árvore e, com os dados da base, as páginas da base (as seis: enunciado, grelha e versão de correção de cada
tarefa); e cada ficheiro como scripts/aplicar_trocas.py o vai conferir (da base para o resultado e de volta, letra a letra).

As camadas de baixo desfazem primeiro esta: scripts/verificar_camadas.py (LAYERS[0]), tests/auditoria_20261028.py,
scripts/desligar_sala.py, scripts/tarefas_claras_historico.py e as bases das camadas que partilham ficheiros com ela.
"""
import difflib
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from caderno_modulo import undo_for_path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from aplicar_trocas import processar, TrocaFalhou  # noqa: E402

CAMADA = ROOT / 'scripts/tarefas_faceis_m8_20261113.json'
MANIFESTO = ROOT / 'tests/fixtures/tarefas-faceis-m8-edits-20261113.json'
BASE_COMMIT = 'f8959def7249a79865345782c813e3e49553acff'
NBSP = '\xa0'
SLUGS = ('m8-u1', 'm8-u2')

DADOS_TAREFAS = [f'docs/pedagogia/tarefas-escolha/{s}.json' for s in SLUGS]
DADOS_GRELHAS = 'docs/pedagogia/grelhas-tarefas-20261027.json'
FICHEIROS_DADOS = DADOS_TAREFAS + [DADOS_GRELHAS]
# As páginas que saem dos geradores: com os dados da base dão a página da base; com os da árvore, a da árvore.
PAGINAS = [f'tarefas/{s}/{p}index.html' for s in SLUGS for p in ('', 'grelha/', 'correcao/')]
GUIA, PORTEFOLIO = 'm8/guia-da-tarefa-m8/index.html', 'm8/portefolio-do-modulo-m8/index.html'
INDICE, MAPA = 'm8/index.html', 'm8/mapa-do-modulo-m8/index.html'
MODULO = [GUIA, PORTEFOLIO, INDICE, MAPA]
FICHEIROS = FICHEIROS_DADOS + PAGINAS + MODULO

ACHADOS = {
    'facil': 'O molde «mais fácil de fazer», aprovado pelo docente no M3, chega ao M8: a mesma tarefa, com um pedido por alínea, os '
             'exemplos com outro caso em desdobrável, o primeiro cartão com o que se faz, o que se entrega e o quadro 10/10/55/15, e a '
             'verificação em perguntas de sim ou não.',
    'direitos': 'Decisão do docente para o M8: os poemas e o conto ainda têm direitos de autor e não se copiam; cada um tem um bloco '
                '«Onde está o texto», só com as citações curtas que as lições já publicam, letra a letra, e a remissão para o manual, '
                'sem número de página.',
    'junto': '«Tudo junto» (decisão do docente): as mesmas palavras do enunciado novo («plano» em vez de «núcleo» e de «planificação»; '
             '«duas linhas finais» em vez de «síntese»; «a letra do tema»; «onde leste os poemas» ou «o conto» em vez de «a edição '
             'consultada»; «posição» em vez de «tese»; a mesma frase do que não conta para as palavras).',
    'tempos': 'Tempos decididos pelo docente: 10 minutos de aquecimento, 10 de leitura, 55 de produção e 15 de revisão e entrega, '
              'iguais em todos os sítios onde aparecem.',
    'auto': 'Decisão do docente: a autoavaliação da grelha é só para o aluno e não se entrega; a versão de correção fica com a nota e '
            'o comentário do docente.',
    'sem_auto': 'Decisão do docente (13/11/2026): no guia da tarefa, a «Autoavaliação» que se copiava para o Teams sai, porque a '
                'autoavaliação é só para o aluno e não se entrega; o plano, as notas e a lista de verificação continuam a copiar-se.',
    'sem_par': 'Decisão do docente (13/11/2026): não há trabalho de grupo nem de pares; a regra fica com os dois primeiros passos '
               '(«Dois antes de mim»).',
    'manual': 'Os poemas da unidade 1 não estão nas lições F04 e F05, que só citam alguns versos: leem-se antes da aula, onde os '
              'cartões «O texto» e «Outra leitura» dessas lições dizem.',
    'sem_equipa': 'Decisão do docente (13/11/2026): não há trabalho de grupo nem de pares, e a autoavaliação não se entrega; no '
                  'portefólio do módulo saem «trabalho de equipa» e «autoavaliação /20», sem nada no lugar.',
}


def ler(rel):
    # 14/11/2026: por cima desta camada fica a das tarefas do M9 mais fáceis de fazer (tarefas_faceis_m9_20261114), que também muda
    # os dados das grelhas: desfaz-se primeiro, com contagem estrita, quando o ficheiro a traz (a «árvore» desta camada é o
    # ficheiro como ela o deixou).
    texto = (ROOT / rel).read_bytes().decode('utf-8')
    texto = undo_for_path(rel, texto)
    # 15/11/2026: e, antes de todas, a fila final (fila_final_20261115), que muda o portefólio do M4 e do M8, o guia da tarefa do M2 e
    # outras páginas que estas camadas também mudam: desfaz-se primeiro, com contagem estrita.
    fila_final = ROOT / 'tests/fixtures/fila-final-edits-20261115.json'
    if fila_final.is_file():
        for e in reversed(json.loads(fila_final.read_text('utf-8'))['files'].get(rel, {}).get('edits', [])):
            if texto.count(e['new']) != e['occurrences']:
                raise SystemExit(f'{rel}: a fila final já não confere ({e["location"]})')
            texto = texto.replace(e['new'], e['old'])
    # 15/11/2026: e por cima de todas fica a das duas linhas finais em vez da síntese integrada (sintese_duas_linhas_20261115), que muda
    # os índices, os portefólios, os mapas e o guia da tarefa do M1, do M3, do M5, do M6, do M7 e do M8: desfaz-se antes de todas, com
    # contagem estrita.
    sintese = ROOT / 'tests/fixtures/sintese-duas-linhas-edits-20261115.json'
    if sintese.is_file():
        for e in reversed(json.loads(sintese.read_text('utf-8'))['files'].get(rel, {}).get('edits', [])):
            if texto.count(e['new']) != e['occurrences']:
                raise SystemExit(f'{rel}: as duas linhas finais em vez da síntese integrada já não conferem ({e["location"]})')
            texto = texto.replace(e['new'], e['old'])
    # 15/11/2026: e por cima da do M9 fica a da tarefa m4-u2 com «Tema A ou B» e o acerto do M8 (tarefa_m4u2_tema_b_20261115), que também
    # muda os dados das grelhas: desfaz-se antes da do M9, com contagem estrita.
    m4u2 = ROOT / 'tests/fixtures/tarefa-m4u2-tema-b-edits-20261115.json'
    if m4u2.is_file():
        for e in reversed(json.loads(m4u2.read_text('utf-8'))['files'].get(rel, {}).get('edits', [])):
            if texto.count(e['new']) != e['occurrences']:
                raise SystemExit(f'{rel}: a tarefa m4-u2 com «Tema A ou B» já não confere ({e["location"]})')
            texto = texto.replace(e['new'], e['old'])
    m9 = ROOT / 'tests/fixtures/tarefas-faceis-m9-edits-20261114.json'
    if m9.is_file():
        for e in reversed(json.loads(m9.read_text('utf-8'))['files'].get(rel, {}).get('edits', [])):
            if texto.count(e['new']) != e['occurrences']:
                raise SystemExit(f'{rel}: as tarefas do M9 mais fáceis de fazer já não conferem ({e["location"]})')
            texto = texto.replace(e['new'], e['old'])
    return texto


DO_COMMIT = False  # com --base-do-commit: a base lê-se do commit de base (para refazer a camada depois de mudar as páginas)


def base(rel):
    """O texto do ficheiro sem esta camada: desfeita pelo manifesto (da última troca para a primeira, com contagem estrita); se a
    camada estiver por aplicar nesse ficheiro, o ficheiro já é a base. Antes de haver manifesto (ou com --base-do-commit), o
    ficheiro no commit de base."""
    texto = ler(rel)
    if MANIFESTO.is_file() and not DO_COMMIT:
        edits = json.loads(MANIFESTO.read_text('utf-8'))['files'].get(rel, {}).get('edits', [])
        if edits and all(texto.count(e['new']) == 0 and texto.count(e['old']) == e['occurrences'] for e in edits):
            return texto
        for e in reversed(edits):
            if texto.count(e['new']) != e['occurrences']:
                raise SystemExit(f'{rel}: o manifesto desta camada já não confere ({e["location"]})')
            texto = texto.replace(e['new'], e['old'])
        return texto
    r = subprocess.run(['git', 'show', f'{BASE_COMMIT}:{rel}'], cwd=ROOT, capture_output=True)
    if r.returncode:
        raise SystemExit(f'{rel}: sem manifesto e sem o commit de base {BASE_COMMIT[:8]}')
    return r.stdout.decode('utf-8')


def gerar_com(textos):
    """As páginas que os geradores dão com estes dados ({ficheiro de dados: texto}), numa pasta temporária: o enunciado, a grelha e a
    versão de correção de cada uma das duas tarefas."""
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        for rel, texto in textos.items():
            (tmp / rel).parent.mkdir(parents=True, exist_ok=True)
            (tmp / rel).write_bytes(texto.encode('utf-8'))
        codigo = (
            'import sys, json; from pathlib import Path; sys.path.insert(0, "scripts"); tmp = Path(sys.argv[1])\n'
            'import tarefas_escolha as te, grelhas_tarefas as gt\n'
            'te.DADOS = tmp / "docs/pedagogia/tarefas-escolha"; te.GRELHAS = tmp / "docs/pedagogia/grelhas-tarefas-20261027.json"\n'
            'gt.DADOS = tmp / "docs/pedagogia/grelhas-tarefas-20261027.json"\n'
            'grelhas = json.loads(te.GRELHAS.read_text("utf-8"))["tarefas"]\n'
            'for s in ("m8-u1", "m8-u2"):\n'
            '    d = json.loads((te.DADOS / (s + ".json")).read_text("utf-8")); te.tarefa(d, s in grelhas, tmp / "saida")\n'
            '    t = grelhas[s]\n'
            '    for pasta in ("grelha", "correcao"):\n'
            '        html = gt.pagina_aluno(s, t) if pasta == "grelha" else gt.pagina_correcao(s, t)\n'
            '        p = tmp / "saida/tarefas" / s / pasta / "index.html"; p.parent.mkdir(parents=True, exist_ok=True)\n'
            '        p.write_text(html, "utf-8", newline="\\n")\n')
        r = subprocess.run([sys.executable, '-c', codigo, str(tmp)], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
        if r.returncode:
            raise SystemExit('os geradores falharam: ' + r.stdout + r.stderr)
        return {rel: (tmp / 'saida' / rel).read_bytes().decode('utf-8') for rel in PAGINAS}

# ---------- da diferença às trocas ----------

_PEDACOS = re.compile(r'<[^<>]*>|[^<>\s]+\s*|\s+|.', re.S)
_FRONTEIRA = ' \n<>"'
_JUNTAR = 160  # diferenças a menos desta distância ficam na mesma troca (uma página refeita dá poucas trocas, grandes)


def diferencas(a, b):
    """Os intervalos que mudam, [(a0, a1, b0, b1)], pela ordem do texto. O princípio e o fim iguais ficam de fora antes de comparar."""
    p = 0
    while p < len(a) and p < len(b) and a[p] == b[p]:
        p += 1
    s = 0
    while s < len(a) - p and s < len(b) - p and a[len(a) - 1 - s] == b[len(b) - 1 - s]:
        s += 1
    # recua até uma fronteira, para os pedaços do meio começarem e acabarem em palavras inteiras
    while p > 0 and a[p - 1] not in _FRONTEIRA:
        p -= 1
    while s > 0 and a[len(a) - s] not in _FRONTEIRA:
        s -= 1
    ma, mb = a[p:len(a) - s], b[p:len(b) - s]
    pa, pb = _PEDACOS.findall(ma), _PEDACOS.findall(mb)
    assert ''.join(pa) == ma and ''.join(pb) == mb
    ia, ib = [p], [p]
    for x in pa:
        ia.append(ia[-1] + len(x))
    for x in pb:
        ib.append(ib[-1] + len(x))
    out = []
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, pa, pb, autojunk=False).get_opcodes():
        if op == 'equal':
            continue
        a0, a1, b0, b1 = ia[i1], ia[i2], ib[j1], ib[j2]
        while a0 < a1 and b0 < b1 and a[a0] == b[b0]:
            a0, b0 = a0 + 1, b0 + 1
        while a1 > a0 and b1 > b0 and a[a1 - 1] == b[b1 - 1]:
            a1, b1 = a1 - 1, b1 - 1
        if out and a0 - out[-1][1] < _JUNTAR:
            out[-1] = (out[-1][0], a1, out[-1][2], b1)
        else:
            out.append((a0, a1, b0, b1))
    return out


def trocas_do_texto(a, b):
    """[(antigo, novo)]: cada diferença alargada, dos dois lados, até à fronteira seguinte de palavra ou de etiqueta, até o antigo
    ser único na base e o novo único no resultado, sem se sobrepor a outra."""
    hs = diferencas(a, b)

    def alargar(h):
        a0, a1, b0, b1 = h
        k = 1
        while a0 - k > 0 and a[a0 - k] not in _FRONTEIRA:
            k += 1
        k = min(k, a0)
        a0, b0 = a0 - k, b0 - k
        k = 1
        while a1 + k < len(a) and a[a1 + k - 1] not in _FRONTEIRA:
            k += 1
        k = min(k, len(a) - a1)
        return a0, a1 + k, b0, b1 + k

    def serve(h):
        antigo, novo = a[h[0]:h[1]], b[h[2]:h[3]]
        return (bool(antigo) and bool(novo) and a.count(antigo) == 1 and a.count(novo) == 0 and b.count(novo) == 1
                and b.replace(novo, '\0').count(antigo) == 0)

    def juntar(hs):
        out = []
        for h in sorted(hs):
            if out and h[0] <= out[-1][1]:
                o = out[-1]
                out[-1] = (o[0], max(o[1], h[1]), o[2], max(o[3], h[3]))
            else:
                out.append(h)
        return out

    hs = [alargar(h) for h in hs]
    for _ in range(2000):
        hs = juntar(hs)
        maus = [k for k, h in enumerate(hs) if not serve(h)]
        if not maus:
            for h in hs:
                assert a[:h[0]].endswith(b[max(0, h[2] - 20):h[2]][-10:]) or h[0] < 10
            return [(a[h[0]:h[1]], b[h[2]:h[3]]) for h in hs]
        for k in maus:
            hs[k] = alargar(hs[k])
    raise SystemExit('não encontrei contexto que torne as trocas únicas')


def _visivel(s):
    s = re.sub(r'data:image/[a-z]+;base64,[A-Za-z0-9+/=]+', '…', s)
    s = s.replace('\\"', '"').replace('<\\/', '</').replace('\\n', ' ')
    s = re.sub(r'^[^<>]*>|<[^<>]*$', ' ', s)
    s = re.sub(r'<[^<>]*>', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


def nome(rel):
    m = re.search(r'm(\d)-u(\d)', rel)
    u = f'M{m.group(1)}-U{m.group(2)}' if m else 'M8'
    if rel in DADOS_TAREFAS:
        return f'Tarefa da {u}, os dados do enunciado'
    if rel == DADOS_GRELHAS:
        return 'Grelhas das tarefas (M8-U1 e M8-U2), os dados'
    if rel == INDICE:
        return 'Índice do M8'
    if rel == MAPA:
        return 'Mapa do módulo M8'
    if rel == GUIA:
        return 'Guia da tarefa do M8'
    if rel == PORTEFOLIO:
        return 'Portefólio do módulo M8'
    return {'grelha': f'Grelha do aluno da {u}', 'correcao': f'Versão de correção da {u}'}.get(rel.split('/')[2], f'Enunciado da {u}')


def categorias(rel, antigo, novo):
    cs = set()
    if rel in (INDICE, MAPA):
        return ['junto']
    if rel in DADOS_TAREFAS or rel in ('tarefas/m8-u1/index.html', 'tarefas/m8-u2/index.html'):
        cs |= {'facil', 'direitos', 'tempos', 'junto', 'auto'}
    elif rel == DADOS_GRELHAS or '/grelha/' in rel or '/correcao/' in rel:
        if 'autoavalia' in novo or 'Aluno</th>' in antigo or 'Diferença entre' in antigo or '<td></td><td></td><td></td>' in antigo:
            cs.add('auto')
        if 'trocas_aluno' in novo or not cs:
            cs.add('junto')
    elif rel == GUIA:
        if 'Autoavaliação' in antigo or 'AUTOAVALIAÇÃO' in antigo or 'autoavaliação' in antigo or 'dataset.auto' in antigo or 'r-auto' in antigo:
            cs.add('sem_auto')
        if 'par de trabalho' in antigo:
            cs.add('sem_par')
        if re.search(r'(5|60|10|55)(' + NBSP + r'| )min|BLOCOS|\[5, |\[60, ', antigo + novo):
            cs.add('tempos')
        if 'nas lições F04 e F05' in antigo:
            cs.add('manual')
        if 'núcleo' in antigo or 'Não contam para as palavras' in novo or not cs:
            cs.add('junto')
    elif rel == PORTEFOLIO:
        if 'trabalho de equipa' in antigo or 'autoavaliação' in antigo:
            cs.add('sem_equipa')
        if 'núcleo' in antigo or 'síntese' in antigo or not cs:
            cs.add('junto')
    assert cs, rel
    return [c for c in ACHADOS if c in cs]


def trocas_do_ficheiro(rel, a, b):
    trocas = []
    for antigo, novo in trocas_do_texto(a, b):
        trecho = _visivel(novo)
        trecho = trecho if len(trecho) <= 90 else trecho[:88].rstrip() + '…'
        trocas.append({'ficheiro': rel, 'local': f'{nome(rel)}: «{trecho}»', 'antigo': antigo, 'novo': novo, 'ocorrencias': 1,
                       'achado': '13/11/2026: ' + ' '.join(ACHADOS[c] for c in categorias(rel, antigo, novo))})
    return trocas


def construir():
    """Devolve (trocas, {ficheiro: (base, final)})."""
    finais = {rel: (base(rel), ler(rel)) for rel in FICHEIROS}
    if all(a == b for a, b in finais.values()):
        raise SystemExit('a camada não está aplicada nesta árvore: aplica-a com scripts/aplicar_trocas.py e o JSON que já existe')
    # Os geradores dão as páginas da árvore com os dados da árvore, e as da base com os dados da base.
    for k, quando in ((1, 'da árvore'), (0, 'da base')):
        geradas = gerar_com({rel: finais[rel][k] for rel in FICHEIROS_DADOS})
        for rel in geradas:
            if geradas[rel] != finais[rel][k]:
                raise SystemExit(f'{rel}: com os dados {quando}, os geradores não dão a página {quando}')
    todas = []
    for rel in FICHEIROS:
        a, b = finais[rel]
        if a == b:
            raise SystemExit(f'{rel}: nada muda')
        trocas = trocas_do_ficheiro(rel, a, b)
        lista = list(enumerate(trocas, 1))
        try:
            for texto in (a, b):
                x, y, _ = processar(rel, lista, texto)
                assert x == a and y == b
        except (TrocaFalhou, AssertionError) as erro:
            raise SystemExit(f'{rel}: as trocas não conferem: {erro}')
        todas += trocas
    return todas, finais


def main():
    global DO_COMMIT
    DO_COMMIT = '--base-do-commit' in sys.argv[1:]
    todas, finais = construir()
    CAMADA.write_text(json.dumps(todas, ensure_ascii=False, indent=1) + '\n', 'utf-8')
    print(f'{len(todas)} trocas em {len(finais)} ficheiros: {CAMADA.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
