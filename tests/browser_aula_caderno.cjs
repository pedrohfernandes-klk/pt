const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const origin = 'http://portugues.test/pt/';

(async () => {
  const b = await chromium.launch({executablePath: process.env.CHROME_PATH, headless: true});
  try {
    for (const [width, height, theme] of [[1280,720,'light'],[320,780,'dark']]) {
      const page = await b.newPage({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce'});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.route('**/*', async route => {
        if (!route.request().url().startsWith(origin)) return route.abort();
        const local = new URL(route.request().url()).pathname.slice(4);
        const file = path.join(root, local.endsWith('/') ? local + 'index.html' : local);
        try { await fs.access(file); } catch { return route.abort(); }
        await route.fulfill({path:file});
      });
      for (let m=1; m<=9; m++) {
        const notebook = origin + 'm' + m + '/estudo/';
        await page.goto(notebook);
        const cards = page.locator('[id$="-quadro-aula"].quadro-da-aula');
        assert.equal(await page.locator('[id$="-oficina-de-leitura"]').count(),await cards.count());
        const units = await cards.count();
        assert.equal(units, [4,7].includes(m) ? 3 : 2);
        const percursos = page.locator('.percurso-leitura');
        assert.equal(await percursos.count(),units);
        for (let n=1;n<=units;n++) {
          const uid='u'+n;
          await page.goto(notebook+'#'+uid+'-ler');
          const percurso=page.locator('#'+uid);
          assert.equal(await percurso.locator('.etapas-nav strong').count(),3);
          const etapa=page.locator('#'+uid+'-ler');
          assert(await etapa.locator(':scope > .passagem:first-child').isVisible());
          const confronto=etapa.locator('.percurso-confronto');
          assert(!(await confronto.locator('p').isVisible()));
          await confronto.locator('summary').click();
          assert(await confronto.locator('p').isVisible());
          await etapa.locator('.avancar-etapa a').first().click();
          const exemplo=page.locator('#'+uid+'-exemplo');
          await exemplo.locator(':scope > .pt-transferencia + .exemplo-lido').waitFor({state:'visible'});
          await page.locator('#'+uid+'-exemplo .avancar-etapa a').first().click();
          const pratica=page.locator('#'+uid+'-praticar');
          await pratica.locator('.caderno-pratica-acoes + .treino-autonomo').waitFor({state:'visible'});
          const final=pratica.locator('.avancar-etapa a').first();
          const destino=n<units?'#u'+(n+1)+'-excerto':'#exame';
          assert.equal(await final.getAttribute('href'),destino);
          await final.click();
          await page.waitForURL(notebook+destino);
          if(n<units) {
            const textoSeguinte=page.locator(destino);
            await textoSeguinte.locator('.caderno-titulo-leitura').waitFor({state:'visible'});
            await textoSeguinte.locator('.pt-intro-excerto blockquote').waitFor({state:'visible'});
          }
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
        }
        await page.goto(notebook);
        if (process.env.AULA_CAPTURE && [1,4,7].includes(m)) {
          await page.screenshot({path:path.join(process.env.AULA_CAPTURE,'caderno-'+m+'-'+width+'.png')});
        }
        const projecoes=page.locator('.caderno-projecoes');
        await projecoes.locator('summary').click();
        assert.equal(await projecoes.getByRole('link').count(),units);
        await projecoes.getByRole('link').last().click();
        await page.waitForURL(notebook+'aula/#u'+units+'-texto');
        await page.waitForSelector('html.aula-ativa');
        for (let n=1; n<=units; n++) {
          const uid='u'+n;
          await page.locator('#unidade-aula').selectOption(uid);
          for (const phase of ['texto','esquema','quadro','video','leitura']) {
            await page.locator('[data-fase="'+phase+'"]').click();
            const panel = page.locator('#'+uid+'-'+phase);
            await panel.waitFor({state:'visible'});
            assert.equal(await page.locator('.vista-aula:visible').count(),1);
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
            if (phase==='texto') {
              const localizar=panel.locator('.pt-situar');
              const perguntas=localizar.locator('.pt-situar-perguntas > details');
              assert.equal(await perguntas.count(),3);
              assert.equal(await localizar.locator('.pt-situar-perguntas details[open]').count(),0);
              const prova=await localizar.locator('q').innerText();
              assert((await panel.locator('.excerto-abertura blockquote').innerText()).includes(prova));
              await perguntas.first().locator('summary').click();
              assert(await perguntas.first().locator('p').isVisible());
              assert.equal(await localizar.locator('.pt-situar-perguntas details[open]').count(),1);
              assert.equal(await page.locator('#sair-aula').getAttribute('href'),'../#m'+m+'-'+uid+'-situacao');
              if (m===4 && n===2) {
                await panel.getByRole('link',{name:'Representar a chegada do Romeiro'}).click();
                const cena=page.locator('#u2-romeiro');
                await cena.waitFor();
                assert.equal(await page.locator('.vista-aula:visible').count(),1);
                assert.equal(await page.locator('#sair-aula').getAttribute('href'),'../#romeiro-cena-estudo');
                assert(!/ninguém/i.test(await cena.innerText()));
                const avancarFala = cena.getByRole('button',{name:'Fala seguinte',exact:true});
                for (let passo=1; passo<5; passo++) await avancarFala.click();
                assert.equal(await cena.locator('.rc-total').innerText(),'5 de 66');
                assert(await cena.locator('.rc-anterior-projetada blockquote').isVisible());
                if (width >= 768) {
                  for (const selector of ['.rc-anterior-projetada blockquote','.rc-passo:visible blockquote']) {
                    const trecho = await cena.locator(selector).boundingBox();
                    assert(trecho.y >= 0 && trecho.y + trecho.height <= height);
                  }
                }
                await page.locator('#sair-aula').click();
                const pessoal = page.locator('#romeiro-cena-estudo');
                await pessoal.locator('.rc-total').waitFor();
                assert.equal(await pessoal.locator('.rc-total').innerText(),'5 de 66');
                await pessoal.getByRole('button',{name:'Fala seguinte',exact:true}).click();
                await pessoal.getByRole('link',{name:'Projetar a cena'}).click();
                await cena.locator('.rc-total').waitFor();
                assert.equal(await cena.locator('.rc-total').innerText(),'6 de 66');
                assert.equal(await page.locator('#seguinte-aula').innerText(),'Fase seguinte →');
                await page.locator('#anterior-aula').click();
                await panel.waitFor();
                assert.equal(new URL(page.url()).searchParams.has('romeiro'),false);
                assert.equal(await page.locator('#posicao-aula').innerText(),'1 de 6');
              }
            }
            if (phase==='esquema') {
              assert.equal(await panel.locator('.esquema-aula>li').count(),3);
              const elements=panel.locator('.ml-nos > li');
              const visible=panel.locator('.ml-nos > li:visible');
              assert.equal(await visible.count(),1);
              await panel.getByRole('button',{name:'Revelar seguinte'}).click();
              assert.equal(await visible.count(),2);
              if (await visible.count()<await elements.count())
                await panel.getByRole('button',{name:'Ver completo'}).click();
              assert(await panel.locator('.ml-verificar').isVisible());
              await panel.getByRole('button',{name:'Recomeçar por etapas'}).click();
              assert.equal(await visible.count(),1);
              if(process.env.AULA_CAPTURE && m===1 && n===1) await page.screenshot({path:path.join(process.env.AULA_CAPTURE,'aula-'+width+'.png')});
            }
            if (phase==='quadro') assert(await panel.locator('tbody tr').count()>0);
            if (phase==='video') {
              assert.equal(await page.locator('#sair-aula').getAttribute('href'),'../#'+uid+'-videos');
              const ficha=panel.locator('.ficha-video').first();
              const summary=ficha.locator(':scope > summary');
              if (await summary.count()) await summary.click();
              assert(await ficha.locator('.fonte-video a').isVisible());
              assert.equal(await panel.locator('video,iframe').count(),0);
              await ficha.locator('[data-rtp-load],[data-yt-abrir]').click();
              await ficha.locator('video,iframe').waitFor();
              await page.locator('[data-fase="leitura"]').click();
              await ficha.locator('video,iframe').waitFor({state:'detached'});
            }
            if (phase==='leitura') {
              const write=panel.getByRole('link',{name:'Experimentar a escrita'});
              assert.equal(await write.evaluate(el=>el.href),notebook+'#'+uid+'-escrita');
              const comment = panel.locator('.comentario-aula');
              assert.equal(await comment.evaluate(el => getComputedStyle(el).textAlign), 'justify');
              assert.equal(await comment.locator('strong').count(), 1);
              const note = panel.locator('.nota-aula').first();
              await note.locator('summary').first().click();
              const link = note.locator('a.ligacao-leitura');
              assert(await link.isVisible());
              assert.equal(await note.locator('p').first().evaluate(el => getComputedStyle(el).textAlign), 'justify');
              if (m === 1 && n === 1) {
                assert.equal(await comment.locator('em').allTextContents().then(words => words.join(', ')), 'bailai, bailemos');
                assert.equal(await link.textContent(), 'paralelismo');
                const aula=page.url();
                await link.click();
                const definicao=page.getByRole('dialog',{name:'paralelismo',exact:true});
                await definicao.waitFor();
                assert(await definicao.locator('article p').first().isVisible());
                assert.equal(await definicao.getByRole('link',{name:'Abrir no glossário'}).getAttribute('href'),origin+'glossario/#paralelismo');
                await definicao.getByRole('button',{name:'Fechar',exact:true}).click();
                await definicao.waitFor({state:'detached'});
                assert.equal(page.url(),aula);
              }
              const activity=panel.locator('.atividade-aula');
              assert.equal(await activity.getAttribute('open'),null);
              await activity.locator(':scope > summary').click();
              await activity.locator('details > summary').last().click();
              assert(await activity.locator('details p').isVisible());
            }
          }
        }
        await page.locator('#anterior-aula').click();
        await page.waitForURL('**/#u'+units+'-quadro');
        await page.locator('#u'+units+'-quadro').waitFor({state:'visible'});
        await page.keyboard.press('ArrowLeft');
        await page.waitForURL('**/#u'+units+'-esquema');
        await page.reload();
        await page.waitForSelector('#u'+units+'-esquema:visible');
        await page.locator('#sair-aula').click();
        await page.waitForURL(notebook+'#mapa-m'+m+'-u'+units+'-estudo');
        assert(await page.locator('#mapa-m'+m+'-u'+units+'-estudo').isVisible());
      }
      if (width === 1280) {
        const projected = origin + 'projetar/?pagina=' + encodeURIComponent('/pt/m4/estudo/#u2');
        await page.goto(projected);
        const slides = page.locator('#projection-slides');
        await page.getByRole('link',{name:'Projetar aula',exact:true}).waitFor();
        await slides.click();
        const frame = page.frameLocator('#lesson-frame');
        await frame.locator('#u2-texto:visible').waitFor();
        await frame.locator('[data-fase="esquema"]').click();
        await page.waitForFunction(() => document.getElementById('student-link').hash === '#mapa-m4-u2-estudo');
        assert.equal(await page.locator('#student-link').getAttribute('href'),
          'https://pedrohfernandes-klk.github.io/pt/m4/estudo/#mapa-m4-u2-estudo');
        await slides.click();
        await frame.locator('#mapa-m4-u2-estudo:visible').waitFor();
        await page.goto(origin+'m4/estudo/aula/#u1-leitura');
        const reading = page.locator('#u1-leitura .nota-aula').first();
        await reading.locator('summary').click();
        assert(await reading.locator('p').isVisible());
        const themeButton=page.getByRole('button',{name:'Modo noturno'});
        const before=await themeButton.getAttribute('aria-pressed');
        await themeButton.click();
        assert.notEqual(await themeButton.getAttribute('aria-pressed'), before);
        const full=page.locator('#ampliar-aula');
        if(await full.isVisible()) {
          await full.click();
          await page.waitForFunction(()=>!!document.fullscreenElement);
          await full.click();
          await page.waitForFunction(()=>!document.fullscreenElement);
        }
      }
      assert.deepEqual(errors,[]);
      console.log(width+' px · 9 módulos · 20 unidades · 100 vistas');
      await page.close();
    }
  } finally { await b.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
