/* =====================================================================
   Plan de com Activation C1 — Saramba Manorina
   Site statique : le plan est lu dans data/plan.json.
   À l'ouverture : Lecteur (consultation seule) ou Administrateur.
   L'administrateur confirme chaque modification (avant / après) ; les
   modifications confirmées sont publiées en déposant le nouveau
   data/plan.json sur GitHub. L'historique est dans ce fichier et chaque
   entrée peut être restaurée.
   ===================================================================== */
{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const unesc = s => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const col = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#7CB342';
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const AC = window.APP_CONFIG || {};
const PAL = ['#007E3A', '#1F7A8C', '#7CB342', '#E8892B', '#A8843F', '#C0392B', '#3D3D3D'];
const DEF = { titre: AC.titre || 'Plan de communication · Activation C1', piliers: [], canaux: [], teams: [], formats: [], vecteurs: [],
  jours: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'], boost: ['Oui', 'Non', '--'], semaines: [], devise: 'Ar' };
const FIELDS = ['pilier', 'message', 'canal', 'format', 'vecteur', 'boost', 'team', 'jour', 'nbJours', 'budget', 'observations', 'semaines', 'faites', 'ordre'];
const LABEL = { pilier: 'Pilier', message: 'Message', canal: 'Canal', format: 'Format', vecteur: 'Vecteur', boost: 'Boost', team: 'Team', jour: 'Jour',
  nbJours: 'Nb jours', budget: 'Budget', observations: 'Observations', semaines: 'Semaines', faites: 'Réalisées' };
const CFGLABEL = { titre: 'Titre', piliers: 'Piliers', semaines: 'Semaines', canaux: 'Canaux', teams: 'Teams', formats: 'Formats', vecteurs: 'Vecteurs', jours: 'Jours', boost: 'Boost', devise: 'Devise' };
const TYPES = { modification: 'Modification', creation: 'Nouvelle action', suppression: 'Suppression', parametres: 'Paramètres' };
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MOISL = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const VIEWS = ['chronologie', 'semaine', 'synthese', 'historique'];
const DRAFT_KEY = 'sm-plan-brouillon';

const S = { plan: null, err: '', role: LS.get('sm-plan-role', null), changes: LS.get(DRAFT_KEY, []), rebased: 0,
  view: 'chronologie', f: LS.get('sm-plan-filtres', { q: '', p: '', c: '', t: '' }), week: null, hn: 40 };
if (!Array.isArray(S.changes)) S.changes = [];

/* ---------- dépôt GitHub ---------- */
const depot = (() => {
  if (AC.depot) return AC.depot.replace(/^https?:\/\/github\.com\//, '').replace(/\/+$/, '');
  const h = location.hostname;
  if (h.endsWith('.github.io')) { const owner = h.split('.')[0], repo = location.pathname.split('/').filter(Boolean)[0]; return owner + '/' + (repo || h); }
  return '';
})();
const branche = AC.branche || 'main';
const ghUrl = p => depot ? 'https://github.com/' + depot + p : '';

/* ---------- utilitaires ---------- */
const acts = () => S.plan?.actions || [];
const cfg = () => ({ ...DEF, ...(S.plan?.config || {}) });
const piliers = () => (cfg().piliers || []).map(p => ({ ...p, couleur: col(p.couleur) }));
const weeks = () => [...new Set((cfg().semaines || []).filter(w => /^\d{4}-\d{2}-\d{2}$/.test(w)))].sort();
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const wl = w => { const d = pd(w); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
const monday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
const curWeek = () => { const m = monday(); return weeks().includes(m) ? m : null; };
const arr = v => Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
const norm = s => String(s || '').trim().toLowerCase();
const eq = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const uniq = list => [...new Set(list.filter(Boolean).map(s => String(s).trim()).filter(Boolean))];
const first = s => String(s || '').split('\n')[0].trim();
const cut = (s, n = 110) => { s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const nf = new Intl.NumberFormat('fr-FR');
const money = n => (n == null || n === '' || isNaN(n)) ? '—' : nf.format(+n) + ' ' + (cfg().devise || 'Ar');
const moneyShort = n => n >= 1e6 ? (n / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' M' : nf.format(n);
const when = t => { if (!t) return ''; const d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('fr-FR') + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); };
const day = t => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); };
const pilName = id => piliers().find(p => p.id === id)?.nom || id || '—';
const pick = a => { const o = {}; FIELDS.forEach(k => { o[k] = (k === 'semaines' || k === 'faites') ? arr(a?.[k]) : (a?.[k] ?? null); }); return o; };
const diffKeys = (a, b) => FIELDS.filter(k => k !== 'ordre' && !eq(a?.[k], b?.[k]));
const cfgClean = c => { c = { ...DEF, ...(c || {}) }; return { titre: c.titre, piliers: (c.piliers || []).map(p => ({ id: p.id, nom: p.nom, couleur: col(p.couleur) })),
  semaines: [...new Set(arr(c.semaines))].sort(), canaux: c.canaux, teams: c.teams, formats: c.formats, vecteurs: c.vecteurs, jours: c.jours, boost: c.boost, devise: c.devise || 'Ar' }; };
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const chg = (cible, type = 'modification') => S.changes.find(c => c.cible === cible && c.type === type);
const ed = () => S.role === 'admin' && !!S.plan;

function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 4500); }

/* ---------- brouillon ---------- */
function saveDraft() { LS.set(DRAFT_KEY, S.changes); render(); }
/* Recale le brouillon sur la dernière version publiée et retire ce qui y est déjà. */
function rebase() {
  const before = S.changes.length;
  S.changes = S.changes.filter(c => {
    if (c.type === 'modification') { const cur = acts().find(a => a.id === c.cible); if (!cur) return true;
      const k = diffKeys(c.avant, c.apres); return k.length && !k.every(x => eq(pick(cur)[x], c.apres[x])); }
    if (c.type === 'creation') return !acts().some(a => a.id === c.cible);
    if (c.type === 'suppression') return acts().some(a => a.id === c.cible);
    if (c.type === 'parametres') return !eq(cfgClean(S.plan.config), c.apres);
    return false;
  });
  if (S.changes.length !== before) { S.rebased = before - S.changes.length; LS.set(DRAFT_KEY, S.changes); }
}
function conflicts(c) {
  if (c.type === 'modification') { const cur = acts().find(a => a.id === c.cible); if (!cur) return ['Cette action a été supprimée du plan publié.'];
    const k = diffKeys(c.avant, c.apres).filter(x => !eq(pick(cur)[x], c.avant?.[x]));
    return k.length ? ['Modifié aussi entre-temps dans le plan publié : ' + k.map(x => LABEL[x]).join(', ') + '. Votre version remplacera ces champs.'] : []; }
  if (c.type === 'parametres' && !eq(cfgClean(S.plan.config), c.avant)) return ['Les paramètres publiés ont changé depuis : votre version les remplacera.'];
  return [];
}
/* État affiché d'une action : la version publiée + les modifications confirmées non publiées. */
const curState = (list, a) => (list.find(c => c.cible === a.id && c.type === 'modification')?.apres) || pick(a);
/* Renvoie une nouvelle liste de modifications où « patch » est appliqué à l'action a. */
function withModif(list, a, patch, extra) {
  const c = list.find(x => x.cible === a.id && x.type === 'modification'), avant = c ? c.avant : pick(a), apres = { ...(c ? c.apres : pick(a)), ...patch };
  if (patch.pilier && patch.pilier !== (c ? c.apres.pilier : a.pilier) && patch.ordre == null) apres.ordre = nextOrdre(patch.pilier);
  const out = list.filter(x => x !== c);
  if (diffKeys(avant, apres).length || !eq(avant.ordre, apres.ordre)) out.push({ id: c?.id || rid(), type: 'modification', cible: a.id, avant, apres, date: new Date().toISOString(), resume: first(a.message), ...(c?.restaure ? { restaure: c.restaure } : {}), ...(extra || {}) });
  return out;
}
/* Demande de confirmation avant toute modification : montre l'avant / après. */
function confirmDo(titre, previews, label, fn) {
  const html = previews.filter(Boolean).map(c => '<article class="prop"><div class="hd"><b>' + esc(title(c)) + '</b></div><ul>' + lines(c).join('') + '</ul></article>').join('');
  ask(titre, (html ? '<div class="plist">' + html + '</div>' : '') + '<p class="hint" style="margin-top:10px">Une fois publiée, la modification figure dans l’historique et peut y être restaurée.</p>', label, fn, true);
}
function confirmModif(a, patch, after) {
  const cur = curState(S.changes, a), next = { ...cur, ...patch };
  if (!diffKeys(cur, next).length) { toast('Aucun changement.'); after && after(); return; }
  confirmDo('Confirmer la modification ?', [{ type: 'modification', resume: first(a.message), avant: cur, apres: next }], 'Confirmer', () => {
    S.changes = withModif(S.changes, a, patch); saveDraft(); after && after(); toast('Modification enregistrée. Pensez à publier.'); });
}
/* Applique les changements à une copie du plan et renvoie le nouveau plan. */
function applyChanges(plan, list) {
  const p = JSON.parse(JSON.stringify(plan)); p.actions = p.actions || [];
  list.forEach(c => {
    if (c.type === 'modification') { const a = p.actions.find(x => x.id === c.cible); if (a) { diffKeys(c.avant, c.apres).forEach(k => { a[k] = c.apres[k]; }); if (!eq(c.avant?.ordre, c.apres?.ordre)) a.ordre = c.apres.ordre; } }
    else if (c.type === 'creation') p.actions.push({ id: c.cible, ...pick(c.apres) });
    else if (c.type === 'suppression') p.actions = p.actions.filter(x => x.id !== c.cible);
    else if (c.type === 'parametres') p.config = { ...p.config, ...c.apres };
  });
  p.actions.sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0));
  return p;
}

