import {chromium, firefox, webkit} from 'playwright-core';
import {mkdir, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';

// Run against a fresh local Pages preview. Each run has its own storage.
const base = 'http://127.0.0.1:5371/tp-ludo/';
const engine = process.argv[2] || 'chromium';
const label = process.argv[3];
const browserType = {chromium, firefox, webkit, chrome: chromium}[engine];
assert(browserType && (!label || /^[a-z0-9-]+$/.test(label)));
const out = label && 'docs/auditoria/' + label + '-' + engine;
if (out) {
  await mkdir('docs/auditoria', {recursive: true});
  await mkdir(out); // Preserve evidence from previous runs.
}
const matrix = [
  [240, 320],
  [280, 360],
  [280, 653],
  [320, 568],
  [344, 882],
  [360, 640],
  [360, 800],
  [360, 880],
  [375, 667],
  [375, 812],
  [390, 844],
  [393, 852],
  [412, 915],
  [412, 1000],
  [414, 896],
  [430, 932],
  [440, 956],
  [480, 960],
  [540, 720],
  [600, 720],
  [640, 480],
  [673, 841],
  [720, 800],
  [820, 620],
  [768, 720],
  [1024, 768],
  [1200, 900],
  [600, 960],
  [744, 1133],
  [768, 1024],
  [810, 1080],
  [820, 1180],
  [834, 1194],
  [1024, 1366],
  [1032, 1376],
  [960, 600],
  [1080, 810],
  [1112, 834],
  [1133, 744],
  [1180, 820],
  [1194, 834],
  [1366, 1024],
  [1376, 1032],
  [1024, 600],
  [1280, 720],
  [1366, 768],
  [1440, 900],
  [1536, 864],
  [1600, 900],
  [1728, 1117],
  [1920, 1200],
  [1280, 1024],
  [1920, 1080],
  [2560, 1440],
  [2560, 1080],
  [3440, 1440],
  [3840, 1600],
  [5120, 1440],
  [7680, 2160],
  [3840, 2160],
  [5120, 2880],
  [6016, 3384],
  [7680, 4320],
  ...[280,320,360,380,400,640,768,1024].flatMap(w => [w-1,w,w+1].map(x => [x, 417])),
  [568,320], [844,390], [320,240], [973,311], [730,356], [507,691], [1280,800],
  [1024,640], [853,533], [640,400], [320,200],
];

function inspect() {
  const issues = new Set();
  const root = document.documentElement;
  const width = root.clientWidth;
  if (root.scrollWidth > width + 1) issues.add('document +' + (root.scrollWidth - width));
  const scope = document.querySelector('dialog[open]') || document.body;
  const controls = [];
  for (const el of scope.querySelectorAll('button, a, input, select, label, h1, h2, h3, span, p, div, svg[viewBox="0 0 600 600"]')) {
    if (el.closest('.sr-only,[aria-hidden=true]') || !el.getClientRects().length) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const name = el.tagName + ' ' + (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0,24);
    if (el.matches('svg')) {
      if (Math.abs(r.width-r.height) > 1) issues.add('board ratio');
      continue;
    }
    if (el.closest('.dice-scene')) continue;
    if (r.left < -1 || r.right > width + 1) issues.add('outside ' + name);
    if (el.clientWidth && el.scrollWidth > el.clientWidth + 3 && !el.matches('input,select,.truncate') &&
        !el.querySelector('.sr-only') && (el.childElementCount===0 || el.matches('button,a,label,.flex,.grid'))) {
      // The selected color grows by 3% over its grid, inside the padded panel.
      // Keep checking the button itself, all text, collisions and window edges.
      const active = el.matches('div') && el.querySelector('button[aria-pressed=true]');
      if (active && getComputedStyle(active).scale === '1.03' &&
          el.scrollWidth-el.clientWidth <= Math.ceil(active.offsetWidth * .015)+1) continue;
      issues.add('content ' + name + ' +' + (el.scrollWidth-el.clientWidth));
    }
    if (!el.matches('button, a, input, select')) continue;
    const inHeader = !!el.closest('header');
    for (const [prev, box, fixed] of controls) {
      // A sticky header naturally covers scrolled content. Test focus visibility separately.
      if (fixed !== inHeader) continue;
      if (Math.min(box.right, r.right)-Math.max(box.left, r.left)>1 &&
          Math.min(box.bottom, r.bottom)-Math.max(box.top, r.top)>1) issues.add('overlap ' + prev + '/' + name);
    }
    controls.push([name, r, inHeader]);
  }
  return [...issues];
}

const browser = await browserType.launch(engine === 'chrome' ? {channel: 'chrome'} : {});
const log = {engine, version:browser.version(), matrix, errors:[], axe:{}, states:{}, focus:{}, metrics:{}};
try {
  const page = await browser.newPage({viewport:{width:390,height:844}, reducedMotion:'reduce'});
  page.setDefaultTimeout(10000);
  const btn = name => page.getByRole('button', {name,exact:true});
  const size = (width,height) => page.setViewportSize({width,height});
  const dialog = page.getByRole('dialog');
  page.on('pageerror', e => log.errors.push(e.message));
  page.on('console', m => {if(m.type()==='error') log.errors.push(m.text().slice(0,160))});
  page.on('requestfailed', r => log.errors.push([r.url().split('?')[0], r.failure()?.errorText]));
  page.on('response', r => {if(r.status()>=400) log.errors.push([r.url().split('?')[0],r.status()])});
  await page.addInitScript(()=>{
    window.metrics = {cls:0, longTasks:0, blocking:0};
    for (const type of ['largest-contentful-paint','layout-shift','longtask','paint']) {
      if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
      new PerformanceObserver(entries=>{
        for (const e of entries.getEntries()) {
          if (type==='layout-shift' && !e.hadRecentInput) window.metrics.cls+=e.value;
          if (type==='largest-contentful-paint') window.metrics.lcp=e.startTime;
          if (type==='paint') window.metrics[e.name]=e.startTime;
          if (type==='longtask') {
            window.metrics.longTasks++;
            window.metrics.blocking+=Math.max(0,e.duration-50);
          }
        }
      }).observe({type, buffered:true});
    }
  });
  await page.goto(base);
  await page.locator('#player-name-input').waitFor();
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))});
  log.metrics=await page.evaluate(()=>({...window.metrics,load:performance.getEntriesByType('navigation')[0].loadEventEnd,
    fonts:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family)}));
  if(engine==='chromium') await page.addScriptTag({path:createRequire(import.meta.url).resolve('axe-core/axe.min.js')});
  const route = async path => {
    const previous = await page.locator('main h1').textContent();
    await page.goto(base+'#/'+path);
    await page.waitForFunction(prev=>document.querySelector('main h1')?.textContent !== prev,previous);
    await page.locator('main h1').waitFor();
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  };
  async function sweep(state) {
    const rows = log.states[state] = {};
    await page.evaluate(async()=>{await document.fonts.ready});
    if (!await dialog.count()) await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    for (const [w,h] of matrix) {
      await size(w,h);
      await page.waitForFunction(([w,h])=>matchMedia('(width: '+w+'px) and (height: '+h+'px)').matches,[w,h]);
      rows[w+'x'+h]=await page.evaluate(inspect);
      if (out && engine==='webkit' && w===390 && state==='partida') await page.screenshot({path:out+'/arena.png',fullPage:true});
      if (out && engine==='chromium' && (
          (w===240 && h===320 && ['saida','replay','partida','ai-lab','settings','history'].includes(state)) ||
          (w===390 && ['inicio','partida'].includes(state)) ||
          (w===1366 && state==='inicio'))) {
        await page.screenshot({path:out+'/'+state+'-'+w+'.png',fullPage:state!=='saida',animations:'disabled'});
      }
    }
    await size(390,844);
    await page.waitForFunction(()=>matchMedia('(width: 390px)').matches);
    const fontSize = () => page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).fontSize));
    const original = await fontSize();
    await page.evaluate(()=>{document.documentElement.style.fontSize='200%'});
    await page.waitForFunction(n=>parseFloat(getComputedStyle(document.documentElement).fontSize)===n,2*original);
    rows['390x844@200%']=await page.evaluate(inspect);
    await page.evaluate(()=>{document.documentElement.style.fontSize=''});
    await page.waitForFunction(n=>parseFloat(getComputedStyle(document.documentElement).fontSize)===n,original);
    if (engine==='chromium') {
      log.axe[state]=await page.evaluate(async()=> {
        const result=await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}});
        return result.violations.map(v=>[v.id,v.nodes.map(n=>[n.html.slice(0,90),n.failureSummary.slice(0,200)])]);
      });
    }
    console.log(state, Object.values(rows).filter(a=>a.length).length, 'of',Object.keys(rows).length,log.axe[state]?.map(a=>a[0])??'');
  }
  async function focus(state) {
    const inside=()=>dialog.evaluate(d=>d.contains(document.activeElement));
    const samples=log.focus[state]=[await inside()];
    assert(await dialog.getAttribute('aria-labelledby'));
    for (const key of ['Tab','Tab','Shift+Tab']) {
      await page.keyboard.press(key);
      samples.push(await inside());
    }
  }
  await page.locator('#player-name-input').fill('W'.repeat(24));
  await sweep('inicio');
  assert.equal(await page.locator('#player-name-input').inputValue(),'W'.repeat(24));
  // Pin only the opening draw in this isolated test so the long human name is shown.
  await page.evaluate(()=>{
    const random = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = bytes => {
      if (!(bytes instanceof Uint32Array) || bytes.length !== 1) return random(bytes);
      delete crypto.getRandomValues;
      bytes[0] = 0;
      return bytes;
    };
  });
  await btn('Começar partida').click();
  await btn('Rolar dado').waitFor();
  await btn('Pausar').waitFor();
  await sweep('partida');
  await btn('Pausar').click();
  await dialog.waitFor();
  await focus('pausa');
  await sweep('pausa');
  await page.keyboard.press('Escape');
  await btn('Sair').click();
  await dialog.waitFor();
  await focus('saida');
  await sweep('saida');
  await dialog.getByRole('button',{name:'Sair',exact:true}).click();
  await page.locator('#player-name-input').waitFor();
  await route('history');
  await page.getByText('Rever',{exact:true}).waitFor();
  await page.locator('main button[aria-expanded]').click();
  await sweep('history');
  await btn('Limpar histórico').click();
  await focus('limpar');
  await sweep('limpar');
  await page.keyboard.press('Escape');
  await page.getByText('Rever',{exact:true}).click();
  await page.locator('input[type=range]').waitFor();
  await sweep('replay');
  for(const path of ['how-to-play','settings','achievements','about','statistics','ai-lab']){
    await route(path);
    if(path==='how-to-play') await page.locator('main button[aria-expanded]').click();
    if(path==='ai-lab'){
      await page.locator('#lab-matches').fill('1');
      await page.locator('#lab-seed').fill('202604');
      await btn('Simular partidas').click();
      await page.getByText(/Seed 202604/).waitFor({timeout:30000});
    }
    await sweep(path);
  }
  console.log('focus',log.focus,'errors',log.errors);
  if (Object.values(log.states).some(rows=>Object.values(rows).some(v=>v.length)) ||
      Object.values(log.focus).flat().includes(false) || log.errors.length ||
      Object.values(log.axe).some(v=>v.length)) process.exitCode=1;
} finally {
  if (out) await writeFile(out+'/resultados.json',JSON.stringify(log,null,1)+'\n');
  await browser.close();
}
