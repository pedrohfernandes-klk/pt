# 03/11/2026: desfaz piloto M4, F0, créditos publicados e lote 2; asserções intactas.
# 02/11/2026: desfaz o lote 2 antes da base publicada; mesmas asserções.
"""01/11/2026: decisões 20 a 25 nas tarefas e nos guias do M8 e M9."""
from pathlib import Path
import json
import re
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]


class TasksM89(unittest.TestCase):
    # 01/11/2026: a sobreposição do percurso abre vazia, sem copiar o arquivo nem os pesos.
    def test_sobreposicao_sem_arquivo_duplicado(self):
        for m in range(1, 10):
            s = (ROOT / f'm{m}/index.html').read_text('utf-8')
            self.assertEqual(s.count('id="arquivo-percurso"'), 1, m)
            for script in re.findall(r'<script\b[^>]*>.*?</script>', s, re.S):
                if 'd.innerHTML=' in script:
                    self.assertNotIn('avaliacao-tarefas', script, m)
                    self.assertNotIn('id="arquivo-percurso"', script, m)

    def test_extras_sem_exemplos_e_quatro_blocos(self):
        for m in (8, 9):
            s = (ROOT / f'm{m}/guia-da-tarefa-m{m}/index.html').read_text('utf-8')
            extras, _ = json.JSONDecoder().raw_decode(s.split('T=', 1)[1])
            self.assertTrue(extras)
            for extra in extras:
                self.assertTrue(extra['extra'])
                self.assertFalse({'exemplo', 'fraco'} & extra.keys())
            blocks, _ = json.JSONDecoder().raw_decode(s.split('BLOCOS=', 1)[1])
            # 13/11/2026: no guia do M8, os tempos decididos pelo docente (camada tarefas_faceis_m8_20261113): 10 de aquecimento, 10 de
            # leitura, 55 de produção e 15 de revisão e entrega; no do M9, os de sempre. Nos dois, os quatro blocos somam 90 minutos.
            # 14/11/2026: no guia do M9, também os tempos decididos pelo docente (camada tarefas_faceis_m9_20261114).
            self.assertEqual([x[0] for x in blocks], [10, 10, 55, 15])
            self.assertEqual(sum(x[0] for x in blocks), 90)
            self.assertIn('Extras sem nota', s)
            # 01/11/2026: a dobra do arquivo mostra um só sinal também no Safari
            self.assertIn('#arquivo-producoes>summary::-webkit-details-marker{display:none}', s)

    # 01/11/2026: o número de aulas do «Neste módulo» conta os passos da unidade, como no M1 e no M7.
    def test_neste_modulo_conta_os_passos(self):
        for m in (8, 9):
            s = (ROOT / f'm{m}/index.html').read_text('utf-8')
            U, _ = json.JSONDecoder().raw_decode(s[s.find('U=[') + 2:])
            aulas = [int(n) for n in re.findall(r'<span data-prog="">0 de (\d+) (?:aulas feitas|passos)</span>', s)]
            self.assertEqual(aulas, [len(u['passos']) for u in U])

    def test_pesos_coerentes_e_entregas_das_duas_unidades(self):
        for m in (8, 9):
            for path in (f'm{m}/index.html', f'm{m}/guia-da-tarefa-m{m}/index.html', f'm{m}/mapa-do-modulo-m{m}/index.html'):
                s = (ROOT / path).read_text('utf-8')
                weights = re.search(r'<p class="avaliacao-tarefas">(.*?)</p>', s)[1]
                # 12/11/2026: decisão 152 no M9 (achados 0, 1 e 2): também no M9, com a mesma exigência; o ramo dos pesos no
                # parágrafo fica para um módulo que ainda os tenha lá.
                if m in (8, 9):
                    # 12/11/2026: decisão 152 no M8 (achados 0, 1 e 2): no M8, os pesos passam a uma tabela de apoio logo antes do
                    # parágrafo, com espaço que não quebra entre o número e o «%», como no M3 e no M5; o parágrafo fica com o resto. A
                    # mesma exigência: os quatro pesos, por esta ordem e com o componente certo, e nenhum peso fora da tabela.
                    tabela = re.search(r'<table class="apoio-tabela"[^>]*>((?:(?!</table>).)*)</table><p class="avaliacao-tarefas">', s)[1]
                    self.assertEqual(re.findall(r'<th scope="row"[^>]*>([^<]*)</th><td[^>]*>(\d+)\xa0%</td>', tabela),
                                     [('Tarefa da Unidade 1', '30'), ('Tarefa da Unidade 2', '30'), ('Provas rápidas', '10'),
                                      ('Prova escrita', '30')])
                    self.assertNotIn('%', weights)
                else:
                    self.assertEqual(re.findall(r'(\d+) %', weights), ['30', '30', '10', '30'])
                self.assertIn('mesma grelha /20', weights)
            portfolio = (ROOT / f'm{m}/portefolio-do-modulo-m{m}/index.html').read_text('utf-8')
            for u in (1, 2):
                self.assertIn(f'../../tarefas/m{m}-u{u}/', portfolio)
            self.assertNotIn(f'M{m}_Tarefa3', portfolio)

    def test_camada_literal_aplicada_e_reversivel(self):
        r = subprocess.run([sys.executable, 'scripts/aplicar_trocas.py',
                            'scripts/tarefas_m89_20261101.json', '--manifesto',
                            'tests/fixtures/tarefas-m89-edits-20261101.json', '--verificar',
                            # 01/11/2026: conservar as três camadas posteriores sem dispensar o predecessor.
                            # 02/11/2026: e a das tarefas individuais e a da calçada, as mais recentes.
                            # 05/11/2026: a revisão de 5/11 desfaz-se primeiro; as conferências ficam iguais.
                            # 05/11/2026: a tabela dos seis movimentos é a camada mais recente; desfaz-se antes da revisão, com a mesma exigência.
                            # 05/11/2026: o Laboratório do exame (lição, não «leitura de apoio») é a camada mais recente; desfaz-se antes da tabela dos seis movimentos.
                            # 05/11/2026: o contexto de cada sessão do Laboratório do exame (lição e excerto, não «recorte») é a camada mais recente; desfaz-se antes da ligação e das notas do Laboratório do exame.
                            # 05/11/2026: a decisão 154 (os exercícios fazem-se sozinho; nada no texto do aluno depende do docente) é a camada mais recente; desfaz-se antes do contexto do Laboratório do exame, com a mesma exigência.
                            # 06/11/2026: os créditos atrás de um «i» (decisão 153, pedido pt-2) são a camada mais recente, por cima do lote 3 do Atlas e da decisão 154 (junção com o main); desfazem-se primeiro, com a mesma exigência.
                            # 06/11/2026: o desenho comum dos nove índices (decisão 148) é a camada mais recente, por cima dos créditos atrás de um «i»; desfaz-se primeiro, com a mesma exigência.
                            # 07/11/2026: os três acertos dos índices deixados pela decisão 173 são a camada mais recente, por cima do desenho comum dos nove índices; desfazem-se primeiro, com a mesma exigência.
                            # 07/11/2026 (fusão do main 29441e6b no pedido #182): a decisão 152 no M1 (cuidado_m1_20261106) passa a camada mais recente, por cima dos acertos da decisão 173; desfaz-se primeiro, com a mesma exigência.
                            # 07/11/2026: os créditos atrás de um «i» na entrada, nos índices e no Atlas (creditos_i_pt1_20261107, pedido pt-1) passam a camada mais recente, por cima da decisão 152 no M1; desfazem-se primeiro, com a mesma exigência.
                            # 08/11/2026: o cartaz «Ler a cidade» na entrada e o nome novo da secção nas páginas publicadas (cidade_cartaz_20261108) passam a camada mais recente, por cima dos créditos atrás de um «i» do pedido pt-1 (e mudam páginas desta cadeia: a entrada, os índices e a frase da sugestão «continua»); desfazem-se primeiro, com a mesma exigência.
                            # 08/11/2026: a decisão 152 no M2 (cuidado_m2_20261108: tabelas onde há itens paralelos e espaços que não quebram nas lições e páginas do M2, incluindo o índice do módulo) passa a camada mais recente, por cima do cartaz «Ler a cidade» e do nome novo da secção; desfaz-se primeiro, com a mesma exigência.
                            # 08/11/2026: a decisão 152 no M3 (cuidado_m3_20261108: tabelas onde há itens paralelos e espaços que não quebram nas lições e páginas do M3, incluindo o índice, o guia e o mapa do módulo) passa a camada mais recente, por cima da decisão 152 no M2; desfaz-se primeiro, com a mesma exigência.
                            # 08/11/2026: a decisão 152 no M4 (cuidado_m4_20261108: tabelas onde há itens paralelos e espaços que não quebram nas lições e páginas do M4, incluindo o índice, o guia, o mapa e o portefólio do módulo) passa a camada mais recente, por cima da decisão 152 no M3; desfaz-se primeiro, com a mesma exigência.
                            # 08/11/2026: a decisão 152 no M5 (cuidado_m5_20261108: tabelas onde há itens paralelos e espaços que não quebram nas lições e páginas do M5, incluindo o índice, o guia, o mapa e o portefólio do módulo, e nas tarefas, nos aquecimentos e nas grelhas das suas unidades) passa a camada mais recente, por cima da decisão 152 no M4; desfaz-se primeiro, com a mesma exigência.
                            # 08/11/2026: a decisão 152 no M6 (cuidado_m6_20261108: tabelas onde há itens paralelos e espaços que não quebram nas lições e páginas do M6, incluindo o índice, o guia, o mapa e o portefólio do módulo, as páginas «Ler a fundo» e «Pensar devagar», e nas tarefas, nos aquecimentos e nas grelhas das suas unidades) passa a camada mais recente, por cima da decisão 152 no M5; desfaz-se primeiro, com a mesma exigência.
                            # 11/11/2026 (fusão do main 4bf4a053 no pedido #191): a revisão dos enunciados das tarefas (tarefas_claras_20261110, #192) fica entre a decisão 152 no M6, que continua a mais recente e se desfaz primeiro, e a decisão 152 no M5.
                            # 11/11/2026: a decisão 152 no M7 (cuidado_m7_20261111: tabelas onde há itens paralelos e espaços que não quebram nas lições e páginas do M7, incluindo o índice, o guia, o mapa e o portefólio do módulo, as páginas «Ler a fundo», «Olhar» e «Pensar devagar», e nas tarefas, nos aquecimentos e na grelha das suas unidades) passa a camada mais recente, por cima da decisão 152 no M6; desfaz-se primeiro, com a mesma exigência.
                            # 12/11/2026: a decisão 152 no M8 (cuidado_m8_20261112: tabelas onde há itens paralelos e espaços que não quebram nas lições e páginas do M8, incluindo o índice, o guia, o mapa e o portefólio do módulo, as atividades de gramática e de escrita e as tarefas das suas unidades) passa a camada mais recente, por cima da decisão 152 no M7; desfaz-se primeiro, com a mesma exigência.
                            # 12/11/2026: a decisão 152 no M9 (cuidado_m9_20261112: tabelas onde há itens paralelos e espaços que não quebram nas lições e páginas do M9, incluindo o índice, o guia, o mapa e o portefólio do módulo, as páginas «Ler a fundo» e «Pensar devagar», as atividades e as tarefas das suas unidades) passa a camada mais recente, por cima da decisão 152 no M8; desfaz-se primeiro, com a mesma exigência.
                            # 12/11/2026: a decisão 152 no Exame e nas páginas transversais (cuidado_exame_20261112: uma tabela onde havia itens paralelos e espaços que não quebram nas sessões, no laboratório, nas provas em cartões e nos aquecimentos do Exame, nas obras, nas páginas dos anos, no mapa e na entrada) passa a camada mais recente, por cima da decisão 152 no M9; desfaz-se primeiro, com a mesma exigência.
                            # 12/11/2026: a ligação «Treinos» na página principal do Exame (exame_ligacao_treinos_20261112: só a navegação de exame/index.html) passa a camada mais recente, por cima da decisão 152 no Exame e nas páginas transversais; desfaz-se primeiro, com a mesma exigência, sem nada pelo meio.
                            # 12/11/2026: as provas em cartões com os documentos oficiais (exame_provas_oficial_20261112: a secção exame/provas/, as seis lições das provas de 2026 e os seus dados) passam a camada mais recente, por cima da ligação «Treinos» na página principal do Exame; desfaz-se primeiro, com a mesma exigência, sem nada pelo meio.
                            # 12/11/2026: as duas tarefas do M3 mais fáceis de fazer e «tudo junto» no M3 (tarefas_faceis_m3_20261112: os enunciados, as grelhas, as correções e os aquecimentos da m3-u1 e da m3-u2, os seus dados, e o guia, o índice e o mapa do M3) passam a camada mais recente, por cima das provas em cartões com os documentos oficiais; desfaz-se primeiro, com a mesma exigência, sem nada pelo meio.
                            # 13/11/2026: as duas tarefas do M1 mais fáceis de fazer e «tudo junto» no M1 (tarefas_faceis_m1_20261113: os enunciados, as grelhas e as correções da m1-u1 e da m1-u2, os seus dados, e o guia, o índice e o portefólio do M1) passam a camada mais recente, por cima das tarefas do M3 mais fáceis de fazer; desfaz-se primeiro, com a mesma exigência, sem nada pelo meio.
                            # 13/11/2026: as duas tarefas do M5 mais fáceis de fazer e «tudo junto» no M5, com dois acertos do M3 (tarefas_faceis_m5_20261113: os enunciados, as grelhas, as correções e os aquecimentos da m5-u1 e da m5-u2, os seus dados, o guia, o índice, o mapa e o portefólio do M5, o portefólio do M3 e o tema B da m3-u2) passam a camada mais recente, por cima das tarefas do M1 mais fáceis de fazer; desfaz-se primeiro, com a mesma exigência, sem nada pelo meio.
                            # 13/11/2026: por cima das tarefas do M5 mais fáceis de fazer ficam as duas tarefas do M6 mais fáceis de fazer (tarefas_faceis_m6_20261113), a camada mais recente: desfaz-se primeiro, com a mesma exigência, sem nada pelo meio.
                            # 13/11/2026: por cima das tarefas do M6 mais fáceis de fazer ficam as três tarefas do M7 mais fáceis de fazer (tarefas_faceis_m7_20261113), a camada mais recente: desfaz-se primeiro, com a mesma exigência, sem nada pelo meio.
                            # 13/11/2026: por cima das tarefas do M7 mais fáceis de fazer ficam as duas tarefas do M8 mais fáceis de fazer (tarefas_faceis_m8_20261113), a camada mais recente: desfaz-se primeiro, com a mesma exigência, sem nada pelo meio.
                            # 14/11/2026: por cima das tarefas do M8 mais fáceis de fazer ficam as duas tarefas do M9 mais fáceis de fazer (tarefas_faceis_m9_20261114), a camada mais recente: desfaz-se primeiro, com a mesma exigência, sem nada pelo meio.
                            # 15/11/2026: por cima das tarefas do M9 mais fáceis de fazer fica a tarefa m4-u2 com «Tema A ou B» e o acerto do M8 (tarefa_m4u2_tema_b_20261115), a camada mais recente: desfaz-se primeiro, com a mesma exigência, sem nada pelo meio.
                            # 15/11/2026: por cima da tarefa m4-u2 fica «duas linhas finais» em vez de «síntese integrada» (sintese_duas_linhas_20261115), a camada mais recente: desfaz-se primeiro, com a mesma exigência, sem nada pelo meio.
                            # 15/11/2026: por cima de «duas linhas finais» fica a fila final (fila_final_20261115), a camada mais recente: desfaz-se primeiro, com a mesma exigência, sem nada pelo meio.
                            # 15/11/2026: por cima da fila final fica a revisão geral (revisao_geral_20261115), a camada mais recente: desfaz-se primeiro, com a mesma exigência, sem nada pelo meio.
                            '--desfazer-antes', 'tests/fixtures/revisao-geral-edits-20261115.json', '--desfazer-antes', 'tests/fixtures/fila-final-edits-20261115.json', '--desfazer-antes', 'tests/fixtures/sintese-duas-linhas-edits-20261115.json', '--desfazer-antes', 'tests/fixtures/tarefa-m4u2-tema-b-edits-20261115.json', '--desfazer-antes', 'tests/fixtures/tarefas-faceis-m9-edits-20261114.json', '--desfazer-antes', 'tests/fixtures/tarefas-faceis-m8-edits-20261113.json', '--desfazer-antes', 'tests/fixtures/tarefas-faceis-m7-edits-20261113.json', '--desfazer-antes', 'tests/fixtures/tarefas-faceis-m6-edits-20261113.json', '--desfazer-antes', 'tests/fixtures/tarefas-faceis-m5-edits-20261113.json', '--desfazer-antes', 'tests/fixtures/tarefas-faceis-m1-edits-20261113.json', '--desfazer-antes', 'tests/fixtures/tarefas-faceis-m3-edits-20261112.json', '--desfazer-antes', 'tests/fixtures/exame-provas-oficial-edits-20261112.json', '--desfazer-antes', 'tests/fixtures/exame-ligacao-treinos-edits-20261112.json', '--desfazer-antes', 'tests/fixtures/cuidado-exame-edits-20261112.json', '--desfazer-antes', 'tests/fixtures/cuidado-m9-edits-20261112.json', '--desfazer-antes', 'tests/fixtures/cuidado-m8-edits-20261112.json', '--desfazer-antes', 'tests/fixtures/cuidado-m7-edits-20261111.json', '--desfazer-antes', 'tests/fixtures/cuidado-m6-edits-20261108.json', '--desfazer-antes', 'tests/fixtures/tarefas-claras-edits-20261110.json', '--desfazer-antes', 'tests/fixtures/cuidado-m5-edits-20261108.json', '--desfazer-antes', 'tests/fixtures/cuidado-m4-edits-20261108.json', '--desfazer-antes', 'tests/fixtures/cuidado-m3-edits-20261108.json', '--desfazer-antes', 'tests/fixtures/cuidado-m2-edits-20261108.json', '--desfazer-antes', 'tests/fixtures/cidade-cartaz-edits-20261108.json', '--desfazer-antes', 'tests/fixtures/creditos-i-pt1-edits-20261107.json', '--desfazer-antes', 'tests/fixtures/cuidado-m1-edits-20261106.json', '--desfazer-antes', 'tests/fixtures/indices-acertos-edits-20261107.json', '--desfazer-antes', 'tests/fixtures/cartaz-indices-148-edits-20261106.json', '--desfazer-antes', 'tests/fixtures/creditos-i-edits-20261105.json', '--desfazer-antes', 'tests/fixtures/autonomia-154-edits-20261105.json', '--desfazer-antes', 'tests/fixtures/exame-contexto-edits-20261105.json', '--desfazer-antes', 'tests/fixtures/exame-licao-edits-20261105.json', '--desfazer-antes', 'tests/fixtures/tabela-movimentos-edits-20261105.json', '--desfazer-antes', 'tests/fixtures/revisao-edits-20261105.json', '--desfazer-antes', 'tests/fixtures/cartaz-cabecalho-edits-20261103.json', '--desfazer-antes', 'tests/fixtures/cartaz-m4-piloto-edits-20261102.json', '--desfazer-antes', 'tests/fixtures/variedade-f0-edits-20261102.json', '--desfazer-antes', 'tests/fixtures/creditos-grafismos-ia-edits-20261102.json', '--desfazer-antes', 'tests/fixtures/conteudos-lote2-edits-20261101.json', '--desfazer-antes', 'tests/fixtures/varredura-formatacao-edits-20261101.json', '--desfazer-antes', 'tests/fixtures/calcada-mar-edits-20261102.json',
                            '--desfazer-antes','tests/fixtures/tarefas-individuais-edits-20261102.json',
                            '--desfazer-antes','tests/fixtures/cartaz-indices-edits-20261101.json',
                            '--desfazer-antes','tests/fixtures/licoes-m16-edits-20261101.json',
                            '--desfazer-antes','tests/fixtures/licoes-m89-edits-20261101.json'],
                           cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


class LeiturasM8(unittest.TestCase):
    def test_leituras_acrescentadas_sem_alterar_cartoes_anteriores(self):
        from auditoria_20261028 import undo_tarefas_m89
        for n,title,maxlines in [('04','Adeus',2),('05','A verdade histórica',4)]:
            path=ROOT/f'm8/licao-m8-f{n}/index.html'
            s=path.read_text('utf-8'); old=undo_tarefas_m89(path,s)
            cards=lambda text: json.JSONDecoder().raw_decode(text.split('CARTOES=',1)[1])[0]
            # 12/11/2026: a decisão 152 no M8 (camada cuidado_m8_20261112, a mais recente) passa as noções da caixa «Recorda» a uma
            # tabela e prende referências nestas duas lições (achados 3, 4, 25 e 26); os cartões comparam-se sem essa camada
            # (desfeita com contagem estrita), campo a campo, como antes.
            from auditoria_20261028 import undo_cuidado_m8_1112
            before,after=cards(old),cards(undo_cuidado_m8_1112(path,s))
            self.assertEqual(len(after),len(before)+1)
            index=next(i for i,c in enumerate(after) if c.get('titulo')==title)
            self.assertEqual(after[index+1]['rot'],'Para levar')
            self.assertEqual(after[:index]+after[index+1:],before)
            self.assertLessEqual(after[index]['html'].split('</blockquote>')[0].count('<br>')+1,maxlines)
            # 01/11/2026: cartão de leitura acrescentado sem recomeçar o progresso.
            self.assertNotIn('versao:"20261101-m89-1"',s)
            self.assertIn('https://',after[index]['html'])

if __name__ == '__main__':
    unittest.main()
