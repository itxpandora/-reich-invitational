async function boot() {
const saved = await fetch('/api/data').then(r => r.ok ? r.json() : null).catch(() => null);
const data = saved || { TORNEO, REGION, BO, TEAMS, ICONS, RANKS, MASTERY, ROLES, FECHAS, SEMIS, FINAL, LOSER_SEMIS, LOSER_FINAL, GRAND_FINAL, POINTS };
const { TORNEO: tournamentName, REGION: region, BO: bestOf, TEAMS: teams, ICONS: icons, RANKS: ranks, MASTERY: masteryData, ROLES: roles = {}, FECHAS: dates, SEMIS: semifinals, FINAL: finalMatch, LOSER_SEMIS: loserSemifinals = [['Perdedor SF 1', 'Perdedor SF 2', null, null]], LOSER_FINAL: loserFinal = [['Perdedor Final', 'Ganador LB 1', null, null]], GRAND_FINAL: grandFinal = [['Ganador Final', 'Ganador LB 2', null, null]], POINTS: points } = data;
const P = document.body.dataset.p, main = document.querySelector('main');
const T = Object.fromEntries(teams.map(t => [t.id, t])), tm = id => T[id] || { name: id };
const ROLE_INFO = { TOP: ['TOP', 'top'], JG: ['JG', 'jungle'], MID: ['MID', 'middle'], ADC: ['ADC', 'bottom'], SUPP: ['SUPP', 'utility'] };
const ROLE_ICON_ROOT = 'https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-parties/global/default/';
const roleBadge = playerName => {
  const role = ROLE_INFO[roles[playerName]];
  return role ? `<span class="riot-role-badge" title="Posición ${role[0]} · icono del cliente de League of Legends"><img src="${ROLE_ICON_ROOT}icon-position-${role[1]}.png" alt="" onerror="this.remove()"><span>${role[0]}</span></span>` : '';
};
const ini = n => n.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase();
const logo = t => `<span class="logo"><b>${ini(t.name)}</b>${t.logo ? `<img src="${t.logo}" alt="" onload="this.previousElementSibling.remove()" onerror="this.remove()">` : ''}</span>`;
const parse = p => { const i = p.lastIndexOf('#'); return i < 0 ? [p, ''] : [p.slice(0, i), p.slice(i + 1)]; };
const lg = (n, g) => `https://www.leagueofgraphs.com/summoner/${region}/${encodeURIComponent(n).replace(/%20/g, '+')}-${encodeURIComponent(g)}`;
let V = '15.1.1';

document.body.insertAdjacentHTML('afterbegin', `<header><a class="brand" href="index.html">${tournamentName.replace(/^(\S+)/, '<b>$1</b>')}</a><nav><a href="index.html" class="${P != 't' ? 'on' : ''}">Equipos</a><a href="torneo.html" class="${P == 't' ? 'on' : ''}">Torneo</a><a href="admin.html">Administrar</a></nav></header>`);

const TIERS = { IRON: ['Hierro', '#7a6e66'], BRONZE: ['Bronce', '#a0673c'], SILVER: ['Plata', '#9aa4b2'], GOLD: ['Oro', '#e0b13a'], PLATINUM: ['Platino', '#3fb5a8'], EMERALD: ['Esmeralda', '#2fbf71'], DIAMOND: ['Diamante', '#5b8def'], MASTER: ['Maestro', '#b361e0'], GRANDMASTER: ['Gran Maestro', '#e05252'], CHALLENGER: ['Challenger', '#4fd1e8'] };
const RK = { ...(typeof ranks === 'undefined' ? {} : ranks), ...(typeof RANK_OVERRIDES === 'undefined' ? {} : RANK_OVERRIDES) }; // ranks lo completa icons.js; RANK_OVERRIDES está en ranks.js
const MS = typeof masteryData === 'undefined' ? {} : masteryData;
const RANK_IMG = 'https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests/';
const crest = t => RANK_IMG + t.toLowerCase() + (t == 'EMERALD' ? '.svg' : '.png'); // Esmeralda solo existe en svg

const rankInfo = p => {
  const [tier, div] = RK[p] || [], ti = TIERS[tier], apex = ['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(tier);
  return { img: ti ? crest(tier) : RANK_IMG + 'unranked.png', text: ti ? ti[0] + (apex || !div ? '' : ' ' + div) : 'Sin rango', c: ti ? ti[1] : '#3a4356' };
};
const photo = (p, n) => {
  const ic = icons[p];
  return `<span class="logo photo"><b>${ini(n)}</b>${ic ? `<img src="https://ddragon.leagueoflegends.com/cdn/${V}/img/profileicon/${ic}.png" alt="" onerror="this.remove()">` : ''}</span>`;
};

const player = p => {
  const [n, g] = parse(p), [tier, div] = RK[p] || [], ti = TIERS[tier];
  const apex = ['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(tier), vac = n == 'Vacante';
  return `<div class="banner" style="--c:${ti ? ti[1] : '#3a4356'}">
    <div class="rank"><img src="${ti ? crest(tier) : RANK_IMG + 'unranked.png'}" alt="" onerror="this.remove()"><b>${ti ? ti[0] + (apex || !div ? '' : ' ' + div) : 'Sin rango'}</b></div>
    ${g ? `<a class="pl" href="jugador.html?p=${encodeURIComponent(p)}" title="Ver campeones">${photo(p, n)}</a>` : photo(p, n)}
    <div class="pname${n.length > 11 ? ' long' : ''}">${n}<small>${g ? '#' + g : vac ? 'Puesto libre' : 'Por completar'}</small></div>
    <div class="player-links">${g ? `<a class="btn" href="${lg(n, g)}" target="_blank" rel="noopener">League of Graphs ↗</a>` : `<span class="btn off">${vac ? 'Vacante' : 'Próximamente'}</span>`}${roleBadge(p)}</div>
  </div>`;
};

// Badge de maestría: oficiales de Riot. Orden: assets/mastery-nuevos/N.png (los actuales, ver mastery-icons.js) → assets/mastery/N.png → repositorio público de respaldo. Del nivel 10 en adelante se muestra el 10 con el nivel en la placa dorada
const MASTERY_FALLBACK = 'https://raw.githubusercontent.com/noxelisdev/LoL_DDragon/master/extras/championmastery/levels/';
const mastery = lv => {
  const n = Math.min(lv, 10), rest = [`assets/mastery/${n}.png`, `${MASTERY_FALLBACK}mastery-${n}.png`].join('|');
  return `<span class="mb"><img src="assets/mastery-nuevos/${n}.png" alt="" data-s="${rest}" onerror="var s=(this.dataset.s||'').split('|').filter(Boolean);if(s.length){this.dataset.s=s.slice(1).join('|');this.src=s[0]}else this.remove()"><i>${lv}</i></span>`;
};
const champ = ([id, name, lv, pts]) => `<div class="card champ"><img class="cimg" src="https://ddragon.leagueoflegends.com/cdn/${V}/img/champion/${id}.png" alt="" onerror="this.style.visibility='hidden'"><b>${name}</b>${mastery(lv)}<small>${pts.toLocaleString('es-UY')} pts</small></div>`;

function jugador() {
  const p = new URLSearchParams(location.search).get('p') || '', [n, g] = parse(p), team = teams.find(t => t.players.includes(p));
  main.classList.add('wide');
  if (!team || !g) { main.innerHTML = '<h1>Jugador no encontrado</h1>'; return; }
  document.title = `${n} · ${tournamentName}`;
  const list = MS[p] || [], rk = rankInfo(p);
  main.innerHTML = `<a class="back" href="equipo.html?t=${team.id}">← ${team.name}</a>
    <div class="phead" style="--c:${rk.c}">${photo(p, n)}<div class="pinfo"><h1>${n}</h1><div class="tagline">#${g}</div><a class="btn sm" href="${lg(n, g)}" target="_blank" rel="noopener">League of Graphs ↗</a></div><div class="prank"><img src="${rk.img}" alt="" onerror="this.remove()"><b>${rk.text}</b></div></div>
    <h2>Campeones más jugados</h2>
    ${list.length ? `<div class="champs">${list.map(champ).join('')}</div>` : '<p class="mu">Todavía no hay datos de maestría de este jugador.</p>'}`;
}

const matchOutcome = (list, index, winner) => {
  const row = list?.[index], a = row?.[2], b = row?.[3];
  if (a == null || b == null || Number(a) === Number(b)) return null;
  const firstWon = Number(a) > Number(b);
  return row[firstWon === winner ? 0 : 1];
};
function participant(slot, depth = 0) {
  const label = String(slot ?? '').trim();
  if (T[label]) return T[label];
  if (!label || depth > 6) return { name: label };
  const norm = label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
  const place = norm.match(/^(\d+)[°º]?\s*puesto$/);
  if (place) {
    const sorted = [...teams].sort((a, b) => (Number(points?.[b.id]) || 0) - (Number(points?.[a.id]) || 0) || a.name.localeCompare(b.name));
    return sorted[Number(place[1]) - 1] || { name: label };
  }
  const sf = norm.match(/^(ganador|perdedor)(?: de)? (?:sf|semifinal)\s*(\d+)$/);
  if (sf) {
    const slotValue = matchOutcome(semifinals, Number(sf[2]) - 1, sf[1] === 'ganador');
    return slotValue == null ? { name: label } : participant(slotValue, depth + 1);
  }
  const lb = norm.match(/^(ganador|perdedor)(?: de)? (?:lb|loser(?: bracket)?)\s*(\d+)$/);
  if (lb) {
    const source = Number(lb[2]) === 1 ? loserSemifinals : loserFinal;
    const slotValue = matchOutcome(source, 0, lb[1] === 'ganador');
    return slotValue == null ? { name: label } : participant(slotValue, depth + 1);
  }
  const final = norm.match(/^(ganador|perdedor)(?: de)? final(?: de ganadores)?$/);
  if (final) {
    const slotValue = matchOutcome(finalMatch, 0, final[1] === 'ganador');
    return slotValue == null ? { name: label } : participant(slotValue, depth + 1);
  }
  return { name: label };
}
const match = (a, b, bo, sa, sb) => `<div class="m"><span class="bo">Bo${bo}</span>${[[participant(a), sa, sa != null && sb != null && sa > sb], [participant(b), sb, sa != null && sb != null && sb > sa]].map(([x, s, won]) => `<div class="side${won ? ' won' : s != null && sa != null && sb != null ? ' lost' : ''}">${x.id ? `<a href="equipo.html?t=${x.id}">${logo(x)}${x.name}</a>` : `<span class="tbd">${x.name}</span>`}<em>${s ?? ''}</em></div>`).join('')}</div>`;
const round = (title, list = [], bo) => `<div class="col"><h3>${title}</h3>${list.map(([a, b, x, y]) => match(a, b, bo, x, y)).join('') || '<p class="mu">Pendiente</p>'}</div>`;
const standings = () => {
  const rows = [...teams].sort((a, b) => (Number(points?.[b.id]) || 0) - (Number(points?.[a.id]) || 0) || a.name.localeCompare(b.name));
  return `<section class="standings"><h2>Tabla de posiciones</h2><div class="standings-wrap"><table><thead><tr><th>Pos.</th><th>Equipo</th><th>Puntos</th></tr></thead><tbody>${rows.map((t, i) => `<tr class="${i === 0 ? 'leader' : ''}"><td>${i + 1}</td><td><a class="standing-team" href="equipo.html?t=${t.id}">${logo(t)}${t.name}</a></td><td class="standing-points">${Number(points?.[t.id]) || 0}</td></tr>`).join('')}</tbody></table></div></section>`;
};

function render() {
  if (P == 'i') {
    document.title = `Equipos · ${tournamentName}`;
    main.innerHTML = `<h1>Equipos</h1><div class="grid">${teams.map(t => `<a class="card team" href="equipo.html?t=${t.id}">${logo(t)}${t.name}</a>`).join('')}</div>`;
  } else if (P == 'e') {
    main.classList.add('wide');
    const t = T[new URLSearchParams(location.search).get('t')];
    document.title = `${t ? t.name : 'Equipo'} · ${tournamentName}`;
    const orderedPlayers = t ? t.players.map((name, index) => ({ name, index })).sort((a, b) => (['TOP','JG','MID','ADC','SUPP'].indexOf(roles[a.name]) < 0 ? 99 : ['TOP','JG','MID','ADC','SUPP'].indexOf(roles[a.name])) - (['TOP','JG','MID','ADC','SUPP'].indexOf(roles[b.name]) < 0 ? 99 : ['TOP','JG','MID','ADC','SUPP'].indexOf(roles[b.name])) || a.index - b.index).map(entry => entry.name) : [];
    main.innerHTML = t ? `<h1 class="head">${logo(t)}${t.name}</h1><div class="banners">${orderedPlayers.map(player).join('')}</div>` : '<h1>Equipo no encontrado</h1>';
  } else if (P == 'j') {
    jugador();
  } else {
    document.title = `Torneo · ${tournamentName}`;
    main.innerHTML = `<h1>Torneo</h1>${standings()}<h2>Fase regular</h2><div class="fechas">${dates.map((f, i) => `<section class="card"><h3>Fecha ${i + 1}</h3>${f.map(([a, b, x, y]) => match(a, b, bestOf.fecha, x, y)).join('')}</section>`).join('')}</div><h2>Playoffs</h2><section class="upper-playoffs"><div class="bracket">${round('Semifinales', semifinals, bestOf.semis)}${round('Final de ganadores', finalMatch, bestOf.final)}${round('Final real', grandFinal, bestOf.final)}</div></section><section class="loser-bracket"><div class="loser-heading"><span>LOSER BRACKET</span><small>CUADRO DE PERDEDORES · SEGUNDA OPORTUNIDAD</small></div><div class="bracket">${round('Cruce de perdedores', loserSemifinals, bestOf.semis)}${round('Final de perdedores', loserFinal, bestOf.semis)}<div class="loser-advance"><b>CLASIFICACIÓN</b><span>El ganador de la loser bracket avanza a la final real.</span></div></div></section>`;
  }
}
fetch('https://ddragon.leagueoflegends.com/api/versions.json').then(r => r.json()).then(v => { V = v[0]; }).catch(() => {}).finally(render);
}
boot();