/* ---------- chargement ---------- */
async function load(fresh) {
  const r = await fetch('data/plan.json?t=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const p = await r.json();
  if (!p || !Array.isArray(p.actions)) throw new Error('format');
  return p;
}

/* ---------- navigation ---------- */
function route() {
  let h = location.hash.slice(1); if (!VIEWS.includes(h)) h = 'chronologie';
  S.view = h;
  document.querySelectorAll('.tabs a').forEach(a => a.toggleAttribute('aria-current', a.dataset.v === S.view));
  VIEWS.forEach(v => { $('#v-' + v).hidden = v !== S.view; });
  ['#fp', '#fc', '#ft'].forEach(s => { $(s).hidden = S.view === 'historique'; });
}
addEventListener('hashchange', () => { route(); render(); });

function filtered() {
  const f = S.f, q = norm(f.q);
  return acts().filter(a => (!f.p || a.pilier === f.p) && (!f.c || a.canal === f.c) && (!f.t || a.team === f.t) &&
    (!q || norm([a.message, a.canal, a.format, a.vecteur, a.team, a.observations].join(' ')).includes(q)))
    .sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0) || String(a.id).localeCompare(b.id));
}
function opts(sel, label, vals, cur) {
  sel.innerHTML = '<option value="">' + esc(label) + '</option>' + vals.map(v => '<option value="' + esc(v.v ?? v) + '"' + ((v.v ?? v) === cur ? ' selected' : '') + '>' + esc(v.l ?? v) + '</option>').join('');
}

/* ---------- rendu général ---------- */
function render() {
  const c = cfg(), ws = weeks(), P = piliers();
  $('#ttl').textContent = c.titre || DEF.titre;
  $('#span').textContent = ws.length ? 'Saramba Manorina · ' + ws.length + ' semaines, du ' + pd(ws[0]).getDate() + ' ' + MOISL[pd(ws[0]).getMonth()] + ' ' + pd(ws[0]).getFullYear() +
    ' au ' + pd(ws.at(-1)).getDate() + ' ' + MOISL[pd(ws.at(-1)).getMonth()] + ' ' + pd(ws.at(-1)).getFullYear() : 'Saramba Manorina';
  $('#maj').textContent = S.plan?.majLe ? 'Mis à jour le ' + day(S.plan.majLe) : '';
  document.body.classList.toggle('ro', !ed());
  document.querySelectorAll('.ed').forEach(b => { b.hidden = !ed(); });
  $('#edbar').hidden = S.role !== 'admin';
  const n = S.changes.length;
  $('#edcount').textContent = n ? n + ' modification' + (n > 1 ? 's' : '') + ' confirmée' + (n > 1 ? 's' : '') + ', pas encore publiée' + (n > 1 ? 's' : '') : 'Cliquez une case ou un message pour modifier le plan.';
  $('#edsend').disabled = !n; $('#edlist').hidden = !n;
  $('#role').textContent = S.role === 'admin' ? 'Administrateur' : 'Lecteur'; $('#role').classList.toggle('val', S.role === 'admin');
  opts($('#fp'), 'Tous les piliers', P.map(p => ({ v: p.id, l: p.nom })), S.f.p);
  opts($('#fc'), 'Tous les canaux', uniq([...c.canaux, ...acts().map(a => a.canal)]), S.f.c);
  opts($('#ft'), 'Toutes les teams', uniq([...c.teams, ...acts().map(a => a.team)]), S.f.t);
  if (document.activeElement !== $('#q')) $('#q').value = S.f.q || '';
  const st = $('#stat');
  const m = S.err || (ed() && S.rebased ? S.rebased + ' modification(s) sont maintenant publiées : elles ont quitté la liste « à publier ».' : '');
  st.hidden = !m; st.textContent = m;
  kpis();
  ({ chronologie: renderG, semaine: renderW, synthese: renderS, historique: renderH })[S.view]();
}
function kpis() {
  const ws = weeks(), cw = curWeek(); let plan = 0, done = 0, budget = 0;
  acts().forEach(a => { const s = arr(a.semaines).filter(w => ws.includes(w)), f = arr(a.faites); plan += s.length; done += s.filter(w => f.includes(w)).length; budget += +a.budget || 0; });
  const pc = plan ? Math.round(done / plan * 100) : 0, thisw = cw ? acts().filter(a => arr(a.semaines).includes(cw)).length : '—';
  $('#kpis').innerHTML = [['Actions', acts().length], ['Diffusions prévues', plan], ['Cette semaine', thisw], ['Budget (' + esc(cfg().devise || 'Ar') + ')', moneyShort(budget)]]
    .map(([l, v]) => '<div class="kpi"><b>' + v + '</b><span>' + l + '</span></div>').join('') +
    '<div class="kpi"><b>' + pc + ' %</b><span>Réalisé (' + done + ')</span><div class="bar"><i style="width:' + pc + '%"></i></div></div>';
}

