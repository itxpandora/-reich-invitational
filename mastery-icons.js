// Uso (en la carpeta del proyecto, no necesita key):   node mastery-icons.js
// Baja de Community Dragon (archivos del cliente de LoL, siempre la versión actual) los íconos de maestría
// y arma assets/mastery-nuevos/ con:  1.png ... 10.png (elegidos automáticamente), _todos/ (todo lo encontrado)
// e indice.html (ábrelo con doble click para ver las imágenes con su nombre y comprobar que son las correctas).
const fs = require('fs'), path = require('path');
const RAW = 'https://raw.communitydragon.org/', OUT = 'assets/mastery-nuevos';
const IMG = /\.(png|webp|jpg)$/i;
const NOISE = /characters\/|masteryi|summonericons|loadingscreen|emote|carousel|mastery-set|meter|mark|legacy|old|background|bg|glow|frame|banner|mini|small|token|aurora|plate/i;

async function walk(dir, out = []) {
  const r = await fetch(RAW + 'json/' + dir);
  if (!r.ok) return out;
  for (const e of await r.json()) e.type === 'directory' ? await walk(dir + e.name + '/', out) : out.push({ rel: dir + e.name, name: e.name });
  return out;
}
async function exported() {
  try {
    const r = await fetch(RAW + 'latest/cdragon/files.exported.txt');
    if (!r.ok) return [];
    return (await r.text()).split('\n').map(s => s.trim())
      .filter(p => /mastery/i.test(p) && IMG.test(p) && !/characters\/|masteryi|summonericons|loadingscreen/i.test(p))
      .map(p => ({ rel: 'latest/' + p, name: p.split('/').pop() }));
  } catch (e) { return []; }
}

(async () => {
  const found = new Map();
  for (const f of [...await walk('latest/game/assets/ux/mastery/'), ...await exported()]) if (IMG.test(f.name)) found.set(f.rel, f);
  const files = [...found.values()].slice(0, 150);
  console.log(`Encontré ${files.length} imágenes con "mastery" en el nombre. Descargando...`);
  fs.mkdirSync(path.join(OUT, '_todos'), { recursive: true });
  for (const f of files) {
    f.flat = f.rel.replace(/^latest\//, '').replace(/\//g, '__');
    try {
      const buf = Buffer.from(await (await fetch(RAW + f.rel)).arrayBuffer());
      f.size = buf.length; fs.writeFileSync(path.join(OUT, '_todos', f.flat), buf);
    } catch (e) { f.size = 0; }
  }
  const ok = files.filter(f => f.size > 0);
  const mapped = {};
  for (let n = 1; n <= 10; n++) {
    const re = new RegExp(`(^|[^0-9])${n}([^0-9]|$)`);
    const c = ok.filter(f => /\.png$/i.test(f.name) && re.test(f.name) && !NOISE.test(f.rel))
      .sort((a, b) => (/crest|level/i.test(b.rel) - /crest|level/i.test(a.rel)) || b.size - a.size)[0];
    if (c) { fs.copyFileSync(path.join(OUT, '_todos', c.flat), path.join(OUT, `${n}.png`)); mapped[n] = c; console.log(` nivel ${n} <- ${c.rel}`); }
    else console.log(` nivel ${n}: no encontré archivo`);
  }
  const fig = (f, t) => `<figure style="display:inline-block;margin:6px;width:190px;text-align:center;vertical-align:top"><img src="${f}" style="max-width:180px;max-height:150px;background:#1b2a3a"><figcaption style="font-size:11px;word-break:break-all">${t}</figcaption></figure>`;
  fs.writeFileSync(path.join(OUT, 'indice.html'), `<meta charset="utf-8"><body style="background:#0a1520;color:#eee;font:14px sans-serif"><h2>Elegidos para cada nivel</h2>${Object.entries(mapped).map(([n, f]) => fig(`${n}.png`, `Nivel ${n}<br>${f.rel}`)).join('')}<h2>Todo lo encontrado (${ok.length})</h2>${ok.filter(f => /\.(png|webp|jpg)$/i.test(f.flat)).map(f => fig('_todos/' + f.flat, f.rel)).join('')}`);
  fs.writeFileSync(path.join(OUT, 'archivos.txt'), files.map(f => f.rel).join('\n'));
  console.log(`\nListo. Abrí ${path.join(OUT, 'indice.html')} y fijate que las imágenes de "Elegidos" sean los badges 1 a 10.`);
})().catch(e => { console.error('ERROR:', e.message); process.exitCode = 1; });
