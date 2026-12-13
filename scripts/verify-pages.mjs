import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join, relative, sep} from 'node:path';

const base = '/tp-ludo/';
const root = new URL(base, 'https://example.invalid');
const read = (name) => readFileSync(join('dist', name), 'utf8');

function asset(ref) {
  const url = new URL(ref, root);
  assert.equal(url.origin, root.origin, ref);
  assert(url.pathname.startsWith(base), 'Fora da base do Pages: ' + ref);
  const name = url.pathname.slice(base.length);
  assert(statSync(join('dist', name)).isFile(), ref);
  return name;
}

// Use caminhos de URL também ao executar os testes no Windows.
function filesUnder(dir) {
  return readdirSync(dir, {recursive: true, withFileTypes: true})
    .filter((file) => file.isFile() && !file.name.startsWith('.'))
    .map((file) => relative(dir, join(file.parentPath, file.name)).split(sep).join('/'));
}

const html = read('index.html');
const links = new Set();
for (const [, ref] of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)) {
  if (!/^(https:|data:)/.test(ref)) links.add(asset(ref));
}
for (const name of ['icon.svg', 'apple-touch-icon.png', 'manifest.webmanifest']) {
  assert(links.has(name), name);
}
const entry = [...links].find((name) => name.endsWith('.js'));
assert(entry && [...links].some((name) => name.endsWith('.css')), 'Falta JS ou CSS');

const manifest = JSON.parse(read('manifest.webmanifest'));
for (const key of ['scope', 'start_url', 'id']) assert.equal(manifest[key], base, key);
assert.equal(manifest.lang, 'pt-BR');
assert(manifest.icons.some((icon) => icon.purpose === 'maskable'), 'Falta ícone adaptável');
for (const size of ['192x192', '512x512']) {
  assert(manifest.icons.some((icon) => icon.sizes === size && icon.purpose === 'any'), size);
}
for (const icon of manifest.icons) {
  const png = readFileSync(join('dist', asset(icon.src)));
  assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a', icon.src);
  assert.equal(icon.sizes, png.readUInt32BE(16) + 'x' + png.readUInt32BE(20), icon.src);
}

// Um link válido por si só não detecta um arquivo substituído na cópia do build.
const publicFiles = filesUnder('public');
for (const name of publicFiles) {
  const source = readFileSync(join('public', name));
  const output = readFileSync(join('dist', name));
  assert(source.equals(output), 'Recurso público alterado: ' + name);
}

const bundle = read(entry);
assert(bundle.includes(base + 'sw.js'), 'Registro do service worker fora da base');
const assets = filesUnder('dist/assets');
const worker = assets.find((file) => /^ai\.worker-.*\.js$/.test(file));
assert(worker && bundle.includes(base + 'assets/' + worker), 'Worker da IA ausente');

const precache = new Set();
for (const [, ref] of read('sw.js').matchAll(/\burl:["']([^"']+)["']/g)) {
  precache.add(asset(ref));
}
const resources = new Set(['index.html', ...links, ...assets.map((file) => 'assets/' + file)]);
for (const name of resources) {
  assert(precache.has(name), 'Ausente no precache: ' + name);
}
console.log(base, 'HTML, manifesto e IA verificados.', publicFiles.length, 'arquivos públicos,', precache.size, 'URLs em cache.');