/* ---------- chronologie ---------- */
function renderG() {
  const ws = weeks(), cw = curWeek(), P = piliers(), list = filtered(), gw = $('#gw'), E = ed();
  $('#legend').innerHTML = P.map(p => '<span><i class="sw" style="--c:' + p.couleur + ';opacity:.55"></i>' + esc(p.nom) + '</span>').join('') +
    '<span><i class="sw f" style="--c:#3D3D3D"></i>Réalisée</span>' + (cw ? '<span><i class="sw o"></i>Semaine en cours</span>' : '') +
    (E ? '<span><i class="sw p"></i>Modifié, pas encore publié</span>' : '');
  if (!S.plan) { gw.innerHTML = '<div class="empty">' + (S.err ? esc(S.err) : 'Chargement du plan…') + '</div>'; return; }
  const months = []; ws.forEach(w => { const d = pd(w), k = d.getFullYear() + '-' + d.getMonth(), l = months.at(-1); if (l && l.k === k) l.n++; else months.push({ k, n: 1, l: MOIS[d.getMonth()] + ' ' + String(d.getFullYear()).slice(2) }); });
  const ncol = 5 + ws.length;
  let h = '<table class="g"><thead><tr><th class="stk" rowspan="2">Message clé · canal · format</th><th class="c2" rowspan="2">Team</th><th class="c3" rowspan="2">Jour</th><th class="c3" rowspan="2">Nb j.</th><th class="c4" rowspan="2" style="text-align:right">Budget</th>' +
    months.map((m, i) => '<th class="m ' + (i % 2 ? 'b' : 'a') + '" colspan="' + m.n + '">' + esc(m.l) + '</th>').join('') + '</tr><tr>' +
    ws.map(w => '<th class="w' + (w === cw ? ' cur' : '') + '" scope="col">' + wl(w) + '</th>').join('') + '</tr></thead><tbody>';
  const creations = E ? S.changes.filter(c => c.type === 'creation') : [];
  const groups = P.map(p => ({ p, rows: list.filter(a => a.pilier === p.id), news: creations.filter(c => c.apres?.pilier === p.id) }));
  const orphan = list.filter(a => !P.some(p => p.id === a.pilier));
  if (orphan.length) groups.push({ p: { id: '', nom: 'Sans pilier', couleur: '#3D3D3D' }, rows: orphan, news: [] });
  const filtering = S.f.p || S.f.c || S.f.t || S.f.q;
  groups.forEach(({ p, rows, news }) => {
    if (!rows.length && !news.length && filtering) return;
    h += '<tr class="grp" style="--c:' + p.couleur + '"><td class="stk"><h3>' + esc(p.nom) + '</h3><span class="n">' + rows.length + ' action' + (rows.length > 1 ? 's' : '') + '</span>' +
      (E && p.id ? '<button class="ad" data-add="' + esc(p.id) + '" type="button">+ Ajouter</button>' : '') + '</td><td colspan="' + (ncol - 1) + '"></td></tr>';
    rows.forEach(a => {
      const s = arr(a.semaines), f = arr(a.faites), pm = E ? chg(a.id) : null, pdl = E ? chg(a.id, 'suppression') : null;
      const ps = pm ? arr(pm.apres.semaines) : s, pf = pm ? arr(pm.apres.faites) : f, v = pm ? pm.apres : a;
      h += '<tr style="--c:' + p.couleur + '" data-id="' + esc(a.id) + '"><td class="stk"><button class="msg" type="button" data-edit="' + esc(a.id) + '">' + esc(v.message || '(sans message)') + '</button><div class="meta">' +
        (v.canal ? '<span class="chip">' + esc(v.canal) + '</span>' : '') + (v.format ? '<span>' + esc(v.format) + '</span>' : '') + (v.vecteur ? '<span>' + esc(v.vecteur) + '</span>' : '') +
        (v.boost === 'Oui' ? '<span class="chip boost">Boost</span>' : '') + (pm ? '<span class="chip wait">Modifiée, à publier</span>' : '') + (pdl ? '<span class="chip del">Suppression à publier</span>' : '') + '</div></td>' +
        '<td class="c2">' + esc(v.team) + '</td><td class="c3">' + esc(v.jour) + '</td><td class="c3">' + esc(v.nbJours ?? '') + '</td><td class="c4">' + (v.budget ? esc(nf.format(v.budget)) : '') + '</td>' +
        ws.map(w => {
          const on = s.includes(w), dn = on && f.includes(w), pon = ps.includes(w), pdn = pon && pf.includes(w);
          let cl = 'w' + (on ? ' on' : '') + (dn ? ' done' : '') + (w === cw ? ' cur' : '');
          if (pm) { if (pon && !on) cl += ' padd' + (pdn ? ' pdone' : ''); else if (!pon && on) cl += ' prem'; else if (pdn && !dn) cl += ' pdone'; }
          return '<td class="' + cl + '"><button type="button" data-w="' + w + '" aria-label="' + wl(w) + ' ' + (dn ? 'réalisée' : on ? 'prévue' : 'libre') + '"' + (E ? '' : ' tabindex="-1"') + '></button></td>';
        }).join('') + '</tr>';
    });
    news.forEach(c => { const s = arr(c.apres.semaines);
      h += '<tr class="ghost" style="--c:' + p.couleur + '"><td class="stk"><button class="msg" type="button" data-new="' + esc(c.cible) + '">' + esc(c.apres.message || '') + '</button><div class="meta"><span class="chip wait">Nouvelle action, à publier</span>' +
        (c.apres.canal ? '<span>' + esc(c.apres.canal) + '</span>' : '') + '</div></td><td class="c2">' + esc(c.apres.team) + '</td><td class="c3">' + esc(c.apres.jour) + '</td><td class="c3">' + esc(c.apres.nbJours ?? '') + '</td><td class="c4">' + (c.apres.budget ? esc(nf.format(c.apres.budget)) : '') + '</td>' +
        ws.map(w => '<td class="w' + (s.includes(w) ? ' padd' : '') + (w === cw ? ' cur' : '') + '"><button type="button" tabindex="-1" aria-hidden="true" disabled></button></td>').join('') + '</tr>'; });
  });
  const tot = ws.map(w => list.filter(a => arr(a.semaines).includes(w)).length), bt = list.reduce((x, a) => x + (+a.budget || 0), 0);
  h += '</tbody><tfoot><tr><td class="stk">Diffusions / semaine · budget</td><td class="c2"></td><td class="c3"></td><td class="c3"></td><td class="c4">' + esc(nf.format(bt)) + '</td>' +
    tot.map((t, i) => '<td class="' + (ws[i] === cw ? 'w cur' : 'w') + '" style="height:auto">' + (t || '') + '</td>').join('') + '</tr></tfoot></table>';
  const sl = gw.scrollLeft, stp = gw.scrollTop; gw.innerHTML = h; gw.scrollLeft = sl; gw.scrollTop = stp;
  if (!renderG.did && cw) { renderG.did = 1; const th = gw.querySelector('th.w.cur'); if (th && th.offsetLeft + th.offsetWidth > gw.clientWidth) gw.scrollLeft = Math.max(0, th.offsetLeft - gw.querySelector('thead .stk').offsetWidth - 90); }
}
$('#gw').addEventListener('click', e => {
  const o = e.target.closest('[data-edit]'); if (o) return openDrawer(o.dataset.edit);
  const nw = e.target.closest('[data-new]'); if (nw) return openDrawer(null, null, nw.dataset.new);
  const ad = e.target.closest('[data-add]'); if (ad) return openDrawer(null, ad.dataset.add);
  const b = e.target.closest('button[data-w]'); if (!b || !ed()) return;
  const a = acts().find(x => x.id === b.closest('tr').dataset.id); if (!a) return;
  const st = curState(S.changes, a), w = b.dataset.w;
  let s = arr(st.semaines), f = arr(st.faites);
  if (!s.includes(w)) s = [...s, w].sort(); else if (!f.includes(w)) f = [...f, w].sort(); else { s = s.filter(x => x !== w); f = f.filter(x => x !== w); }
  confirmModif(a, { semaines: s, faites: f });
});

/* ---------- description lisible d'un changement ---------- */
const fmtVal = (k, v) => k === 'budget' ? money(v) : k === 'pilier' ? pilName(v) : (v == null || v === '') ? '(vide)' : cut(v);
function listDiff(a, b, f = x => x) { const A = arr(a), B = arr(b), add = B.filter(x => !A.includes(x)), rem = A.filter(x => !B.includes(x));
  return [add.length ? 'ajout ' + add.map(f).join(', ') : '', rem.length ? 'retrait ' + rem.map(f).join(', ') : ''].filter(Boolean).join(' · '); }
