import {chromium, webkit} from 'playwright-core';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';

const base = 'http://127.0.0.1:5371/tp-ludo/';
const results = [];
for (const [type, dpr] of [[chromium, 3], [webkit, 2]]) {
  const browser = await type.launch();
  try {
    const page = await browser.newPage({
      viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true,
      deviceScaleFactor: dpr, reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(8000);
    const report = {engine:type.name(), version:browser.version(), dpr, errors:[], steps:[]};
    results.push(report);
    page.on('pageerror', e=>report.errors.push(e.message));
    page.on('console', m=>{if(m.type()==='error') report.errors.push(m.text().slice(0,120))});
    const button = name=>page.getByRole('button',{name,exact:true});
    const input = page.locator('#player-name-input');
    const resize = async (width,height)=>{
      await page.setViewportSize({width,height});
      await page.waitForFunction(w=>matchMedia('(width: '+w+'px)').matches,width);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
    };
    const menu = button('Menu');
    const dialog = page.getByRole('dialog');
    await page.goto(base);
    await input.fill('Teste toque');
    for(let i=0;i<=40;i++) await resize(280+i*20, 345+i*10);
    await resize(390,346);
    assert.equal(await input.inputValue(),'Teste toque');
    report.steps.push('nome preservado em 41 tamanhos e janela baixa');
    await menu.tap();
    await page.locator('header button[aria-expanded=true]').waitFor();
    await resize(1024,768);
    await page.locator('header button[aria-expanded=false]').waitFor({state:'attached'});
    await resize(320,240);
    assert.equal(await menu.getAttribute('aria-expanded'),'false');
    await menu.tap();
    await page.getByRole('link',{name:'Configurações'}).tap();
    await button('Lavanda').tap();
    await page.getByLabel('Movimento reduzido').check();
    await page.reload();
    await page.waitForFunction(()=>document.documentElement.classList.contains('theme-lavender'));
    assert(await page.getByLabel('Movimento reduzido').isChecked());
    await button('Creme').tap();
    await menu.tap();
    await page.getByRole('link',{name:'Jogar',exact:true}).tap();
    await resize(390,844);
    await input.fill('Teste toque');
    report.steps.push('menu compacto, rotação e persistência de preferências');
    // Only in this new browser context, arrange a human start and a six for the pawn test.
    await page.evaluate(()=>{
      const draws=[0,5];
      const random=crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues=bytes=>{
        if (!(bytes instanceof Uint32Array) || bytes.length!==1) return random(bytes);
        bytes[0]=draws.shift();
        if(!draws.length) delete crypto.getRandomValues;
        return bytes;
      };
    });
    await button('Começar partida').tap();
    await button('Pausar').focus();
    await page.keyboard.press('Space');
    await dialog.waitFor();
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    assert(await button('Pausar').evaluate(b=>document.activeElement===b));
    report.steps.push('Espaço em Pausar, Escape e retorno ao botão');
    await button('Rolar dado').tap();
    const pawn=page.locator('svg g[role=button]').first();
    await pawn.waitFor();
    const label=await pawn.getAttribute('aria-label');
    for(const size of [[844,390],[540,720],[768,720],[1200,900],[320,568],[390,844]]) {
      await resize(...size);
      assert.equal(await pawn.getAttribute('aria-label'),label);
    }
    await pawn.tap();
    await button('Rolar dado').waitFor();
    await button('Pausar').tap();
    await resize(320,200);
    await page.reload();
    await dialog.waitFor();
    await dialog.getByText('Continuar jogo').tap();
    await button('Rolar dado').waitFor();
    assert(await page.getByText('Teste toque',{exact:true}).isVisible());
    report.steps.push('dado, seleção de peão após 6 redimensionamentos e recarga pausada');
    await button('Sair').tap();
    await dialog.getByText('Cancelar').tap();
    await button('Sair').tap();
    await dialog.getByText('Sair',{exact:true}).tap();
    await input.waitFor();
    await resize(240,320);
    await page.goto(base+'#/history');
    await button('Vitórias').tap();
    await button('Abandonadas').tap();
    await page.getByText('Rever',{exact:true}).tap();
    await button('Próxima').tap();
    await button('2×').tap();
    await resize(844,390);
    assert.equal(await page.locator('input[type=range]').inputValue(),'1');
    await page.reload();
    await button('Próxima').waitFor();
    report.steps.push('cancelamento, saída, filtros, replay, avanço e recarga');
    await page.goto(base+'#/how-to-play');
    await button('Tirar 6 e sair da base').tap();
    await button('Recomeçar treino').tap();
    await page.goto(base+'#/play');
    await input.waitFor();
    assert.equal(await page.evaluate(()=>devicePixelRatio),dpr);
    report.steps.push('treino e redirecionamento');
    assert.deepEqual(report.errors,[]);
    console.log(report);
  } finally {
    await browser.close();
  }
}
if(process.argv[2]==='report') await writeFile('docs/auditoria/toque.json',JSON.stringify(results,null,2)+'\n');
