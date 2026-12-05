/* Entradas de estudo e apoios oficiais do percurso de exame. */
(() => {
'use strict';
const dgeFontes = [
  [
    "Cantigas · distinguir as vozes",
    "index.php/recurso/prepara-te-poesia-trovadoresca-cantigas"
  ],
  [
    "Fernão Lopes · seguir a construção de uma resposta",
    "index.php/recurso/prepara-te-cronica-de-d-joao-i-de-fernao-lopes"
  ],
  [
    "Inês Pereira · interpretar o provérbio e a ação (PDF)",
    "sites/default/files/2025-05/gta-28_portugues.o-ano_tema-06_subtema-2_a-farsa-de-ines-pereira.pdf"
  ],
  [
    "Camões · duas representações da amada",
    "recurso/amada-na-lirica-de-camoes"
  ],
  [
    "Os Lusíadas · rever o poema épico",
    "recurso/prepara-te-camoes-epico-os-lusiadas"
  ],
  [
    "Vieira · do argumento ao item de exame",
    "recurso/prepara-te-padre-antonio-vieira-sermao-de-santo-antonio-aos-peixes"
  ],
  [
    "Frei Luís de Sousa · analisar a cena",
    "index.php/recurso/prepara-te-frei-luis-de-sousa"
  ],
  [
    "Os Maias · resolver itens sobre o romance",
    "index.php/guiao/como-resolvo-itens-de-avaliacao-sobre-os-maias"
  ],
  [
    "Antero · acompanhar o cavaleiro de «O Palácio da Ventura»",
    "recurso/os-sonetos-de-antero-de-quental-contexto-literario-poema-o-palacio-da-ventura"
  ],
  [
    "Cesário · percorrer a cidade de «Horas Mortas»",
    "index.php/recurso/o-sentimento-dum-ocidental-de-cesario-verde-iv-horas-mortas"
  ],
  [
    "Mensagem · relacionar história e mito",
    "recurso/prepara-te-fernando-pessoa-e-mensagem"
  ],
  [
    "Heterónimos · resolver e rever itens de poesia (PDF)",
    "sites/default/files/2025-06/gta-23-portugues-12.o-ano-tema-3_subtema-5_integracao-e-avaliacao-de-aprendizagens.pdf"
  ],
  [
    "«George» · distinguir memória, realidade e imaginação",
    "recurso/o-conto-george-de-maria-judite-de-carvalho"
  ],
  [
    "Memorial do Convento · relacionar os planos da narrativa",
    "recurso/memorial-do-convento-epoca-historica-e-planos"
  ],
  [
    "Construir uma resposta de interpretação",
    "index.php/recurso/prepara-te-como-responder-perguntas-sobre-um-texto"
  ],
  [
    "Resolver cinco desafios de gramática",
    "recurso/prepara-te-desafios-de-gramatica"
  ],
  [
    "Planear um texto de opinião",
    "recurso/prepara-te-texto-opiniao"
  ],
  [
    "Conhecer os critérios gerais e os tipos de itens",
    "recurso/prepara-te-criterios-gerais-de-classificacao-e-tipos-de-itens"
  ],
  [
    "Amor de Perdição · rever as escolhas das personagens",
    "index.php/recurso/prepara-te-amor-de-perdicao"
  ],
  [
    "Ler outro poeta · «Orfeu Rebelde», de Miguel Torga (PDF)",
    "sites/default/files/inline-files/33_Portugu%C3%AAs.%C2%BA_ano_Poetas%20contempor%C3%A2neos%20-%20Miguel%20Torga.%C2%A0Orfeu%20Rebelde.pdf"
  ],
  [
    "Como usar o manual para preparar uma revisão (PDF)",
    "sites/default/files/2024-12/GTA%201_Portugu%C3%AAs.%C2%BA%20ano_Tema%200_Como%20usar%20o%20manual%20autonomamente.pdf"
  ]
];
const apoioPorSessao = {
  "s01": 0,
  "s02": 1,
  "s03": 2,
  "s04": 3,
  "s05": 4,
  "s06": 5,
  "s07": 6,
  "s08": 18,
  "s09": 7,
  "s10": 8,
  "s11": 9,
  "s12": 14,
  "s13": 11,
  "s14": 11,
  "s15": 11,
  "s16": 10,
  "s17": 19,
  "s18": 12,
  "s19": 13,
  "s20": 14,
  "s21": 15,
  "s22": 15,
  "s23": 14,
  "s24": 16,
  "s25": 17,
  "s26": 17,
  "s27": 20
};

window.PTExamePercurso = {
  oficinas: {
  "s01": [
    "../m1/estudo/#u1-dge",
    "O que se perde se leres só o refrão?"
  ],
  "s02": [
    "../m1/estudo/#u2-dge",
    "Quem ouve a última frase do cerco?"
  ],
  "s03": [
    "../m2/estudo/#u2-dge",
    "A cadeira continua a ter graça sem som?"
  ],
  "s04": [
    "../m3/estudo/#u1-dge",
    "Se foi castigado, onde está a injustiça?"
  ],
  "s05": [
    "../m3/estudo/#u2-livro",
    "Quem merece uma palavra épica?"
  ],
  "s06": [
    "../m4/estudo/#u1-livro",
    "Porque começa o pregador por louvar?"
  ],
  "s07": [
    "../m4/estudo/#u2-livro",
    "A notícia que Telmo já não deseja"
  ],
  "s08": [
    "../m5/estudo/#u1-dge",
    "Teresa pode ser firme quando outra pessoa decide onde ela vive?"
  ],
  "s09": [
    "../m5/estudo/#u2-dge",
    "Quem está a chamar sábio a Eusebiozinho?"
  ],
  "s10": [
    "../m6/estudo/#u1-livro",
    "Que resposta recebe quem chama?"
  ],
  "s11": [
    "../m6/estudo/#u2-livro",
    "A cor que ficou de uma tarde"
  ],
  "s12": [
    "../m7/estudo/#u1-livro",
    "Onde entra o leitor na «Autopsicografia»?"
  ],
  "s13": [
    "../m7/estudo/#u2-livro",
    "Quanto trabalho dá aprender a ver?"
  ],
  "s14": [
    "../m7/estudo/#u2-dge",
    "Quanto pesa uma pedra no poema de Reis?"
  ],
  "s15": [
    "../m7/estudo/#estudar-u2",
    "Comparar as poéticas de Caeiro, Reis e Campos"
  ],
  "s16": [
    "../m7/estudo/#u3-dge",
    "Um homem pode tremer e continuar ao leme?"
  ],
  "s17": [
    "../m8/estudo/#u1-livro",
    "Uma manhã inteira para uma sílaba"
  ],
  "s18": [
    "../m8/estudo/#u2-dge",
    "Que futuro cabe num diminutivo?"
  ],
  "s19": [
    "../m9/estudo/#u2-livro",
    "Um nome em cada letra"
  ],
  "s21": [
    "../m3/estudo/#u2-dge",
    "O rei elogia ou é elogiado?"
  ],
  "s22": [
    "../m4/estudo/#u3-lingua",
    "Uma regra e a sua exceção"
  ],
  "s24": [
    "../m4/estudo/#u3-dge",
    "Doze assinaturas chegam para provar que uma regra é justa?"
  ],
  "s26": [
    "../m1/estudo/#u1-dge",
    "O que se perde se leres só o refrão?"
  ]
},
  fontes: dgeFontes,
  sessoes: apoioPorSessao,
  inicio: "<section class=\"pe-guia\" aria-labelledby=\"pe-titulo\"><p class=\"eyebrow\">Preparação de exame · Português</p><h1 id=\"pe-titulo\">Por onde começo?</h1><p class=\"pe-abre\">Começa com três perguntas sobre a mesma cena. As tuas respostas vão ajudar-te a escolher o que vale a pena estudar hoje.</p><nav class=\"pe-rota\" aria-label=\"Etapas da preparação\"><a href=\"#diagnostico\"><strong>1 · Experimenta</strong><span>Lê e responde no papel.</span></a><a href=\"treinos/\" data-epi-projection-ready><strong>2 · Treina</strong><span>Trabalha a dificuldade que encontraste.</span></a><a href=\"provas/\" data-epi-projection-ready><strong>3 · Põe à prova</strong><span>Resolve um item e confere os critérios.</span></a></nav><p class=\"pe-acao\"><a class=\"button primary\" href=\"#diagnostico\">Começar pelas três perguntas</a></p></section>\n<section class=\"pe-alternativas\"><h2>Já sabes o que precisas de estudar?</h2><div class=\"pe-escolhas\"><a href=\"#sessoes\">Estudar uma obra ou competência</a><a href=\"treinos/\">Fazer um treino específico</a><a href=\"provas/\">Resolver uma prova em cartões</a></div></section>\n<details class=\"pe-fonte\"><summary>Estudar com o caderno da DGE</summary><p>Escolhe o domínio em que tiveste dificuldade. Volta depois ao teu texto e melhora uma frase à luz do que aprendeste.</p><ul><li><a href=\"https://estudoautonomo.dge.mec.pt/index.php/recurso/prepara-te-como-responder-perguntas-sobre-um-texto\">Leitura e escrita · construir uma resposta</a></li><li><a href=\"https://estudoautonomo.dge.mec.pt/index.php/recurso/prepara-te-poesia-trovadoresca-cantigas\">Educação literária · da cantiga ao item de exame</a></li><li><a href=\"https://estudoautonomo.dge.mec.pt/recurso/prepara-te-desafios-de-gramatica\">Gramática · resolver desafios e ler a explicação</a></li></ul><a href=\"https://estudoautonomo.dge.mec.pt/cadernostematicos/caderno-prepara-te-para-o-exame-de-portugues\">Consultar o caderno completo da DGE</a><p><a href=\"#cobertura\">Consultar o programa e as fontes da preparação</a></p></details>",
  diagnostico: "<article class=\"pe-diagnostico\"><a href=\"#inicio\">Voltar ao percurso</a><p class=\"eyebrow\">Primeira leitura</p><h1>Porque bateu Leonor à porta?</h1><blockquote>Quando as luzes da biblioteca se apagaram, Leonor continuou à porta. Trazia a chave na mão, mas bateu.</blockquote><p class=\"small\">Microtexto original para este exercício.</p><p>Escreve as três respostas antes de abrires os comentários. No fim, escolhe o treino da pergunta que mais te fez hesitar.</p><section class=\"pe-pergunta\"><p class=\"eyebrow\">1 · Educação literária</p><h2>Explica por que razão a chave torna o gesto de bater à porta inesperado.</h2><details><summary>Comparar com uma resposta possível</summary><p>A chave sugere que Leonor pode entrar por si. Bater à porta, apesar disso, faz o leitor procurar outra razão para o gesto. O texto deixa essa razão em aberto.</p><p>Se apenas contaste o que aconteceu, treina a ligação entre um pormenor e o seu efeito.</p><p><a class=\"button\" href=\"resposta-restrita/\">Treinar uma resposta sobre um texto</a></p><a href=\"https://estudoautonomo.dge.mec.pt/index.php/recurso/prepara-te-como-responder-perguntas-sobre-um-texto\">Apoio da DGE · Construir uma resposta de interpretação</a></details></section><section class=\"pe-pergunta\"><p class=\"eyebrow\">2 · Gramática</p><h2>Troca «mas» por «e». Que relação entre os dois factos deixa de estar assinalada pelo conector?</h2><details><summary>Comparar com uma resposta possível</summary><p>A chave na mão cria a expectativa de que Leonor abra a porta. «Mas» marca o contraste entre essa expectativa e a decisão de bater. «E» coordena os factos sem assinalar expressamente a oposição.</p><p>Se reconheceste a conjunção mas tiveste dificuldade em explicar o efeito, começa pela coesão.</p><p><a class=\"button\" href=\"#s22/ler\">Trabalhar conectores e relações de sentido</a></p><a href=\"https://estudoautonomo.dge.mec.pt/recurso/prepara-te-desafios-de-gramatica\">Apoio da DGE · Resolver cinco desafios de gramática</a></details></section><section class=\"pe-pergunta\"><p class=\"eyebrow\">3 · Leitura e escrita</p><h2>Um colega escreveu «Leonor bateu porque tinha saudades». Reescreve a frase para distinguir o que o texto mostra daquilo que só podemos imaginar.</h2><details><summary>Comparar com uma resposta possível</summary><p>Leonor bate à porta apesar de trazer a chave. Talvez espere que alguém lhe abra, mas o texto não revela o motivo. A nova versão apresenta a hipótese como hipótese e apoia-a no gesto observado.</p><p>Se a tua explicação parecia certa sem haver prova, revê uma resposta antes de escrever outra.</p><p><a class=\"button\" href=\"laboratorio/\">Rever uma resposta com critérios</a></p><a href=\"https://estudoautonomo.dge.mec.pt/recurso/prepara-te-criterios-gerais-de-classificacao-e-tipos-de-itens\">Apoio da DGE · Conhecer os critérios gerais e os tipos de itens</a></details></section><p><strong>Respondeste às três com segurança?</strong> Escolhe um grupo de uma prova e experimenta responder antes de abrires os critérios.</p><a class=\"button\" href=\"provas/\">Experimentar numa prova</a></article>"
};
})();
