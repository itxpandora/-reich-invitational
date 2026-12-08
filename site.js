const P = document.body.dataset.p, main = document.querySelector('main');
const T = Object.fromEntries(TEAMS.map(t => [t.id, t])), tm = id => T[id] || { name: id };
const ini = n => n.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase();
const logo = t => `<span class="logo"><b>${ini(t.name)}</b>${t.logo ? `<img src="${t.logo}" alt="" onload="this.previousElementSibling.remove()" onerror="this.remove()">` : ''}</span>`;
const parse = p => { const i = p.lastIndexOf('#'); return i < 0 ? [p, ''] : [p.slice(0, i), p.slice(i + 1)]; };
const lg = (n, g) => `https://www.leagueofgraphs.com/summoner/${REGION}/${encodeURIComponent(n).replace(/%20/g, '+')}-${encodeURIComponent(g)}`;
let V = '15.1.1';

document.body.insertAdjacentHTML('afterbegin', `<header><a class="brand" href="index.html">${TORNEO.replace(/^(\S+)/, '<b>$1</b>')}</a><nav><a href="index.html" class="${P != 't' ? 'on' : ''}">Equipos</a><a href="torneo.html" class="${P == 't' ? 'on' : ''}">Torneo</a></nav></header>`);

const TIERS = { IRON: ['Hierro', '#7a6e66'], BRONZE: ['Bronce', '#a0673c'], SILVER: ['Plata', '#9aa4b2'], GOLD: ['Oro', '#e0b13a'], PLATINUM: ['Platino', '#3fb5a8'], EMERALD: ['Esmeralda', '#2fbf71'], DIAMOND: ['Diamante', '#5b8def'], MASTER: ['Maestro', '#b361e0'], GRANDMASTER: ['Gran Maestro', '#e05252'], CHALLENGER: ['Challenger', '#4fd1e8'] };
const RK = { ...(typeof RANKS === 'undefined' ? {} : RANKS), ...(typeof RANK_OVERRIDES === 'undefined' ? {} : RANK_OVERRIDES) }; // RANKS lo completa icons.js; RANK_OVERRIDES está en ranks.js
const MS = typeof MASTERY === 'undefined' ? {} : MASTERY;
const RANK_IMG = 'https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests/';
const crest = t => RANK_IMG + t.toLowerCase() + (t == 'EMERALD' ? '.svg' : '.png'); // Esmeralda solo existe en svg

const rankInfo = p => {
  const [tier, div] = RK[p] || [], ti = TIERS[tier], apex = ['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(tier);
  return { img: ti ? crest(tier) : RANK_IMG + 'unranked.png', text: ti ? ti[0] + (apex || !div ? '' : ' ' + div) : 'Sin rango', c: ti ? ti[1] : '#3a4356' };
};
const photo = (p, n) => {
  const ic = ICONS[p];
  return `<span class="logo photo"><b>${ini(n)}</b>${ic ? `<img src="https://ddragon.leagueoflegends.com/cdn/${V}/img/profileicon/${ic}.png" alt="" onerror="this.remove()">` : ''}</span>`;
};

const player = p => {
  const [n, g] = parse(p), [tier, div] = RK[p] || [], ti = TIERS[tier];
  const apex = ['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(tier), vac = n == 'Vacante';
  return `<div class="banner" style="--c:${ti ? ti[1] : '#3a4356'}">
    <div class="rank"><img src="${ti ? crest(tier) : RANK_IMG + 'unranked.png'}" alt="" onerror="this.remove()"><b>${ti ? ti[0] + (apex || !div ? '' : ' ' + div) : 'Sin rango'}</b></div>
    ${g ? `<a class="pl" href="jugador.html?p=${encodeURIComponent(p)}" title="Ver campeones">${photo(p, n)}</a>` : photo(p, n)}
    <div class="pname${n.length > 11 ? ' long' : ''}">${n}<small>${g ? '#' + g : vac ? 'Puesto libre' : 'Por completar'}</small></div>
    ${g ? `<a class="btn" href="${lg(n, g)}" target="_blank" rel="noopener">League of Graphs ↗</a>` : `<span class="btn off">${vac ? 'Vacante' : 'Próximamente'}</span>`}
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
  const p = new URLSearchParams(location.search).get('p') || '', [n, g] = parse(p), team = TEAMS.find(t => t.players.includes(p));
  main.classList.add('wide');
  if (!team || !g) { main.innerHTML = '<h1>Jugador no encontrado</h1>'; return; }
  document.title = `${n} · ${TORNEO}`;
  const list = MS[p] || [], rk = rankInfo(p);
  main.innerHTML = `<a class="back" href="equipo.html?t=${team.id}">← ${team.name}</a>
    <div class="phead" style="--c:${rk.c}">${photo(p, n)}<div class="pinfo"><h1>${n}</h1><div class="tagline">#${g}</div><a class="btn sm" href="${lg(n, g)}" target="_blank" rel="noopener">League of Graphs ↗</a></div><div class="prank"><img src="${rk.img}" alt="" onerror="this.remove()"><b>${rk.text}</b></div></div>
    <h2>Campeones más jugados</h2>
    ${list.length ? `<div class="champs">${list.map(champ).join('')}</div>` : '<p class="mu">Todavía no hay datos de maestría de este jugador.</p>'}`;
}

const match = (a, b, bo, sa, sb) => `<div class="m"><span class="bo">Bo${bo}</span>${[[tm(a), sa], [tm(b), sb]].map(([x, s]) => `<div class="side">${x.id ? `<a href="equipo.html?t=${x.id}">${logo(x)}${x.name}</a>` : `<span class="tbd">${x.name}</span>`}<em>${s ?? ''}</em></div>`).join('')}</div>`;
const round = (title, list, bo) => `<div class="col"><h3>${title}</h3>${list.map(([a, b, x, y]) => match(a, b, bo, x, y)).join('')}</div>`;

function render() {
  if (P == 'i') {
    document.title = `Equipos · ${TORNEO}`;
    main.innerHTML = `<h1>Equipos</h1><div class="grid">${TEAMS.map(t => `<a class="card team" href="equipo.html?t=${t.id}">${logo(t)}${t.name}</a>`).join('')}</div>`;
  } else if (P == 'e') {
    main.classList.add('wide');
    const t = T[new URLSearchParams(location.search).get('t')];
    document.title = `${t ? t.name : 'Equipo'} · ${TORNEO}`;
    main.innerHTML = t ? `<h1 class="head">${logo(t)}${t.name}</h1><div class="banners">${t.players.map(player).join('')}</div>` : '<h1>Equipo no encontrado</h1>';
  } else if (P == 'j') {
    jugador();
  } else {
    document.title = `Torneo · ${TORNEO}`;
    main.innerHTML = `<h1>Torneo</h1><h2>Fase regular</h2><div class="fechas">${FECHAS.map((f, i) => `<section class="card"><h3>Fecha ${i + 1}</h3>${f.map(([a, b, x, y]) => match(a, b, BO.fecha, x, y)).join('')}</section>`).join('')}</div><h2>Playoffs</h2><div class="bracket">${round('Semifinales', SEMIS, BO.semis)}${round('Final', FINAL, BO.final)}</div>`;
  }
}
fetch('https://ddragon.leagueoflegends.com/api/versions.json').then(r => r.json()).then(v => { V = v[0]; }).catch(() => {}).finally(render);