function lines(c) {
  const li = (lab, av, ap) => '<li>' + esc(lab) + ' : <span class="av">' + esc(av) + '</span> → <span class="ap">' + esc(ap) + '</span></li>';
  if (c.type === 'creation') { const a = c.apres || {};
    return ['<li>Nouvelle action : <span class="ap">' + esc(cut(a.message)) + '</span></li>', '<li>' + esc([pilName(a.pilier), a.canal, a.format, a.team, a.jour].filter(Boolean).join(' · ')) + '</li>',
      arr(a.semaines).length ? '<li>Semaines : ' + esc(arr(a.semaines).map(wl).join(', ')) + '</li>' : '', a.budget ? '<li>Budget : ' + esc(money(a.budget)) + '</li>' : ''].filter(Boolean); }
  if (c.type === 'suppression') return ['<li>Retirer du plan : <span class="av">' + esc(cut(c.avant?.message)) + '</span>' + (c.avant?.canal ? ' (' + esc(c.avant.canal) + ')' : '') + '</li>'];
  if (c.type === 'parametres') { const a = c.avant || {}, b = c.apres || {};
    return Object.keys(CFGLABEL).filter(k => !eq(a[k], b[k])).map(k => {
      if (k === 'semaines') return '<li>Semaines : ' + esc(listDiff(a[k], b[k], wl)) + '</li>';
      if (k === 'piliers') return '<li>Piliers : ' + esc((b[k] || []).map(x => x.nom).join(', ')) + '</li>';
      if (Array.isArray(b[k])) return '<li>' + esc(CFGLABEL[k]) + ' : ' + esc(listDiff(a[k], b[k])) + '</li>';
      return li(CFGLABEL[k], a[k] ?? '', b[k] ?? '');
    }); }
  return diffKeys(c.avant, c.apres).map(k => (k === 'semaines' || k === 'faites')
    ? '<li>' + esc(LABEL[k]) + ' : ' + esc(listDiff(c.avant?.[k], c.apres?.[k], wl)) + '</li>'
    : li(LABEL[k], fmtVal(k, c.avant?.[k]), fmtVal(k, c.apres?.[k])));
}
const title = c => (TYPES[c.type] || c.type) + (c.type === 'parametres' ? '' : ' · ' + cut(first(c.resume || c.apres?.message || c.avant?.message), 80));

/* ---------- historique & restauration ---------- */
function renderH() {
  const E = ed();
  $('#pending').innerHTML = E && S.changes.length ? '<div class="pend"><h3>À publier (' + S.changes.length + ')</h3><p class="hint" style="margin-bottom:10px">Modifications confirmées, visibles seulement sur cet appareil tant qu’elles ne sont pas publiées.</p><div class="plist">' +
    S.changes.map(c => '<article class="prop"><div class="hd">' + (c.restaure ? '<span class="pill rest">Restauration</span>' : '') + '<b>' + esc(title(c)) + '</b></div><ul>' + lines(c).join('') + '</ul>' +
      conflicts(c).map(t => '<div class="warn">' + esc(t) + '</div>').join('') +
      '<div class="row"><button class="btn sm" type="button" data-undo="' + esc(c.id) + '">Annuler cette modification</button></div></article>').join('') +
    '</div><p style="margin:12px 0 0"><button class="btn pri" type="button" data-pub="1">Publier</button></p></div>' : '';
  $('#ghlinks').innerHTML = depot ? '<a href="' + esc(ghUrl('/commits/' + branche + '/data/plan.json')) + '" target="_blank" rel="noopener">Toutes les versions du fichier sur GitHub</a>' : '';
  if (!S.plan) { $('#hist').innerHTML = '<div class="empty">Chargement…</div>'; return; }
  const q = norm(S.f.q);
  const list = (S.plan.historique || []).slice().filter(h => !q || norm((h.auteur || '') + ' ' + (h.commentaire || '') + ' ' + (h.changements || []).map(c => title(c) + ' ' + unesc(lines(c).join(' '))).join(' ')).includes(q))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  if (!list.length) { $('#hist').innerHTML = '<div class="empty">Aucune entrée' + (q ? ' pour cette recherche' : '') + '.</div>'; return; }
  const shown = list.slice(0, S.hn);
  $('#hist').innerHTML = '<p class="hint" style="margin-bottom:10px">Toutes les modifications publiées, de la plus récente à la plus ancienne.' + (E ? ' « Restaurer » remet le plan dans l’état d’avant la modification choisie.' : '') + '</p><div class="plist">' + shown.map(h => {
    const imp = h.type === 'import', ch = h.changements || [], rest = arr(h.restaure).length;
    return '<article class="prop ' + (imp ? 'import' : 'validee') + '"><div class="hd"><span class="pill ' + (imp ? 'import' : rest ? 'rest' : 'validee') + '">' + (imp ? 'Mise à jour' : rest ? 'Restauration' : 'Modification') + '</span><b>' +
      esc(imp ? cut(h.commentaire, 120) : ch.length + ' changement' + (ch.length > 1 ? 's' : '')) + '</b></div>' +
      '<div class="who">' + (imp ? 'Le ' + esc(when(h.date)) : 'Par ' + esc(h.auteur || 'un administrateur') + ' le ' + esc(when(h.date))) + '</div>' +
      (!imp && h.commentaire ? '<div class="who">Motif : « ' + esc(h.commentaire) + ' »</div>' : '') +
      ch.map(c => '<div><b style="font-size:14px">' + esc(title(c)) + '</b><ul>' + lines(c).join('') + '</ul></div>').join('') +
      (E && ch.length ? '<div class="row"><button class="btn sm" type="button" data-restore="' + esc(h.id) + '">Restaurer l’état d’avant</button></div>' : '') + '</article>';
  }).join('') + '</div>' + (list.length > S.hn ? '<p style="text-align:center"><button class="btn" type="button" id="hmore">Afficher plus</button></p>' : '');
}
/* Construit les modifications qui annulent une entrée de l'historique. */
function restoreList(h) {
  let list = JSON.parse(JSON.stringify(S.changes)); const preview = [], skipped = [];
  (h.changements || []).slice().reverse().forEach(c => {
    if (c.type === 'modification') {
      const a = acts().find(x => x.id === c.cible); if (!a) { skipped.push(first(c.resume)); return; }
      const cur = curState(list, a), patch = {}; diffKeys(c.avant, c.apres).forEach(k => { patch[k] = c.avant?.[k] ?? null; });
      if (!eq(c.avant?.ordre, c.apres?.ordre)) patch.ordre = c.avant?.ordre ?? cur.ordre;
      const next = { ...cur, ...patch }; if (!diffKeys(cur, next).length) return;
      preview.push({ type: 'modification', resume: c.resume, avant: cur, apres: next }); list = withModif(list, a, patch, { restaure: h.id });
    } else if (c.type === 'creation') {
      const a = acts().find(x => x.id === c.cible); list = list.filter(x => x.cible !== c.cible);
      if (a) { const sc = { id: rid(), type: 'suppression', cible: a.id, avant: pick(a), apres: null, date: new Date().toISOString(), resume: first(a.message), restaure: h.id }; list.push(sc); preview.push(sc); }
    } else if (c.type === 'suppression') {
      if (acts().some(x => x.id === c.cible)) { list = list.filter(x => !(x.cible === c.cible && x.type === 'suppression')); return; }
      const nc = { id: rid(), type: 'creation', cible: c.cible, avant: null, apres: pick(c.avant), date: new Date().toISOString(), resume: first(c.avant?.message), restaure: h.id };
      list = list.filter(x => x.cible !== c.cible); list.push(nc); preview.push(nc);
    } else if (c.type === 'parametres') {
      const base = cfgClean(S.plan.config), cur = list.find(x => x.type === 'parametres')?.apres || base, next = { ...cur };
      Object.keys(CFGLABEL).forEach(k => { if (!eq(c.avant?.[k], c.apres?.[k])) next[k] = c.avant?.[k]; });
      if (eq(cur, next)) return;
      preview.push({ type: 'parametres', avant: cur, apres: next }); list = list.filter(x => x.type !== 'parametres');
      if (!eq(base, next)) list.push({ id: rid(), type: 'parametres', cible: 'config', avant: base, apres: next, date: new Date().toISOString(), resume: 'Paramètres', restaure: h.id });
    }
  });
  return { list, preview, skipped };
}
$('#v-historique').addEventListener('click', e => {
  if (e.target.id === 'hmore') { S.hn += 40; renderH(); return; }
  if (e.target.closest('[data-pub]')) { $('#edsend').click(); return; }
  const u = e.target.closest('[data-undo]');
  if (u) { const c = S.changes.find(x => x.id === u.dataset.undo); if (!c) return;
    confirmDo('Annuler cette modification non publiée ?', [c], 'Annuler la modification', () => { S.changes = S.changes.filter(x => x !== c); saveDraft(); toast('Modification annulée.'); }); return; }
  const r = e.target.closest('[data-restore]'); if (!r || !ed()) return;
  const h = (S.plan.historique || []).find(x => x.id === r.dataset.restore); if (!h) return;
  const { list, preview, skipped } = restoreList(h);
  if (!preview.length) { toast(skipped.length ? 'Rien à restaurer : l’action concernée n’existe plus.' : 'Le plan est déjà dans cet état.'); return; }
  confirmDo('Restaurer l’état d’avant cette modification ?', preview, 'Restaurer', () => {
    S.changes = list; saveDraft(); toast('Restauration enregistrée' + (skipped.length ? ' (sauf ' + skipped.length + ' action supprimée depuis)' : '') + '. Pensez à publier.'); });
});

