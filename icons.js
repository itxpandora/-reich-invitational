// Uso (en la carpeta donde está data.js):
//   set RIOT_KEY=RGAPI-tu-key
//   node icons.js
// Para cada player busca: ícono de perfil, rango solo/duo y sus 5 campeones con más maestría.
// Completa ICONS, RANKS y MASTERY en data.js (backup en data.js.bak).
// Solo busca a los players que todavía no tienen datos (rápido). Para actualizar a TODOS
// (por ejemplo rangos nuevos): node icons.js --todos   (tarda 2-3 minutos por el límite de la key).
const fs = require('fs');
const KEY = (process.env.RIOT_KEY || '').trim().replace(/^["']|["']$/g, '');
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(url) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(url, { headers: { 'X-Riot-Token': KEY } });
    await sleep(1250); // ~100 llamadas cada 2 minutos
    if (r.status === 429) { await sleep((+r.headers.get('retry-after') || 5) * 1000); continue; }
    if (r.status === 401 || r.status === 403) throw new Error(`Riot respondió ${r.status} en:\n${url}\nRespuesta: ${await r.text()}`);
    return r.ok ? r.json() : null;
  }
  return null;
}
const lines = o => '{\n' + Object.entries(o).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}';

async function main() {
  if (!KEY) throw new Error('Falta la variable RIOT_KEY');
  console.log(`Key: ${KEY.slice(0, 10)}... (${KEY.length} caracteres, una key normal tiene 42)`);
  await get('https://la2.api.riotgames.com/lol/status/v4/platform-data'); // chequeo rápido de la key
  const [ver] = await (await fetch('https://ddragon.leagueoflegends.com/api/versions.json')).json();
  const cj = await (await fetch(`https://ddragon.leagueoflegends.com/cdn/${ver}/data/es_MX/champion.json`)).json();
  const champs = Object.fromEntries(Object.values(cj.data).map(c => [c.key, [c.id, c.name]]));
  console.log(`La key es aceptada (parche ${ver}), buscando datos...\n`);

  const src = fs.readFileSync('data.js', 'utf8');
  const { TEAMS, ICONS, RANKS, MASTERY } = new Function(src + '; return { TEAMS, ICONS, RANKS: typeof RANKS == "undefined" ? {} : RANKS, MASTERY: typeof MASTERY == "undefined" ? {} : MASTERY };')();
  const todos = process.argv.includes('--todos');
  const players = TEAMS.flatMap(t => t.players).filter(p => p.includes('#'));
  const icons = {}, ranks = {}, mastery = {};
  for (const p of players) {
    if (!todos && ICONS[p] && MASTERY[p]) { icons[p] = ICONS[p]; if (RANKS[p]) ranks[p] = RANKS[p]; mastery[p] = MASTERY[p]; console.log('SKIP  ', p, '(ya cargado)'); continue; }
    const i = p.lastIndexOf('#'), name = p.slice(0, i), tag = p.slice(i + 1);
    const acc = await get(`https://americas.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`);
    let sum = null, host = null;
    if (acc) for (host of ['la2', 'la1']) { // la2 = LAS, la1 = LAN
      sum = await get(`https://${host}.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/${acc.puuid}`);
      if (sum) break;
    }
    if (!sum) { console.log('FALLÓ ', p, acc ? '(cuenta encontrada, sin datos en LAS/LAN)' : '(no se encontró el Riot ID)'); continue; }
    icons[p] = sum.profileIconId;
    const entries = await get(`https://${host}.api.riotgames.com/lol/league/v4/entries/by-puuid/${acc.puuid}`) || [];
    const solo = entries.find(e => e.queueType === 'RANKED_SOLO_5x5');
    if (solo) ranks[p] = [solo.tier, solo.rank, solo.leaguePoints];
    const top = await get(`https://${host}.api.riotgames.com/lol/champion-mastery/v4/champion-masteries/by-puuid/${acc.puuid}/top?count=5`) || [];
    mastery[p] = top.map(m => [...(champs[m.championId] || [String(m.championId), '#' + m.championId]), m.championLevel, m.championPoints]);
    console.log('OK    ', p.padEnd(24), solo ? `${solo.tier} ${solo.rank}` : 'sin rango', '|', mastery[p].map(m => `${m[1]} M${m[2]}`).join(', ') || 'sin maestría');
  }
  const block = `const ICONS = ${lines(icons)};\nconst RANKS = ${lines(ranks)};\nconst MASTERY = ${lines(mastery)};`;
  fs.copyFileSync('data.js', 'data.js.bak');
  fs.writeFileSync('data.js', src.replace(/const ICONS = \{[\s\S]*?\};(?:[ \t]*\/\/[^\n]*)?(\s*const RANKS = \{[\s\S]*?\};(?:[ \t]*\/\/[^\n]*)?)?(\s*const MASTERY = \{[\s\S]*?\};(?:[ \t]*\/\/[^\n]*)?)?/, () => block));
  console.log(`\nListo: ${Object.keys(icons).length}/${players.length} players guardados en data.js (backup en data.js.bak)`);
}
main().catch(e => { console.error('\nERROR:', e.message); process.exitCode = 1; });
