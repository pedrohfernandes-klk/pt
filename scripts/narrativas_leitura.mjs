// Gera os capítulos a partir dos dois XML ELTeC e das transcrições de Eça e Herculano.
// node scripts/narrativas_leitura.mjs viagens.xml ramires.xml cidade-8.txt 9654-8.txt
import {DOMParser} from 'linkedom';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const template=(title,caption,main)=>'<!doctype html><html lang="pt-PT" data-appearance-site="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+' · Português</title><link rel="stylesheet" href="../../../assets/appearance.css"><link rel="stylesheet" href="../../../assets/sala-leitura.css?v=1"><script defer src="../../../assets/appearance.js"></script></head><body class="sala"><a class="salto" href="#texto">Ir para a leitura</a><header class="barra"><a class="marca" href="../../../">PT</a><a href="../">Ler as obras</a><a href="../../../aula/">Aulas de Português</a><span data-appearance-control></span></header><main><article class="pagina-livro"><p class="rubrica">'+caption+'</p><h1>'+title+'</h1><div id="texto" class="texto-obra">'+main+'</div></article></main></body></html>';
function extendedReaders(parse,texts,meta,wrap) {
 const files={},counts={},esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'),tidy=s=>s.replace(/\s+/g,' ').trim();
 const roman=n=>{const values=[[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];let s='';for(const [v,c] of values)while(n>=v){n-=v;s+=c;}return s;};
 const nav=(entries,title='Continuar a leitura')=>`<nav class="navega-livro" aria-label="${esc(title)}">${entries.map(([t,h])=>`<a href="${esc(h)}">${esc(t)}</a>`).join('')}</nav>`;
 const parag=s=>'<p>'+s+'</p>';
 function plain(txt) {
   const rich=s=>esc(tidy(s)).replace(/_([^_]+)_/g,'<i>$1</i>').replace(/\^([A-Za-zºª]+)/g,'<sup>$1</sup>').replace(/(^|[\s([{])--/g,'$1—').replace(/--/g,' — ');
   return txt.trim().split(/\n[\t ]*\n+/).map(s=>parag(rich(s))).join('\n');
 }
 function semantic(node) {
   if(node.nodeType===3)return esc(node.data);
   if(node.nodeType!==1)return '';
   const tag=node.localName,inside=[...node.childNodes].map(semantic).join('');
   if(tag==='p')return parag(inside);
   if(tag==='quote')return '<blockquote>'+inside+'</blockquote>';
   if(tag==='l')return '<span class="linha-poema">'+inside+'</span>';
   if(tag==='ref') {
     const target=node.getAttribute('target')||'';
     if(target.startsWith('#'))return `<sup><a href="notas.html${esc(target)}" aria-label="Nota ${esc(target.split('-').pop())}">${esc(target.split('-').pop())}</a></sup>`;
     return inside;
   }
   return inside;
 }
 for(const [key,book] of Object.entries(meta)){
   const path='obras/ler/'+key+'/',local=book.unit.split('-'),unit='../../../'+local[0]+'/estudo/#'+local[1];
   const license=book.license?' · <a href="https://creativecommons.org/licenses/by/4.0/">Licença da codificação CC BY 4.0</a>':'';
   const source=`<details class="nota-leitura"><summary>Sobre esta edição</summary><p>${esc(book.credit)}</p><p><a href="${esc(book.source)}">Consultar a edição de origem</a>${license}</p></details>`;
   const page=(name,matter)=>wrap(name,esc(book.author)+' · Leitura literária',matter).replace('<script defer src="../../../assets/appearance.js">','<link rel="stylesheet" href="../../../assets/antologia.css"><script defer src="../../../assets/appearance.js">');
   let chapters=[],leading='',ending='',noteCount=0;
   if(key==='ramires'||key==='viagens'){
     const d=parse(texts[key],'text/xml'),body=d.querySelector('body');
     for(const el of body.children){if(el.localName!=='div'){leading+=semantic(el);continue;}chapters.push([...el.children].filter(e=>e.localName!=='head').map(semantic).join('\n'));}
     const notes=[...d.querySelectorAll('back note')];noteCount=notes.length;
     if(notes.length)files[path+'notas.html']=page('Notas da edição',notes.map((n,i)=>`<section id="${esc(n.getAttribute('xml:id'))}"><h2>Nota ${i+1}</h2>${semantic(n)}</section>`).join('')+nav([['Índice do livro','./']]));
   } else if(key==='cidade'){
     const src=texts.cidade.replace(/\r/g,''),start=src.indexOf('\nI\n'),end=src.indexOf('\nADVERTÊNCIA\n',start),stop=src.indexOf('\n*LIVRARIA CHARDRON',end);
     if(start<0||end<0||stop<0)throw Error('Limites da edição de Eça');
     const core=src.slice(start,end),marks=[...core.matchAll(/^([IVX]+)$/gm)];
     chapters=marks.map((m,i)=>plain(core.slice(m.index+m[0].length,marks[i+1]?.index??core.length)));
     ending=`<details><summary>Advertência dos editores, 1901</summary>${plain(src.slice(end+'\nADVERTÊNCIA\n'.length,stop))}</details>`;
   } else {
     const src=texts.abobada.replace(/\r/g,''),start=src.indexOf('\nA ABOBADA (1401)\n'),end=src.indexOf('\nFIM DO TOMO I.',start);
     if(start<0||end<0)throw Error('Limites da narrativa de Herculano');
     const core=src.slice(start,end),marks=[...core.matchAll(/^(O CÉGO\.|MESTRE OUGUET\.|O AUTO\.|UM REI CAVALLEIRO\.|O VOTO FATAL\.)$/gm)];
     chapters=marks.map((m,i)=>plain(core.slice(m.index+m[0].length,marks[i+1]?.index??core.length)));
   }
   const expected={ramires:12,viagens:49,cidade:16,abobada:5};
   if(chapters.length!==expected[key])throw Error(key+' '+chapters.length);
   const titles=chapters.map((_,i)=>key==='abobada'?['O cego','Mestre Ouguet','O auto','Um rei cavaleiro','O voto fatal'][i]:'Capítulo '+roman(i+1));
   const topics=Object.entries(book.topics).map(([num,[topic,question]])=>`<li><a href="cap-${num}.html">${esc(titles[num-1])} · ${esc(topic)}</a><p>${esc(question)}</p></li>`).join('');
   const reading=`<h2>Por onde começar</h2><ul class="links-obra">${topics}</ul>`;
   const contents=`<h2 id="capitulos">Índice da obra</h2><ol class="lista-aulas">${titles.map((t,i)=>`<li><a href="cap-${i+1}.html">${esc(t)}</a></li>`).join('')}</ol>`;
   files[path+'index.html']=page(book.title,parag(esc(book.intro))+nav([['Começar a ler','cap-1.html'],['Escolher capítulo','#capitulos'],['Caderno da unidade',unit]])+reading+contents+source);
   for(const [i,body] of chapters.entries()){
     let links=[];if(i>0)links.push(['← '+titles[i-1],'cap-'+i+'.html']);links.push(['Índice da obra','./#capitulos']);if(i+1<chapters.length)links.push([titles[i+1]+' →','cap-'+(i+2)+'.html']);
     const topic=book.topics[i+1];let before=topic?`<details class="nota-leitura"><summary>${esc(topic[0])} · leitura orientada</summary><p>${esc(topic[1])}</p></details>`:'';
     if(i===0&&leading)before+='<blockquote>'+leading+'</blockquote>';
     const anchored=key==='cidade'&&i===2?body.replace('<p>No 202, todas as manhãs','<p id="escovas">No 202, todas as manhãs'):body;
     let matter=nav(links)+before+`<section class="prosa-integral" aria-label="Texto literário">${anchored}</section>`+(i===chapters.length-1?ending:'')+nav(links)+source;
     files[path+'cap-'+(i+1)+'.html']=page(titles[i],matter).replace('<p class="rubrica">'+esc(book.author)+' · Leitura literária','<p class="rubrica">'+esc(book.author)+' · '+esc(book.title));
   }
   counts[key]={chapters:chapters.length,notes:noteCount,words:chapters.map(s=>s.replace(/<[^>]*>/g,' ')).join(' ').split(/\s+/).filter(Boolean).length};
 }
 return {files,counts};
}
const meta=JSON.parse(await readFile(resolve(root,'scripts/narrativas_leitura.json'),'utf8'));
const inputs=process.argv.slice(2);
if(inputs.length!==4)throw Error('São necessários dois XML e as duas transcrições em texto.');
const texts={};
for(const [i,name] of ['viagens','ramires','cidade','abobada'].entries()){
  const data=await readFile(inputs[i]);
  try{texts[name]=new TextDecoder('utf-8',{fatal:true}).decode(data);}catch{texts[name]=new TextDecoder('windows-1252').decode(data);}
}
const {files}=extendedReaders((s,t)=>new DOMParser().parseFromString(s,t),texts,meta,template);
for(const [path,html] of Object.entries(files)){const target=resolve(root,path);await mkdir(dirname(target),{recursive:true});await writeFile(target,html+'\n');}