/* ---------- semaine ---------- */
function renderW() {
  const ws = weeks();
  if (!S.week || !ws.includes(S.week)) S.week = curWeek() || ws.find(w => w >= monday()) || ws.at(-1) || null;
  const w = S.week, i = ws.indexOf(w), P = piliers(), c = cfg(), E = ed();
  $('#wprev').disabled = i <= 0; $('#wnext').disabled = i < 0 || i >= ws.length - 1; $('#wnow').disabled = !curWeek() || w === curWeek();
  if (!w) { $('#wlbl').textContent = S.plan ? 'Aucune semaine définie' : 'Chargement…'; $('#days').innerHTML = ''; return; }
  const d = pd(w); $('#wlbl').textContent = 'Semaine du ' + d.getDate() + ' ' + MOISL[d.getMonth()] + ' ' + d.getFullYear() + (w === curWeek() ? ' · en cours' : '');
  const list = filtered().filter(a => arr(a.semaines).includes(w));
  if (!list.length) { $('#days').innerHTML = '<div class="empty">Rien de prévu cette semaine' + (S.f.p || S.f.c || S.f.t || S.f.q ? ' avec ces filtres' : '') + '.</div>'; return; }
  const jours = uniq(c.jours), by = {};
  list.forEach(a => { const j = jours.find(x => norm(x) === norm(a.jour)) || 'Jour à définir'; (by[j] = by[j] || []).push(a); });
  $('#days').innerHTML = '<div class="days">' + [...jours, 'Jour à définir'].filter(j => by[j]).map(j => '<div class="day"><h3>' + esc(j) + '</h3>' + by[j].map(a => {
    const p = P.find(x => x.id === a.pilier) || { nom: '', couleur: '#3D3D3D' }, dn = arr(a.faites).includes(w);
    const pm = E ? chg(a.id) : null, pdn = pm ? arr(pm.apres.faites).includes(w) : dn;
    return '<div class="card" style="--c:' + p.couleur + '"><div><div class="p">' + esc(p.nom) + '</div><div class="m">' + esc(a.message) + '</div><div class="meta">' +
      (a.canal ? '<span class="chip">' + esc(a.canal) + '</span>' : '') + (a.format ? '<span>' + esc(a.format) + '</span>' : '') + (a.team ? '<span>' + esc(a.team) + '</span>' : '') +
      (a.boost === 'Oui' ? '<span class="chip boost">Boost</span>' : '') + (pdn !== dn ? '<span class="chip wait">' + (pdn ? 'Réalisée' : 'Annulation') + ' à publier</span>' : '') + '</div>' +
      '<button class="link" style="font-size:12.5px;margin-top:6px;display:inline-block" type="button" data-edit="' + esc(a.id) + '">Détails</button></div>' +
      '<button class="tick' + (dn ? ' on' : '') + (pdn !== dn ? ' pend' : '') + '" type="button" data-done="' + esc(a.id) + '" aria-pressed="' + dn + '" aria-label="' + (dn ? 'Réalisée' : 'Marquer réalisée') + '"' + (E ? '' : ' disabled') + '>✓</button></div>';
  }).join('') + '</div>').join('') + '</div>';
}
$('#days').addEventListener('click', e => {
  const o = e.target.closest('[data-edit]'); if (o) return openDrawer(o.dataset.edit);
  const b = e.target.closest('[data-done]'); if (!b || !ed()) return;
  const a = acts().find(x => x.id === b.dataset.done), w = S.week; if (!a) return;
  const st = curState(S.changes, a); let f = arr(st.faites), s = arr(st.semaines);
  f = f.includes(w) ? f.filter(x => x !== w) : [...f, w].sort(); if (!s.includes(w)) s = [...s, w].sort();
  confirmModif(a, { faites: f, semaines: s });
});
$('#wprev').addEventListener('click', () => { const ws = weeks(), i = ws.indexOf(S.week); if (i > 0) { S.week = ws[i - 1]; render(); } });
$('#wnext').addEventListener('click', () => { const ws = weeks(), i = ws.indexOf(S.week); if (i < ws.length - 1) { S.week = ws[i + 1]; render(); } });
$('#wnow').addEventListener('click', () => { S.week = curWeek(); render(); });

/* ---------- synthèse ---------- */
function renderS() {
  const ws = weeks(), P = piliers(), list = filtered(), cw = curWeek();
  if (!S.plan) { $('#syn').innerHTML = '<div class="empty">Chargement…</div>'; return; }
  const per = ws.map(w => P.map(p => list.filter(a => a.pilier === p.id && arr(a.semaines).includes(w)).length));
  const tots = per.map(r => r.reduce((x, y) => x + y, 0)), mx = Math.max(1, ...tots), peak = ws[tots.indexOf(mx)];
  const bars = (rows, isMoney) => { const m = Math.max(1, ...rows.map(r => r.p)); return '<div class="hb">' + rows.map(r => '<span class="l" title="' + esc(r.l) + '">' + esc(r.l) + '</span><div class="tr">' +
    (isMoney ? '<i class="s" style="width:' + (r.p / m * 100) + '%"></i>' : '<i style="width:' + (r.p / m * 100) + '%"></i><i class="d" style="width:' + (r.d / m * 100) + '%"></i>') +
    '</div><span class="v">' + (isMoney ? esc(money(r.p)) : r.d + '/' + r.p) + '</span>').join('') + '</div>'; };
  const agg = (key, f) => { const o = {}; list.forEach(a => { const k = key === 'pilier' ? pilName(a.pilier) : (a[key] || 'Non renseigné'); o[k] = o[k] || { l: k, p: 0, d: 0 }; const r = f(a); o[k].p += r.p; o[k].d += r.d; });
    return Object.values(o).filter(r => r.p).sort((a, b) => b.p - a.p); };
  const diff = a => { const s = arr(a.semaines).filter(w => ws.includes(w)), f = arr(a.faites); return { p: s.length, d: s.filter(w => f.includes(w)).length }; };
  const bud = a => ({ p: +a.budget || 0, d: 0 }), tb = list.reduce((x, a) => x + (+a.budget || 0), 0);
  $('#syn').innerHTML =
    '<div class="panel" style="grid-column:1/-1"><h3>' + (peak && tots.some(Boolean) ? 'Pic de charge la semaine du ' + wl(peak) + ' (' + mx + ' diffusions)' : 'Charge par semaine') + '</h3><p class="s">Diffusions prévues par semaine, couleur par pilier.</p><div class="cols">' +
      ws.map((w, i) => { const t = tots[i]; return '<div class="col' + (w === cw ? ' cur' : '') + '"><b>' + (t || '') + '</b><div class="stack" style="height:' + (t / mx * 150) + 'px">' + per[i].map((n, j) => n ? '<i style="--c:' + P[j].couleur + ';height:' + (n / t * 100) + '%"></i>' : '').join('') + '</div><span>' + wl(w) + '</span></div>'; }).join('') + '</div></div>' +
    '<div class="panel"><h3>Budget : ' + esc(money(tb)) + '</h3><p class="s">Budget alloué par pilier.</p>' + bars(agg('pilier', bud), true) + '</div>' +
    '<div class="panel"><h3>Budget par canal</h3><p class="s">Où va l’argent.</p>' + bars(agg('canal', bud), true) + '</div>' +
    '<div class="panel"><h3>Diffusions par pilier</h3><p class="s">Réalisées / prévues (vert foncé = réalisé).</p>' + bars(agg('pilier', diff)) + '</div>' +
    '<div class="panel"><h3>Diffusions par canal</h3><p class="s">Réalisées / prévues.</p>' + bars(agg('canal', diff)) + '</div>' +
    '<div class="panel"><h3>Diffusions par team</h3><p class="s">Qui porte la charge.</p>' + bars(agg('team', diff)) + '</div>' +
    '<div class="panel"><h3>À planifier</h3><p class="s">Actions sans aucune semaine de diffusion.</p>' +
      (list.filter(a => !arr(a.semaines).length).map(a => '<p style="margin:0 0 8px;font-size:14px"><button class="link" type="button" data-edit="' + esc(a.id) + '">' + esc(first(a.message)) + '</button><br><span class="meta">' + esc([a.canal, a.format].filter(Boolean).join(' · ')) + '</span></p>').join('') || '<p class="s">Toutes les actions ont au moins une semaine.</p>') + '</div>';
}
$('#syn').addEventListener('click', e => { const o = e.target.closest('[data-edit]'); if (o) openDrawer(o.dataset.edit); });

