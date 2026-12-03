"""Reconstitui os cinco exercícios para as verificações de instantâneos anteriores.

As cinco árvores vêm da última revisão anterior à troca, e7090b88.
O objeto comum que as substituiu em 31f3e9b4 é necessário para conferir os
manifestos históricos. Validamos só a árvore para não encobrir outras edições.
"""

import hashlib
import json

ARVORES = {'m3/camoes-restelo-ramos/index.html': '131e7a2a75b4b8497789193858bbfefde1e6dff24e7bc18600e86e8a59b9d4e6',
 'm5/camilo-simao-ramos/index.html': 'a9795f015b79633ac013c1f289cb2fd738e4318231f4493f86cf242d041a44c1',
 'm7/mostrengo-leme-ramos/index.html': '41a1291019cf4e014c7ff104567169c99ff16d58a10dcf15a5899de39d43d87c',
 'm8/opiniao-ramos/index.html': 'f6841d53a186120b97326b8d5748110c59b3fe9951645b472abe711ea4628e73',
 'm9/passarola-ramos/index.html': '4bee34b406b2863eed78fe15120efc3d69d6381f0ed3cc5372ecf1311cc15ea9'}

RAMOS_ANTIGOS = {'a': {'texto': 'Frei Jorge pergunta: «Romeiro, romeiro! quem és tu?» O Romeiro está diante do '
                'retrato de D. João de Portugal. O que faz?',
       'opcoes': [['Aponta o bordão para o retrato e diz «Ninguém»', 'b'],
                  ['Diz o nome em voz alta: «Sou D. João de Portugal»', 'c'],
                  ['Cala-se, aceita pão e parte sem dizer quem é', 'd']]},
 'b': {'texto': 'Frei Jorge fica a saber o que Madalena já tinha percebido ao ouvir o recado, quando '
                'fugiu a gritar: «Estou… estás… perdidas, desonradas… infames!» Se D. João está '
                'vivo, o casamento com Manuel não vale e Maria fica sem nome. Manuel de Sousa '
                'Coutinho tem de decidir.',
       'opcoes': [['Manuel e Madalena tomam o hábito: morrem para o mundo', 'e'],
                  ['Manuel enfrenta o Romeiro e exige provas', 'f']]},
 'c': {'texto': 'Um nome dito em voz alta pode ser contestado. A casa divide-se: Telmo, o velho aio, '
                'reconhece-o; Madalena treme; Manuel quer provas. O Romeiro…',
       'opcoes': [['Prova quem é com uma memória que só D. João podia ter', 'b'],
                  ['Recua: «enganei-me», e parte', 'd']]},
 'd': {'fim': True,
       'texto': 'O segredo fica com o Romeiro. Madalena continua casada, Maria continua filha '
                'legítima, e todos vivem sobre uma mentira que pode voltar um dia.',
       'nota': 'Garrett não escreveu este fim (caminho escrito para este exercício). Na peça, o '
               'Romeiro responde «Ninguém» e essa palavra desfaz a família inteira. Pergunta-te: que '
               'história é mais forte, a do segredo guardado ou a da palavra dita?'},
 'e': {'fim': True,
       'texto': 'No ato\xa0III, Manuel chora a filha: «Desgraçada filha, que ficas órfã!… órfã de '
                'pai e mãe… e de família e de nome». Na capela, o Prior chama-lhe «irmão Luís de '
                'Sousa», porque «em tudo quisestes despir o homem velho». Maria, doente, entra: '
                '«aqui não morre ninguém sem mim», e morre.',
       'nota': 'É o fim de Garrett. A honra do fim do século\xa0XVI não deixa a Manuel outra saída, '
               'e a peça chama-se pelo nome novo dele: _Frei Luís de Sousa_.'},
 'f': {'fim': True,
       'texto': 'Manuel exige provas; Telmo e o retrato dão-nas. Fica tudo na mesma: D. João está '
                'vivo e o casamento não vale. Só se perdeu tempo.',
       'nota': 'Garrett não escreveu este fim (caminho escrito para este exercício). Na peça, '
               'ninguém pede provas: o retrato prova por si. Se Manuel lutasse, a peça seria um '
               'processo em tribunal, não uma tragédia.'}}

MIGRACAO = """// Uma escolha guardada pertence à árvore anterior se o respetivo texto mudou.
var passoDosRamos = E.passos.findIndex(function (passo) { return passo.tipo === "ramos" });
var arvore = E.passos[passoDosRamos];
var ramoGuardado = est.r[passoDosRamos];
if (ramoGuardado && ramoGuardado.esc.length && !arvore.nos[arvore.inicio].opcoes.some(function (opcao) {
  return opcao[0] === ramoGuardado.esc[0];
})) {
  delete est.r[passoDosRamos];
  guardar();
}
"""

LEITURA = {'m3/camoes-restelo-ramos/index.html': [('No canto VI, no meio da tempestade, '
                                         'o poeta diz o que ganham os que '
                                         'arriscam:',
                                         'No final do canto VI, depois da '
                                         'tempestade, o poeta reflete sobre o '
                                         'que ganham os que enfrentam '
                                         'perigos:')],
 'm9/passarola-ramos/index.html': [('O narrador diz dos três:',
                                    'De Baltasar e Blimunda, o narrador diz:'),
                                   ('Os três sobem na passarola, assustados '
                                    'com a própria coragem',
                                    'Os três sobem. Baltasar e Blimunda '
                                    'assustam-se com a própria coragem')]}


def reverter_ramos(rel, texto):
    if rel not in ARVORES or MIGRACAO not in texto:
        return texto
    dados = texto.index('var E={"pasta"')
    passo = texto.index('"tipo":"ramos"', dados)
    inicio = texto.index('"nos":', passo) + len('"nos":')
    _, tamanho = json.JSONDecoder().raw_decode(texto[inicio:])
    fim = inicio + tamanho
    if hashlib.sha256(texto[inicio:fim].encode()).hexdigest() != ARVORES[rel]:
        raise ValueError(f'{rel}: a árvore de escolhas diverge do original reposto')
    antigo = json.dumps(RAMOS_ANTIGOS, ensure_ascii=False, separators=(',', ':'))
    if rel.startswith(('m3/', 'm5/')):
        antigo = antigo.replace('\u00a0', ' ')
    elif rel.startswith('m7/'):
        antigo = antigo.replace('D. João', 'D.\u00a0João')
        antigo = antigo.replace('«Sou D.\u00a0João', '«Sou D. João')
    texto = texto[:inicio] + antigo + texto[fim:]
    for anterior, atual in LEITURA.get(rel, ()):
        if texto.count(atual) != 1:
            raise ValueError(f'{rel}: a leitura do episódio foi alterada')
        texto = texto.replace(atual, anterior)
    return texto.replace(MIGRACAO, '', 1)
