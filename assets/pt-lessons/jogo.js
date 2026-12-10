
window.EPIJogo=(function(){"use strict";
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function it(s){return esc(s).replace(/[*]{2}([^*]{1,80})[*]{2}/g,"<b>$1</b>").replace(/(^|[^0-9A-Za-zÀ-ÖØ-öø-ÿ_\/])_([^_\n<>]{1,100}?)_(?![0-9A-Za-zÀ-ÖØ-öø-ÿ_])/g,"$1<i>$2</i>").replace(/«([^«»<>]{25,}?)»/g,'«<span class="cit">$1</span>»')}
function colar(h){return h.replace(/([«(“]?)(<select[^>]*>[\s\S]*?<\/select>)([,.;:!?»)”]*)/g,'<span class="nb">$1$2$3</span>')}
function norm(s){return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9' ]/g,"").trim()}
function ler(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(x){return null}}
function gravar(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(x){}}
function baralhar(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function pistaPara(x,pistas){if(!pistas||!pistas.length)return null;var q=norm((x.p||"")+" "+(x.frase||"")).split(" ").filter(function(w){return w.length>3});var melhor=null,m=-1;pistas.forEach(function(p){var n=0,pw=norm(p).split(" ");q.forEach(function(w){if(pw.indexOf(w)>=0)n++});if(n>m){m=n;melhor=p}});return melhor}
var ROT={pistas:"Quem sou eu?",mapa:"Toca no mapa",calcada:"A calçada do verso",escolha:"Escolhe",vf:"Verdadeiro ou falso",completar:"Completa",sublinhar:"Toca nas palavras",ordenar:"Ordena",versos:"Ordena os versos",emparelhar:"Liga os pares",frase:"Põe por ordem"};
var SOM=ler("epi-som")===true,AC=null;function somOn(){return window.EPICasca?EPICasca.som():SOM}
function reduz(){try{return window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches}catch(x){return false}}
function tocar(tipo){if(!somOn())return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();var t=AC.currentTime;var notas=tipo==="certo"?[[660,0,.09],[880,.1,.14]]:tipo==="errado"?[[220,0,.18]]:tipo==="tecla"?[[1900,0,.018]]:tipo==="campainha"?[[2093,0,.45],[2637,.02,.35]]:tipo==="carro"?[[300,0,.06],[240,.05,.08]]:tipo==="fim"?[[523,0,.12],[659,.12,.12],[784,.24,.12],[1047,.36,.3]]:tipo==="selo"?[[784,0,.1],[988,.1,.1],[1175,.2,.3]]:[[660,0,.08]];notas.forEach(function(n){var o=AC.createOscillator(),g=AC.createGain();o.type="triangle";o.frequency.value=n[0];g.gain.setValueAtTime(0.0001,t+n[1]);g.gain.exponentialRampToValueAtTime(0.16,t+n[1]+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+n[1]+n[2]);o.connect(g);g.connect(AC.destination);o.start(t+n[1]);o.stop(t+n[1]+n[2]+0.02)})}catch(x){}}
function rotulo(x){return x.rot||ROT[x.t]||(window.EPITipos&&EPITipos[x.t]&&EPITipos[x.t].rot)||"Faz"}
// a forma da fase (11/10/2026, ronda 2): ○ ler, □ fazer, △ levar, junto ao rótulo do cartão (semelhança: a forma agrupa as fases)
function fase(x){return x.escuro||/Para levar|Resultado/.test(x.rot||"")?"leva":x.t==="ler"?"le":"faz"}
function forma(f){return '<svg class="forma" viewBox="0 0 12 12" aria-hidden="true">'+(f==="le"?'<circle cx="6" cy="6" r="4.6"/>':f==="faz"?'<rect x="1.4" y="1.4" width="9.2" height="9.2"/>':'<path d="M6 1.2 10.9 10.6H1.1z"/>')+'</svg>'}
// 16/10/2026 (decisão do docente: «feedback que ensina»): fe = a explicação da opção errada escolhida (lista alinhada com as opções, ou texto no verdadeiro ou falso); liga = destinos noutros blocos, no cartão a que dizem respeito
function fb(x,j,ok){var f=it(x.f||"");var r=(x.t==="escolha"||x.t==="pistas"||x.t==="mapa")?x.o[x.c]:null;if(r){var rr=it(String(r));if(rr&&f.indexOf(rr)>=0&&f.indexOf("<b>")<0)f=f.split(rr).join("<b>"+rr+"</b>")}var fe=ok||!x.fe?null:typeof x.fe==="string"?x.fe:(j!=null?x.fe[j]:null);if(fe)f='<span class="fe">'+it(fe)+'</span>'+f;if(x.liga&&x.liga.length)f+='<span class="liga">'+x.liga.map(function(l){return '<a href="'+esc(l.href)+'" target="_blank" rel="noopener">'+it(l.t)+'</a>'}).join("")+'</span>';return f}
var cadernosPorLicao = {
  "licao-m1-f19": [["quando-o-amor-vira-troca", "Que verso transforma um lamento de amor em troça?"]],
  "licao-m1-f02": [["da-danca-a-espera", "Como se ouve a diferença entre dançar já e esperar pelo amado?"]],
  "licao-m1-f07": [["sem-rijamente", "O que muda sem «rijamente»?"], ["ouvir-nao-basta", "Porque pede a multidão para ver o Mestre à janela?"]],
  "licao-m1-f06": [["ouvir-nao-basta", "Porque pede a multidão para ver o Mestre à janela?"]],
  "licao-m2-f10": [["quem-ouve-ines", "Quem ouve Inês?"]],
  "licao-m2-f11": [["o-que-nao-se-compra", "Que vê Roma no espelho quando tenta comprar a paz?"]],
  "licao-m3-f19": [["o-presente-muda-o-passado", "O presente muda o passado?"]],
  "licao-m3-f13": [["quem-merece-ser-cantado", "Quem merece ser cantado?"]],
  "licao-m3-f17": [["quem-merece-ser-cantado", "Quem merece ser cantado?"]],
  "licao-m4-f02": [["vieira-ouvir-o-argumento", "Quando é que o ouvinte entra no argumento?"]],
  "licao-m4-f04": [["vieira-ouvir-o-argumento", "Porque manda Vieira os peixes olhar para a cidade?", "cidade"]],
  "licao-m4-f25": [["vieira-a-remora-e-os-pegadores", "Quem segura quem no sermão de Vieira?"]],
  "licao-m4-f28": [["garrett-da-janela-a-capela", "Da tribuna ao altar, quem vê quem?"]],
  "licao-m4-f26": [["garrett-o-silencio-de-manuel", "Porque conta Madalena os anos de ausência?", "espera"]],
  "licao-m4-f09": [["garrett-o-silencio-de-manuel", "Como pode Maria ficar «órfã» com os pais vivos?"]],
  "licao-m5-f02": [["camilo-antes-do-primeiro-capitulo", "Para que serve contar o fim antes do primeiro capítulo?"]],
  "licao-m5-f08": [["garrett-ceu-de-papel", "Quanto vale um céu de papel?"]],
  "licao-m5-f10": [["eca-o-tempo-do-ramalhete", "Porque passa uma década tão depressa em Os Maias?"]],
  "licao-m5-f11": [["eca-espacos-sociais", "Quem vai às corridas para ver cavalos?"]],
  "licao-m5-f13": [["eca-indicios-e-revelacao", "Quando é que um indício se torna uma certeza?"]],
  "licao-m6-f01": [["antero-a-porta-do-palacio", "Quem responde ao cavaleiro?"]],
  "licao-m6-f15": [["cesario-atraves-da-janela", "O que se ouve do outro lado da rua?"]],
  "licao-m7-f13": [["pessoa-o-som-da-foice", "Quem ouve a tristeza na cantiga?"]],
  "licao-m7-f04": [["caeiro-o-que-muda", "Mudam as flores quando muda a luz?"]],
  "licao-m7-f08": [["mensagem-a-espada-e-a-bencao", "Porque pede o poema uma espada e uma bênção?"]]
};

function montarCadernos(cfg) {
  var licao = /\/m[1-9]\/licao-(m[1-9]-f[0-9]+)\/(?:index\.html)?$/.exec(location.pathname);
  var codigo = licao && licao[1];
  var unidade = document.body.getAttribute("data-unit-number");
  var oficina = codigo && /^[1-3]$/.test(unidade) ? "u" + unidade : "";
  var leituras = cadernosPorLicao[cfg.chave] || [];
  var casca = cfg.casca;
  if ((!leituras.length && !oficina) || !casca || casca.raiz.classList.contains("sobreposta")) return cfg;

  var menu = casca.raiz.querySelector("[data-c-painel] .c-menu-in > nav");
  var inserirAntes = menu && (menu.querySelector(':scope > a[href*="/mapa-do-modulo-"]') ||
    menu.querySelector(':scope > a[href*="#"] + a'));
  var finalDaLicao = document.createElement("nav");
  finalDaLicao.className = "prox";
  finalDaLicao.setAttribute("aria-label", oficina ? "Continuar o estudo" : "Leituras de aprofundamento");
  if (oficina) {
    var escrita = document.createElement("a");
    escrita.href = "../estudo/?licao=" + codigo + "#" + oficina + "-oficina-de-leitura";
    escrita.dataset.oficina = codigo;
    escrita.textContent = "Trabalhar o excerto da unidade no caderno";
    finalDaLicao.appendChild(escrita);
    if (menu && !menu.querySelector("[data-oficina]")) menu.insertBefore(escrita.cloneNode(true), inserirAntes);
    var comparar = document.createElement("a");
    comparar.href = "../estudo/?licao=" + codigo + "#" + oficina + "-comparar";
    comparar.textContent = "Comparar duas leituras · Unidade " + unidade;
    finalDaLicao.appendChild(comparar);
    if (menu && !menu.querySelector('a[href$="#' + oficina + '-comparar"]')) {
      menu.insertBefore(comparar.cloneNode(true), inserirAntes);
    }
  }

  leituras.forEach(function (leitura) {
    var slug = leitura[0];
    var link = document.createElement("a");
    link.href = "../" + slug + "/" + (leitura[2] ? "#" + leitura[2] : "");
    link.dataset.caderno = slug;
    link.textContent = "Aprofundar · " + leitura[1];
    finalDaLicao.appendChild(link);
    if (menu && !menu.querySelector('[data-caderno="' + slug + '"]')) {
      menu.insertBefore(link.cloneNode(true), inserirAntes);
    }
  });

  return Object.assign({}, cfg, {depois: (cfg.depois || "") + finalDaLicao.outerHTML});
}

// O índice do módulo contém a ordem curricular, incluindo os casos e as aulas de tarefa.
function orientarNoCaderno(cfg) {
  var licao = /^licao-(m([1-9])-f\d+)$/.exec(cfg.chave || "");
  if (!licao || !cfg.casca || cfg.casca.raiz.classList.contains("sobreposta")) return;
  var unidade = document.body.getAttribute("data-unit-number");
  var retorno = document.body.getAttribute("data-unit-return");
  if (!unidade || !retorno) return;

  var raiz = cfg.casca.raiz;
  var modulo = "M" + licao[2];
  var titulo = "Caderno " + modulo + " · Unidade " + unidade;
  var urlModulo = new URL(retorno, document.baseURI);
  urlModulo.hash = "";
  var emProjecao = new URLSearchParams(location.search).get("projetar") === "1";
  var caderno = new URL(emProjecao ? "estudo/aula/" : "estudo/", urlModulo);
  caderno.hash = "u" + unidade + (emProjecao ? "-texto" : "");
  var marca = raiz.querySelector(".casca-topo a.c-marca");
  if (marca) {
    marca.href = caderno.href;
    marca.setAttribute("aria-label", titulo);
    marca.title = titulo;
    var nome = document.createElement("span");
    nome.append("Caderno", document.createElement("br"), modulo + " · U" + unidade);
    marca.replaceChildren(nome);
  }
  var menu = raiz.querySelector("[data-c-painel] .c-menu-in > nav");
  if (menu && !menu.querySelector("[data-sumario-caderno]")) {
    var ano = Math.ceil(Number(licao[2]) / 3);
    var ligacaoAno = menu.querySelector('.c-migalhas a[href$="/' + ano + '/"]');
    if (ligacaoAno) {
      ligacaoAno.href = new URL("../" + ano + "/", urlModulo).href;
      ligacaoAno.textContent = (9 + ano) + ".º ano";
    }
    var sumario = document.createElement("a");
    sumario.href = retorno;
    sumario.setAttribute("data-sumario-caderno", "");
    sumario.textContent = "Lições e tarefas da unidade " + unidade;
    menu.insertBefore(sumario, menu.querySelector(":scope > a"));
  }

  var caminhoSeguinte = cfg.seguinte && new URL(cfg.seguinte, document.baseURI).pathname;
  function indicaEtapaSeguinte(link) {
    return link.hasAttribute("data-etapa-seguinte") ||
      (caminhoSeguinte && new URL(link.href).pathname === caminhoSeguinte) ||
      /^(lição seguinte|seguinte\s*:|próximo passo)/i.test(link.textContent.trim());
  }
  var passoNoMenu = menu && Array.from(menu.querySelectorAll(":scope > a")).find(indicaEtapaSeguinte);
  if (menu && !passoNoMenu) {
    passoNoMenu = document.createElement("a");
    if (cfg.seguinte) {
      passoNoMenu.href = cfg.seguinte;
      passoNoMenu.textContent = cfg.seguinteRotulo || "Passo seguinte";
    } else {
      passoNoMenu.hidden = true;
    }
    menu.querySelector("[data-sumario-caderno]").after(passoNoMenu);
  }
  var tituloSeguinte;
  function atualizarLigacoes() {
    if (!tituloSeguinte) return;
    var atual = "A seguir · " + tituloSeguinte;
    if (passoNoMenu) {
      passoNoMenu.hidden = false;
      passoNoMenu.setAttribute("data-etapa-seguinte", "");
      passoNoMenu.href = cfg.seguinte;
      passoNoMenu.textContent = atual;
    }
    var links = raiz.querySelectorAll("[data-licao-seguinte], .depois a[href]");
    Array.prototype.forEach.call(links, function (link) {
      if (link.hasAttribute("data-licao-seguinte")) {
        link.textContent = cfg.seguinteRotulo;
        link.setAttribute("aria-label", atual);
      } else if (indicaEtapaSeguinte(link)) {
        link.setAttribute("data-etapa-seguinte", "");
        link.textContent = atual;
      } else {
        return;
      }
      link.href = cfg.seguinte;
    });
  }
  if (typeof fetch !== "function" || !/^https?:$/.test(urlModulo.protocol)) return;
  fetch(urlModulo.href).then(function (res) {
    if (!res.ok) return "";
    return res.text();
  }).then(function (texto) {
    if (!texto) return;
    var indice = document.createElement("template");
    indice.innerHTML = texto;
    var corrente = indice.content.querySelector('.unidade-pedagogica[data-unidade="' + unidade + '"] [data-passo="' + licao[1] + '"]');
    if (!corrente) return;
    var passos = Array.from(corrente.closest(".unidade-pedagogica").querySelectorAll("ol.passos > li"));
    var proximo = passos[passos.indexOf(corrente) + 1];
    var link = proximo && proximo.querySelector("a.cz-row[href]");
    var nome = link && link.querySelector(".t");
    if (!nome) return;
    tituloSeguinte = nome.textContent.trim();
    cfg.seguinte = new URL(link.getAttribute("href"), urlModulo).href;
    cfg.seguinteRotulo = proximo.id.indexOf("aquecimento-unidade-") === 0 ? "Abrir aquecimento" :
      proximo.id.indexOf("tarefa-unidade-") === 0 ? "Abrir tarefa" : "Passo seguinte";
    atualizarLigacoes();
  }).catch(function () { /* A navegação indicada na própria lição continua disponível. */ });
  return atualizarLigacoes;
}

function montar(cfg){
 cfg = montarCadernos(cfg);
 var atualizarPercurso = orientarNoCaderno(cfg);
 // casca «ecrã de aplicação» (11/10/2026): o cartão vive no corpo da casca; sem casca dada, abre-se uma sobreposição (Desafio, Atlas)
 var C=cfg.casca||null;if(!C&&window.EPICasca)C=EPICasca.abrir({marca:cfg.marca||cfg.titulo||"",aoFechar:cfg.aoFechar});var el=cfg.el;if(C){if(!el||!C.corpo.contains(el)){el=document.createElement("div");C.corpo.appendChild(el)}el.classList.add("jogo-alvo")}var ultimaFolha=null;
 // A page lesson returns to its curricular unit; overlays keep their own context.
 if(C&&!C.raiz.classList.contains("sobreposta")){var retorno=document.body.getAttribute("data-unit-return"),unidade=document.body.getAttribute("data-unit-number");if(retorno&&unidade){cfg.percurso=retorno;cfg.percursoRotulo="Voltar à unidade "+unidade}}
 var TODOS=cfg.itens,IT=TODOS,K=cfg.chave,i=0,certas=0,seq=0,melhorSeq=0,xp=0,hist=[],estado={},errados=[],soErrados=false,viraProx=false,acesas={},snaps=[],slotFim=null,revendo=false,naFim=false,fimHTML="";
 // 23/10/2026 (docente, piloto M4): a lição projetada (?projetar=1) é o material da aula: começa sempre do início, não grava,
 // mostra só o núcleo e tem «Mostrar resposta» e as setas do teclado; os cartões com «mais» ficam fora da aula e vão para
 // «Para ir mais longe» (opcional, para casa), depois de «A aula acaba aqui»; com núcleo, a ordem dos cartões e das opções é a
 // mesma em todos os ecrãs (projeção e telemóveis), para a turma falar do mesmo cartão
 var paginaPartilhavel=!!C&&!C.raiz.classList.contains("sobreposta");
 var urlLicao=new URL(location.href);
 var numeroPedido=urlLicao.searchParams.get("cartao");
 var numeroConsulta=paginaPartilhavel&&/^[1-9]\d*$/.test(numeroPedido||"")?Number(numeroPedido):0;
 var cartaoConsulta=TODOS[numeroConsulta-1];
 var origens=new WeakMap();
 function numeroEstavel(item){return TODOS.indexOf(origens.get(item)||item)+1}
 urlLicao.searchParams.delete("cartao");
 var PROJ=/[?&]projetar=1(&|$)/.test(location.search)||document.documentElement.classList.contains("epi-projection");
 var temMais=TODOS.some(function(x){return x&&x.mais})&&TODOS.some(function(x){return x&&!x.mais&&x.t!=="ler"}),emMais=false;if(temMais)cfg.aula=true;
 var st=(PROJ?null:ler(K))||{};
 // 23/10/2026 (decisão 5 do plano de melhoria): uma lição refeita traz cfg.versao; o progresso guardado de outra versão recomeça
 if(cfg.versao&&st.versao!==cfg.versao)st={versao:cfg.versao};st.tentativas=st.tentativas||0;var jaFeita=!!st.lida;var nFazer=function(){return IT.filter(function(x){return x.t!=="ler"}).length};
 // variação entre tentativas (11/10/2026, ronda 1): em cada tentativa, 10 a 12 cartões de fazer de um baralho maior (um por parte do
 // texto, o de vocabulário, o resto ao acaso, nunca o mesmo conjunto duas vezes seguidas), baralhados dentro de cada parte; na
 // os itens menos apresentados têm prioridade, mantendo grupos e vocabulário;
 // segunda tentativa a pergunta vem na outra formulação (p2); as escolhas mostram a certa e duas erradas ao acaso de quatro ou cinco
 var semente=0;function rnd(){semente=(Math.imul(semente,1664525)+1013904223)>>>0;return semente/4294967296}
 function semear(x){var s=String(K)+":"+TODOS.indexOf(x),h=2166136261;for(var q=0;q<s.length;q++){h^=s.charCodeAt(q);h=Math.imul(h,16777619)>>>0}semente=h}
 function mist(a){if(!cfg.aula)return baralhar(a);a=a.slice();for(var q=a.length-1;q>0;q--){var j=Math.floor(rnd()*(q+1)),t=a[q];a[q]=a[j];a[j]=t}return a}
 var usarP2=false;
 function perg(x){return (usarP2&&x.p2)?x.p2:x.p}
 function opcoes(o,c){var idx=o.map(function(_,j){return j});if(o.length<=3)return mist(idx);var err=mist(idx.filter(function(j){return j!==Number(c)})).slice(0,2);return mist([Number(c)].concat(err))}
 function deckDe(){var faz=[];TODOS.forEach(function(x,k){if(x.t!=="ler"&&!(cfg.aula&&x.mais))faz.push(k)});var sel={};
  function visitas(k){var v=(st.exposicoes||{})[k];return typeof v==="number"&&isFinite(v)&&v>=0?v:0}
  function menos(a){return baralhar(a).sort(function(a,b){return visitas(b)-visitas(a)})}
  if(faz.length>12&&cfg.variar!==false){var alvo=Math.min(faz.length,10+Math.floor(Math.random()*3)),grupos={};faz.forEach(function(k){var g=String(TODOS[k].g==null?"fim":TODOS[k].g);(grupos[g]=grupos[g]||[]).push(k)});
   Object.keys(grupos).forEach(function(g){var a=menos(grupos[g]);sel[a[a.length-1]]=1});faz.forEach(function(k){if(TODOS[k].voc)sel[k]=1});
   var resto=menos(faz.filter(function(k){return !sel[k]}));while(Object.keys(sel).length<alvo&&resto.length)sel[resto.pop()]=1;
   var chave=Object.keys(sel).sort().join(",");if(st.ult===chave&&resto.length){var ks=Object.keys(sel).filter(function(k){var g=String(TODOS[k].g==null?"fim":TODOS[k].g);return !TODOS[k].voc&&grupos[g].filter(function(j){return sel[j]}).length>1});if(ks.length){delete sel[ks[Math.floor(Math.random()*ks.length)]];sel[resto[resto.length-1]]=1;chave=Object.keys(sel).sort().join(",")}}st.ult=chave}
  else faz.forEach(function(k){sel[k]=1});
  var out=[],buf=[],bg=null;function flush(){if(buf.length){(cfg.aula?buf:baralhar(buf)).forEach(function(k){out.push(TODOS[k])});buf=[]}}
  TODOS.forEach(function(x,k){if(cfg.aula&&x.mais)return;if(x.t==="ler"){flush();bg=null;out.push(x);return}if(!sel[k])return;var g=String(x.g==null?"fim":x.g);if(g!==bg){flush();bg=g}buf.push(k)});flush();return out}
 function novoBaralho(){IT=deckDe();usarP2=st.tentativas%2===1}
 // «Só os que errei» (ronda 1): os mesmos factos noutra forma: completar vira escolha, sublinhar vira escolha com a citação, os outros trocam para p2
 function variante(x){var y=JSON.parse(JSON.stringify(x));
  if(y.t==="completar"&&y.lacunas&&y.lacunas.length===1&&y.frase){var L=y.lacunas[0];return {t:"escolha",p:(y.p2||y.p||"Completa a frase:")+" «"+y.frase.replace(/\[1\]/,"______")+"»",o:L.o,c:L.c,f:y.f,voc:y.voc,l:y.l,cita:y.cita,g:y.g}}
  if(y.t==="sublinhar"&&y.frase){var w=y.frase.split(/\s+/),certas=(y.certas||[]).map(Number),cert=certas.map(function(j){return w[j]}).join(" "),k=certas.length,outras=baralhar(w.map(function(_,j){return j}).filter(function(j){return certas.indexOf(j)<0&&w[j].replace(/[^A-Za-zÀ-ÿ]/g,"").length>2})),err=[];
   while(err.length<2&&outras.length){var ini=outras.pop(),seq=[];for(var q=0;q<k;q++)if(w[ini+q]!=null)seq.push(w[ini+q]);var sq=seq.join(" ");if(sq!==cert&&err.indexOf(sq)<0&&seq.length===k)err.push(sq)}
   if(err.length<2||certas.some(function(j,q){return q>0&&j!==certas[q-1]+1})){if(y.p2){var t1=y.p;y.p=y.p2;y.p2=t1}return y}return {t:"escolha",p:y.p2||y.p,o:[cert].concat(err),c:0,f:y.f,voc:y.voc,l:y.l,cita:y.cita,g:y.g}}
  if(y.p2){var t=y.p;y.p=y.p2;y.p2=t}return y}
 if(!st.lida||cfg.mostrarAnterior===false)novoBaralho();
 var mImg=/<figure class="fig( cor)?"[^>]*>[\s\S]*?src="(data:image[^"]+)"/.exec(((TODOS[0]||{}).html)||""),imagem=cfg.imagem||(mImg?mImg[2]:""),imagemCor=!!(mImg&&mImg[1]);
 function estados(){return IT.map(function(x,k){return hist[k]==="ler"?"ler":hist[k]===true?"ok":hist[k]===false?"mau":""})}
 function topo(ganho){if(!C)return;C.modo(emMais?"Para ir mais longe":null);C.num(naFim?0:i+1,IT.length);C.barra(estados(),naFim?-1:i,snaps.some(Boolean)?abrirGrelha:null,ganho)}
 // tocar na barra abre a grelha dos cartões já feitos (ver só para ler)
 function abrirGrelha(){if(!C)return;C.folha.abrir({estado:"",titulo:"Cartões já feitos",html:'<div class="c-grelha">'+IT.map(function(x,k){var cl=hist[k]===true?"ok":hist[k]===false?"mau":"";return '<button type="button" data-ir="'+k+'" class="'+cl+'"'+(snaps[k]&&(naFim||k!==i)?'':' disabled')+' aria-label="Cartão '+(k+1)+'">'+(k+1)+'</button>'}).join("")+'</div>',botao:{t:"Fechar",vai:false,onclick:function(){C.folha.fechar();if(!naFim&&!revendo&&hist[i]!=null&&ultimaFolha)C.folha.abrir(ultimaFolha)}}});$$("[data-ir]",C.raiz).forEach(function(b){b.onclick=function(){C.folha.fechar();rever(+b.dataset.ir)}})}
 function proximo(){if(C)C.folha.fechar();i++;if(i<IT.length)mostrar();else fim()}
 function avancar(){proximo()}
 function textoLido(){var h=TODOS.filter(function(x){return x.t==="ler"&&/data-l=/.test(x.html||"")}).map(function(x){return x.html}).join("");if(!h)return "";var d=document.createElement("div");d.innerHTML=h;$$(".fig,.gl,.fonte,.gl-pop",d).forEach(function(n){n.parentNode.removeChild(n)});var n=0;Object.keys(acesas).forEach(function(k){var e=d.querySelector('[data-l="'+k+'"]');if(e){e.classList.add("acesa");n++}});return '<div class="leste"><button type="button" data-leste>O texto com as tuas marcas'+(n?' ('+n+(n===1?' linha':' linhas')+')':'')+'</button><div class="ler" hidden>'+d.innerHTML+'</div></div>'}
 function ligarExtras(){$$(".ver-fig",el).forEach(function(f){f.onclick=f.onkeydown=function(ev){if(ev.type==="keydown"&&ev.key!=="Enter"&&ev.key!==" ")return;if(ev.type==="keydown")ev.preventDefault();if(window.EPIAmpliar){var im=f.querySelector("img");if(im){EPIAmpliar.abre(im,f.getAttribute("data-legenda")||im.alt||"");return}}f.classList.toggle("grande");f.setAttribute("aria-label",f.classList.contains("grande")?"Reduzir a imagem":"Ampliar a imagem")}});function botaoInline(b,acao){b.setAttribute("role","button");b.tabIndex=0;b.setAttribute("aria-expanded","false");b.onclick=acao;b.onkeydown=function(ev){if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();acao()}}}
  $$(".vida li",el).forEach(function(li){botaoInline(li,function(){li.classList.toggle("aberta");li.setAttribute("aria-expanded",String(li.classList.contains("aberta")))})});$$(".gt",el).forEach(function(b){botaoInline(b,function(){var p=b.nextElementSibling;if(p&&p.className==="gl-pop"){p.parentNode.removeChild(p);b.setAttribute("aria-expanded","false");return}$$(".gt",el).forEach(function(q){q.setAttribute("aria-expanded","false")});$$(".gl-pop",el).forEach(function(q){q.parentNode.removeChild(q)});var s=document.createElement("span");s.className="gl-pop";s.textContent=b.getAttribute("data-s");b.insertAdjacentElement("afterend",s);b.setAttribute("aria-expanded","true")})})}
 // «ver»: uma imagem de apoio que fica à vista nos cartões que pedem para olhar para ela (fotografia da missão, por exemplo); tocar amplia
 // 05/11/2026: decisão 153. Se a imagem traz o «i» dos créditos (<div class="com-i"><img …><details class="info-i">…</details></div>),
 // o «i» fica fora da figura que amplia, que é um botão (não cabe lá outro): a figura e o «i» ficam juntos no .com-i, com o «i» no
 // canto da imagem; tocar no «i» abre os créditos e não amplia. Sem «i», tudo como antes.
 function verFig(v){return '<figure class="ver-fig" tabindex="0" role="button" aria-label="Ampliar a imagem">'+v+'</figure>'}
 function corpo(x){var h=corpo0(x);if(x.t==="ler"||!x.ver)return h;var m=/^<div class="com-i">([\s\S]*?)(<details class="info-i[\s\S]*<\/details>)<\/div>$/.exec(x.ver);return (m?'<div class="com-i ver-com-i">'+verFig(m[1])+m[2]+'</div>':verFig(x.ver))+h}
 /* 12/10/2026: tipos registados fora do motor (window.EPITipos[t]={rot,html,ligar,acoes}): os ecrãs dos percursos extra (invasores,
    bancada, fotogramas) vivem como cartões do baralho, com a barra, os pontos e o «Seguinte» de sempre */
 var API=function(){return {el:el,C:C,$:$,$$:$$,estado:estado,fecha:fecha,esc:esc,it:it,cfg:cfg}};
 function tipoExt(x){return window.EPITipos&&EPITipos[x.t]}
 // 23/10/2026: no cartão de abertura, o que se faz hoje, quanto tempo demora e o que se entrega no fim
 function planoAula(a){if(a.linha)return '<p class="aula-linha"><b>Hoje</b> '+it(a.linha)+'</p>';/* lições refeitas (plano de melhoria): o plano numa linha, o resto no guião */return '<dl class="aula-plano">'+(a.objetivo?'<dt>Hoje</dt><dd>'+it(a.objetivo)+'</dd>':'')+(a.tempo?'<dt>Tempo</dt><dd>'+it(a.tempo)+'</dd>':'')+(a.entrega?'<dt>No fim</dt><dd>'+it(a.entrega)+'</dd>':'')+'</dl>'}
 // 23/10/2026: uma citação que já traz as aspas («…» ou «…».) não leva outras
 function citar(c){c=String(c).trim();return /^«[\s\S]*»[.!?…]?$/.test(c)&&c.indexOf("«",1)<0?it(c):"«"+it(c)+"»"}
 function corpo0(x){
  if(x.t!=="ler")semear(x);
  if(tipoExt(x))return '<div data-tipo-ext="'+esc(x.t)+'">'+tipoExt(x).html(x,API())+'</div>';
  if(x.t==="ler")return (x.titulo?'<h2 class="tit'+(x.rot==="Abre"?" cartaz":"")+'">'+esc(x.titulo)+'</h2>':'')+(x.aula?planoAula(x.aula):'')+'<div class="ler">'+(x.html||"")+'</div>';
  if(x.t==="mapa")return '<p class="q">'+it(perg(x))+'</p><div class="mapa-q">'+(x.fig||"")+'<p class="mapa-esc" aria-live="polite">'+(x.rotulo||"Toca num país.")+'</p></div>';
  if(x.t==="escolha"){estado.ord=opcoes(x.o,x.c);return '<p class="q">'+it(perg(x))+'</p><div class="ops">'+estado.ord.map(function(j){return '<button class="op" type="button" data-j="'+j+'"><span class="tx">'+it(x.o[j])+'</span></button>'}).join("")+'</div>'}
  if(x.t==="vf")return '<p class="q">'+it(perg(x))+'</p><div class="ops"><button class="op" type="button" data-j="1">Verdadeiro</button><button class="op" type="button" data-j="0">Falso</button></div>';
  if(x.t==="completar"){var k=0;var f=it(x.frase).replace(/\[(\d)\]/g,function(_,n){var L=x.lacunas[Number(n)-1];var kk=k++;var ord=opcoes(L.o,L.c);return '<select aria-label="Lacuna '+n+' de '+x.lacunas.length+'" data-k="'+kk+'"><option value="">escolhe</option>'+ord.map(function(j){return '<option value="'+j+'">'+esc(L.o[j]).replace(/_/g,"")+'</option>'}).join("")+'</select>'});return '<p class="q">'+it(perg(x)||"Completa a frase:")+'</p><p class="inline">'+colar(f)+'</p>'}
  if(x.t==="sublinhar"){estado.sel=[];return '<p class="q">'+it(perg(x))+'</p><div class="palavras">'+x.frase.split(/\s+/).map(function(w,j){return '<button class="pal" type="button" data-j="'+j+'" style="--k:'+j+'" aria-pressed="false">'+it(w)+'</button>'}).join("")+'</div>'}
  if(x.t==="frase"){estado.ord=mist(x.palavras.map(function(_,j){return j}));estado.seq=[];return '<p class="q">'+it(perg(x))+'</p><p class="dica">Toca nas palavras pela ordem da frase; tocar outra vez tira a palavra.</p><div class="ordem frase"><ol class="linha-ordem" aria-label="A tua frase"></ol><div class="ops soltos">'+estado.ord.map(function(j){return '<button class="op" type="button" data-j="'+j+'"><span>'+esc(x.palavras[j])+'</span></button>'}).join("")+'</div></div>'}
  if(x.t==="ordenar"||x.t==="versos"){var L2=x.t==="ordenar"?x.passos:x.linhas;estado.ord=mist(L2.map(function(_,j){return j}));estado.seq=[];return '<p class="q">'+it(perg(x))+'</p><p class="dica">Toca pela ordem certa: cada um entra na linha; tocar outra vez tira-o.</p><div class="ordem"><ol class="linha-ordem" aria-label="A tua ordem"></ol><p class="soltos-t">Por ordenar</p><div class="ops soltos">'+estado.ord.map(function(j){return '<button class="op" type="button" data-j="'+j+'"><span>'+it(L2[j])+'</span></button>'}).join("")+'</div></div>'}
  if(x.t==="emparelhar"){estado.lig={};estado.e=null;var vals=[];x.pares.forEach(function(p){if(vals.indexOf(p[1])<0)vals.push(p[1])});estado.vals=vals;estado.ordE=mist(x.pares.map(function(_,j){return j}));estado.ordD=mist(vals.map(function(_,j){return j}));estado.classe=vals.length<x.pares.length;
   if(estado.classe)return '<p class="q">'+it(perg(x))+'</p><p class="dica">Toca num cartão e depois na coluna a que pertence.</p><div class="classes'+(vals.length>2?" muitas":"")+'" style="--n:'+vals.length+'">'+estado.ordD.map(function(j){return '<div class="regiao" data-r="'+j+'"><button class="op cab" type="button" data-d="'+j+'"><span class="tx">'+it(vals[j])+'</span></button><div class="dentro"></div></div>'}).join("")+'</div><p class="soltos-t">Por classificar</p><div class="ops soltos">'+estado.ordE.map(function(j){return '<button class="op" type="button" data-e="'+j+'"><span class="tx">'+it(x.pares[j][0])+'</span><span class="lig" aria-hidden="true"></span></button>'}).join("")+'</div>';
   return '<p class="q">'+it(perg(x))+'</p><p class="dica">Toca num da esquerda e depois no seu par, à direita.</p><div class="pares"><div class="col ops esq">'+estado.ordE.map(function(j){return '<button class="op" type="button" data-e="'+j+'"><span class="tx">'+it(x.pares[j][0])+'</span><span class="marca-par" aria-hidden="true"></span></button>'}).join("")+'</div><div class="col ops dir">'+estado.ordD.map(function(j){return '<button class="op" type="button" data-d="'+j+'"><span class="marca-par" aria-hidden="true"></span><span class="tx">'+it(vals[j])+'</span></button>'}).join("")+'</div><svg class="fios" aria-hidden="true"></svg></div>'}
  if(x.t==="pistas"){estado.np=0;estado.pontos=30;estado.ord=opcoes(x.o,x.c);return '<p class="q">'+it(x.p||"Quem sou eu?")+'</p><ol class="pistas">'+x.pistas.map(function(p,k){return '<li'+(k?' hidden':'')+'>'+it(p)+'</li>'}).join("")+'</ol><div class="atrib" hidden>'+(x.simb||"")+'</div><div class="ops">'+estado.ord.map(function(j){return '<button class="op" type="button" data-j="'+j+'"><span class="tx">'+it(x.o[j])+'</span></button>'}).join("")+'</div>'}
  if(x.t==="calcada"){var S=x.silabas;return '<p class="q">'+it(x.modo==="conta"?"Toca na última sílaba tónica: é até aí que se conta.":"Toca nas sílabas tónicas, as que dão o passo ao verso, e confirma.")+'</p><p class="verso-q">'+it(x.verso)+(x.quem?' <small>'+esc(x.quem)+'</small>':'')+'</p><div class="calcada-v">'+S.map(function(s,j){return '<button class="pedra'+(j%2?' preta':'')+(s.indexOf("_")>=0?' elisao':'')+'" type="button" data-j="'+j+'" style="--k:'+j+'" aria-pressed="false"><span class="sil">'+esc(s.split("_").join("‿"))+'</span><span class="num"></span></button>'}).join("")+'</div>'}
  return '<p class="q">'+esc(x.p||"")+'</p>'}
 // as ações do rodapé (fixo) dependem do tipo de cartão; «←» revê o anterior; a pista é um botão (o toque longo acabou: abria a seleção de texto)
 function voltaBtn(){return i>0&&snaps[i-1]?{t:"←",cls:"seta",esq:true,rotulo:"Ver o cartão anterior",attrs:{"data-volta":""},onclick:function(){if(!snaps[i]&&hist[i]==null&&IT[i].t==="ler")foto();rever(i-1)}}:null}
 function acoesDe(x){if(!C)return;var mostra=PROJ&&x.t!=="ler"&&!tipoExt(x)?{t:"Mostrar resposta",cls:"sec",attrs:{"data-mostrar":""},onclick:function(){revelar(x)}}:null,volta=voltaBtn(),pp=x.t!=="ler"&&x.t!=="pistas"?pistaPara(x,cfg.pistas):null,bp=pp?{t:"Pista",cls:"sec",attrs:{"data-pista-ess":""},onclick:function(ev){mostrarPista(pp,ev.currentTarget)}}:null;
  if(tipoExt(x)){C.acoes([volta].concat(tipoExt(x).acoes?tipoExt(x).acoes(x,API()):[]).filter(Boolean));return}
  if(x.t==="ler")C.acoes([volta,{t:i+1<IT.length?"Seguinte":"Ver o resultado",cls:"prim",attrs:{"data-seguinte":""},onclick:function(){hist[i]="ler";foto();var r=$(".rot",el);if(r){r.classList.remove("atual");r.classList.add("feito")}avancar()}}]);
  else if(x.t==="sublinhar"||x.t==="mapa"||(x.t==="calcada"&&x.modo==="ritmo"))C.acoes([volta,bp,mostra,{t:"Confirmar",cls:"prim",attrs:{"data-confirmar":""},disabled:true}]);
  else if(x.t==="pistas")C.acoes([volta,{t:"Mais uma pista <small>(passa a valer 20)</small>",cls:"sec",attrs:{"data-pista":""}},mostra]);
  else C.acoes([volta,bp,mostra])}
 // projeção: a resposta à vista de toda a turma, com a explicação, sem contar pontos
 function respostaDe(x){var t=x.t;if(t==="escolha"||t==="pistas"||t==="mapa")return it(String(x.o[x.c]));if(t==="vf")return x.v?"Verdadeiro.":"Falso.";
  if(t==="completar")return it(String(x.frase||"").replace(/\[(\d)\]/g,function(_,n){var L=(x.lacunas||[])[Number(n)-1];return L?"**"+String(L.o[L.c]).replace(/[_*]/g,"")+"**":""}));
  if(t==="sublinhar"){var w=String(x.frase||"").split(/\s+/);return it((x.certas||[]).map(function(j){return w[Number(j)]}).join(" "))}
  if(t==="ordenar")return '<ol>'+(x.passos||[]).map(function(p){return '<li>'+it(p)+'</li>'}).join("")+'</ol>';
  if(t==="versos")return (x.linhas||[]).map(function(l){return it(l)}).join("<br>");
  if(t==="frase")return it((x.palavras||[]).join(" "));
  if(t==="emparelhar")return '<ul>'+(x.pares||[]).map(function(p){return '<li>'+it(p[0])+' → '+it(p[1])+'</li>'}).join("")+'</ul>';
  return ""}
 function revelar(x){if(estado.fechado)return;estado.fechado=true;hist[i]="ler";
  $$("button.op",el).forEach(function(b){if((x.t==="escolha"&&+b.dataset.j===Number(x.c))||(x.t==="vf"&&+b.dataset.j===(x.v?1:0))){b.classList.add("bom");tracar(b)}});
  $$("button.op,select,input,.pal,.pedra",el).forEach(function(b){b.disabled=true});var r=$(".rot",el);if(r){r.classList.remove("atual");r.classList.add("feito")}
  var h='<div class="resp-proj"><b>Resposta:</b> '+respostaDe(x)+'</div>'+fb(x,null,true),c=$(".cartao",el),fr=document.createElement("div");fr.className="f-rev ok";fr.innerHTML=h;if(c)c.appendChild(fr);
  ultimaFolha={estado:"ok",titulo:"Resposta",html:h,botao:{t:i+1<IT.length?"Seguinte":"Ver o fim",attrs:{"data-seguinte":""},onclick:function(){proximo()}}};
  if(C){C.acoes([voltaBtn()]);C.folha.abrir(ultimaFolha)}topo();foto()}
 function desenharCartao(x){
  var numero=numeroEstavel(x);
  var atributo=paginaPartilhavel&&numero?' data-partilhar-cartao="'+numero+'"':'';
  el.innerHTML='<div class="jogo'+(jaFeita?" feita":"")+'"><div class="cartao'+(x.escuro?" escuro":"")+'"'+atributo+'><p class="rot atual">'+forma(fase(x))+'<span>'+esc(rotulo(x))+'</span></p>'+(x.cita&&x.t!=="ler"?'<p class="cita">'+citar(x.cita)+'</p>':"")+corpo(x)+'</div></div>';
 }
 function consultarCartao(x){
  desenharCartao(x);
  if(x.t!=="ler")$$("button,input,textarea,select",el).forEach(function(control){control.disabled=true});
  ligarExtras();
  C.modo("Cartão partilhado");
  C.num(numeroConsulta,TODOS.length);
  C.como(null);
  C.acoes([{t:"Abrir a lição",cls:"prim",href:urlLicao.href}]);
  focoCartao();
 }
 function mostrar(){var x=IT[i];estado={};revendo=false;desenharCartao(x);
  if(C){C.folha.fechar();C.rolarTopo();C.como(chaveComo(x))}topo();acoesDe(x);
  var chs=$$(".levar .ch",el);if(chs.length){var lv=$(".levar",el),cur=document.createElement("span");cur.className="cursor";lv.appendChild(cur);if(somOn()&&!reduz())chs.forEach(function(_,k){if(k<200)setTimeout(function(){tocar("tecla")},k*45)})}
  ligarExtras();if(x.t!=="ler")ligar(x);
  focoCartao()}
 // o botão tocado foi substituído: o foco não cai no BODY, fica no corpo do cartão (teclado e leitores de ecrã começam no cartão novo)
 function focoCartao(){var ae=document.activeElement;if(!ae||ae===document.body){var cc=el.closest?el.closest(".casca-corpo"):null;if(cc)try{cc.focus({preventScroll:true})}catch(e){}}}
 function mostrarPista(p,b){if(estado.fechado||estado.pista)return;estado.pista=true;var q=$(".q",el),d=document.createElement("p");d.className="pista";d.innerHTML="Pista: "+it(p);if(q)q.insertAdjacentElement("afterend",d);if(b)b.disabled=true}
 // o traço verde desenha-se à volta da resposta certa (ronda 6)
 function tracar(b){if(!b||b.querySelector(".tracado"))return;var s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.setAttribute("class","tracado");s.setAttribute("viewBox","0 0 100 100");s.setAttribute("preserveAspectRatio","none");s.setAttribute("aria-hidden","true");s.innerHTML='<rect x="1" y="1" width="98" height="98" rx="1" pathLength="100"/>';b.appendChild(s)}
 // a correção sobe de baixo numa faixa e fica até «Seguinte»; uma cópia fica no cartão para o modo rever
 function fecha(ok,onde,parcial){var c=$(".cartao",el);var jSel=onde&&onde.dataset&&onde.dataset.j!=null?+onde.dataset.j:null;estado.fechado=true;hist[i]=ok;tocar(ok?"certo":parcial?"certo":"errado");var r=$(".rot",el);if(r){r.classList.remove("atual");r.classList.add("feito")}var ganho=0;if(ok){certas++;seq++;melhorSeq=Math.max(melhorSeq,seq);ganho=(estado.pontos!=null?estado.pontos:10)+(seq>=3?5:0);xp+=ganho;if(IT[i].l)acesas[IT[i].l]=1;var lo=$(".linha-ordem",el);if(lo)lo.classList.add("certa")}else{seq=0;errados.push(IT[i])}
  $$("button.op.bom,.pal.bom,.pedra.bom",el).forEach(tracar);
  if(cfg.evento)try{cfg.evento({t:"resp",ok:ok,i:i,xp:xp,certas:certas,n:nFazer(),x:IT[i]})}catch(x){}
  $$("button.op,select,input,.pal,.pedra",el).forEach(function(b){b.disabled=true});
  var ver=ok?"Certo.":parcial?"Em parte.":"Não.",f=document.createElement("p");f.className="f-rev "+(ok?"ok":parcial?"meio":"mau");f.innerHTML="<b>"+ver+"</b> "+fb(IT[i],jSel,ok);if(c)c.appendChild(f);
  ultimaFolha={estado:ok?"ok":parcial?"meio":"mau",titulo:ver,html:fb(IT[i],jSel,ok),pontos:ganho?"+"+ganho+" pontos":"",botao:{t:i+1<IT.length?"Seguinte":"Ver o resultado",attrs:{"data-seguinte":""},onclick:function(){proximo()}}};
  if(C){C.acoes([voltaBtn()]);C.folha.abrir(ultimaFolha)}
  topo();foto()}
 // revisão (11/10/2026, utilizador de teste: «depois de fazer o quiz não dá para voltar à parte inicial?»): cada cartão feito fica
 // fotografado; «←» mostra o anterior só para ler; no fim, «Rever desde o início» percorre todos; nada se responde duas vezes
 function foto(){
  var c=$(".cartao",el);
  if(!c)return;
  var copia=c.cloneNode(true);
  $$(".pt-lapis",copia).forEach(function(barra){barra.remove()});
  $$(".pt-lapis-activo",copia).forEach(function(zona){zona.classList.remove("pt-lapis-activo")});
  snaps[i]=copia.outerHTML;
 }
 function rever(k){if(k<0||!snaps[k])return;revendo=true;var sf=naFim&&$(".cartao.fim [data-cartaz]",el);if(sf)slotFim=sf;var ult=naFim?snaps.length-1:i-1;
  el.innerHTML='<div class="jogo rev'+(jaFeita?" feita":"")+'">'+snaps[k].replace(/ (vira|sai|lampejo-ok|lampejo-mau|lampejo-meio)/g,"")+'</div>';
  $$(".rev .cartao button,.rev .cartao select,.rev .cartao input",el).forEach(function(b){b.disabled=true;b.tabIndex=-1});
  if(C){C.folha.fechar();C.modo("A rever");C.num(k+1,IT.length);C.como(null);C.rolarTopo();
   C.acoes([{t:"← Anterior",cls:"sec",esq:true,attrs:{"data-rv":"ant"},disabled:k<=0,onclick:function(){rever(k-1)}},k<ult?{t:"Seguinte →",cls:"sec",attrs:{"data-rv":"seg"},onclick:function(){rever(k+1)}}:null,{t:naFim?"Voltar ao resultado":"Voltar ao cartão "+(i+1),cls:"prim",attrs:{"data-rv":"sai"},onclick:sairRever}])}}
 function sairRever(){revendo=false;if(naFim){el.innerHTML=fimHTML;var sn=$("[data-cartaz]",el);if(sn&&slotFim)sn.parentNode.replaceChild(slotFim,sn);ligarFim();acoesFim();topo(conquistou);if(C){C.como(null);C.rolarTopo()}focoCartao();}else if(hist[i]!=null&&snaps[i]){voltarAoAtual()}else mostrar()}
 function voltarAoAtual(){el.innerHTML='<div class="jogo">'+snaps[i].replace(/ (vira|sai|lampejo-ok|lampejo-mau|lampejo-meio)/g,"")+'</div>';$$(".cartao button.op,.cartao select,.cartao .pal,.cartao .pedra",el).forEach(function(b){b.disabled=true});topo();if(C){C.como(chaveComo(IT[i]));C.rolarTopo();C.acoes([voltaBtn()]);if(ultimaFolha)C.folha.abrir(ultimaFolha)}}
 function chaveComo(x){if(!x)return "andar-na-licao";var t=x.t;if(tipoExt(x)&&tipoExt(x).como)return tipoExt(x).como;if(t==="mapa")return null;if(t==="escolha")return "escolher";if(t==="vf")return "verdadeiro-falso";if(t==="completar")return "completar";if(t==="sublinhar")return "tocar-palavras";if(t==="ordenar"||t==="versos")return "ordenar";if(t==="frase")return "frase";if(t==="pistas")return "quem-sou-eu";if(t==="calcada")return x.modo==="ritmo"?"calcada-ritmo":"calcada-contar";if(t==="emparelhar"){var v={};(x.pares||[]).forEach(function(p){v[p[1]]=1});return Object.keys(v).length<(x.pares||[]).length?"ligar-lados":"ligar-pares"}return "andar-na-licao"}
 function abrirComo(ch){if(window.EPICasca)EPICasca.abrirComo(ch)}
 function ligarVolta(){}
 function ligar(x){
  if(tipoExt(x)){try{tipoExt(x).ligar(x,API())}catch(e){console.error(e)}return}
  if(x.t==="pistas"){$$("button.op",el).forEach(function(b){b.onclick=function(){var j=+b.dataset.j,ok=j===Number(x.c);b.classList.add(ok?"bom":"mau");$$("button.op",el).forEach(function(o){if(+o.dataset.j===Number(x.c))o.classList.add("bom")});var at=$(".atrib",el);if(at)at.hidden=false;fecha(ok,b)}});var bp=C?C.acao("[data-pista]"):null;if(bp)bp.onclick=function(){estado.np++;var lis=$$(".pistas li",el);if(lis[estado.np])lis[estado.np].hidden=false;estado.pontos=[30,20,10][estado.np]||10;if(estado.np>=2){var at=$(".atrib",el);if(at)at.hidden=false;bp.hidden=true}else bp.innerHTML="Mais uma pista <small>(passa a valer 10)</small>"}}
  if(x.t==="calcada"){var ps=$$(".pedra",el);if(x.modo==="conta"){ps.forEach(function(b){b.onclick=function(){var j=+b.dataset.j,ok=j===x.n-1;ps.forEach(function(o){var k=+o.dataset.j;if(k<x.n){o.classList.add(k===x.n-1?"bom":"conta");$(".num",o).textContent=String(k+1)}else o.classList.add("fora")});if(!ok)b.classList.add("mau");fecha(ok,$(".calcada-v",el))}})}
   else{var ac3=C?C.acao("[data-confirmar]"):null;ps.forEach(function(b){b.onclick=function(){var on=b.getAttribute("aria-pressed")==="true";b.setAttribute("aria-pressed",String(!on));if(ac3)ac3.disabled=!ps.some(function(p){return p.getAttribute("aria-pressed")==="true"})}});if(ac3)ac3.onclick=function(){var sel=ps.filter(function(b){return b.getAttribute("aria-pressed")==="true"}).map(function(b){return +b.dataset.j+1});if(!sel.length)return;var T=x.tonicas.map(Number),tol=(x.toleradas||[]).map(Number);var ok=T.every(function(t){return sel.indexOf(t)>=0})&&sel.every(function(s){return T.indexOf(s)>=0||tol.indexOf(s)>=0});ps.forEach(function(b){var j=+b.dataset.j+1,c=T.indexOf(j)>=0,s=sel.indexOf(j)>=0;if(c)b.classList.add(s?"bom":"falta");else if(s&&tol.indexOf(j)<0)b.classList.add("mau");if(c)$(".num",b).textContent=String(j)});fecha(ok,$(".calcada-v",el),sel.some(function(s){return T.indexOf(s)>=0}))}}}
  if(x.t==="mapa"){var svM=$(".mapa-q svg",el),escM=$(".mapa-esc",el),acM=C?C.acao("[data-confirmar]"):null,selM=null,csM=x.centros||[];var marcaM=function(j){selM=j;$$(".op-m",el).forEach(function(g){g.classList.toggle("sel",+g.dataset.j===j)});escM.textContent=x.o[j]+"?";if(acM)acM.disabled=false};
   if(svM)svM.addEventListener("click",function(ev){if(estado.fechado)return;var pt=svM.createSVGPoint();pt.x=ev.clientX;pt.y=ev.clientY;var p=pt.matrixTransform(svM.getScreenCTM().inverse()),m=-1,dm=1e9;csM.forEach(function(c,j){var d=Math.hypot(c[0]-p.x,c[1]-p.y);if(d<dm){dm=d;m=j}});if(!(m>=0&&dm<(x.raio||160)))return;
    // lupa (11/10/2026, revisão: Cabo Verde e a Guiné-Bissau ficam a 13 px um do outro a 390 px): o primeiro toque amplia à volta do
    // dedo; o segundo escolhe e o mapa volta inteiro
    var vb0=(svM.__vb0=svM.__vb0||svM.getAttribute("viewBox")||"0 0 1000 430").trim().split(/[ ,]+/).map(Number),VX=vb0[0],VY=vb0[1],VW=vb0[2],VH=vb0[3],esc_=svM.getScreenCTM().a,dv=1e9;csM.forEach(function(c,j){if(j!==m)dv=Math.min(dv,Math.hypot(c[0]-csM[m][0],c[1]-csM[m][1])*esc_)});
    if(!svM.__lupa&&dv<44){var k=Math.min(5,46/dv),w=VW/k,h=VH/k,x0=Math.max(VX,Math.min(VX+VW-w,p.x-w/2)),y0=Math.max(VY,Math.min(VY+VH-h,p.y-h/2));svM.setAttribute("viewBox",x0+" "+y0+" "+w+" "+h);svM.__lupa=true;svM.classList.add("lupa");escM.textContent=x.rotulo2||"Toca outra vez no país.";return}
    if(svM.__lupa){svM.setAttribute("viewBox",svM.__vb0);svM.__lupa=false;svM.classList.remove("lupa")}
    marcaM(m)});
   $$(".op-m",el).forEach(function(g){g.addEventListener("keydown",function(ev){if(!estado.fechado&&(ev.key==="Enter"||ev.key===" ")){ev.preventDefault();marcaM(+g.dataset.j)}})});
   if(acM)acM.onclick=function(){if(selM==null||estado.fechado)return;if(svM&&svM.__lupa){svM.setAttribute("viewBox",svM.__vb0);svM.__lupa=false;svM.classList.remove("lupa")}var ok=selM===Number(x.c);$$(".op-m",el).forEach(function(g){var j=+g.dataset.j;g.classList.remove("sel");if(j===Number(x.c))g.classList.add("bom");else if(j===selM)g.classList.add("mau")});escM.textContent=x.o[x.c];fecha(ok,$(".mapa-q",el))}}
  if(x.t==="escolha")$$("button.op",el).forEach(function(b){b.onclick=function(){var j=+b.dataset.j,ok=j===Number(x.c);b.classList.add(ok?"bom":"mau");$$("button.op",el).forEach(function(o){if(+o.dataset.j===Number(x.c))o.classList.add("bom")});fecha(ok,b)}});
  if(x.t==="vf")$$("button.op",el).forEach(function(b){b.onclick=function(){var ok=+b.dataset.j===(x.v?1:0);b.classList.add(ok?"bom":"mau");fecha(ok,b)}});
  if(x.t==="completar"){var ss=$$("select",el);var conferir=function(){if(ss.some(function(s){return s.value===""}))return;var n=0;ss.forEach(function(s){var k=+s.dataset.k,ok=Number(s.value)===Number(x.lacunas[k].c);s.classList.add(ok?"ok":"mau");if(ok)n++});fecha(n===ss.length,$(".inline",el),n>0)};ss.forEach(function(s){s.onchange=conferir})}
  if(x.t==="sublinhar"){var ac2=C?C.acao("[data-confirmar]"):null;$$(".pal",el).forEach(function(b){b.onclick=function(){var on=b.getAttribute("aria-pressed")==="true";b.setAttribute("aria-pressed",String(!on));if(ac2)ac2.disabled=!$$(".pal",el).some(function(p){return p.getAttribute("aria-pressed")==="true"})}});if(ac2)ac2.onclick=function(){var sel=$$(".pal",el).filter(function(b){return b.getAttribute("aria-pressed")==="true"}).map(function(b){return +b.dataset.j});if(!sel.length)return;var certas=x.certas.map(Number);var ok=sel.length===certas.length&&sel.every(function(j){return certas.indexOf(j)>=0});$$(".pal",el).forEach(function(b){var j=+b.dataset.j,c=certas.indexOf(j)>=0,s=sel.indexOf(j)>=0;if(c&&s)b.classList.add("bom");else if(s)b.classList.add("mau");else if(c)b.classList.add("falta")});fecha(ok,$(".palavras",el),sel.some(function(j){return certas.indexOf(j)>=0}))}}
  // ordenar (ronda 4): o que tocas entra numa linha vertical com nós numerados; os que faltam ficam por baixo
  if(x.t==="ordenar"||x.t==="versos"||x.t==="frase"){var n=x.t==="ordenar"?x.passos.length:x.t==="frase"?x.palavras.length:x.linhas.length,lin=$(".linha-ordem",el),sol=$(".soltos",el);var renum=function(){$$("li",lin).forEach(function(li,k){li.setAttribute("data-n",String(k+1))})};
   $$("button.op",el).forEach(function(b){b.onclick=function(){if(estado.fechado)return;var j=+b.dataset.j,p=estado.seq.indexOf(j);if(p>=0){estado.seq.splice(p,1);var li=b.parentNode;sol.appendChild(b);if(li&&li.tagName==="LI")li.parentNode.removeChild(li)}else{estado.seq.push(j);var li2=document.createElement("li");li2.appendChild(b);lin.appendChild(li2)}renum();
    if(estado.seq.length===n){var cert=0;var igual=function(jj,pos){return jj===pos||(x.t==="frase"&&x.palavras[jj]===x.palavras[pos])};estado.seq.forEach(function(jj,pos){if(igual(jj,pos))cert++});$$("button.op",el).forEach(function(o){var jj=+o.dataset.j,pos=estado.seq.indexOf(jj);o.classList.add(igual(jj,pos)?"bom":"mau");if(pos!==jj&&x.t!=="frase"){var s=document.createElement("small");s.className="certo-n";s.textContent=(jj+1)+".º";o.appendChild(s)}});var sp=$(".soltos-t",el);if(sp)sp.hidden=true;fecha(cert===n,lin,cert>0)}}})}
  // ligar (ronda 4): uma linha entre os dois e a mesma forma nas duas pontas; classificar: colunas como regiões
  if(x.t==="emparelhar"){var V=estado.vals,certo=function(e){return V[estado.lig[e]]===x.pares[e][1]};
   if(estado.classe){var sol2=$(".soltos",el);var pinta2=function(){$$("[data-e]",el).forEach(function(b){b.classList.toggle("escolhida",estado.e===+b.dataset.e)});$$(".regiao",el).forEach(function(r){r.classList.toggle("alvo",estado.e!=null)})};
    var por=function(e,d){var b=$('[data-e="'+e+'"]',el);if(d==null){delete estado.lig[e];sol2.appendChild(b)}else{estado.lig[e]=d;$('.regiao[data-r="'+d+'"] .dentro',el).appendChild(b)}};
    $$("[data-e]",el).forEach(function(b){b.onclick=function(ev){ev.stopPropagation();if(estado.fechado)return;var e=+b.dataset.e;if(estado.lig[e]!=null){por(e,null);estado.e=e}else estado.e=estado.e===e?null:e;pinta2()}});
    $$(".regiao",el).forEach(function(r){var d=+r.dataset.r,alvo=function(){if(estado.fechado||estado.e==null)return;por(estado.e,d);estado.e=null;pinta2();if(Object.keys(estado.lig).length===x.pares.length){var cert=0;x.pares.forEach(function(_,e2){if(certo(e2))cert++});$$("[data-e]",el).forEach(function(o){var e3=+o.dataset.e;o.classList.add(certo(e3)?"bom":"mau");if(!certo(e3)){var l=$(".lig",o);if(l)l.textContent=String(x.pares[e3][1]).replace(/[_*]/g,"")}});var st2=$(".soltos-t",el);if(st2)st2.hidden=true;fecha(cert===x.pares.length,$(".classes",el),cert>0)}};$(".cab",r).onclick=alvo;$(".dentro",r).onclick=function(ev){if(ev.target.closest&&ev.target.closest("[data-e]"))return;alvo()}})}
   else{var FORMAS=['<circle cx="8" cy="8" r="5.6"/>','<rect x="2.4" y="2.4" width="11.2" height="11.2"/>','<path d="M8 1.8 14.2 13.6H1.8z"/>','<path d="M8 1.4 14.6 8 8 14.6 1.4 8z"/>','<path d="M8 2v12M2 8h12"/>','<path d="M3 3l10 10M13 3 3 13"/>'],fios=$(".fios",el),box=$(".pares",el);
    var desenha=function(){if(!fios||!box)return;var r0=box.getBoundingClientRect();if(!r0.width)return;fios.setAttribute("viewBox","0 0 "+r0.width+" "+r0.height);var h="";Object.keys(estado.lig).forEach(function(e){var a=$('[data-e="'+e+'"]',el),b=$('[data-d="'+estado.lig[e]+'"]',el);if(!a||!b)return;var ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect(),cl=estado.fechado?(certo(+e)?"ok":"mau"):"";h+='<line class="'+cl+'" x1="'+(ra.right-r0.left)+'" y1="'+(ra.top-r0.top+ra.height/2)+'" x2="'+(rb.left-r0.left)+'" y2="'+(rb.top-r0.top+rb.height/2)+'"/>'});fios.innerHTML=h};
    var pinta=function(){var fe={};estado.ordE.forEach(function(e,k){fe[e]=k});$$("[data-e]",el).forEach(function(b){var e=+b.dataset.e,l=estado.lig[e]!=null;b.classList.toggle("escolhida",estado.e===e);b.classList.toggle("ligado",l);$(".marca-par",b).innerHTML=l?'<svg viewBox="0 0 16 16">'+FORMAS[fe[e]%6]+'</svg>':""});$$("[data-d]",el).forEach(function(b){var d=+b.dataset.d,e=null;Object.keys(estado.lig).forEach(function(k){if(estado.lig[k]===d)e=+k});b.classList.toggle("ligado",e!=null);$(".marca-par",b).innerHTML=e!=null?'<svg viewBox="0 0 16 16">'+FORMAS[fe[e]%6]+'</svg>':""});desenha()};
    $$("[data-e]",el).forEach(function(b){b.onclick=function(){if(estado.fechado)return;var e=+b.dataset.e;if(estado.lig[e]!=null)delete estado.lig[e];estado.e=estado.e===e?null:e;pinta()}});
    $$("[data-d]",el).forEach(function(b){b.onclick=function(){if(estado.fechado||estado.e==null)return;var d=+b.dataset.d;for(var k in estado.lig)if(estado.lig[k]===d)delete estado.lig[k];estado.lig[estado.e]=d;estado.e=null;pinta();if(Object.keys(estado.lig).length===x.pares.length){var cert=0;x.pares.forEach(function(_,e2){if(certo(e2))cert++});$$("[data-e]",el).forEach(function(o){var e3=+o.dataset.e;o.classList.remove("escolhida");o.classList.add(certo(e3)?"bom":"mau")});estado.fechado=true;desenha();fecha(cert===x.pares.length,box,cert>0)}}});
    if(window.ResizeObserver&&box)new ResizeObserver(function(){requestAnimationFrame(desenha)}).observe(box)}}}
 function aprendeste(){if(!errados.length)return "";return '<div class="leste"><button type="button" data-aprendeste>O que rever ('+errados.length+')</button><ul class="aprendeste" hidden>'+errados.map(function(x){return '<li><b>'+it(x.p||x.frase||x.verso||"")+'</b>'+it(x.f||"")+'</li>'}).join("")+'</ul></div>'}
 // fim (ronda final): «Lição seguinte» é o botão principal; «Percurso» e «Nova tentativa» em texto ao lado
 function acaoSeguinte(){return cfg.seguinte ? {t:cfg.seguinteRotulo||"Lição seguinte",cls:"prim",vai:true,href:cfg.seguinte,attrs:{"data-licao-seguinte":""}} : null}
 function acoesFim(){if(!C)return;var rep={t:"Nova tentativa",cls:"sec",esq:true,attrs:{"data-repetir":""},onclick:function(){soErrados=false;emMais=false;reiniciar()}};
  if(!nFazer())rep=null; /* 15/10/2026: uma aula só de leitura não se «tenta» outra vez */
  if(cfg.seguinte)C.acoes([rep,cfg.percurso?{t:cfg.percursoRotulo||"Percurso",cls:"sec",href:cfg.percurso,attrs:{"data-ao-percurso":""}}:null,acaoSeguinte()]);
  else C.acoes([rep,cfg.percurso?{t:cfg.voltarRotulo||"Voltar ao percurso",cls:"prim",href:cfg.percurso,attrs:{"data-ao-percurso":""}}:(C.raiz.classList.contains("sobreposta")?{t:"Fechar",cls:"prim",onclick:function(){C.fechar()}}:null)])}
 var conquistou=false;
 function fim(){if(emMais){st.mais={feito:true,certas:certas,total:nFazer(),t:Date.now()};if(!PROJ)gravar(K,st)}else if(!soErrados){var ex=st.exposicoes&&typeof st.exposicoes==="object"&&!Array.isArray(st.exposicoes)?st.exposicoes:{};IT.forEach(function(x){var k=TODOS.indexOf(x);if(k>=0&&x.t!=="ler"){var v=ex[k];ex[k]=(typeof v==="number"&&isFinite(v)&&v>=0?v:0)+1}});st.exposicoes=ex;st.tentativas++;st.certas=certas;st.total=nFazer();var mAnt=st.melhor||0;if(certas>mAnt||(certas===mAnt&&nFazer()<(st.totalMelhor||1e9)))st.totalMelhor=nFazer();st.melhor=Math.max(st.melhor||0,certas);st.xp=Math.max(st.xp||0,xp);st.seq=Math.max(st.seq||0,melhorSeq);st.lida=true;st.t=Date.now();if(!PROJ)gravar(K,st)}
  jaFeita=true;var novoMelhor=!soErrados&&certas>0&&certas>=(st.melhor||0);conquistou=!soErrados&&!emMais&&nFazer()>0&&certas>=Math.ceil(nFazer()*0.8);
  /* 15/10/2026: uma página só de leitura (as aulas do Laboratório) acaba sem resultado nem pontos: «Lido até ao fim» */
  var soLer=!nFazer(),rotFim=emMais?"Para ir mais longe":cfg.aula&&!soErrados?"A aula acaba aqui":soLer?"Fim":"Resultado";
  el.innerHTML='<div class="jogo feita"><div class="cartao fim">'+(imagem&&!soErrados?'<img class="fim-img'+(imagemCor?" cor":"")+'" src="'+imagem+'" alt="">':'')+'<p class="rot">'+forma("leva")+'<span>'+rotFim+'</span></p>'+(PROJ&&!emMais?'<p class="grande lido">Fim da lição.</p>':soLer?'<p class="grande lido">Lido até ao fim.</p>':'<p class="grande">'+((novoMelhor||conquistou)&&cfg.louro?'<span class="louro'+(conquistou?" ganho":"")+'">'+cfg.louro+'</span>':'')+certas+' de '+nFazer()+'</p><p class="xp">'+xp+' pontos'+(melhorSeq>=3?', '+melhorSeq+' seguidas':'')+(st.melhor>certas&&!soErrados?'; o teu melhor continua a ser '+st.melhor:'')+'</p><p class="frase-fim">'+(certas===nFazer()?"Tudo certo.":errados.length?"Relê o que erraste antes de sair.":"")+'</p>')+aprendeste()+(cfg.emblema&&!soErrados&&conquistou?'<img class="emblema" src="'+cfg.emblema+'" alt="Selo">':'')+textoLido()+'<div class="acoes-fim">'+(snaps.length&&!soErrados?'<button type="button" data-rever>Rever desde o início</button>':'')+(errados.length?'<button type="button" data-errados>Só os que errei</button>':'')+'</div>'+(temMais&&!soErrados&&!emMais?maisLonge():'')+(cfg.depois&&!soErrados&&!emMais?'<div class="depois">'+cfg.depois+'</div>':'')+'</div></div>';
  naFim=true;fimHTML=el.innerHTML;ligarFim();acoesFim();if(C){C.folha.fechar();C.como(null);C.rolarTopo()}topo(conquistou);
  tocar("fim");if($(".emblema",el))setTimeout(function(){tocar("selo")},900);
  var g=$(".grande",el);if(g&&!soLer&&!(PROJ&&!emMais)&&window.requestAnimationFrame){var alvo=certas,tot=nFazer(),t0=null;var passo=function(ts){if(!t0)t0=ts;var p=Math.min(1,(ts-t0)/900);g.textContent=Math.round(alvo*p)+" de "+tot;if(p<1)requestAnimationFrame(passo)};requestAnimationFrame(passo)}
  focoCartao();if(cfg.evento&&!soErrados&&!emMais&&!PROJ)try{cfg.evento({t:"fim",i:IT.length-1,xp:xp,certas:certas,n:nFazer()})}catch(x){}if(cfg.fim&&!soErrados&&!emMais&&!PROJ)cfg.fim(st)}
 function nMais(){return TODOS.filter(function(x){return x.mais&&x.t!=="ler"}).length}
 function maisLonge(){var f=st.mais&&st.mais.feito;return '<div class="mais-longe"><p class="ml-t">Para ir mais longe</p><p>Opcional, para casa: '+nMais()+' cartões que aprofundam a lição'+(f?' (já feitos: '+st.mais.certas+' de '+st.mais.total+')':'')+'.</p><button type="button" data-mais>'+(f?'Fazer outra vez':'Começar')+'</button></div>'}
 // em casa, o excerto do texto (p.pr) volta antes das perguntas «mais» que dependem dele
 function deckMais(){var out=[],txt=null,usado=false;TODOS.forEach(function(x){if(x.t==="ler"&&!x.mais&&/class="pr[" ]/.test(x.html||"")){txt=x;usado=false;return}if(!x.mais)return;if(x.t!=="ler"&&txt&&!usado){out.push(txt);usado=true}out.push(x)});return out}
 function irMais(){emMais=true;soErrados=false;IT=deckMais();usarP2=false;reiniciar()}
 /* 12/10/2026: na repetição dos errados, cada pergunta vai precedida do último cartão «ler» que a antecedia no baralho (uma vez só) */
 function comLeitura(E){var lst=[],vistos={};E.forEach(function(x){var k=IT.indexOf(x);for(var j=k-1;j>=0;j--){if(IT[j].t==="ler"){if(!vistos[j]){vistos[j]=1;lst.push(IT[j])}break}}var copia=variante(x);origens.set(copia,origens.get(x)||x);lst.push(copia)});return lst}
 function ligarFim(){if(atualizarPercurso)atualizarPercurso();var E=errados.slice();
  var br=$("[data-rever]",el);if(br)br.onclick=function(){rever(0)};
  var ba=$("[data-aprendeste]",el);if(ba)ba.onclick=function(){var u=ba.nextElementSibling;u.hidden=!u.hidden};
  var bl=$("[data-leste]",el);if(bl)bl.onclick=function(){var d=bl.nextElementSibling;d.hidden=!d.hidden};
  var be=$("[data-errados]",el);if(be)be.onclick=function(){soErrados=true;emMais=false;IT=comLeitura(E);usarP2=false;reiniciar()};var bm=$("[data-mais]",el);if(bm)bm.onclick=irMais;if(window.EPICartaz)try{EPICartaz.montar(el)}catch(x){}
  if(cfg.aoDepois)try{cfg.aoDepois(el)}catch(x){}} /* 12/10/2026: aoDepois corre quando o «depois» já está no DOM (antes corria só ao montar) */
 function reiniciar(){ultimaFolha=null;slotFim=null;conquistou=false;if(C)C.folha.fechar();if(!soErrados&&!emMais)novoBaralho();i=0;certas=0;seq=0;melhorSeq=0;xp=0;hist=[];errados=[];acesas={};snaps=[];revendo=false;naFim=false;fimHTML="";mostrar()}
 if(cartaoConsulta){
  consultarCartao(cartaoConsulta);
  if(atualizarPercurso)atualizarPercurso();
  return {reiniciar:function(){location.assign(urlLicao.href)},casca:C};
 }
 if(st.lida&&cfg.mostrarAnterior!==false){el.innerHTML='<div class="jogo feita"><div class="cartao fim">'+(imagem?'<img class="fim-img'+(imagemCor?" cor":"")+'" src="'+imagem+'" alt="">':'')+'<p class="rot">'+forma("leva")+'<span>Já feita</span></p><p class="grande">'+(st.melhor||0)+' de '+(st.totalMelhor||Math.max(st.total||0,st.melhor||0)||nFazer())+'</p><p>Já respondeste a esta lição ('+st.tentativas+' vez'+(st.tentativas===1?"":"es")+'). O melhor fica guardado.</p>'+(cfg.depois?'<div class="depois">'+cfg.depois+'</div>':'')+'</div></div>';if(C){C.num(0,0);C.modo(null);C.barra([],-1,null,false);C.como(null);C.acoes([{t:"Nova tentativa",cls:"sec",esq:true,attrs:{"data-repetir":""},onclick:function(){emMais=false;reiniciar()}},temMais?{t:"Para ir mais longe",cls:"sec",attrs:{"data-mais":""},onclick:irMais}:null,cfg.percurso?{t:cfg.percursoRotulo||"Percurso",cls:"sec",href:cfg.percurso,attrs:{"data-ao-percurso":""}}:null,acaoSeguinte()])}if(cfg.aoDepois)try{cfg.aoDepois(el)}catch(x){}}
 else mostrar();
 if(atualizarPercurso)atualizarPercurso();
 if(PROJ)document.addEventListener("keydown",function(ev){var tg=ev.target&&ev.target.tagName;if(tg==="SELECT"||tg==="INPUT"||tg==="TEXTAREA"||ev.altKey||ev.ctrlKey||ev.metaKey)return;var R=C?C.raiz:document;
  if(ev.key==="ArrowRight"||ev.key==="PageDown"){var b=$("[data-c-folha] [data-seguinte]",R)||$("[data-c-acoes] [data-seguinte]",R)||$('[data-rv="seg"]',R);if(b&&!b.disabled){ev.preventDefault();b.click()}}
  else if(ev.key==="ArrowLeft"||ev.key==="PageUp"){var v=$("[data-volta]",R)||$('[data-rv="ant"]',R);if(v&&!v.disabled){ev.preventDefault();v.click()}}
  else if(ev.key==="r"||ev.key==="R"){var m=$("[data-mostrar]",R);if(m&&!m.disabled){ev.preventDefault();m.click()}}});
 return {reiniciar:reiniciar,casca:C}}
return {montar:montar,ler:ler,baralhar:baralhar,tocar:tocar,som:function(v){if(window.EPICasca)return EPICasca.som(v);if(v!==undefined){SOM=!!v;gravar("epi-som",SOM)}return SOM},reduz:reduz}})();