/* ---------- filtres ---------- */
const sf = () => { LS.set('sm-plan-filtres', S.f); render(); };
$('#q').addEventListener('input', e => { S.f.q = e.target.value; sf(); });
$('#fp').addEventListener('change', e => { S.f.p = e.target.value; sf(); });
$('#fc').addEventListener('change', e => { S.f.c = e.target.value; sf(); });
$('#ft').addEventListener('change', e => { S.f.t = e.target.value; sf(); });

/* ---------- accueil : Lecteur / Administrateur ---------- */
$('#start .weeks').innerHTML = Array.from({ length: 40 }, (_, i) => '<i class="' + (['a', '', 'b', '', 'c', 'a', '', ''][(i * i * 7 + i * 3 + 1) % 8]) + '"></i>').join('');
function showStart() { $('#start').hidden = false; $('#app').hidden = true; }
function enter(role) { S.role = role; LS.set('sm-plan-role', role); $('#start').hidden = true; $('#app').hidden = false; route(); render(); window.scrollTo(0, 0); }
$('#asReader').addEventListener('click', () => enter('lecteur'));
$('#asAdmin').addEventListener('click', () => enter('admin'));
$('#logout').addEventListener('click', () => { closeDrawer(); S.role = null; LS.set('sm-plan-role', null); showStart(); if (S.changes.length) toast('Vos modifications non publiées sont gardées dans ce navigateur.'); setTimeout(() => $('#asReader').focus(), 30); });
$('#edlist').addEventListener('click', () => { location.hash = '#historique'; });

/* ---------- fiche d'une action ---------- */
let D = null;
const nextOrdre = p => { const os = acts().filter(a => a.pilier === p).map(a => +a.ordre || 0); return (os.length ? Math.max(...os) : Math.max(0, ...acts().map(a => +a.ordre || 0))) + 5; };
function fillLists() {
  const c = cfg(), dl = (id, v) => { $('#' + id).innerHTML = uniq(v).map(x => '<option value="' + esc(x) + '">').join(''); };
  dl('dl-canal', [...c.canaux, ...acts().map(a => a.canal)]); dl('dl-format', [...c.formats, ...acts().map(a => a.format)]);
  dl('dl-vecteur', [...c.vecteurs, ...acts().map(a => a.vecteur)]); dl('dl-team', [...c.teams, ...acts().map(a => a.team)]);
}
function wchips() {
  const p = piliers().find(x => x.id === $('#f-pilier').value) || { couleur: '#007E3A' }, E = ed();
  $('#f-weeks').style.setProperty('--c', p.couleur);
  $('#f-weeks').innerHTML = weeks().map(w => { const on = D.s.includes(w), dn = on && D.f.includes(w);
    return '<button type="button" data-w="' + w + '" class="' + (dn ? 'on done' : on ? 'on' : '') + '" aria-label="' + wl(w) + (dn ? ' réalisée' : on ? ' prévue' : '') + '"' + (E ? '' : ' disabled') + '>' + wl(w) + (dn ? ' ✓' : '') + '</button>'; }).join('') ||
    '<p class="hint">Aucune semaine définie.</p>';
}
function openDrawer(id, pil, newId) {
  const c = cfg(), a = id ? acts().find(x => x.id === id) : null; if (id && !a) return;
  const nc = newId ? chg(newId, 'creation') : null, E = ed();
  const mod = a ? chg(a.id) : null, st = nc ? nc.apres : mod ? mod.apres : a ? pick(a) : null;
  D = { id: a ? a.id : null, newId: nc ? nc.cible : null, s: arr(st?.semaines), f: arr(st?.faites), last: document.activeElement };
  fillLists();
  $('#dt').textContent = !E ? 'Détail de l’action' : a ? 'Modifier l’action' : 'Nouvelle action';
  const info = !E ? '' : 'Chaque modification vous sera montrée pour confirmation, puis inscrite à l’historique quand vous publierez.';
  $('#dinfo').hidden = !info; $('#dinfo').textContent = info;
  $('#f-pilier').innerHTML = piliers().map(p => '<option value="' + esc(p.id) + '">' + esc(p.nom) + '</option>').join('');
  $('#f-pilier').value = st?.pilier || pil || piliers()[0]?.id || '';
  $('#f-boost').innerHTML = '<option value=""></option>' + uniq([...c.boost, st?.boost]).map(v => '<option>' + esc(v) + '</option>').join('');
  $('#f-jour').innerHTML = '<option value=""></option>' + uniq([...c.jours, st?.jour]).map(v => '<option>' + esc(v) + '</option>').join('');
  $('#f-message').value = st?.message || ''; $('#f-canal').value = st?.canal || ''; $('#f-format').value = st?.format || ''; $('#f-vecteur').value = st?.vecteur || '';
  $('#f-boost').value = st?.boost || ''; $('#f-team').value = st?.team || '';
  $('#f-jour').value = (uniq(c.jours).find(j => norm(j) === norm(st?.jour)) || st?.jour || '');
  $('#f-nb').value = st?.nbJours ?? ''; $('#f-budget').value = st?.budget ?? ''; $('#f-obs').value = st?.observations || '';
  $('#f-whint').hidden = !E;
  $('#dsave').hidden = !E;
  $('#dundo').hidden = !E || !(mod || (a && chg(a.id, 'suppression')));
  $('#ddup').hidden = !E || !a;
  $('#ddel').hidden = !E || !(a || nc);
  $('#ddel').textContent = nc ? 'Retirer cette nouvelle action' : 'Supprimer l’action';
  $('#dform').querySelectorAll('input,select,textarea').forEach(el => { el.disabled = !E; });
  wchips(); $('#drawer').hidden = false; (E ? $('#f-message') : $('#dclose')).focus();
}
function closeDrawer() { if ($('#drawer').hidden) return; $('#drawer').hidden = true; const l = D?.last; D = null; l?.focus?.(); }
$('#f-pilier').addEventListener('change', wchips);
$('#f-weeks').addEventListener('click', e => { const b = e.target.closest('button[data-w]'); if (!b || !ed()) return; const w = b.dataset.w;
  if (!D.s.includes(w)) D.s = [...D.s, w].sort(); else if (!D.f.includes(w)) D.f = [...D.f, w].sort(); else { D.s = D.s.filter(x => x !== w); D.f = D.f.filter(x => x !== w); } wchips(); });
