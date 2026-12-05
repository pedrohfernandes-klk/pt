// Geração editorial com Node e linkedom. Executar com a pasta dos XML da Edição Digital
// de Fernando Pessoa e com os HTML dos tomos II (31509) e III (37192) de Camões.
// node scripts/antologias.mjs PASTA_DOS_XML TOMO_II.htm TOMO_III.htm
import {DOMParser} from 'linkedom';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

function createAnthologies(parse, sources, meta, notes) {
  const files = {};
  const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const clean = s => s.replace(/\s+/g,' ').trim();
  const editionHome='https://www.pessoadigital.pt/';
  const rev='ad2b865a2cb6e172d478933260e30b63f98957d2';
  const nav = items => '<nav class="navega-livro" aria-label="Continuar a leitura">'+items.map(([t,h])=>'<a href="'+esc(h)+'">'+esc(t)+'</a>').join('')+'</nav>';
  const template = (title,caption,main,links,folder) => `<!doctype html><html lang="pt-PT" data-appearance-site="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Português</title><link rel="stylesheet" href="../../../assets/appearance.css"><link rel="stylesheet" href="../../../assets/sala-leitura.css?v=1"><link rel="stylesheet" href="../../../assets/antologia.css"><script defer src="../../../assets/appearance.js"></script>${folder==='camoes'?'<script defer src="../../../assets/indice-lirica.js"></script>':''}</head><body class="sala"><a class="salto" href="#texto">Ir para a leitura</a><header class="barra"><a class="marca" href="../../../">PT</a><a href="../">Ler as obras</a><a href="../../../${folder==='camoes'?'m3/estudo/#u1':'m7/estudo/'}">Caderno do módulo</a><span data-appearance-control></span></header><main><article class="pagina-livro"><p class="rubrica">${esc(caption)}</p><h1>${esc(title)}</h1>${links}<div class="texto-obra" id="texto">${main}</div>${links}</article></main></body></html>`;
  const detail = (q,b) => '<details class="nota-leitura"><summary>Uma pergunta para acompanhar a leitura</summary><h3>'+esc(q)+'</h3><p>'+esc(b)+'</p></details>';
  const a = (path,t) => '<a href="'+esc(path)+'">'+esc(t)+'</a>';
  const authors={Pessoa:'Fernando Pessoa',Caeiro:'Alberto Caeiro',Reis:'Ricardo Reis',Campos:'Álvaro de Campos'};
  const lessons={Pessoa:'m7-f02',Caeiro:'m7-f04',Reis:'m7-f05',Campos:'m7-f06'};
  const shelves={Pessoa:[],Caeiro:[],Reis:[],Campos:[]};
  const text = n=>clean(n?.textContent || '');
  const inline = n=>[...n.childNodes].map(c=>{
    if(c.nodeType===3)return esc(c.textContent.replace(/\s+/g,' '));
    if(c.nodeType!==1)return '';
    if(c.localName==='hi')return '<em>'+inline(c)+'</em>';
    if(c.localName==='lb')return '<br>';
    if(c.localName==='pb')return '';
    return inline(c);
  }).join('');
  const render = n=>{
    switch(n.localName){
      case 'lg': return '<div class="estrofe bloco-versos">'+[...n.children].map(render).join('')+'</div>';
      case 'l': return '<span class="linha-poema'+(n.getAttribute('rend')==='indent'?' recuado':'')+'">'+inline(n).trim()+'</span>';
      case 'metamark': case 'dateline': case 'trailer': case 'signed':
        return text(n)?'<p class="fonte">'+inline(n)+'</p>':'';
      case 'head':case 'pb':return '';
      default:return [...n.children].map(render).join('');
    }
  };
  for(const [name,[slug,title,question,guide]] of Object.entries(meta)){
    const doc=parse(sources[name],'text/xml'),body=doc.querySelector('text[type="reg"] body');
    if(!body || !doc.querySelector('licence')?.getAttribute('target')?.includes('creativecommons.org/licenses/by/4.0'))throw Error('Transcrição ou licença em falta: '+name);
    const key=name.split('_')[0],sub=[...body.querySelectorAll('div[type="poem"]')];
    const poems=sub.length?sub:[body];
    let markup='';
    const headings=poems.map((p,i)=>{
      const first=text(p.querySelector('l')),number=text([...p.children].find(x=>x.localName==='head'));
      if(!first)throw Error('Poema sem versos em '+name);
      return [i+1,number?number+' · '+first:first];
    });
    if(sub.length)markup='<details class="indice-poemas"><summary>Escolher um poema ou uma parte</summary><ul>'+headings.map(([id,h])=>'<li>'+a('#poema-'+id,h)+'</li>').join('')+'</ul></details>';
    poems.forEach((p,i)=>{markup+=sub.length?'<section id="poema-'+(i+1)+'"><h2>'+esc(headings[i][1])+'</h2>'+render(p)+'</section>':render(p);});
    if(poems.reduce((n,p)=>n+p.querySelectorAll('l').length,0)!==body.querySelectorAll('l').length)throw Error('Versos fora da divisão em poemas: '+name);
    const bibl=doc.querySelector('biblStruct monogr');
    const citation=[text(bibl?.querySelector('title')),text(bibl?.querySelector('biblScope[unit="issue"]')),text(bibl?.querySelector('imprint date')),text(bibl?.querySelector('biblScope[unit="page"]'))].map((s,i)=>s?(i===1?'n.º ':i===3?'pp. ':'')+s:'').filter(Boolean).join(', ');
    const roles=[...doc.querySelectorAll('titleStmt respStmt')].map(r=>[text(r.querySelector('resp')),[...r.querySelectorAll('name')].map(text).join(', ')]).filter(x=>x[1]).map(x=>esc(x.join(' · '))).join('<br>');
    const credits='<details><summary>Sobre esta edição</summary><p>'+esc(citation)+'</p><p>'+a(editionHome,'Edição Digital de Fernando Pessoa')+', IELT e CCeH. Usámos a versão com ortografia atualizada da edição digital e conservámos a ordenação dos versos e das estrofes. A seleção, o índice e as perguntas de leitura destinam-se às aulas de Português.</p><p>'+roles+'</p><p>'+a('https://github.com/cceh/pessoa-corpus/blob/'+rev+'/app/data/pub/'+name+'.xml','Transcrição e ficha bibliográfica')+' · '+a('https://creativecommons.org/licenses/by/4.0/','Creative Commons Atribuição 4.0')+'</p></details>';
    const links=nav([['Outros textos de '+authors[key],'./#'+key.toLowerCase()],['Caderno da unidade','../../../m7/estudo/#'+(key==='Pessoa'?'u1':'u2')]]);
    files['obras/ler/pessoa/'+slug+'.html']=template(title,authors[key],detail(question,guide)+markup+credits,links,'pessoa');
    shelves[key].push([slug,title]);
  }
  shelves.Pessoa.push(['ilha','Não sei se é sonho, se realidade'],['infancia','Quando as crianças brincam']);
  shelves.Reis.push(['lidia','Vem sentar-te comigo, Lídia, à beira do rio'],['destino','Segue o teu destino']);
  let shelf='<p>Escolhe uma voz e abre o poema ou a sequência que queres ler. Cada texto tem uma pergunta de leitura e a referência da publicação em que se baseia.</p>';
  for(const [key,items] of Object.entries(shelves))shelf+='<section class="colecao" id="'+key.toLowerCase()+'"><h2>'+authors[key]+'</h2><ul class="links-obra">'+items.map(([slug,t])=>'<li>'+a(slug+'.html',t)+'</li>').join('')+'</ul><p>'+a('../../../aula/?licao='+lessons[key],'Projetar uma lição sobre esta voz')+'</p></section>';
  files['obras/ler/pessoa/index.html']=template('Pessoa e os heterónimos','12.º ano · Antologia',shelf,nav(Object.entries(authors).map(([k,v])=>[v,'#'+k.toLowerCase()])),'pessoa');
  const target=(kind,n)=>kind+'-'+String(Math.floor((n-1)/12)+1).padStart(2,'0')+'.html#texto-'+n;
  const original=kind=>{const n=kind==='sonetos'?31509:37192;return 'https://www.gutenberg.org/files/'+n+'/'+n+'-h/'+n+'-h.htm';};
  const credit=kind=>'<details><summary>Sobre a edição de '+kind+'</summary><p>Texto da edição de 1843 das <i>Obras Completas de Luis de Camões</i>, tomo '+(kind==='sonetos'?'II':'III')+', transcrito pelo '+a(original(kind),'Project Gutenberg')+'. A grafia e a ordem são as dessa edição. Omitiram-se os números de página inseridos entre os versos. A atribuição de alguns textos da lírica camoniana varia entre edições. '+a('https://www.cervantesvirtual.com/obra/rhythmas--divididas-em-cinco-partes/','Consultar o fac-símile das Rhythmas de 1595')+'.</p></details>';
  const cleanNode=(el,kind)=>{
    for(const n of el.querySelectorAll('span.pn'))n.remove();
    for(const n of el.querySelectorAll('span.accent')){
      const s=n.textContent;if(/^~[aAeEuUoO]$/.test(s))n.textContent=(s[1]+'\u0303').normalize('NFC');
    }
    for(const n of [el,...el.querySelectorAll('*')]){
      if(n.localName==='a' && n.getAttribute('href')?.startsWith('#'))n.setAttribute('href',original(kind)+n.getAttribute('href'));
      for(const attr of [...n.attributes])if(!['href','title','colspan','rowspan'].includes(attr.name))n.removeAttribute(attr.name);
    }
    if(el.localName==='blockquote')el.className='versos-camoes';
    return el;
  };
  function firstVerse(block){
    if(block.querySelector('table'))return clean([...block.querySelectorAll('tr')[0].querySelectorAll('td')].map(text).join(' '));
    let out='';
    function read(n){
      if(n.nodeType===3){out+=n.textContent;return true;}
      if(n.localName==='br')return false;
      for(const c of n.childNodes)if(!read(c))return false;
      return true;
    }
    read(block);
    return clean(out);
  }
  let intro='<p>Procura um primeiro verso ou percorre as duas secções da edição de 1843. As redondilhas conservam juntos os motes e as suas voltas.</p>';
  const pairs=[['Mudança e desconcerto',[['sonetos',57],['redondilhas',53]]],['Amor e contradição',[['sonetos',81],['sonetos',10]]],['Ausência e memória',[['sonetos',19],['redondilhas',1]]],['O mote e as voltas',[['redondilhas',79],['redondilhas',60]]]];
  intro+='<details class="indice-poemas"><summary>Escolher dois poemas para ler em conjunto</summary>'+pairs.map(([label,ids])=>'<section><h3>'+label+'</h3><ul>'+ids.map(([kind,n])=>'<li>'+a(target(kind,n),notes[kind+':'+n][0])+'</li>').join('')+'</ul></section>').join('')+'</details>';
  const search='<div class="pesquisa-versos" data-pesquisa hidden><label for="procurar-verso">Procurar pelo primeiro verso</label><input id="procurar-verso" type="search" aria-controls="indice-versos" placeholder="Por exemplo, mudam-se os tempos"><p role="status" aria-live="polite"></p></div>';
  let all='';
  for(const [i,kind] of ['sonetos','redondilhas'].entries()){
    const doc=parse(sources[kind],'text/html'),body=[...doc.querySelectorAll('h1,h2')].find(x=>text(x)===kind.toUpperCase()+'.').nextElementSibling;
    const groups=[];
    if(!i){for(const h of body.children)if(h.localName==='h4')groups.push([text(h).replace(/\.$/,''),[h.nextElementSibling]]);}
    else {
      let nodes=[];for(const c of body.children){if(c.matches('p.separador')){if(nodes.length)groups.push([String(groups.length+1),nodes]);nodes=[];}else if(!c.matches('span.pn'))nodes.push(c);}
      if(nodes.length)groups.push([String(groups.length+1),nodes]);
    }
    if(groups.length!==(i?121:286))throw Error('Divisão inesperada em '+kind+': '+groups.length);
    let list='';
    for(let offset=0;offset<groups.length;offset+=12){
      const page=groups.slice(offset,offset+12);
      const title=kind[0].toUpperCase()+kind.slice(1)+' · '+page[0][0]+' a '+page[page.length-1][0];
      let pageLinks='',content='';
      for(const [j,[num,nodes]] of page.entries()){
        const n=offset+j+1,alias=notes[kind+':'+n],parts=nodes.map(el=>cleanNode(el,kind)),block=parts.find(el=>el.localName==='blockquote');
        if(!block)throw Error('Texto em falta '+kind+' '+n);
        const first=firstVerse(block);if(!first)throw Error('Primeiro verso em falta '+kind+' '+n);
        pageLinks+='<li data-verso="'+esc(alias?.[0]||'')+'"><span>'+esc(num)+'</span> '+a(target(kind,n),first)+'</li>';
        content+='<section class="poema-camoes" id="texto-'+n+'"><p class="rubrica">'+(i?'Entrada ':'Soneto ')+num+'</p><h2>'+esc(first)+'</h2>'+(alias?detail(alias[1],alias[2]):'')+parts.map(x=>x.outerHTML).join('')+'<p>'+a('./#'+kind,'Voltar ao índice de '+kind)+'</p></section>';
      }
      const filename=target(kind,offset+1).split('#')[0],ls=[];
      if(offset)ls.push(['Anterior',target(kind,offset-11).split('#')[0]]);
      ls.push(['Índice de '+kind,'./#'+kind]);if(offset+12<groups.length)ls.push(['Seguinte',target(kind,offset+13).split('#')[0]]);
      files['obras/ler/camoes/'+filename]=template(title,'Luís de Camões · Edição de 1843','<details class="indice-poemas"><summary>Nesta página</summary><ul>'+pageLinks+'</ul></details>'+content+credit(kind),nav(ls),'camoes');
      list+='<details class="grupo-indice grupo-versos"><summary>'+title+'</summary><ul>'+pageLinks+'</ul></details>';
    }
    all+='<section id="'+kind+'"><h2>'+kind[0].toUpperCase()+kind.slice(1)+'</h2>'+list+'</section>';
  }
  files['obras/ler/camoes/index.html']=template('Lírica de Camões','10.º ano · Luís de Camões',intro+search+'<div id="indice-versos">'+all+'</div>'+credit('sonetos')+credit('redondilhas'),'','camoes');
  return files;
}

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const [source,vol2,vol3]=process.argv.slice(2);
if(!source||!vol2||!vol3)throw Error('Indica a pasta dos XML e os caminhos dos dois tomos.');
const meta=JSON.parse(await readFile(resolve(root,'scripts/leituras_pessoa.json'),'utf8'));
const notes=JSON.parse(await readFile(resolve(root,'scripts/leituras_camoes.json'),'utf8'));
const sources=Object.fromEntries(await Promise.all(Object.keys(meta).map(async name=>[name,await readFile(resolve(source,name+'.xml'),'utf8')])));
async function historicalHtml(path){const b=await readFile(path);try{return new TextDecoder('utf-8',{fatal:true}).decode(b);}catch{return new TextDecoder('iso-8859-15').decode(b);}}
sources.sonetos=await historicalHtml(vol2);sources.redondilhas=await historicalHtml(vol3);
const files=createAnthologies((s,type)=>new DOMParser().parseFromString(s,type),sources,meta,notes);
for(const [path,html] of Object.entries(files)){const target=resolve(root,path);await mkdir(dirname(target),{recursive:true});await writeFile(target,html+'\n');}
