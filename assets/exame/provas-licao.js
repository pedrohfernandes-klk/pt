/* Provas em cartões (29/10/2026): o que as lições de exame/provas/ juntam ao motor dos cartões (jogo.js).
   1. O tipo «item»: um item de escolha múltipla da prova, com as quatro opções pela ordem da prova, de (A) a (D).
      O tipo «escolha» do motor mostra só três opções e baralha-as; aqui ficam as quatro, como na prova, e as citações
      ficam em redondo (o motor põe em itálico as citações longas; na prova não estão).
   2. Em projeção, «Mostrar resposta» também no tipo «item» e no tipo «rever» (rever-frase.js): marca a resposta certa e a faixa
      diz «Resposta», sem pontos, como nos outros tipos; assim, só com R e →, a turma percorre a lição toda.
   3. Os cartões com o rótulo «Item n da prova» ganham a classe «oficial», para as citações aparecerem como na prova.
   4. No Grupo III, enquanto a imagem não estiver no sítio, o campo «ver» traz uma ligação para a página da prova: a figura deixa
      de ser um botão de ampliar, para a ligação funcionar com o rato e com o teclado.
   5. Na impressão, os desdobráveis («A grelha oficial», «As linhas do item», …) abrem-se e voltam a fechar no fim. */
(function(){"use strict";
var T=window.EPITipos=window.EPITipos||{};
function proj(){return /[?&]projetar=1(&|$)/.test(location.search)||document.documentElement.classList.contains("epi-projection")}
function letra(j){return "("+String.fromCharCode(65+j)+")"}
function redondo(h){return String(h).replace(/<span class="cit">([^<]*)<\/span>/g,"$1")}
function mostrar(api,botao){if(api.estado.fechado)return;if(botao)botao.classList.add("bom");api.fecha(true,botao);
 var f=document.querySelector("[data-c-folha]");if(f){var sp=f.querySelectorAll(".c-veredito > span");if(sp[1])sp[1].textContent="Resposta";var pts=f.querySelector(".c-pts");if(pts)pts.parentNode.removeChild(pts)}
 var fr=api.el.querySelector(".cartao .f-rev:last-of-type b");if(fr&&/^Certo/.test(fr.textContent))fr.textContent="Resposta:"}
function botaoMostrar(fn){return {t:"Mostrar resposta",cls:"sec",attrs:{"data-mostrar":""},onclick:fn}}
T.item={rot:"Item da prova",como:"escolher",
 html:function(x,api){return '<p class="q">'+redondo(api.it(x.p))+'</p><div class="ops ops-item">'+x.o.map(function(o,j){return '<button class="op" type="button" data-j="'+j+'"><span class="tx"><span class="letra">'+letra(j)+'</span> '+redondo(api.it(o))+'</span></button>'}).join("")+'</div>'},
 acoes:function(x,api){return proj()?[botaoMostrar(function(){mostrar(api,api.$('button.op[data-j="'+Number(x.c)+'"]',api.el))})]:[]},
 ligar:function(x,api){var bs=api.$$("button.op",api.el);bs.forEach(function(b){b.onclick=function(){if(api.estado.fechado)return;var j=+b.dataset.j,ok=j===Number(x.c);b.classList.add(ok?"bom":"mau");bs.forEach(function(o){if(+o.dataset.j===Number(x.c))o.classList.add("bom")});api.fecha(ok,b)}})}};
function embrulharRever(){var R=T.rever;if(!R||R.__provas)return;var a0=R.acoes;R.__provas=true;
 R.acoes=function(x,api){var a=(a0?a0.call(R,x,api):[])||[];if(!proj())return a;return a.concat([botaoMostrar(function(){if(api.estado.fechado)return;
  var b=api.$('[data-rever-op="'+Number(x.c)+'"]',api.el),p=api.$("[data-rever-prev]",api.el),l=api.$("[data-rever-label]",api.el),at=x.frase.indexOf(x.trecho);
  if(p&&at>=0)p.innerHTML=api.esc(x.frase.slice(0,at))+"<strong>"+api.esc(x.o[x.c])+"</strong>"+api.esc(x.frase.slice(at+x.trecho.length));if(l)l.textContent="Versão revista";
  var c=api.C&&api.C.acao?api.C.acao("[data-rever-confirmar]"):null;if(c)c.disabled=true;mostrar(api,b)})])}}
// Cada par abre uma oficina apenas nos cartões editoriais «Abre» e «Para levar».
var oficinasPorGrupo = {
  "2026-1f/grupo-i": {
    preparar: "Nos dois mercados de Saramago, quem está a observar e o que sente? Divide o rascunho em duas colunas. Em cada uma, regista um estímulo sensorial e a impressão que produz. Escreve depois uma frase que ponha as duas impressões em relação.",
    rever: "No item sobre as varinas, aproxima cada sentimento do recurso expressivo que escolheste. Se pudesses trocar os dois exemplos de lugar sem mexer na tua explicação, o elo ainda precisa de trabalho. Que palavra do verso te obriga a manter cada exemplo onde está?",
    ligacoes: [
      ["exame/verbos-de-comando/#cinco", "Distinguir comparar e explicar"],
      ["m6/estudo/#u2-oficina-de-leitura", "Voltar ao cais de Cesário Verde"]
    ]
  },
  "2026-1f/grupo-ii": {
    preparar: "Experimenta passar «O concerto foi gravado pela rádio» à voz ativa. Faz agora o mesmo com «O som espalhou-se pela rua». Em qual das frases o grupo introduzido por «por» pode passar a sujeito? Leva este teste para as opções do item 7.",
    rever: "Recupera uma opção que hesitaste em excluir. No item 6, localiza cada ocorrência de «como» na frase completa. Em que caso poderias introduzir uma lista com «por exemplo»? Em que caso se aproximam duas realidades? Confere a ordem dos dois valores na opção.",
    ligacoes: [
      ["exame/treinos/gramatica/", "Testar uma função sintática"],
      ["exame/treinos/coesao/", "Seguir as retomas de um texto"]
    ]
  },
  "2026-1f/grupo-iii": {
    preparar: "Olha para o cartoon antes de escolheres um adjetivo. Desenha três colunas no rascunho e dá a cada uma um aspeto distinto. Em cada coluna, anota um pormenor visível, a interpretação que ele permite e a razão por que contribui para o teu juízo sobre a imagem.",
    rever: "Tapa a reprodução e relê o teu comentário. Que passagem permitiria a alguém reconstituir a relação entre a máquina e o cavalo de baloiço? Volta à imagem para conferir esse pormenor. Revê qualquer juízo que pudesse aplicar-se, sem alteração, a dezenas de cartoons.",
    ligacoes: [
      ["exame/treinos/apreciacao-critica/", "Treinar uma apreciação crítica"],
      ["m6/estudo/#u2-imagem-2", "Praticar a observação noutra imagem, a Ribeira Nova"]
    ]
  },
  "2026-2f/grupo-i": {
    preparar: "Na parte A, intitula duas colunas «escrever poesia» e «escrever uma biografia». Em cada coluna, regista a atitude da voz poética e escolhe os versos que a sustentam. Lê apenas as tuas duas explicações. Percebe-se a diferença entre as atitudes?",
    rever: "No item 7, escreve na margem a reflexão sobre a existência humana que associas a cada poema de Camões. Se nos dois casos escreveste apenas «amor», troca o tema por uma frase que diga o que cada poema te fez pensar sobre o amor. Volta aos poemas para conferir a leitura.",
    ligacoes: [
      ["obras/ler/pessoa/o-penultimo-poema.html", "Ler outro poema de Caeiro, «O Penúltimo Poema»"],
      ["obras/ler/camoes/camoes-vao-as-serenas-aguas.html", "Explorar «Vão as serenas ágoas», de Camões"]
    ]
  },
  "2026-2f/grupo-ii": {
    preparar: "Compara «Segundo o regulamento, a turma tem de entrar às nove» com «Talvez a turma já tenha entrado». Que frase estabelece uma obrigação? Em qual delas o falante avalia a possibilidade de algo ter acontecido? Aplica a distinção às expressões do item 6, relendo a frase inteira.",
    rever: "Volta ao item 5 e substitui mentalmente cada expressão de retoma pelo seu antecedente. O período conserva o sentido? No item 7, troca a oração destacada por «isso» e identifica o elemento que concorda com o verbo. Explica a tua escolha antes de espreitar a chave.",
    ligacoes: [
      ["exame/treinos/coesao/", "Encontrar o antecedente de uma retoma"],
      ["exame/treinos/gramatica/", "Distinguir funções com testes sintáticos"]
    ]
  },
  "2026-2f/grupo-iii": {
    preparar: "Pensa num episódio vivido e numa aprendizagem feita na escola que tenham mudado a maneira de veres alguma coisa. Para cada exemplo, completa «antes eu pensava…», «depois percebi…» e «isto acontece porque…». Usa as duas últimas explicações para formular argumentos diferentes.",
    rever: "Cobre os exemplos e lê apenas a tese e os dois argumentos. Cada um acrescenta uma razão à tua posição? Destapa depois cada caso e sublinha a frase que explica o que mudou na visão do mundo. Se encontrares apenas o relato de uma experiência, escreve essa ligação.",
    ligacoes: [
      ["exame/treinos/escrita/", "Rever um texto de opinião"],
      ["exame/treinos/coesao/", "Aperfeiçoar as ligações entre ideias"]
    ]
  }
};

function acrescentarOficina(cartao, rotulo) {
  var fase = rotulo.querySelector("span");
  if (!fase) return;
  var abertura = fase.textContent === "Abre";
  if (!abertura && fase.textContent !== "Para levar") return;
  var percurso = location.pathname.match(/\/exame\/provas\/(2026-[12]f\/grupo-i{1,3})(?:\/index\.html|\/?)$/);
  var oficina = percurso && oficinasPorGrupo[percurso[1]];
  var leitura = cartao.querySelector(".ler");
  if (!oficina || !leitura || leitura.querySelector(".oficina-prova")) return;

  var painel = document.createElement("details");
  painel.className = "mais oficina-prova";
  var titulo = document.createElement("summary");
  titulo.textContent = abertura ? "Oficina EPI · preparar a resposta" : "Oficina EPI · rever a resposta";
  painel.appendChild(titulo);

  var corpo = document.createElement("div");
  var proposta = document.createElement("p");
  proposta.textContent = abertura ? oficina.preparar : oficina.rever;
  corpo.appendChild(proposta);
  var lista = document.createElement("ul");
  oficina.ligacoes.forEach(function (recurso) {
    var item = document.createElement("li");
    var ligacao = document.createElement("a");
    ligacao.href = "../../../../" + recurso[0];
    ligacao.textContent = recurso[1];
    item.appendChild(ligacao);
    lista.appendChild(item);
  });
  corpo.appendChild(lista);
  painel.appendChild(corpo);
  leitura.insertBefore(painel, abertura ? leitura.querySelector(".fonte") : null);
}

function marcar(){var b=document.getElementById("baralho"),c=b&&b.querySelector(".cartao"),r=c&&c.querySelector(".rot");if(c&&r)c.classList.toggle("oficial",/\bItem \d+ da prova\b/.test(r.textContent));
 if(c&&r)acrescentarOficina(c,r);
 if(b)Array.prototype.forEach.call(b.querySelectorAll("figure.ver-fig"),function(f){if(!f.querySelector("a.ver-pdf")||f.classList.contains("ver-ligacao"))return;f.classList.add("ver-ligacao");["role","tabindex","aria-label"].forEach(function(a){f.removeAttribute(a)});f.onclick=null;f.onkeydown=null})}
function iniciar(){embrulharRever();var b=document.getElementById("baralho");if(!b||!window.MutationObserver)return;new MutationObserver(marcar).observe(b,{childList:true,subtree:true});marcar()}
window.addEventListener("beforeprint",function(){Array.prototype.forEach.call(document.querySelectorAll("#baralho details.mais:not([open])"),function(d){d.setAttribute("open","");d.setAttribute("data-aberto-impressao","")})});
window.addEventListener("afterprint",function(){Array.prototype.forEach.call(document.querySelectorAll("#baralho details[data-aberto-impressao]"),function(d){d.removeAttribute("open");d.removeAttribute("data-aberto-impressao")})});
embrulharRever();
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",iniciar);else iniciar();
})();