$('#dclose').addEventListener('click', closeDrawer);
$('#drawer').addEventListener('click', e => { if (e.target.id === 'drawer') closeDrawer(); });
function formData() {
  const num = v => { v = String(v).trim(); return v === '' ? null : Math.max(0, Math.round(+v) || 0); };
  return { pilier: $('#f-pilier').value, message: $('#f-message').value.trim(), canal: $('#f-canal').value.trim(), format: $('#f-format').value.trim(),
    vecteur: $('#f-vecteur').value.trim(), boost: $('#f-boost').value, team: $('#f-team').value.trim(), jour: $('#f-jour').value,
    nbJours: num($('#f-nb').value), budget: num($('#f-budget').value), semaines: D.s, faites: D.f.filter(w => D.s.includes(w)), observations: $('#f-obs').value.trim() };
}
$('#dform').addEventListener('submit', e => {
  e.preventDefault(); if (!ed() || !D) return; const d = formData();
  if (!d.message) { $('#f-message').focus(); return; }
  const { id, newId } = D;
  if (id) { const a = acts().find(x => x.id === id); if (a) confirmModif(a, d, closeDrawer); return; }
  if (newId) { const c = chg(newId, 'creation'); if (!c) return; const next = { ...pick(d), ordre: c.apres.ordre };
    if (!diffKeys(c.apres, next).length) { closeDrawer(); return; }
    confirmDo('Confirmer la modification ?', [{ type: 'modification', resume: first(d.message), avant: c.apres, apres: next }], 'Confirmer', () => {
      c.apres = next; c.resume = first(d.message); saveDraft(); closeDrawer(); toast('Modification enregistrée. Pensez à publier.'); }); return; }
  const nc = { id: rid(), type: 'creation', cible: 'a' + rid(), avant: null, apres: { ...pick(d), ordre: nextOrdre(d.pilier) }, date: new Date().toISOString(), resume: first(d.message) };
  confirmDo('Confirmer l’ajout ?', [nc], 'Ajouter', () => { S.changes.push(nc); saveDraft(); closeDrawer(); toast('Action ajoutée. Pensez à publier.'); });
});
$('#dundo').addEventListener('click', () => { const id = D?.id; if (!id) return; const list = S.changes.filter(c => c.cible === id);
  confirmDo('Annuler les modifications non publiées ?', list, 'Annuler ces modifications', () => { S.changes = S.changes.filter(c => c.cible !== id); closeDrawer(); saveDraft(); toast('Modifications annulées : l’action revient à sa version publiée.'); }); });
$('#ddup').addEventListener('click', () => { if (!D?.id) return; const d = formData(), a = acts().find(x => x.id === D.id);
  const nc = { id: rid(), type: 'creation', cible: 'a' + rid(), avant: null, apres: { ...pick(d), semaines: [], faites: [], message: d.message + ' (copie)', ordre: (+a?.ordre || 0) + 1 }, date: new Date().toISOString(), resume: first(d.message) + ' (copie)' };
  confirmDo('Dupliquer cette action ?', [nc], 'Dupliquer', () => { S.changes.push(nc); saveDraft(); closeDrawer(); toast('Copie ajoutée, sans semaines. Pensez à publier.'); }); });
let confirmFn = null;
function ask(t, m, label, fn, html) { $('#ct').textContent = t; if (html) $('#cm').innerHTML = m; else $('#cm').textContent = m; $('#cyes').textContent = label; $('#cyes').className = /Supprimer|Retirer|Annuler|Vider/.test(label) ? 'btn dng' : 'btn pri'; confirmFn = fn; $('#confirm').hidden = false; $('#cno').focus(); }
$('#cno').addEventListener('click', () => { $('#confirm').hidden = true; confirmFn = null; });
$('#cyes').addEventListener('click', () => { $('#confirm').hidden = true; const f = confirmFn; confirmFn = null; f && f(); });
$('#ddel').addEventListener('click', () => {
  if (D?.newId) { const id = D.newId, c = chg(id, 'creation');
    confirmDo('Retirer cette nouvelle action ?', [c ? { type: 'suppression', avant: c.apres, resume: c.resume } : null], 'Retirer', () => { closeDrawer(); S.changes = S.changes.filter(x => x.cible !== id); saveDraft(); }); return; }
  const id = D?.id; if (!id) return; const a = acts().find(x => x.id === id);
  const sc = { id: rid(), type: 'suppression', cible: id, avant: curState(S.changes, a), apres: null, date: new Date().toISOString(), resume: first(a?.message) };
  confirmDo('Supprimer cette action ?', [sc], 'Supprimer', () => {
    closeDrawer(); S.changes = S.changes.filter(c => c.cible !== id); sc.avant = pick(a); S.changes.push(sc); saveDraft(); toast('Suppression enregistrée. Elle pourra être restaurée depuis l’historique.'); });
});
$('#add').addEventListener('click', () => openDrawer(null, S.f.p || null));
addEventListener('keydown', e => { if (e.key !== 'Escape') return;
  if (!$('#confirm').hidden) $('#confirm').hidden = true; else if (!$('#drawer').hidden) closeDrawer(); else if (!$('#settings').hidden) $('#settings').hidden = true; else if (!$('#send').hidden) $('#send').hidden = true; });

/* ---------- paramètres ---------- */
let SP = [];
function pRows() { $('#s-piliers').innerHTML = SP.map((p, i) => '<div class="prow" data-i="' + i + '"><input value="' + esc(p.nom) + '" aria-label="Nom du pilier"><div class="pal">' +
  PAL.map(c => '<button type="button" data-c="' + c + '" style="--c:' + c + '" class="' + (col(p.couleur) === c ? 'on' : '') + '" aria-label="Couleur ' + c + '"></button>').join('') + '</div>' +
  '<button class="btn dng sm" type="button" data-rm="' + i + '" aria-label="Retirer"' + (acts().some(a => a.pilier === p.id) ? ' disabled title="Pilier utilisé par des actions"' : '') + '>×</button></div>').join(''); }
$('#s-piliers').addEventListener('input', e => { const r = e.target.closest('.prow'); if (r) SP[+r.dataset.i].nom = e.target.value; });
$('#s-piliers').addEventListener('click', e => { const r = e.target.closest('.prow'); if (!r) return; const i = +r.dataset.i;
  const c = e.target.closest('[data-c]'); if (c) { SP[i].couleur = c.dataset.c; pRows(); } if (e.target.closest('[data-rm]')) { SP.splice(i, 1); pRows(); } });
$('#s-addp').addEventListener('click', () => { SP.push({ id: 'p' + rid(), nom: 'Nouveau pilier', couleur: PAL[SP.length % PAL.length] }); pRows(); });
const linesOf = t => uniq(t.split('\n'));
$('#set').addEventListener('click', () => {
  const mine = chg('config', 'parametres'), c = mine ? mine.apres : cfgClean(S.plan.config);
  SP = (c.piliers || []).map(p => ({ ...p })); pRows();
  $('#s-titre').value = c.titre || ''; $('#s-sem').value = arr(c.semaines).map(w => { const d = pd(w); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); }).join('\n');
  ['canaux', 'teams', 'formats', 'vecteurs', 'jours'].forEach(k => { $('#s-' + k).value = (c[k] || []).join('\n'); });
  $('#s-semerr').textContent = ''; $('#settings').hidden = false; $('#s-titre').focus();
});
$('#sclose').addEventListener('click', () => { $('#settings').hidden = true; });
$('#sform').addEventListener('submit', e => {
  e.preventDefault(); const bad = [], sem = [];
  linesOf($('#s-sem').value).forEach(l => { const m = l.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/); const d = m && new Date(+m[3], +m[2] - 1, +m[1]);
    if (!m || d.getMonth() !== +m[2] - 1) bad.push(l); else sem.push(iso(d)); });
  if (bad.length) { $('#s-semerr').textContent = 'Dates non reconnues : ' + bad.join(', ') + ' (format JJ/MM/AAAA).'; $('#s-sem').focus(); return; }
  const base = cfgClean(S.plan.config);
  const nc = { ...base, titre: $('#s-titre').value.trim() || DEF.titre, piliers: SP.map(p => ({ id: p.id, nom: p.nom.trim() || 'Pilier', couleur: col(p.couleur) })),
    semaines: [...new Set(sem)].sort(), canaux: linesOf($('#s-canaux').value), teams: linesOf($('#s-teams').value), formats: linesOf($('#s-formats').value),
    vecteurs: linesOf($('#s-vecteurs').value), jours: linesOf($('#s-jours').value) };
  const prev = chg('config', 'parametres')?.apres || base;
  if (eq(prev, nc)) { $('#settings').hidden = true; toast('Aucun changement.'); return; }
  confirmDo('Confirmer les paramètres ?', [{ type: 'parametres', avant: prev, apres: nc }], 'Confirmer', () => {
    $('#settings').hidden = true; S.changes = S.changes.filter(c => c.type !== 'parametres');
    if (!eq(base, nc)) S.changes.push({ id: rid(), type: 'parametres', cible: 'config', avant: base, apres: nc, date: new Date().toISOString(), resume: 'Paramètres' });
    saveDraft(); toast('Paramètres enregistrés. Pensez à publier.'); });
});