/* Liga o menu de cada lição à matéria da unidade e à sua pergunta de leitura. */
(function ligarMateriaDaUnidade() {
  function montarLigacao() {
    var unit = document.body && document.body.dataset && document.body.dataset.unitNumber;
    if (!unit) return;
    var menu = document.querySelector('[data-c-painel] nav');
    var lesson = location.pathname.match(/\/licao-(m[1-9]-f\d+)\/(?:index\.html)?$/);
    if (!menu || !lesson || menu.querySelector('[data-estudo-unidade]')) return;
    var link = document.createElement('a');
    link.dataset.estudoUnidade = unit;
    link.href = '../estudo/?licao=' + lesson[1] + '#u' + unit;
    link.textContent = 'Estudar a matéria desta lição';
    var trail = menu.querySelector('.c-migalhas');
    if (trail) trail.after(link);
    else menu.prepend(link);
    var oficinas = {
      'm4-f06': ['m5/herculano-a-abobada', 1, 'Afonso e o rei'],
      'm5-f08': ['m5/garrett-conversa-com-o-leitor', 1, 'A conversa do viajante'],
      'm5-f16': ['m5/eca-vozes-e-projetos', 1, 'Os Maias'],
      'm5-f12': ['m5/eca-vozes-e-projetos', 2, 'Os Maias'],
      'm5-f13': ['m5/eca-vozes-e-projetos', 3, 'Os Maias'],
      'm7-f08': ['m7/mensagem-mar-e-porvir', 1, 'Mensagem'],
      'm7-f09': ['m7/mensagem-mar-e-porvir', 2, 'Mensagem'],
      'm7-f10': ['m7/mensagem-mar-e-porvir', 1, 'Mensagem']
    };
    var oficina = oficinas[lesson[1]];
    if (oficina) {
      var pratica = document.createElement('a');
      pratica.href = '../../' + oficina[0] + '/?licao=' + lesson[1] + '#u' + oficina[1];
      pratica.textContent = 'Oficina de leitura · ' + oficina[2];
      link.after(pratica);
    }
  }
  if (typeof document === 'undefined') return;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', montarLigacao, {once:true});
  } else {
    montarLigacao();
  }
}());
