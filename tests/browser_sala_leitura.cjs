const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const origin = 'http://portugues.test/pt/';

(async () => {
  const b = await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
  try {
    const catalog = JSON.parse(await fs.readFile(path.join(root,'aula/catalogo.json'),'utf8'));
    const sessions = JSON.parse(await fs.readFile(path.join(root,'assets/exame/sessoes.json'),'utf8')).sessions;
    const cases = catalog.map(x=>['aula/?'+(x.unit?'licao':'prova')+'='+encodeURIComponent(x.id),x.id])
      .concat(sessions.map(s=>['exame/aula/?sessao='+s.id,s.id]));
    const archive=JSON.parse(await fs.readFile(path.join(root,'exame/aula/arquivo.json'),'utf8'));
    const teacher=JSON.parse(await fs.readFile(path.join(root,'aula/notas-docentes.json'),'utf8'));
    cases.push(...Object.keys(archive.aulas).map(id=>['exame/aula/?arquivo='+id,id]));
    assert.equal(cases.length,176);
    assert.equal(Object.keys(teacher).length,125);
    const context=await b.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});
    await context.route('**/*',async r=>{
      if(!r.request().url().startsWith(origin))return r.abort();
      let p=new URL(r.request().url()).pathname.slice(4);
      if(p.endsWith('/'))p+='index.html';
      try{await r.fulfill({path:path.join(root,p)});}catch{await r.abort();}
    });
    let cursor=0;
    async function worker(){
      const page=await context.newPage();
      while(cursor<cases.length){
        const [route,id]=cases[cursor++];
        await page.goto(origin+route,{waitUntil:'domcontentloaded'});
        await page.locator('#aula h1').waitFor({timeout:15000}).catch(()=>{throw Error('Aula em falta: '+id);});
        assert.equal(await page.locator('.momento:visible').count(),1,id);
        assert.ok(await page.locator('.momento').count()>=2,id);
        await page.getByRole('button',{name:'Seguinte',exact:true}).click();
        await page.waitForURL(/#passo-2$/);
        const learner=await page.getByRole('link',{name:'Ligação para este momento'}).getAttribute('href');
        assert.ok(learner.includes('leitura=1')&&learner.endsWith('#passo-2'),id);
        if(teacher[id]){
          await page.getByRole('link',{name:'Ir à passagem comentada'}).click();
          const focus=page.locator('.momento:visible');
          await focus.getByRole('heading',{name:teacher[id][1],exact:true}).waitFor();
          await focus.getByText('Ver uma resposta escrita',{exact:true}).click();
          assert.equal(await focus.locator('details[open] p').first().innerText(),teacher[id][3]);
        }
        if(route.includes('prova=')||route.includes('sessao=')||route.includes('arquivo=')){
          const compare=page.getByRole('link',{name:'Comparar duas respostas'});
          await compare.click();
          const last=page.locator('.momento:visible');
          await last.getByRole('heading',{name:'Segunda versão',exact:true}).waitFor();
          await last.getByText('Abrir o comentário',{exact:true}).click();
          assert.ok(await last.locator('details[open] p').innerText(),id);
        }
        if(archive.aulas[id]){
          const item=archive.aulas[id];
          await page.locator('.comandos select').selectOption('0');
          const table=page.locator('.momento:visible table.quadro-exame');
          assert.equal(await table.locator('tr').count(),item.quadro.length,id);
          assert.equal(await table.locator('tbody tr:first-child th').innerText(),item.quadro[1][0],id);
          const source=page.locator('.momento:visible').getByRole('link',{name:'Abrir o enunciado',exact:false});
          assert.ok((await source.getAttribute('href')).endsWith('#page='+item.page));
          await page.locator('.comandos select').selectOption('2');
          await page.getByText('Abrir a orientação de correção',{exact:true}).click();
          assert.equal(await page.locator('.momento:visible details[open] p').innerText(),item.check);
          if(item.composicao){
            await page.locator('.comandos select').selectOption('3');
            assert.equal(await page.locator('.momento:visible .materia p').count(),item.composicao.length);
          }
        }
        const pdf=await page.getByRole('link',{name:'Síntese para anotar (PDF)'}).getAttribute('href');
        const bytes=await fs.readFile(path.join(root,new URL(pdf).pathname.slice(4)));
        assert.equal(bytes.subarray(0,4).toString(),'%PDF',id);
      }
      await page.close();
    }
    await Promise.all(Array.from({length:4},worker));
    const page=await context.newPage();
    await page.goto(origin+'exame/aula/?sessao=s06#passo-1');
    const left=page.locator('.momento:visible .materia'),right=page.locator('.momento:visible .comentada');
    await left.waitFor();
    assert.ok((await left.boundingBox()).x+(await left.boundingBox()).width<=(await right.boundingBox()).x);
    if(process.env.AULA_CAPTURE)await page.screenshot({path:path.join(process.env.AULA_CAPTURE,'exame-projetado.png')});
    await page.getByRole('link',{name:'Ligação para este momento'}).click();
    await page.locator('.continuo .momento').nth(1).waitFor();
    assert.ok(await page.locator('.momento:visible').count()>1);
    await page.setViewportSize({width:320,height:780});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Transbordo em telemóvel');
    await page.goto(origin+'aula/?licao=m4-f01#passo-2');
    await page.locator('#aula h1').waitFor();
    if(process.env.AULA_CAPTURE)await page.screenshot({path:path.join(process.env.AULA_CAPTURE,'licao-telemovel.png')});
    await page.goto(origin+'m4/licao-m4-f01/');
    const entry=page.getByRole('link',{name:'Aula comentada',exact:true}).first();
    await entry.waitFor();
    assert.ok((await entry.getAttribute('href')).endsWith('aula/?licao=m4-f01'));
    await entry.click();await page.locator('#aula h1').waitFor();
    await page.getByRole('link',{name:'Leituras desta unidade'}).click();
    const dialog=page.getByRole('dialog',{name:'Leitura da unidade'});
    await dialog.waitFor();
    await dialog.frameLocator('iframe').getByRole('heading',{name:'Capítulo I',exact:true}).waitFor();
    await dialog.getByRole('button',{name:'Voltar à aula'}).click();
    assert.equal(await dialog.count(),0);
    await page.goto(origin+'m1/estudo/#u1-texto-da-aula');
    await page.getByRole('link',{name:'Ler as obras desta unidade'}).first().click();
    await page.getByRole('dialog').waitFor();
    await page.keyboard.press('Escape');
    await page.goto(origin+'exame/aula/?sessao=s06#passo-1');
    await page.locator('[data-partilhar-momento]').waitFor();
    await page.locator('.pt-qr-mini svg').waitFor();
    await page.locator('.pt-qr-mini').click();
    const qr=page.locator('.pt-qr-dialog[open]');
    await qr.locator('.pt-qr-grande svg').waitFor();
    const partilha=new URL(await qr.locator('a').getAttribute('href'));
    assert.equal(partilha.searchParams.get('sessao'),'s06');
    assert.equal(partilha.hash,'#passo-1');
    await qr.getByRole('button',{name:'Fechar',exact:true}).click();
    const focos=[
      ['m1','u1',['«nós» e «todas três»','«quem» e «se»','«verrá bailar»'],['todas três','quem','verrá bailar']],
      ['m4','u1',['O sal não salga','A terra não se deixa salgar','Ou … ou …'],['o sal não salga','a terra se não deixa salgar','Ou']],
      ['m7','u2',['Caeiro · reconhecer','Reis · aprender','Campos · dividir-se'],['as mesmas flores','aprendamos','coisa real por dentro']]
    ];
    for(const [mod,unit,labels,words] of focos){
      for(const path of [mod+'/estudo/#'+unit+'-texto-da-aula',mod+'/estudo/aula/#'+unit+'-texto']){
        await page.goto(origin+path);
        if(path.includes('/estudo/aula/')){
          const apoio=page.locator('#'+unit+'-texto > details.apoio-texto');
          assert.equal(await apoio.evaluate(no=>no.open),false,path);
          await apoio.locator(':scope > summary').press('Enter');
          assert.equal(await apoio.evaluate(no=>no.open),true,path);
        }
        const area=page.locator('.par-texto-quadro').filter({has:page.getByRole('button',{name:labels[0],exact:true})});
        const original=await area.locator('blockquote').allTextContents();
        for(const [i,label] of labels.entries()){
          const button=area.getByRole('button',{name:label,exact:true});
          await button.focus();
          await page.keyboard.press('Enter');
          assert.equal(await button.getAttribute('aria-pressed'),'true',path);
          const marked=await area.locator('mark').allTextContents();
          assert.ok(marked.includes(words[i]),path+' '+label+' '+marked);
          assert.equal(await area.locator('[aria-pressed=true]').count(),1);
          await page.keyboard.press('Enter');
          assert.equal(await area.locator('mark').count(),0);
          assert.deepEqual(await area.locator('blockquote').allTextContents(),original);
        }
      }
    }
    await page.goto(origin+'obras/ler/documentos/coracao.html#retrato');
    const documento=page.locator('#retrato');
    assert.ok(await documento.evaluate(node=>node.open));
    assert.ok((await documento.locator('iframe').getAttribute('src')).endsWith('#page=20'));
    assert.equal(await documento.locator('a').getAttribute('href'),await documento.locator('iframe').getAttribute('src'));
    const training=JSON.parse(await fs.readFile(path.join(root,'exame/aula/quadros-treinos.json'),'utf8'));
    for(const [id,quadro] of Object.entries(training)){
      await page.goto(origin+'exame/treinos/'+quadro.treino+'/');
      await page.getByRole('link',{name:'Projetar o quadro',exact:false}).click();
      const moment=page.locator('.momento:visible');
      await moment.getByRole('heading',{name:quadro.titulo,exact:true}).waitFor();
      assert.equal(await moment.locator('tbody tr').count(),3,id);
      const handout=await moment.getByRole('link',{name:'Descarregar este quadro para anotar (PDF)'}).getAttribute('href');
      assert.equal((await fs.readFile(path.join(root,new URL(handout).pathname.slice(4)))).subarray(0,4).toString(),'%PDF');
      await moment.getByText('Ler uma resposta possível',{exact:true}).click();
      assert.equal(await moment.locator('details[open] p').innerText(),quadro.modelo);
    }
    await page.goto(origin+'obras/ler/documentos/piranesi.html');
    assert.ok(await page.locator('.estampa-grande img').evaluate(img=>img.complete && img.naturalWidth>600));
    await page.emulateMedia({media:'print'});
    assert.equal(await page.getByRole('button',{name:'Imprimir a gravura em A4'}).isVisible(),false);
    await page.emulateMedia({media:'screen'});
    const library=JSON.parse(await fs.readFile(path.join(root,'obras/ler/unidades.json'),'utf8'));
    for(const entry of new Set(Object.values(library).flatMap(unit=>unit.leituras.map(row=>row[1].split('#')[0])))){
      const file=entry.endsWith('/')?entry+'index.html':entry;
      const source=await fs.readFile(path.join(root,file),'utf8');
      assert.doesNotMatch(source,/<meta[^>]*http-equiv=["']refresh/i,'Ligação da biblioteca redirecionada: '+entry);
    }
    await page.goto(origin+'obras/ler/garrett/garrett-frei-luis-sousa.html#sec-30');
    assert.equal(await page.locator('.dramatico h2').count(),43);
    assert.ok((await page.locator('#sec-30 + p').innerText()).includes('ROMEIRO'));
    await page.goto(origin+'obras/ler/medieval/codax-ondas-vigo.html');
    assert.equal(await page.locator('.estrofe').count(),4);
    await page.goto(origin+'obras/ler/mensagem/parte-3.html');
    assert.ok(await page.locator('[id^="poema-"]').count()>5);
    console.log(cases.length+' aulas verificadas; navegação, sínteses, ligação de regresso e composição responsiva.');
  }finally{await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
