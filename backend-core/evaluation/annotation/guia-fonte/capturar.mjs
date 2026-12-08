// Screens of the annotation tool for the guide, with the boxes of the controls the guide points at.
import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';
// Usage: node capturar.mjs ../annotate.html img
const [file, out] = process.argv.slice(2).map((p) => path.resolve(p));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 1100, height: 800, deviceScaleFactor: 2 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await page.goto('file://' + file, { waitUntil: 'load' });
await page.evaluate(() => localStorage.clear());
await page.goto('file://' + file, { waitUntil: 'load' });
await sleep(300);
const meta = {};

// Boxes of targets, relative to the captured element, as fractions
async function shoot(name, rootSel, targets, rootIndex = 0) {
  const roots = await page.$$(rootSel);
  const root = roots[rootIndex];
  const res = await page.evaluate((root, targets) => {
    const r = root.getBoundingClientRect();
    const find = (t) => {
      const [sel, text] = t.split('|');
      const els = [...root.querySelectorAll(sel)];
      return text ? els.find((e) => e.textContent.includes(text)) : els[0];
    };
    const out = {};
    for (const [k, t] of Object.entries(targets)) {
      const e = find(t);
      if (!e) { out[k] = null; continue; }
      const b = e.getBoundingClientRect();
      out[k] = { x: (b.left - r.left) / r.width, y: (b.top - r.top) / r.height, w: b.width / r.width, h: b.height / r.height };
    }
    return { w: r.width, h: r.height, boxes: out };
  }, root, targets);
  await root.screenshot({ path: `${out}/${name}.png` });
  meta[name] = res;
  console.log(name, Math.round(res.w), Math.round(res.h), Object.entries(res.boxes).filter(([, v]) => !v).map(([k]) => k).join(',') || 'ok');
}

await page.type('#annotator', 'AB');
await shoot('inicio', '.start-form', { campo: '#annotator', botao: '#begin' });
await page.click('#begin'); await sleep(800);
await page.addStyleTag({ content: 'header.bar{position:static !important}' });
await shoot('barra', 'header.bar', { progresso: '#progress', exportar: '#export', importar: 'label.file' });

// First sentence as the annotator first sees it
await shoot('frase', '.sentence', {
  texto: '.sentence-text', dados: '.data', perguntaA: '.question-label|A frase bate', perguntaB: '.question-label|Para quem lê',
  sem: 'label|Sim, conferida', erro: 'summary|Encontrei um erro', relevancia: '.segmented',
});
// Question A with the error form open
await page.evaluate(() => { const d = document.querySelector('.sentence details'); if (d) d.open = true; });
await sleep(300);
await shoot('erro', '.question', {
  trecho: 'input[placeholder*="trecho"]', categoria: 'select', correcao: 'input[placeholder="opcional"]', adicionar: 'button|Adicionar erro',
});
await page.evaluate(() => { const d = document.querySelector('.sentence details'); if (d) d.open = false; });

// A caveat sentence
const cavIndex = await page.evaluate(() => [...document.querySelectorAll('.sentence')].findIndex((s) => s.querySelector('.check-note')));
await shoot('aviso', '.sentence', { conferir: '.check-note', dados: '.data', sem: 'label|Sim, conferida' }, cavIndex);

// Step 2 with only its first option and "Nenhuma"
await page.evaluate(() => {
  const step = [...document.querySelectorAll('.step')].pop();
  const opts = [...step.querySelectorAll('.option')];
  opts.forEach((o, i) => { if (i > 0 && i < opts.length - 1) o.closest('li').style.display = 'none'; });
});
await sleep(200);
await shoot('fora', '.step:last-of-type', { etiqueta: '.scale-tag', marcar: '.option input', nenhuma: '.option|Nenhuma' }, 0);

// Bottom of the unit: navigation and the finish button
await shoot('fim', '.finish', { concluir: '#finish', status: '#finish-status' });
await shoot('nav', '.unit-nav', { anterior: 'button|Anterior', proxima: 'button|Próxima' });
fs.writeFileSync(`${out}/meta.json`, JSON.stringify(meta, null, 1));
await browser.close();
