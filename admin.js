const $ = s => document.querySelector(s);
const dashboard = $('#dashboard');
let tournament = null;
let activeTab = 'overview';
let riotConfigured = false;
let riotPlatform = 'la2';
let unsavedChanges = false;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const message = (text, error = false) => { const el = $('#save-message'); el.textContent = text; el.classList.toggle('error', error); };
async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'No se pudo completar la solicitud.');
  return result;
}
const input = (label, value, attrs = '') => `<label class="field">${label}<input value="${esc(value)}" ${attrs}></label>`;
const numberInput = (label, value, attrs = '') => `<label class="field">${label}<input type="number" value="${value ?? ''}" ${attrs}></label>`;
const tierOptions = selected => ['','IRON','BRONZE','SILVER','GOLD','PLATINUM','EMERALD','DIAMOND','MASTER','GRANDMASTER','CHALLENGER'].map(t => `<option value="${t}" ${t === selected ? 'selected' : ''}>${t || 'Sin rango'}</option>`).join('');
const divisionOptions = selected => ['','I','II','III','IV'].map(v => `<option value="${v}" ${v === selected ? 'selected' : ''}>${v || '—'}</option>`).join('');
const roleOptions = selected => [['','Sin asignar'],['TOP','TOP'],['JG','JG · Jungla'],['MID','MID'],['ADC','ADC'],['SUPP','SUPP · Support']].map(([value,label]) => `<option value="${value}" ${value === selected ? 'selected' : ''}>${label}</option>`).join('');
const teamOptions = selected => tournament.TEAMS.map(t => `<option value="${esc(t.id)}" ${t.id === selected ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
const pathAttr = (path, extra = '') => `data-path="${esc(path)}" ${extra}`;
function tab(title, body) { return `<section class="tab-panel ${activeTab === title ? 'active' : ''}" data-panel="${title}">${body}</section>`; }
function renderOverview() {
  return tab('overview', `<div class="section-intro"><h2>Datos generales</h2><p>Actualiza el nombre que aparece en la página y el formato de las series.</p></div><div class="form-grid">${input('Nombre del torneo', tournament.TORNEO, pathAttr('TORNEO'))}${input('Región de League of Graphs', tournament.REGION, pathAttr('REGION'))}${numberInput('Partidos por fecha (Bo)', tournament.BO.fecha, pathAttr('BO.fecha', 'min="1" max="9"'))}${numberInput('Semifinales (Bo)', tournament.BO.semis, pathAttr('BO.semis', 'min="1" max="9"'))}${numberInput('Final (Bo)', tournament.BO.final, pathAttr('BO.final', 'min="1" max="9"'))}</div>`);
}
function renderStandings() {
  const sorted = [...tournament.TEAMS].sort((a,b) => (Number(tournament.POINTS[a.id]) || 0) === (Number(tournament.POINTS[b.id]) || 0) ? a.name.localeCompare(b.name) : (Number(tournament.POINTS[b.id]) || 0) - (Number(tournament.POINTS[a.id]) || 0));
  return tab('standings', `<div class="section-intro"><h2>Puntos de los equipos</h2><p>Modifica los puntos de cada equipo. La tabla pública se ordena automáticamente de mayor a menor puntaje.</p></div><div class="points-list">${sorted.map((team, i) => `<article class="points-row ${i === 0 ? 'leader' : ''}"><span class="position">${i + 1}</span><span class="team-name">${esc(team.name)}</span>${numberInput('Puntos', tournament.POINTS[team.id] ?? 0, `data-points="${esc(team.id)}" min="0" step="1"`)}</article>`).join('') || '<p class="empty">Agrega equipos para administrar la tabla.</p>'}</div>`);
}
function renderPlayer(team, ti, player, pi) {
  const rank = tournament.RANKS[player] || ['', '', 0];
  const mastery = tournament.MASTERY[player] || [];
  return `<details class="player-card"><summary><span>${esc(player || 'Jugador sin nombre')}</span><span class="summary-hint">Editar perfil</span></summary><div class="player-fields">
    ${input('Nombre y etiqueta', player, `data-player-name data-team="${ti}" data-player="${pi}" placeholder="Nombre#TAG"`)}
    <label class="field">Posición en el equipo<select data-role data-team="${ti}" data-player="${pi}">${roleOptions(tournament.ROLES?.[player] || '')}</select></label>
    <label class="field">Rango<select data-rank data-team="${ti}" data-player="${pi}" data-part="0">${tierOptions(rank[0])}</select></label>
    <label class="field">División<select data-rank data-team="${ti}" data-player="${pi}" data-part="1">${divisionOptions(rank[1])}</select></label>
    ${numberInput('Puntos de liga', rank[2] || 0, `data-rank data-team="${ti}" data-player="${pi}" data-part="2" min="0"`)}
    ${numberInput('Ícono de perfil (ID)', tournament.ICONS[player] || '', `data-icon="${esc(encodeURIComponent(player))}" min="0" placeholder="Opcional"`)}
    <div class="masteries"><div class="subheading"><b>Maestrías de campeones</b><button type="button" class="small-button" data-action="add-mastery" data-team="${ti}" data-player="${pi}">Añadir campeón</button></div>
    ${mastery.map((entry, mi) => `<div class="mastery-row">${input('ID del campeón', entry[0], `data-mastery="${esc(encodeURIComponent(player))}" data-mi="${mi}" data-mcol="0" placeholder="Aatrox"`)}${input('Nombre', entry[1], `data-mastery="${esc(encodeURIComponent(player))}" data-mi="${mi}" data-mcol="1"`)}${numberInput('Nivel', entry[2], `data-mastery="${esc(encodeURIComponent(player))}" data-mi="${mi}" data-mcol="2" min="0"`)}${numberInput('Puntos', entry[3], `data-mastery="${esc(encodeURIComponent(player))}" data-mi="${mi}" data-mcol="3" min="0"`)}<button class="icon-button danger" type="button" title="Quitar campeón" data-action="remove-mastery" data-team="${ti}" data-player="${pi}" data-mi="${mi}">×</button></div>`).join('') || '<p class="empty small">Sin maestrías agregadas.</p>'}</div>
    <div class="player-actions"><button class="small-button" type="button" data-action="sync-player" data-riot-player="${esc(encodeURIComponent(player))}">Actualizar desde Riot</button><button class="text-button danger-text" type="button" data-action="remove-player" data-team="${ti}" data-player="${pi}">Quitar jugador</button></div></div></details>`;
}
function renderTeams() {
  const cards = tournament.TEAMS.map((team, ti) => `<article class="team-card"><div class="team-card-heading"><div><span class="eyebrow">EQUIPO ${ti + 1}</span><h3>${esc(team.name)}</h3></div><button class="text-button danger-text" type="button" data-action="remove-team" data-team="${ti}">Eliminar equipo</button></div><div class="form-grid team-form">${input('Nombre del equipo', team.name, pathAttr(`TEAMS.${ti}.name`))}<div class="team-logo-control"><label class="field">Foto o escudo del equipo<input type="file" accept="image/png,image/jpeg,image/webp" data-team-logo data-team="${ti}"><span class="upload-hint">PNG, JPG o WebP · máximo 5 MB · se guarda al subir</span></label><div class="team-logo-preview">${team.logo ? `<img src="${esc(team.logo)}" alt="Imagen de ${esc(team.name)}">` : '<span>Sin imagen</span>'}</div></div></div><div class="player-list"><div class="subheading"><b>Jugadores (${team.players.length})</b><button class="small-button" type="button" data-action="add-player" data-team="${ti}">Añadir jugador</button></div>${team.players.map((p, pi) => renderPlayer(team, ti, p, pi)).join('') || '<p class="empty">Este equipo todavía no tiene jugadores.</p>'}</div></article>`).join('');
  return tab('teams', `<div class="section-intro section-actions"><div><h2>Equipos y jugadores</h2><p>Administra equipos, escudos y perfiles. Abre cada jugador para asignar su posición, rango, ícono y maestrías.</p></div><button class="primary" type="button" data-action="add-team">Añadir equipo</button></div><div class="team-list">${cards || '<p class="empty">Todavía no hay equipos.</p>'}</div>`);
}
function renderMatchRow(match, ri, mi) {
  const [home = '', away = '', scoreHome = null, scoreAway = null] = match;
  return `<article class="match-editor"><div class="match-pair"><label class="field">Local<select ${pathAttr(`FECHAS.${ri}.${mi}.0`)}>${teamOptions(home)}</select></label><span class="versus">VS</span><label class="field">Visitante<select ${pathAttr(`FECHAS.${ri}.${mi}.1`)}>${teamOptions(away)}</select></label></div><div class="score-pair"><label class="field">Marcador local<input type="number" min="0" step="1" value="${scoreHome ?? ''}" data-path="FECHAS.${ri}.${mi}.2" placeholder="Sin jugar"></label><span>—</span><label class="field">Marcador visitante<input type="number" min="0" step="1" value="${scoreAway ?? ''}" data-path="FECHAS.${ri}.${mi}.3" placeholder="Sin jugar"></label><button class="icon-button danger" type="button" title="Quitar partido" data-action="remove-match" data-round="${ri}" data-match="${mi}">×</button></div></article>`;
}
function renderMatches() {
  return tab('matches', `<div class="section-intro section-actions"><div><h2>Calendario y resultados</h2><p>Elige los equipos y carga el marcador final. El ganador se destacará en la página del torneo.</p></div><button class="primary" type="button" data-action="add-round">Añadir fecha</button></div><div class="round-list">${tournament.FECHAS.map((round, ri) => `<article class="round-card"><div class="round-heading"><h3>Fecha ${ri + 1}</h3><div><button class="small-button" type="button" data-action="add-match" data-round="${ri}">Añadir partido</button><button class="text-button danger-text" type="button" data-action="remove-round" data-round="${ri}">Eliminar fecha</button></div></div>${round.map((m, mi) => renderMatchRow(m, ri, mi)).join('') || '<p class="empty">No hay partidos en esta fecha.</p>'}</article>`).join('') || '<p class="empty">Agrega una fecha para empezar.</p>'}</div>`);
}
function renderBracket(title, list, key, tone = '') {
  return `<article class="round-card ${tone}"><div class="round-heading"><h3>${title}</h3><button class="small-button" type="button" data-action="add-bracket-match" data-bracket="${key}">Añadir serie</button></div>${list.map((m, i) => `<div class="bracket-editor"><span class="position">${i + 1}</span><div><div class="bracket-teams">${input('Equipo o etiqueta', m[0], `data-path="${key}.${i}.0" placeholder="Ej.: Ganador SF 1"`)}<span class="versus">VS</span>${input('Equipo o etiqueta', m[1], `data-path="${key}.${i}.1" placeholder="Ej.: 1° puesto"`)}</div><div class="bracket-scores">${numberInput('Marcador 1', m[2], `data-path="${key}.${i}.2" min="0" placeholder="—"`)}${numberInput('Marcador 2', m[3], `data-path="${key}.${i}.3" min="0" placeholder="—"`)}</div></div><button class="icon-button danger" type="button" title="Quitar serie" data-action="remove-bracket-match" data-bracket="${key}" data-match="${i}">×</button></div>`).join('') || '<p class="empty">No hay series cargadas.</p>'}</article>`;
}
function renderPlayoffs() {
  return tab('playoffs', `<div class="section-intro"><h2>Playoffs</h2><p>Carga series y marcadores. El sistema muestra quién avanza por el cuadro de ganadores y por la loser bracket.</p></div><div class="form-grid playoff-format">${numberInput('Semifinales (Bo)', tournament.BO.semis, pathAttr('BO.semis', 'min="1" max="9"'))}${numberInput('Final (Bo)', tournament.BO.final, pathAttr('BO.final', 'min="1" max="9"'))}</div><section class="admin-upper-bracket"><div class="subheading"><b>Cuadro de ganadores</b></div>${renderBracket('Semifinales', tournament.SEMIS, 'SEMIS')}${renderBracket('Final de ganadores', tournament.FINAL, 'FINAL')}</section><section class="admin-loser-bracket"><div class="loser-heading"><span>LOSER BRACKET</span><small>CUADRO DE PERDEDORES · SEGUNDA OPORTUNIDAD</small></div>${renderBracket('Cruce de perdedores', tournament.LOSER_SEMIS, 'LOSER_SEMIS', 'loser-editor-card')}${renderBracket('Final de perdedores', tournament.LOSER_FINAL, 'LOSER_FINAL', 'loser-editor-card')}</section><section class="admin-grand-final">${renderBracket('Final real', tournament.GRAND_FINAL, 'GRAND_FINAL', 'grand-editor-card')}</section>`);
}
function renderRiot() {
  const platforms = [['la2','LAS'],['la1','LAN'],['na1','Norteamérica'],['br1','Brasil'],['euw1','Europa Oeste'],['eun1','Europa Norte y Este'],['kr','Corea'],['jp1','Japón'],['oc1','Oceanía'],['tr1','Turquía'],['ru','Rusia'],['ph2','Filipinas'],['sg2','Singapur'],['th2','Tailandia'],['tw2','Taiwán'],['vn2','Vietnam']];
  return tab('riot', `<div class="section-intro"><h2>Riot API</h2><p>Conecta tu clave para actualizar el ícono de perfil, el rango Solo/Dúo y los cinco campeones con más maestría.</p></div><div class="riot-card"><div class="riot-key-row"><label class="field">Riot API Key<input id="riot-key" type="password" autocomplete="new-password" placeholder="RGAPI-…" spellcheck="false"></label><button class="primary" type="button" data-action="save-riot-key">Conectar clave</button></div><p id="riot-key-status" class="riot-hint">${riotConfigured ? 'Clave conectada en este servidor.' : 'La clave se conserva solo mientras el servidor esté abierto; no se guarda en el sitio.'}</p><label class="field riot-platform">Servidor de juego<select id="riot-platform">${platforms.map(([id,name]) => `<option value="${id}" ${riotPlatform === id ? 'selected' : ''}>${name} (${id.toUpperCase()})</option>`).join('')}</select></label><button class="primary sync-all" type="button" data-action="sync-all" ${riotConfigured ? '' : 'disabled'}>Actualizar todos los jugadores</button><p class="riot-hint">Usa un Riot ID con el formato <b>Nombre#TAG</b>. Para muchas cuentas, la sincronización puede tardar unos segundos. Riot limita las consultas; si aparece un aviso, espera antes de volver a intentarlo.</p><p id="riot-sync-status" class="message" role="status"></p><p class="riot-hint">Las claves personales pueden expirar. Si Riot rechaza la clave, genera o renueva una en <a href="https://developer.riotgames.com/" target="_blank" rel="noopener">Riot Developer Portal</a>.</p></div>`);
}
function render() {
  dashboard.innerHTML = renderOverview() + renderStandings() + renderTeams() + renderMatches() + renderPlayoffs() + renderRiot();
  document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === activeTab));
}
function setPath(path, value) {
  const bits = path.split('.'); let target = tournament;
  for (const bit of bits.slice(0, -1)) target = target[bit];
  target[bits.at(-1)] = value;
}
function markDirty() { unsavedChanges = true; message('Tienes cambios sin guardar.'); }
async function uploadTeamLogo(inputElement) {
  const file = inputElement.files?.[0];
  if (!file) return;
  const ti = Number(inputElement.dataset.team);
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) { message('Elige una imagen PNG, JPG o WebP.', true); inputElement.value = ''; return; }
  if (file.size > 5 * 1024 * 1024) { message('La imagen debe pesar como máximo 5 MB.', true); inputElement.value = ''; return; }
  const team = tournament.TEAMS[ti];
  if (!team) { message('No se encontró el equipo seleccionado.', true); inputElement.value = ''; return; }
  inputElement.disabled = true;
  message(`Subiendo la imagen de ${team.name}…`);
  try {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
      reader.readAsDataURL(file);
    });
    const result = await api('/api/team-logo', { method: 'POST', body: JSON.stringify({ teamId: team.id, dataUrl, tournament }) });
    team.logo = result.logo;
    unsavedChanges = false;
    render();
    message(`Imagen de ${team.name} subida y guardada.`);
  } catch (error) { message(error.message, true); }
  finally { inputElement.value = ''; inputElement.disabled = false; }
}
function migratePlayerKey(oldName, newName) {
  for (const collection of ['RANKS', 'ICONS', 'MASTERY', 'ROLES']) {
    if (Object.hasOwn(tournament[collection], oldName)) { tournament[collection][newName] = tournament[collection][oldName]; delete tournament[collection][oldName]; }
  }
}
function handleChange(event) {
  const el = event.target;
  if (el.dataset.teamLogo !== undefined) {
    uploadTeamLogo(el);
  } else if (el.dataset.path) {
    const value = el.value === '' ? null : el.type === 'number' ? Number(el.value) : el.value;
    setPath(el.dataset.path, value); markDirty();
  } else if (el.dataset.points) {
    tournament.POINTS[el.dataset.points] = Math.max(0, Number(el.value) || 0); markDirty();
  } else if (el.dataset.playerName !== undefined) {
    const ti = Number(el.dataset.team), pi = Number(el.dataset.player), oldName = tournament.TEAMS[ti].players[pi], newName = el.value.trim();
    if (newName && newName !== oldName) { tournament.TEAMS[ti].players[pi] = newName; migratePlayerKey(oldName, newName); markDirty(); render(); }
  } else if (el.dataset.rank !== undefined) {
    const player = tournament.TEAMS[Number(el.dataset.team)].players[Number(el.dataset.player)];
    const entry = tournament.RANKS[player] || ['', '', 0]; const i = Number(el.dataset.part); entry[i] = i === 0 || i === 1 ? el.value : Number(el.value) || 0; tournament.RANKS[player] = entry; markDirty();
  } else if (el.dataset.icon !== undefined) {
    const player = decodeURIComponent(el.dataset.icon); if (el.value === '') delete tournament.ICONS[player]; else tournament.ICONS[player] = Number(el.value) || 0; markDirty();
  } else if (el.dataset.role !== undefined) {
    const player = tournament.TEAMS[Number(el.dataset.team)].players[Number(el.dataset.player)];
    if (el.value) tournament.ROLES[player] = el.value; else delete tournament.ROLES[player];
    markDirty();
  } else if (el.dataset.mastery !== undefined) {
    const player = decodeURIComponent(el.dataset.mastery), mi = Number(el.dataset.mi), col = Number(el.dataset.mcol); const value = el.value === '' ? (col < 2 ? '' : 0) : col < 2 ? el.value : Number(el.value) || 0; tournament.MASTERY[player][mi][col] = value; markDirty();
  }
}
function removePlayer(ti, pi) {
  const [name] = tournament.TEAMS[ti].players.splice(pi, 1);
  for (const collection of ['RANKS','ICONS','MASTERY','ROLES']) delete tournament[collection][name];
}
function handleAction(button) {
  const { action } = button.dataset, ti = Number(button.dataset.team), pi = Number(button.dataset.player);
  if (action === 'save-riot-key') { saveRiotConfiguration(); return; }
  if (action === 'sync-all') { syncRiotPlayers(); return; }
  if (action === 'sync-player') { syncRiotPlayers(button.dataset.riotPlayer); return; }
  if (action === 'add-team') {
    let id = `equipo-${Date.now().toString(36)}`; tournament.TEAMS.push({ id, name: 'Equipo nuevo', logo: '', players: [] }); tournament.POINTS[id] = 0;
  } else if (action === 'remove-team') {
    if (!confirm(`¿Eliminar el equipo ${tournament.TEAMS[ti].name} y sus jugadores?`)) return;
    const [team] = tournament.TEAMS.splice(ti, 1); delete tournament.POINTS[team.id]; team.players.forEach(name => { for (const c of ['RANKS','ICONS','MASTERY','ROLES']) delete tournament[c][name]; });
  } else if (action === 'add-player') {
    const name = `Jugador nuevo ${tournament.TEAMS[ti].players.length + 1}`; tournament.TEAMS[ti].players.push(name); tournament.RANKS[name] = ['', '', 0]; tournament.MASTERY[name] = [];
  } else if (action === 'remove-player') {
    const name = tournament.TEAMS[ti].players[pi]; if (!confirm(`¿Quitar a ${name} del equipo?`)) return; removePlayer(ti, pi);
  } else if (action === 'add-mastery') {
    const player = tournament.TEAMS[ti].players[pi]; tournament.MASTERY[player] ||= []; tournament.MASTERY[player].push(['', '', 0, 0]);
  } else if (action === 'remove-mastery') {
    const player = tournament.TEAMS[ti].players[pi]; tournament.MASTERY[player].splice(Number(button.dataset.mi), 1);
  } else if (action === 'add-round') tournament.FECHAS.push([]);
  else if (action === 'remove-round') { const ri = Number(button.dataset.round); if (!confirm(`¿Eliminar la Fecha ${ri + 1} y sus partidos?`)) return; tournament.FECHAS.splice(ri, 1); }
  else if (action === 'add-match') { const ri = Number(button.dataset.round); tournament.FECHAS[ri].push([tournament.TEAMS[0]?.id || '', tournament.TEAMS[1]?.id || '', null, null]); }
  else if (action === 'remove-match') tournament.FECHAS[Number(button.dataset.round)].splice(Number(button.dataset.match), 1);
  else if (action === 'add-bracket-match') tournament[button.dataset.bracket].push(['', '', null, null]);
  else if (action === 'remove-bracket-match') tournament[button.dataset.bracket].splice(Number(button.dataset.match), 1);
  markDirty(); render();
}
dashboard.addEventListener('change', handleChange);
document.querySelector('.tabs').addEventListener('click', event => {
  const tabButton = event.target.closest('[data-tab]');
  if (tabButton) { activeTab = tabButton.dataset.tab; render(); }
});
dashboard.addEventListener('click', event => {
  const action = event.target.closest('[data-action]'); if (action) handleAction(action);
});
async function loadRiotStatus() {
  try {
    const status = await api('/api/riot/config'); riotConfigured = status.configured; riotPlatform = status.platform;
    const select = $('#riot-platform'); if (select) select.value = riotPlatform;
    const keyStatus = $('#riot-key-status'); if (keyStatus) keyStatus.textContent = riotConfigured ? 'Clave conectada en este servidor.' : 'La clave se conserva solo mientras el servidor esté abierto; no se guarda en el sitio.';
    const syncButton = document.querySelector('[data-action="sync-all"]'); if (syncButton) syncButton.disabled = !riotConfigured;
  } catch {}
}
async function saveRiotConfiguration() {
  const keyInput = $('#riot-key'), key = keyInput.value.trim(), platform = $('#riot-platform').value;
  if (!key && !riotConfigured) { message('Pega primero tu Riot API Key.', true); return; }
  try {
    const status = await api('/api/riot/config', { method: 'POST', body: JSON.stringify({ key, platform }) });
    riotConfigured = status.configured; riotPlatform = status.platform; keyInput.value = '';
    $('#riot-key-status').textContent = 'Clave conectada en este servidor. No se muestra ni se guarda en el sitio.';
    document.querySelector('[data-action="sync-all"]').disabled = false;
    message('Clave conectada. Ya puedes actualizar los perfiles.');
  } catch (e) { message(e.message, true); }
}
async function syncRiotPlayers(player = null) {
  if (unsavedChanges) {
    if (!confirm('Hay cambios del torneo sin guardar. ¿Quieres guardarlos antes de sincronizar?')) return;
    try { await api('/api/save', { method: 'POST', body: JSON.stringify(tournament) }); unsavedChanges = false; }
    catch (e) { message(`No pude guardar los cambios: ${e.message}`, true); return; }
  }
  const status = $('#riot-sync-status');
  const buttons = [...document.querySelectorAll('[data-action="sync-all"], [data-action="sync-player"]')];
  const playerName = player ? decodeURIComponent(player) : null;
  buttons.forEach(b => b.disabled = true); status.textContent = playerName ? `Actualizando a ${playerName}…` : 'Actualizando todos los jugadores…'; status.classList.remove('error');
  try {
    const result = await api('/api/riot/sync', { method: 'POST', body: JSON.stringify(playerName ? { player: playerName } : { all: true }) });
    await loadData();
    const failed = result.results.filter(r => !r.ok);
    const details = failed.slice(0, 5).map(r => `${r.player}: ${r.error}`).join(' · ');
    status.textContent = `${result.updated} de ${result.total} jugadores actualizados.${result.rateLimited ? ' Riot alcanzó el límite; espera antes de volver a sincronizar.' : ''}${details ? ` No actualizados: ${details}` : ''}`;
    if (failed.length) status.classList.add('error');
  } catch (e) { status.textContent = e.message; status.classList.add('error'); }
  finally { await loadRiotStatus(); buttons.forEach(b => b.disabled = !riotConfigured); }
}
async function loadData() {
  try { tournament = await api('/api/data'); tournament.POINTS ||= {}; tournament.ROLES ||= {}; tournament.LOSER_SEMIS ||= [['Perdedor SF 1', 'Perdedor SF 2', null, null]]; tournament.LOSER_FINAL ||= [['Perdedor Final', 'Ganador LB 1', null, null]]; tournament.GRAND_FINAL ||= [['Ganador Final', 'Ganador LB 2', null, null]]; tournament.TEAMS.forEach(t => { tournament.POINTS[t.id] ??= 0; }); unsavedChanges = false; render(); message('Datos cargados.'); }
  catch (e) { message(e.message, true); }
}
function showEditor() { $('#login-panel').classList.add('hidden'); $('#editor-panel').classList.remove('hidden'); $('#logout').classList.remove('hidden'); loadData(); loadRiotStatus(); }
async function checkSession() { try { if ((await api('/api/auth')).authenticated) showEditor(); } catch {} }
$('#login-form').addEventListener('submit', async event => {
  event.preventDefault(); const formElement = event.currentTarget; const form = new FormData(formElement);
  try { await api('/api/login', { method: 'POST', body: JSON.stringify({ username: form.get('username'), password: form.get('password') }) }); formElement.reset(); $('#login-message').textContent = ''; showEditor(); }
  catch (e) { $('#login-message').textContent = e.message; $('#login-message').classList.add('error'); }
});
$('#save').addEventListener('click', async () => {
  try { await api('/api/save', { method: 'POST', body: JSON.stringify(tournament) }); unsavedChanges = false; message('Cambios guardados. La página pública ya muestra la información actualizada.'); }
  catch (e) { message(e.message, true); }
});
$('#logout').addEventListener('click', async () => { await api('/api/logout', { method: 'POST' }).catch(() => {}); $('#editor-panel').classList.add('hidden'); $('#login-panel').classList.remove('hidden'); $('#logout').classList.add('hidden'); });
checkSession();
