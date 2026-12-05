/* 29/10/2026: revisão adversarial do PR #125 antes de publicar. Papel preto sobre branco mesmo no tema escuro;
   relógio da projeção legível ao passar o rato; aquecimento sem notas de vocabulário (as notas davam respostas);
   cor do ano no catálogo filtrado; correção e releitura sem armazenamento; ligação de salto no tema escuro. */
const {chromium}=require('playwright');const assert=require('node:assert/strict');const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=path.join(root,p);if(!f.startsWith(root+path.sep)&&f!==root){r.writeHead(403);return r.end();}if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(0);
const host='http://localhost:'+srv.address().port;
const lum=c=>{const m=c.match(/[\d.]+/g).map(Number).slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*m[0]+.7152*m[1]+.0722*m[2]};const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
(async()=>{const b=await chromium.launch();
// 1. print colours from dark mode
for(const scheme of ['dark','light']){const p=await b.newPage({colorScheme:scheme});await p.goto(host+'/exame/#s11/ler');await p.locator('.passagem').first().waitFor();await p.locator('[data-action="print"]').click().catch(()=>{});await p.emulateMedia({media:'print',colorScheme:scheme});
 const c=await p.evaluate(()=>{const s=document.querySelector('#print-sheet');const el=s.querySelector('.pass-verso .vl,.pass-prosa .par')||s.querySelector('h1');const h=s.querySelector('h1,h2');return [getComputedStyle(el).color+' / h:'+getComputedStyle(h).color,getComputedStyle(document.body).backgroundColor,s.innerText.length]});console.log('print',scheme,c);assert.equal(c[0],'rgb(0, 0, 0) / h:rgb(0, 0, 0)');assert(c[2]>100);await p.close();}
// 2. Contraste do relógio da projeção em ambos os temas.
for(const url of ['/exame/?projetar=1#s11/ler','/exame/laboratorio/?projetar=1']){
 for(const scheme of ['light','dark']){
  const p=await b.newPage({colorScheme:scheme,viewport:{width:1366,height:900}});
  await p.goto(host+url);await p.locator('.pt-tempo-atalho').click();
  const btn=p.locator('.pt-tempo-principal');await btn.hover();
  const c=await btn.evaluate(e=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor]);
  assert(ratio(c[0],c[1])>=4.5);await p.close();
 }
}
// 3. warm-up without notes, Ler with notes
{const p=await b.newPage();await p.goto(host+'/exame/#s12/aquecer');await p.locator('details summary').first().click();const n0=await p.locator('.phase-content .notas').count();const raw=await p.locator('.phase-content details').innerText();assert.equal(n0,0);assert(!/[{}|]/.test(raw),'chavetas em bruto');assert(/deveras/.test(raw));assert(/notas de vocabulário aparecem na fase Ler/.test(raw));await p.goto(host+'/exame/#s12/ler');await p.locator('.notas').first().waitFor();console.log('aquecer sem notas; ler com',await p.locator('.notas li').count(),'notas');await p.close();}
// 4. catalogue colours by year with filter
{const p=await b.newPage();await p.goto(host+'/exame/');await p.locator('.session-card').first().waitFor();const all=await p.$$eval('.catalogue-group',gs=>gs.map(g=>[g.querySelector('h2').textContent,getComputedStyle(g).getPropertyValue('--grupo').trim()]));const sel=p.locator('select').first();const opts=await sel.locator('option').allTextContents();const o11=opts.find(o=>o.includes('11'));await sel.selectOption({label:o11});await p.waitForTimeout(200);const f=await p.$$eval('.catalogue-group',gs=>gs.map(g=>[g.querySelector('h2').textContent,getComputedStyle(g).getPropertyValue('--grupo').trim()]));console.log('catálogo',all,f);assert.equal(f.length,1);assert.equal(f[0][1],all.find(x=>x[0]===f[0][0])[1]);await p.close();}
// 01/11/2026: a nova navegação é testada em browser_exame_cache.py; mantém-se o teste de redesenho na correção.
// 5. A correção e a leitura continuam disponíveis quando o armazenamento está bloqueado.
{
 const ctx=await b.newContext();
 await ctx.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}}));
 const p=await ctx.newPage(), errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(host+'/exame/#s12/corrigir');
 await p.locator('[data-action="reveal"]').click();
 assert(await p.locator('#correction').isVisible());
 assert.equal(await p.locator('#relogio-fase .relogio,.pt-tempo-atalho').count(),0);
 await p.locator('.phase-nav a[data-fase="ler"]').click();
 await p.locator('.passagem').first().waitFor();
 assert.equal(await p.locator('#relogio-fase .relogio,.pt-tempo-atalho').count(),0);
 await p.locator('.phase-nav a[data-fase="corrigir"]').click();
 await p.locator('[data-action="reveal"]').waitFor();assert.deepEqual(errors,[]);
 await ctx.close();
}
// 6. skip link dark in sessions and lab
for(const url of ['/exame/','/exame/laboratorio/']){const p=await b.newPage({colorScheme:'dark'});await p.goto(host+url);await p.keyboard.press('Tab');const c=await p.evaluate(()=>{const s=document.querySelector('.skip');const cs=getComputedStyle(s);return [document.activeElement===s,cs.color,cs.backgroundColor]});console.log('skip',url,c,ratio(c[1],c[2]).toFixed(2));assert(c[0]&&ratio(c[1],c[2])>=4.5);await p.close();}
await b.close();srv.close();console.log('PASS paper black on white from dark mode, clock button hover contrast, warm-up without glosses, catalogue colour by year, reading and correction without storage or student clock, skip link in dark mode');})().catch(e=>{console.error(e);process.exit(1)});