/* ---------- publication ---------- */
function renderSend() {
  $('#sdlist').innerHTML = '<div class="plist">' + S.changes.map(c => '<article class="prop"><div class="hd">' + (c.restaure ? '<span class="pill rest">Restauration</span>' : '') + '<b>' + esc(title(c)) + '</b></div><ul>' + lines(c).join('') + '</ul>' +
    conflicts(c).map(t => '<div class="warn">' + esc(t) + '</div>').join('') + '</article>').join('') + '</div>';
  $('#sdgh').innerHTML = '<p><b>Déposez-le sur GitHub</b> dans le dossier <code>data</code>, à la place de l’ancien, puis cliquez « Commit changes » (option « Commit directly to the main branch »).</p>' +
    (depot ? '<a class="btn" href="' + esc(ghUrl('/upload/' + branche + '/data')) + '" target="_blank" rel="noopener">Ouvrir la page de dépôt sur GitHub</a>'
      : '<p class="hint">Sur GitHub : ouvrez le dépôt, puis le dossier data, puis « Add file » › « Upload files ».</p>') +
    '<p class="hint" style="margin-top:6px">Le fichier doit s’appeler exactement plan.json (pas « plan (1).json »).</p>';
}
$('#edsend').addEventListener('click', () => { if (!S.changes.length) return; renderSend(); $('#sd-nom').value = LS.get('sm-plan-nom', ''); $('#send').hidden = false; ($('#sd-nom').value ? $('#sd-com') : $('#sd-nom')).focus(); });
$('#sdclose').addEventListener('click', () => { $('#send').hidden = true; });
$('#sdform').addEventListener('submit', async e => {
  e.preventDefault(); const nom = $('#sd-nom').value.trim(); if (!nom) { $('#sd-nom').focus(); return; }
  LS.set('sm-plan-nom', nom); const b = $('#sddl'); b.disabled = true;
  try {
    try { S.plan = await load(); rebase(); } catch (er) {}
    if (!S.changes.length) { toast('Ces modifications sont déjà publiées.'); $('#send').hidden = true; render(); return; }
    const now = new Date().toISOString(), p = applyChanges(S.plan, S.changes), rest = uniq(S.changes.map(c => c.restaure));
    p.historique = [...(S.plan.historique || []), { id: 'h-' + rid(), type: 'modification', date: now, auteur: nom, commentaire: $('#sd-com').value.trim(),
      ...(rest.length ? { restaure: rest } : {}),
      changements: S.changes.map(c => ({ type: c.type, cible: c.cible, resume: c.resume, avant: c.avant, apres: c.apres, ...(c.restaure ? { restaure: c.restaure } : {}) })) }];
    p.majLe = now;
    await download('plan.json', JSON.stringify(p, null, 1) + '\n', 'application/json');
    toast('Fichier plan.json téléchargé. Étape suivante : le déposer sur GitHub.');
    render(); renderSend();
  } catch (er) { if (er?.code !== 'declined') toast('Téléchargement impossible pour le moment.'); }
  finally { b.disabled = false; }
});

/* ---------- téléchargements & export Excel ---------- */
async function download(name, data, type) {
  if (window.claude?.use) { const dl = await window.claude.use('downloads'); if (dl) return dl.save({ filename: name, data }); }
  const url = URL.createObjectURL(new Blob([data], { type: type || 'application/octet-stream' }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
}
const loadX = () => window.XLSX ? Promise.resolve() : new Promise((ok, ko) => { const s = document.createElement('script');
  s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
$('#xl').addEventListener('click', async () => {
  if (!S.plan) return; const b = $('#xl'); b.disabled = true;
  try {
    await loadX(); const ws = weeks(), P = piliers();
    const rows = [[cfg().titre], ['PILIER', 'MESSAGES CLES', 'CANAUX', 'BOOST', 'VECTEUR', 'FORMAT', 'TEAM', 'JOURS RECO', 'Nb jours', ...ws.map(w => 'S ' + wl(w)), 'Budget alloué', 'OBSERVATIONS']];
    P.forEach(p => { rows.push([p.nom.toUpperCase()]);
      acts().filter(a => a.pilier === p.id).sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0)).forEach(a => { const s = arr(a.semaines), f = arr(a.faites);
        rows.push(['', a.message, a.canal, a.boost, a.vecteur, a.format, a.team, a.jour, a.nbJours ?? '', ...ws.map(w => f.includes(w) ? 'Fait' : s.includes(w) ? 'X' : ''), a.budget ?? '', a.observations || '']); }); });
    rows.push([...Array(9 + ws.length).fill(''), acts().reduce((x, a) => x + (+a.budget || 0), 0), 'TOTAL']);
    const sh = XLSX.utils.aoa_to_sheet(rows);
    sh['!cols'] = [{ wch: 22 }, { wch: 60 }, { wch: 26 }, { wch: 7 }, { wch: 16 }, { wch: 14 }, { wch: 26 }, { wch: 11 }, { wch: 8 }, ...ws.map(() => ({ wch: 8 })), { wch: 14 }, { wch: 40 }];
    const hrows = [['Date', 'Type', 'Proposé par', 'Motif', 'Changement', 'Détail']];
    (S.plan.historique || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).forEach(h => {
      if (h.type === 'import') hrows.push([when(h.date), 'Mise à jour', '', h.commentaire || '', '', '']);
      else (h.changements || []).forEach(c => hrows.push([when(h.date), 'Validée', h.auteur || '', h.commentaire || '', title(c), lines(c).map(unesc).join(' | ')])); });
    const sh2 = XLSX.utils.aoa_to_sheet(hrows); sh2['!cols'] = [{ wch: 18 }, { wch: 12 }, { wch: 22 }, { wch: 40 }, { wch: 50 }, { wch: 80 }];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, sh, 'Plan de com'); XLSX.utils.book_append_sheet(wb, sh2, 'Historique');
    await download('Plan_de_com_activation_C1_' + iso(new Date()) + '.xlsx', XLSX.write(wb, { bookType: 'xlsx', type: 'array' }));
  } catch (e) { if (e?.code !== 'declined') toast('Export impossible pour le moment.'); }
  finally { b.disabled = false; }
});

/* ---------- démarrage ---------- */
$('#boot')?.remove();
if (S.role === 'admin' || S.role === 'lecteur') { $('#app').hidden = false; route(); render(); } else showStart();
load().then(p => { S.plan = p; rebase(); if (!$('#app').hidden) render(); })
  .catch(() => { S.err = location.protocol === 'file:'
    ? 'Le plan ne peut pas se charger en ouvrant index.html directement depuis l’ordinateur. Ouvrez le site en ligne (GitHub Pages).'
    : 'Le fichier data/plan.json est introuvable ou illisible. Vérifiez qu’il est bien dans le dossier data du dépôt.'; if (!$('#app').hidden) render(); });
}
