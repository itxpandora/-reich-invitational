'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = __dirname;
const DEFAULT_DATA_FILE = path.join(ROOT, 'data.json');
const DATA_FILE = process.env.DATA_FILE || DEFAULT_DATA_FILE;
const TEAM_LOGO_DIR = path.join(path.dirname(DATA_FILE), 'team-logos');
const MAX_TEAM_LOGO_BYTES = 5 * 1024 * 1024;
if (!fs.existsSync(DATA_FILE)) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.copyFileSync(DEFAULT_DATA_FILE, DATA_FILE);
}
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '127.0.0.1';
const ADMIN_USER = 'pandora';
const ADMIN_PASSWORD = 'batman';
const sessions = new Map();
const failures = new Map();
let riotApiKey = null;
let riotPlatform = 'la2';
let riotSyncRunning = false;
const RIOT_PLATFORMS = new Set(['br1','eun1','euw1','jp1','kr','la1','la2','na1','oc1','ph2','ru','sg2','th2','tr1','tw2','vn2']);
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const send = (res, status, body, headers = {}) => { res.writeHead(status, { 'Cache-Control': 'no-store', ...headers }); res.end(body); };
const json = (res, status, value, headers) => send(res, status, JSON.stringify(value), { 'Content-Type': 'application/json; charset=utf-8', ...headers });
const readBody = (req, maxBytes = 1_000_000) => new Promise((resolve, reject) => {
  let raw = ''; req.on('data', chunk => { raw += chunk; if (Buffer.byteLength(raw) > maxBytes) { reject(new Error('Cuerpo demasiado grande')); req.destroy(); } });
  req.on('end', () => { try { resolve(JSON.parse(raw || '{}')); } catch { reject(new Error('JSON no válido')); } }); req.on('error', reject);
});
const sessionFrom = req => {
  const value = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('torneo_session='))?.slice('torneo_session='.length);
  if (!value || !sessions.has(value)) return null;
  if (Date.now() - sessions.get(value) > 8 * 60 * 60_000) { sessions.delete(value); return null; }
  return value;
};
const safeEqual = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function riotGet(url, apiKey) {
  let response;
  try { response = await fetch(url, { headers: { 'X-Riot-Token': apiKey }, signal: AbortSignal.timeout(15000) }); }
  catch { throw new Error('No se pudo conectar con Riot. Revisa tu conexión e inténtalo de nuevo.'); }
  if (!response.ok) {
    const error = new Error(response.status === 401 || response.status === 403 ? 'Riot rechazó la clave. Revisa que esté activa y copiada completa.' : response.status === 404 ? 'No se encontró la cuenta o todavía no hay datos para ese jugador.' : response.status === 429 ? 'Riot limitó temporalmente las consultas. Espera un momento antes de volver a sincronizar.' : `Riot respondió con error ${response.status}.`);
    error.status = response.status; error.retryAfter = Number(response.headers.get('retry-after')) || 0; throw error;
  }
  return response.json();
}
async function riotChampionCatalog() {
  const versions = await fetch('https://ddragon.leagueoflegends.com/api/versions.json', { signal: AbortSignal.timeout(15000) }).then(r => { if (!r.ok) throw new Error(); return r.json(); });
  const catalog = await fetch(`https://ddragon.leagueoflegends.com/cdn/${versions[0]}/data/es_ES/champion.json`, { signal: AbortSignal.timeout(15000) }).then(r => { if (!r.ok) throw new Error(); return r.json(); });
  return new Map(Object.values(catalog.data).map(champion => [Number(champion.key), [champion.id, champion.name]]));
}
async function riotUpdatePlayer(data, player, apiKey, platform, championCatalog) {
  const hash = player.lastIndexOf('#');
  if (hash <= 0 || hash === player.length - 1) throw new Error('Completa el Riot ID con el formato Nombre#TAG.');
  const gameName = player.slice(0, hash), tagLine = player.slice(hash + 1);
  const account = await riotGet(`https://americas.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`, apiKey);
  const base = `https://${platform}.api.riotgames.com`;
  const summoner = await riotGet(`${base}/lol/summoner/v4/summoners/by-puuid/${encodeURIComponent(account.puuid)}`, apiKey);
  const [leagues, mastery] = await Promise.all([
    riotGet(`${base}/lol/league/v4/entries/by-summoner/${encodeURIComponent(summoner.id)}`, apiKey),
    riotGet(`${base}/lol/champion-mastery/v4/champion-masteries/by-puuid/${encodeURIComponent(account.puuid)}/top?count=5`, apiKey)
  ]);
  const solo = leagues.find(row => row.queueType === 'RANKED_SOLO_5x5');
  data.ICONS[player] = summoner.profileIconId;
  data.RANKS[player] = solo ? [solo.tier, solo.rank || '', solo.leaguePoints || 0] : ['', '', 0];
  data.MASTERY[player] = mastery.map(row => {
    const champion = championCatalog.get(row.championId) || [String(row.championId), `Campeón ${row.championId}`];
    return [champion[0], champion[1], row.championLevel, row.championPoints];
  });
}
function saveTournamentData(data) {
  const temp = DATA_FILE + '.tmp'; fs.writeFileSync(temp, JSON.stringify(data, null, 2) + '\n');
  try { fs.renameSync(temp, DATA_FILE); }
  catch (error) {
    // A single-file Docker bind mount cannot be replaced by rename; copy into the mounted file instead.
    if (!['EBUSY', 'EXDEV'].includes(error.code)) throw error;
    fs.copyFileSync(temp, DATA_FILE); fs.unlinkSync(temp);
  }
}
const validateData = d => {
  if (!d || typeof d !== 'object' || typeof d.TORNEO !== 'string' || !Array.isArray(d.TEAMS) || !Array.isArray(d.FECHAS) || !Array.isArray(d.SEMIS) || !Array.isArray(d.FINAL)) return false;
  const ids = d.TEAMS.map(t => t && t.id);
  const rolesValid = d.ROLES === undefined || (d.ROLES && typeof d.ROLES === 'object' && !Array.isArray(d.ROLES) && Object.values(d.ROLES).every(role => ['TOP', 'JG', 'MID', 'ADC', 'SUPP'].includes(role)));
  return rolesValid && ids.every(id => typeof id === 'string' && /^[a-zA-Z0-9_-]+$/.test(id)) && new Set(ids).size === ids.length && d.TEAMS.every(t => typeof t.name === 'string' && Array.isArray(t.players)) && d.POINTS && typeof d.POINTS === 'object' && ids.every(id => Number.isInteger(Number(d.POINTS[id])) && Number(d.POINTS[id]) >= 0);
};
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname === '/api/data' && req.method === 'GET') {
    try { return json(res, 200, JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))); }
    catch { return json(res, 500, { error: 'No se pudieron leer los datos del torneo.' }); }
  }
  if (url.pathname === '/api/auth' && req.method === 'GET') return json(res, 200, { authenticated: Boolean(sessionFrom(req)) });
  if (url.pathname === '/api/login' && req.method === 'POST') {
    const ip = req.socket.remoteAddress || 'unknown'; const now = Date.now();
    const attempts = (failures.get(ip) || []).filter(t => now - t < 10 * 60_000);
    if (attempts.length >= 8) return json(res, 429, { error: 'Demasiados intentos. Espera diez minutos.' });
    try {
      const body = await readBody(req);
      if (!safeEqual(body.username, ADMIN_USER) || !safeEqual(body.password, ADMIN_PASSWORD)) {
        attempts.push(now); failures.set(ip, attempts); return json(res, 401, { error: 'Usuario o contraseña incorrectos.' });
      }
      failures.delete(ip); const token = crypto.randomBytes(32).toString('hex'); sessions.set(token, now);
      return json(res, 200, { authenticated: true }, { 'Set-Cookie': `torneo_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${process.env.NODE_ENV === 'production' ? '; Secure' : ''}` });
    } catch { return json(res, 400, { error: 'Solicitud no válida.' }); }
  }
  if (url.pathname === '/api/logout' && req.method === 'POST') {
    const token = sessionFrom(req); if (token) sessions.delete(token);
    return json(res, 200, { authenticated: false }, { 'Set-Cookie': 'torneo_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' });
  }
  if (url.pathname === '/api/save' && req.method === 'POST') {
    if (!sessionFrom(req)) return json(res, 401, { error: 'Inicia sesión para guardar cambios.' });
    try {
      const body = await readBody(req);
      if (!validateData(body)) return json(res, 400, { error: 'Revisa los datos: el formato o algún equipo no es válido.' });
      saveTournamentData(body);
      return json(res, 200, { saved: true });
    } catch { return json(res, 400, { error: 'No se pudieron guardar los datos. Comprueba que el JSON sea correcto.' }); }
  }
  if (url.pathname === '/api/team-logo' && req.method === 'POST') {
    if (!sessionFrom(req)) return json(res, 401, { error: 'Inicia sesión para subir imágenes.' });
    let imagePath;
    try {
      const body = await readBody(req, 7 * 1024 * 1024);
      if (!validateData(body.tournament)) return json(res, 400, { error: 'Guarda o corrige los datos del torneo antes de subir la imagen.' });
      const team = body.tournament.TEAMS.find(item => item.id === body.teamId);
      if (!team) return json(res, 404, { error: 'No se encontró el equipo seleccionado.' });
      const match = typeof body.dataUrl === 'string' && /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(body.dataUrl);
      if (!match) return json(res, 400, { error: 'Elige una imagen PNG, JPG o WebP.' });
      const image = Buffer.from(match[2], 'base64');
      if (!image.length || image.length > MAX_TEAM_LOGO_BYTES) return json(res, 413, { error: 'La imagen debe pesar como máximo 5 MB.' });
      const validImage = match[1] === 'png'
        ? image.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
        : match[1] === 'jpeg'
          ? image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff
          : image.toString('ascii', 0, 4) === 'RIFF' && image.toString('ascii', 8, 12) === 'WEBP';
      if (!validImage) return json(res, 400, { error: 'El archivo no parece ser una imagen válida.' });
      const extension = match[1] === 'jpeg' ? 'jpg' : match[1];
      const filename = `${team.id}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${extension}`;
      fs.mkdirSync(TEAM_LOGO_DIR, { recursive: true });
      imagePath = path.join(TEAM_LOGO_DIR, filename);
      fs.writeFileSync(imagePath, image, { flag: 'wx' });
      const previousLogo = team.logo;
      team.logo = `/team-logos/${filename}`;
      saveTournamentData(body.tournament);
      if (typeof previousLogo === 'string' && /^\/team-logos\/[a-zA-Z0-9_-]+\.(?:png|jpg|webp)$/.test(previousLogo)) {
        try { fs.unlinkSync(path.join(TEAM_LOGO_DIR, path.basename(previousLogo))); } catch {}
      }
      return json(res, 200, { saved: true, logo: team.logo });
    } catch {
      if (imagePath) { try { fs.unlinkSync(imagePath); } catch {} }
      return json(res, 400, { error: 'No se pudo subir la imagen. Inténtalo de nuevo.' });
    }
  }
  if (url.pathname === '/api/riot/config' && req.method === 'GET') {
    if (!sessionFrom(req)) return json(res, 401, { error: 'Inicia sesión para administrar Riot API.' });
    return json(res, 200, { configured: Boolean(riotApiKey), platform: riotPlatform });
  }
  if (url.pathname === '/api/riot/config' && req.method === 'POST') {
    if (!sessionFrom(req)) return json(res, 401, { error: 'Inicia sesión para administrar Riot API.' });
    try {
      const body = await readBody(req);
      if (body.platform && !RIOT_PLATFORMS.has(String(body.platform).toLowerCase())) return json(res, 400, { error: 'Selecciona un servidor de juego válido.' });
      if (body.key) {
        const key = String(body.key).trim();
        if (!key.startsWith('RGAPI-') || key.length < 20 || key.length > 180) return json(res, 400, { error: 'La clave debe comenzar con RGAPI-. Cópiala completa desde el portal de Riot.' });
        riotApiKey = key;
      }
      if (body.platform) riotPlatform = String(body.platform).toLowerCase();
      return json(res, 200, { configured: Boolean(riotApiKey), platform: riotPlatform });
    } catch { return json(res, 400, { error: 'No se pudo guardar la configuración de Riot API.' }); }
  }
  if (url.pathname === '/api/riot/sync' && req.method === 'POST') {
    if (!sessionFrom(req)) return json(res, 401, { error: 'Inicia sesión para sincronizar jugadores.' });
    if (!riotApiKey) return json(res, 400, { error: 'Primero introduce tu Riot API Key en la pestaña Riot API.' });
    if (riotSyncRunning) return json(res, 409, { error: 'Ya hay una sincronización en curso. Espera a que termine.' });
    riotSyncRunning = true;
    try {
      const body = await readBody(req);
      const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      const allPlayers = [...new Set(data.TEAMS.flatMap(team => team.players))];
      const players = body.player ? allPlayers.filter(name => name === body.player) : allPlayers;
      if (!players.length) return json(res, 404, { error: 'No se encontró ese jugador en los equipos del torneo.' });
      let catalog;
      try { catalog = await riotChampionCatalog(); }
      catch { return json(res, 502, { error: 'No se pudo cargar la lista de campeones de Riot. Inténtalo de nuevo.' }); }
      const results = []; let updated = 0; let rateLimited = false;
      for (const player of players) {
        try { await riotUpdatePlayer(data, player, riotApiKey, riotPlatform, catalog); updated++; results.push({ player, ok: true }); }
        catch (error) { results.push({ player, ok: false, error: error.message }); if (error.status === 429) { rateLimited = true; break; } }
        await wait(120);
      }
      if (updated) saveTournamentData(data);
      return json(res, 200, { updated, failed: results.filter(r => !r.ok).length, total: players.length, rateLimited, results, platform: riotPlatform });
    } catch { return json(res, 500, { error: 'Ocurrió un error durante la sincronización. Los datos anteriores se conservaron.' }); }
    finally { riotSyncRunning = false; }
  }
  if (url.pathname.startsWith('/api/')) return json(res, 404, { error: 'Ruta no encontrada.' });

  if (url.pathname.startsWith('/team-logos/')) {
    const filename = url.pathname.slice('/team-logos/'.length);
    if (!/^[a-zA-Z0-9_-]+\.(?:png|jpg|webp)$/.test(filename)) return send(res, 404, 'No encontrado.');
    const file = path.join(TEAM_LOGO_DIR, filename);
    fs.stat(file, (err, stat) => {
      if (err || !stat.isFile()) return send(res, 404, 'No encontrado.');
      const ext = path.extname(filename);
      const contentType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      res.writeHead(200, { 'Content-Type': contentType, 'X-Content-Type-Options': 'nosniff' });
      fs.createReadStream(file).pipe(res);
    });
    return;
  }

  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { return send(res, 400, 'Solicitud no válida.'); }
  if (pathname === '/') pathname = '/index.html';
  if (pathname.split('/').some(part => part.startsWith('.')) || ['/server.js', '/README.md', '/data.json'].includes(pathname)) return send(res, 404, 'No encontrado.');
  const file = path.resolve(ROOT, '.' + pathname);
  if (!file.startsWith(ROOT + path.sep) || file === DATA_FILE || file.endsWith('.tmp')) return send(res, 404, 'No encontrado.');
  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) return send(res, 404, 'No encontrado.');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
    fs.createReadStream(file).pipe(res);
  });
});
server.listen(PORT, HOST, () => console.log(`Torneo disponible en http://${HOST}:${PORT} (panel: /admin.html)`));
