{
const S = CPLUS, t = S.t, esc = S.esc, money = S.money, fdate = S.fdate, $ = q => document.querySelector(q), app = $('#app');
const STATUSES = ['estimate_sent', 'estimate_accepted', 'progress', 'done'];
const stOf = p => STATUSES.includes(p.status) ? p.status : (p.status === 'paused' ? 'progress' : 'estimate_sent');
let pfilter = 'all', creating = false, leads = [], lastEmail = '', view = 'boot', B = [], cur = null, ctab = 'dash', settings = {}, busy = false, err = '', me = null, team = [], afilter = 'all', lastCreated = null, leadUrls = {};
S.setLang(S.L);

/* ---------- UI v2: compact summaries (no cents), folding reports, dropdown menus ---------- */
S.addText({
  hv_leads: 'Leads', lNew1: '1 solicitud nueva', lNewN: '{n} solicitudes nuevas', lDue1: '1 seguimiento para hoy', lDueN: '{n} seguimientos para hoy', lSee: 'Ver leads',
  lLate: 'Atrasado', lToday: 'Seguimiento hoy', lst_new: 'Nuevo', lst_contacted: 'Contactado', lst_quoted: 'Cotizado', lst_won: 'Ganado', lst_lost: 'Perdido', lst_archived: 'Archivado',
  lSmsYes: 'Aceptó recibir textos el {d}.', lSmsNo: 'No marcó la casilla de textos: llámale o escríbele por correo; mándale texto solo para responder lo que pidió.',
  lManage: 'Etapa, seguimiento y notas', lStage: 'Etapa', lFollow: 'Próximo seguimiento', lQuote: 'Monto cotizado', lLost: 'Por qué se perdió', lLostPh: 'Ej. eligió a otro, precio, ya no lo hará',
  lNotes: 'Notas', lNotesPh: 'Lo que hablaron, medidas, cuándo volver a llamar', lOpenProj: 'Abrir proyecto', lOpenQuoted: 'Cotizado abierto', lWonMonth: 'Ganados este mes', lRate: 'Tasa de cierre',
  lOpen: 'Abiertos', lNone: 'No hay leads en esta etapa.'
}, {
  hv_leads: 'Leads', lNew1: '1 new request', lNewN: '{n} new requests', lDue1: '1 follow-up due today', lDueN: '{n} follow-ups due today', lSee: 'See leads',
  lLate: 'Overdue', lToday: 'Follow up today', lst_new: 'New', lst_contacted: 'Contacted', lst_quoted: 'Quoted', lst_won: 'Won', lst_lost: 'Lost', lst_archived: 'Archived',
  lSmsYes: 'Agreed to receive texts on {d}.', lSmsNo: 'Did not check the text box: call or email; text only to answer what they asked.',
  lManage: 'Stage, follow-up and notes', lStage: 'Stage', lFollow: 'Next follow-up', lQuote: 'Quoted amount', lLost: 'Why it was lost', lLostPh: 'E.g. chose someone else, price, not doing it',
  lNotes: 'Notes', lNotesPh: 'What you talked about, measurements, when to call back', lOpenProj: 'Open project', lOpenQuoted: 'Open quotes', lWonMonth: 'Won this month', lRate: 'Close rate',
  lOpen: 'Open', lNone: 'No leads in this stage.'
});
S.addText({ apxHoldQ: 'Aprobar el gasto de {a}: {d}', apxHoldB: 'Mantén para aprobar', budEditB: 'Editar presupuesto', exEdit: 'Editar gasto', exDel: 'Borrar gasto', noRcShort: 'Sin recibo', expense: 'Gasto', holdT: 'Mantén presionado para confirmar', holdB: 'Mantén presionado', holdTap: 'Mantén presionado el botón para confirmar.', uiNums: 'Números de', uiRepAll: 'Semana, firmas, gastos, ganancias y más', uiContact: 'Contactar', uiMore: 'Más opciones', uiReports: 'Reportes', uiReportsS: 'Toca un reporte para abrirlo.' }, { apxHoldQ: 'Approve the {a} expense: {d}', apxHoldB: 'Hold to approve', budEditB: 'Edit budget', exEdit: 'Edit expense', exDel: 'Delete expense', noRcShort: 'No receipt', expense: 'Expense', holdT: 'Press and hold to confirm', holdB: 'Press and hold', holdTap: 'Press and hold the button to confirm.', uiNums: 'Numbers for', uiRepAll: 'Week, signatures, spending, profit and more', uiContact: 'Contact', uiMore: 'More options', uiReports: 'Reports', uiReportsS: 'Tap a report to open it.' });
const m0 = n => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Math.round(+n || 0));
const stat = (l, v, cls = '', e = '') => `<div class="st ${cls}"><small>${l}</small><b>${typeof v === 'number' ? m0(v) : v}</b>${e ? `<em>${e}</em>` : ''}</div>`;
const line = (l, v, cls = '', e = '') => `<div class="ln ${cls}"><span>${l}${e ? ` <em>${e}</em>` : ''}</span><b>${typeof v === 'number' ? m0(v) : v}</b></div>`;
const OPENF = new Set(), fo = k => ` data-fold="${k}"${OPENF.has(k) ? ' open' : ''}`;
document.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.fold) d.open ? OPENF.add(d.dataset.fold) : OPENF.delete(d.dataset.fold); }, true);
const repT = h => { const m = /<h2[^>]*>([\s\S]*?)<\/h2>/.exec(h || ''); return m ? m[1].replace(/<[^>]+>/g, '').trim() : ''; };
const rep = (k, h) => h && h.trim() ? `<details class="rep"${fo('rep-' + k)}><summary><span>${repT(h)}</span></summary>${h}</details>` : '';
const shareFold = (sh, k = 'share') => `<details class="fold"${fo(k)}><summary><span>${t('share')} ${pct()}%</span><b>${m0(sh.s)}</b></summary><div class="lns">${line(t('shareEarned'), sh.earned, 'pos')}${line(t('sharePending'), sh.pending)}${line(t('profitAfter'), sh.after, sh.after < 0 ? 'neg' : '')}</div></details>`;
const menu = (label, items, cls = '') => items ? `<details class="menu ${cls}"><summary class="btn2">${label}</summary><div class="pop">${items}</div></details>` : '';
document.addEventListener('toggle', e => { const d = e.target; if (!d.matches || !d.matches('details.menu') || !d.open) return; d.classList.remove('r'); const r = d.querySelector('.pop').getBoundingClientRect(); if (r.right > innerWidth - 8) d.classList.add('r'); }, true);
document.addEventListener('click', e => { document.querySelectorAll('details.menu[open]').forEach(d => { if (!d.contains(e.target) || e.target.closest('.pop a, .pop button')) d.open = false; }); });

/* ---------- roles ---------- */
const role = () => me && me.role, staff = () => role() === 'admin' || role() === 'manager', isAdmin = () => role() === 'admin';
const contractors = () => team.filter(m => m.role === 'contractor' && m.active);
const nameOf = id => (team.find(m => m.user_id === id) || {}).name || '';
const assignOpts = () => [['', t('unassigned')], ...contractors().map(m => [m.user_id, m.name])];
const genPw = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint32Array(10)); return [...r].map(x => a[x % a.length]).join(''); };
const loginUrl = () => new URL('admin.html', location.href).href;

/* ---------- small builders ---------- */
const fld = (tb, r, f, type = 'text', cls = '') => `<input class="${cls}" type="${type}" data-t="${tb}" data-id="${r.id ?? ''}" data-f="${f}" value="${esc(r[f] ?? '')}"${type === 'number' ? ' step="any" inputmode="decimal" min="0"' : ''} aria-label="${esc(t('f_' + f))}">`;
const sel = (tb, r, f, opts, cls = '') => `<select class="${cls}" data-t="${tb}" data-id="${r.id}" data-f="${f}" aria-label="${esc(t('f_' + f))}">${opts.map(([v, l]) => `<option value="${esc(v)}"${String(r[f]) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const chk = (tb, r, f, label) => `<input type="checkbox" class="chk" data-t="${tb}" data-id="${r.id}" data-f="${f}"${r[f] ? ' checked' : ''} aria-label="${esc(label)}">`;
S.addText({ estTot: 'Estimado del proyecto', estNone: 'Sin estimado', estAmt: 'Monto acordado', estCo: 'Cambios aprobados (incluidos)', estEmpty: 'Todavía no hay estimado. Agrega partidas abajo o pon el precio del proyecto.', estAmtH: 'Este proyecto usa un monto acordado. Si agregas partidas, el estimado pasa a ser la suma de las partidas.', estLines: 'Partidas del estimado' },
  { estTot: 'Project estimate', estNone: 'No estimate', estAmt: 'Agreed amount', estCo: 'Approved changes (included)', estEmpty: 'No estimate yet. Add line items below or set the project price.', estAmtH: 'This project uses an agreed amount. If you add line items, the estimate becomes their total.', estLines: 'Estimate line items' });
var wmode = '', tlAll = false, budEdit = false, feedAll = false, WORK_HIDE = ['photos', 'logs', 'cost'];
const del = (tb, id) => `<button class="ico x" data-del="${tb}:${id}" aria-label="${t('delete')}" title="${t('delete')}">✕</button>`;
const budOpts = () => [['', t('noCat')], ...cur.budget.map(b => [b.id, b.category || '·'])];
const catName = id => cur.budget.find(b => b.id === id)?.category || t('noCat');
const showShare = () => isAdmin() && pct() > 0;
const pct = () => { const v = +settings.share_pct; return isFinite(v) && settings.share_pct !== null && settings.share_pct !== undefined && settings.share_pct !== '' ? v : 10; };
const shareOf = c => { const s = c.sub * pct() / 100, r = c.tot > 0 ? Math.min(1, Math.max(0, c.paid / c.tot)) : 0; return { s, earned: s * r, pending: s - s * r, after: (c.profit || 0) - s }; };
const kinds = () => [['mat', t('materials')], ['lab', t('labor')]];
const kpi = (l, v, cls = '', e = '') => `<div class="kpi ${cls}"><small>${l}</small><b>${money(v)}</b>${e ? `<em>${e}</em>` : ''}</div>`;
const showInstall = () => { try { if (localStorage.getItem('cplus-noinstall')) return false; } catch (_) {} return /iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.standalone || matchMedia('(display-mode: standalone)').matches); };
const unseen = b => b.comments.filter(c => c.author === 'client' && !c.seen).length;
const setDot = s => { const d = $('#savedot'); if (d) d.textContent = s; };
const fail = e => { console.error(e); S.toast(/fetch|network/i.test(e.message || '') ? t('saveFail') : t('error') + ': ' + (e.message || e)); };

/* ---------- screens ---------- */
function setup() { return `<div class="lock"><div class="box">${S.MARK('l')}<h1>${t('setupT')}</h1><p>${t('setupS')}</p></div></div>`; }
function loginEmail() {
  return `<div class="lock"><form class="box" id="loginf">${S.MARK('l')}<h1>${t('loginT')}</h1><p>${t('loginS')}</p>
  ${PIN_ON ? `<button type="button" class="pinbig" data-loginmode="pin"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="6" r="1.6"/><circle cx="12" cy="6" r="1.6"/><circle cx="18" cy="6" r="1.6"/><circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/><circle cx="6" cy="18" r="1.6"/><circle cx="12" cy="18" r="1.6"/><circle cx="18" cy="18" r="1.6"/></svg><span><b>${t('usePin')}</b><small>${t('pinBigS')}</small></span></button><div class="orline"><span>${t('orOther')}</span></div>` : ''}
  <button type="button" class="gbtn" data-google><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg><span>${t('gLogin')}</span></button>
  <div class="orline"><span>${t('orEmail')}</span></div>
  <input id="em" type="email" value="${esc(lastEmail)}" autocomplete="username" placeholder="${t('email')}" aria-label="${t('email')}" style="letter-spacing:0;font-size:17px;text-align:start">
  <input id="pw" type="password" autocomplete="current-password" placeholder="${t('password')}" aria-label="${t('password')}" style="letter-spacing:0;font-size:17px;text-align:start">
  <div class="err" role="alert">${esc(err)}</div><button class="primary" type="submit"${busy ? ' disabled' : ''}>${busy ? t('loading') : t('login')}</button>
  ${new URLSearchParams(location.search).has('first') ? `<p style="margin-top:14px"><button type="button" class="btn2" data-first>${t('firstLink')}</button></p>` : ''}
  <p class="legal" style="margin-top:14px;font-size:13px;opacity:.75"><a href="${S.L === 'en' ? 'privacy.html' : 'privacidad.html'}" target="_blank" rel="noopener">${t('privacyLink')}</a> · <a href="${S.L === 'en' ? 'terms.html' : 'terminos.html'}" target="_blank" rel="noopener">${t('termsLink')}</a></p>
  <div style="margin-top:16px">${S.langSeg()}</div></form></div>`;
}
function first() {
  return `<div class="lock"><form class="box" id="firstf">${S.MARK('l')}<h1>${t('firstT')}</h1><p>${t('firstS')}</p>
  <input id="fc" autocomplete="off" autocapitalize="characters" placeholder="${t('setupCode')}" aria-label="${t('setupCode')}" style="letter-spacing:.2em;font-size:17px;text-align:center">
  <input id="fn" autocomplete="name" placeholder="${t('memberName')}" aria-label="${t('memberName')}" style="letter-spacing:0;font-size:17px;text-align:start">
  <input id="fe" type="email" autocomplete="username" placeholder="${t('email')}" aria-label="${t('email')}" style="letter-spacing:0;font-size:17px;text-align:start">
  <input id="fp" type="password" autocomplete="new-password" placeholder="${t('newPw')}" aria-label="${t('newPw')}" style="letter-spacing:0;font-size:17px;text-align:start">
  <div class="err" role="alert">${esc(err)}</div><button class="primary" type="submit"${busy ? ' disabled' : ''}>${busy ? t('loading') : t('createAdmin')}</button>
  <p style="margin-top:14px"><button type="button" class="btn2" data-tologin>${t('login')}</button></p></form></div>`;
}
let noEmail = '';
function noAccess() { return `<div class="lock"><div class="box">${S.MARK('l')}<h1>${t('noAccessT')}</h1><p>${t('noAccessS')}</p>${noEmail ? `<p><b>${esc(noEmail)}</b></p>` : ''}<button class="btn2" data-logout>${t('logout')}</button></div></div>`; }
const topbar = () => S.header(`${staff() ? topTools() : ''}<span id="netst" class="netst" hidden aria-live="polite"></span><span id="savedot" class="savedot" aria-live="polite"></span><button class="ghost gear${view === 'home' && hview === 'settings' ? ' on' : ''}" data-hv="settings" aria-label="${t('settingsNav')}" title="${t('settingsNav')}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg><span class="gt">${t('settingsNav')}</span></button>`, `<span class="role">${esc(me ? (me.name || '') + ' · ' + t('role_' + me.role) : t('contractor'))}</span>`, 'nolang-m');

function homeContractor() {
  const today = S.today(), lim = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
  const up = B.flatMap(b => b.steps.filter(s => !s.done && s.due_date && s.due_date <= lim).map(s => ({ ...s, pt: b.project.title, late: s.due_date < today }))).sort((a, b) => a.due_date.localeCompare(b.due_date));
  return topbar() + `<main><div class="wrap"><div class="secthead"><h1>${t('myProjects')}</h1></div>${clockBanner()}${todayCard()}${myTasksCard()}${quickCard()}${pushPrompt()}
  <div class="plist">${B.length ? B.map(b => { const c = S.calc(b), u = unseen(b) + msgUnread(b), nx = b.steps.slice().sort((x, y) => (x.sort || 0) - (y.sort || 0)).find(s => !s.done); return `<button class="pcard" data-open="${b.project.id}">${u ? `<span class="badge">${u}</span>` : ''}
    <span class="who2">${esc(b.project.client_name || '·')}</span><h3>${esc(b.project.title || t('project'))}</h3><span class="pill st-${stOf(b.project)}">${t('st_' + stOf(b.project))}</span>
    <div class="bar"><i style="width:${c.pct}%"></i></div><small class="sub">${c.pct}% ${t('done')}</small>
    <dl>${b.project.address ? `<dt>${t('projAddress')}</dt><dd>${esc(b.project.address)}</dd>` : ''}${nx ? `<dt>${t('nextStep')}</dt><dd>${esc(nx.title)}</dd>` : ''}</dl></button>`; }).join('') : `<div class="card"><p class="sub">${t('noAssigned')}</p></div>`}</div>
  ${crewHomeExtra()}
  <div class="cols" style="margin-top:18px"><div class="card week"><h2>${t('thisWeek')}</h2>${up.length ? `<ul>${up.map(s => `<li><time class="${s.late ? 'neg' : ''}">${fdate(s.due_date)}</time><div><b>${esc(s.title)}</b><small>${esc(s.pt)}</small></div></li>`).join('')}</ul>` : `<p class="sub">${t('noUpcoming')}</p>`}</div></div>
  <div class="card"><h2>${t('feedT')}</h2>${feedHtml(events(B, feedAll ? 40 : 5))}${!feedAll && events(B, 6).length > 5 ? `<button class="btn2 wide" data-feedall>${t('tlMore')}</button>` : ''}</div>
  </div></main>`;
}
function myTasksCard() {
  return (() => { const mt = B.flatMap(b => b.tasks.filter(x => !x.done && x.assigned_to === me.user_id).map(x => ({ ...x, pt: b.project.title, pid: b.project.id }))); return mt.length ? `<div class="card" style="margin-top:18px"><h2>${t('myTasks')}</h2>${mt.map(x => `<button class="alrow" data-open="${x.pid}"><span><b>${esc(x.title)}</b><small>${esc(x.pt)}${x.due_date ? ' · ' + fdate(x.due_date) : ''}</small></span></button>`).join('')}</div>` : ''; })();
}
function accountCard() {
  return `<form class="card" id="pwf"><h2>${t('myAccount')}</h2><p class="sub">${esc(me.email || '')} · ${t('role_' + me.role)}</p>
  <label>${t('newPw')}<input id="npw" type="password" autocomplete="new-password" minlength="8" style="display:block;width:100%;margin-top:6px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg);min-height:44px;font-size:16px"></label>
  <button class="btn2" type="submit" style="margin-top:10px">${t('changePw')}</button>
  ${PIN_ON ? `<div class="pinrow"><div><b>${t('pinMine')}</b><small class="sub">${pinMine && pinMine.has(me.user_id) ? '✓ ' + t('pinHas') : t('pinMineS')}</small></div><button class="btn2" type="button" data-mypin>${pinMine && pinMine.has(me.user_id) ? t('pinChange') : t('pinAskBtn')}</button></div>` : ''}</form>`;
}
function teamCard() {
  const inp = 'style="display:block;width:100%;margin-top:6px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg);min-height:44px;font-size:16px"';
  const roles = ['contractor', 'manager', 'admin'];
  const lc = lastCreated, msg = lc ? t('credsMsg').replace('{n}', lc.name.split(' ')[0]).replace('{u}', loginUrl()).replace('{e}', lc.email).replace('{p}', lc.password) : '';
  return `<div class="card"><h2>${t('team')}</h2><p class="sub">${t('teamSub')}</p>
  ${team.map(m => `<div class="row trow"><div><b>${esc(m.name)}</b>${m.user_id === me.user_id ? ` <small class="sub">(${t('you')})</small>` : ''}<br><small class="sub">${esc(m.email)}</small></div>
    ${m.user_id === me.user_id ? `<span class="pill">${t('role_' + m.role)}</span>` : `<select data-setrole="${m.user_id}" aria-label="${t('roleL')}">${roles.map(r => `<option value="${r}"${m.role === r ? ' selected' : ''}>${t('role_' + r)}</option>`).join('')}</select>`}
    <button class="btn2" data-resetpw="${m.user_id}">${t('resetPw')}</button>${PIN_ON ? `<button class="btn2" data-setpin="${m.user_id}">${pinMine && pinMine.has(m.user_id) ? t('pinChange') : t('pinSet')}</button>` : ''}${m.user_id === me.user_id ? '<span></span>' : `<button class="btn2 danger" data-rmm="${m.user_id}">${t('removeM')}</button>`}</div>`).join('')}
  ${lc ? `<div class="card" style="border-color:var(--cu);margin-top:14px"><b>${t('sendCreds')}</b><pre style="white-space:pre-wrap;font:inherit;margin:8px 0">${esc(msg)}</pre><div class="acts"><button class="primary" data-copylink="${esc(msg)}">${t('copy')}</button><a class="btn2" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a><button class="btn2" data-hidecreds>${t('done2')}</button></div></div>` : ''}
  <form id="teamf" style="margin-top:16px"><h3 style="margin:0 0 8px">${t('addMember')}</h3><div class="grid2">
  <label>${t('memberName')}<input id="tm-name" maxlength="80" ${inp}></label><label>${t('email')}<input id="tm-email" type="email" autocapitalize="off" maxlength="160" ${inp}></label>
  <label>${t('roleL')}<select id="tm-role" ${inp}>${roles.map(r => `<option value="${r}">${t('role_' + r)}</option>`).join('')}</select></label>
  <label>${t('tempPass')}<input id="tm-pw" value="${genPw()}" minlength="8" ${inp}></label></div>
  <button class="primary" type="submit" style="margin-top:12px">${t('addMember')}</button></form></div>`;
}

/* ---------- push notifications ---------- */
let pushSt = 'unknown', pushKeyV = null;
const isIOSd = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
async function curSub() { try { const r = await navigator.serviceWorker.getRegistration(); return r ? await r.pushManager.getSubscription() : null; } catch (_) { return null; } }
async function pushRefresh() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) pushSt = isIOSd() && !isStandalone() ? 'ios' : 'unsupported';
  else if (Notification.permission === 'denied') pushSt = 'denied';
  else { const sub = await curSub(); pushSt = sub ? 'on' : 'off'; if (sub) API.savePush(sub.toJSON(), S.L).catch(() => {}); }
  if (pushSt === 'off' && !pushKeyV) pushKeyV = await API.pushKey().catch(() => null);
}
const pushLater = () => { try { return !!localStorage.getItem('cplus-pushlater'); } catch (_) { return false; } };
function pushCard() {
  const why = t(staff() ? 'pushWhyStaff' : 'pushWhyCrew');
  const body = pushSt === 'on' ? `<p class="okline">✓ ${t('pushOn')}</p><p class="sub">${why}</p><div class="acts"><button class="btn2" data-pushtest>${t('pushTest')}</button><button class="btn2" data-pushoff>${t('pushOffBtn')}</button></div>`
    : pushSt === 'off' ? `<p class="sub">${why}</p><div class="acts"><button class="primary" data-pushon>${t('pushOnBtn')}</button></div>`
    : pushSt === 'ios' ? `<p class="sub">${t('pushIOS')}</p><div class="acts"><button class="btn2" data-ioshint>${t('pushHowIOS')}</button></div>`
    : pushSt === 'denied' ? `<p class="sub">${t('pushDenied')}</p>` : `<p class="sub">${t('pushNo')}</p>`;
  return `<div class="card"><h2>${t('pushT')}</h2>${body}<div class="acts" style="margin-top:8px"><button class="btn2" data-pwa-install hidden>${t('installApp')}</button></div></div>`;
}
function pushPrompt() {
  if (pushSt !== 'off' || pushLater() || !pushKeyV) return '';
  return `<div class="card pushask"><div><b>${t('pushAskT')}</b><p class="sub">${t(staff() ? 'pushWhyStaff' : 'pushWhyCrew')}</p></div><div class="acts"><button class="primary" data-pushon>${t('pushOnBtn')}</button><button class="btn2" data-pushlater>${t('notNow')}</button></div></div>`;
}
function settingsView() {
  if (isAdmin() && !esignSt) setTimeout(loadEsign, 0);
  const back = `<button class="btn2" data-hv="projects">${t('back')}</button>`;
  const company = isAdmin() ? `<div class="card ed"><h2>${t('settings')}</h2><div class="grid2" style="margin-top:12px"><label>${t('company')}${fld('settings', settings, 'company')}</label><label>${t('cname')}${fld('settings', settings, 'contact_name')}</label><label>${t('phone')}${fld('settings', settings, 'phone', 'tel')}</label><label>${t('email')}${fld('settings', settings, 'email', 'email')}</label><label>${t('sharePct')}${fld('settings', { ...settings, share_pct: pct() }, 'share_pct', 'number')}</label><label>${t('laborRate')}${fld('settings', { ...settings, labor_rate: coRate() }, 'labor_rate', 'number')}</label><label>${t('approveOver')}${fld('settings', settings, 'approve_over', 'number')}</label></div><p class="hint">${t('approveHint')}</p><label class="chkrow">${chk('settings', settings, 'weekly_email', t('weeklyOn'))} ${t('weeklyOn')}</label><p class="hint">${t('weeklyHint')}</p><p class="hint">${t('shareHint')}</p><p class="hint">${t('laborHint')}</p></div>` : '';
  return topbar() + `<main><div class="wrap"><div class="secthead"><h1>${t('settingsNav')}</h1>${back}</div>
  ${pushCard()}${isAdmin() ? esignSettings() : ''}${company}${isAdmin() ? teamCard() : ''}${accountCard()}
  <div class="card"><h2>${t('lang')}</h2><div style="margin-top:10px">${S.langSeg()}</div></div>
  <div class="card"><h2>${t('privT')}</h2><label class="chk" style="display:flex;gap:10px;align-items:flex-start;margin-top:10px"><input type="checkbox" id="usageon" ${window.Insights && window.Insights.isOff && window.Insights.isOff() ? '' : 'checked'}><span>${t('privUsage')}<br><small class="sub">${t('privUsageS')}</small></span></label></div>
  <p style="text-align:center;margin:22px 0"><button class="btn2 danger" data-logout>${t('logout')}</button></p></div></main>`;
}
function home() {
  if (hview === 'settings') return settingsView();
  if (!staff()) return homeContractor();
  if (hview === 'review') return topbar() + `<main><div class="wrap">${hnav()}${reviewList()}</div></main>`;
  if (hview === 'dash') return topbar() + `<main><div class="wrap">${hnav()}${dashView()}</div></main>`;
  if (hview === 'feed') return topbar() + `<main><div class="wrap">${hnav()}<div class="secthead"><h1>${t('feedT')}</h1></div><p class="sub">${t('feedS')}</p><div class="card">${feedHtml(events(B))}</div></div></main>`;
  if (hview === 'taxes') return topbar() + `<main><div class="wrap">${hnav()}${taxView()}</div></main>`;
  if (hview === 'leads') return topbar() + `<main><div class="wrap">${hnav()}${leadsView()}</div></main>`;
  if (hview === 'crew') return topbar() + `<main><div class="wrap">${hnav()}${crewView()}</div></main>`;
  if (hview === 'history' && isAdmin()) return topbar() + `<main><div class="wrap">${hnav()}${historyView()}</div></main>`;
  if (hview === 'inbox') return topbar() + `<main><div class="wrap">${hnav()}${inboxView()}</div></main>`;
  const shown = B.filter(b => rvOf(b.project) === 'approved' && matchQ(b) && (pfilter === 'all' || stOf(b.project) === pfilter) && (afilter === 'all' || (afilter === 'none' ? !b.project.assigned_to : b.project.assigned_to === afilter)));
  const cs = shown.map(b => S.calc(b)), sum = k => cs.reduce((a, c) => a + (c[k] || 0), 0);
  const AP = B.filter(b => rvOf(b.project) === 'approved'), count = s => AP.filter(b => stOf(b.project) === s).length;
  const today = S.today(), lim = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
  const up = B.flatMap(b => b.steps.filter(s => !s.done && s.due_date && s.due_date <= lim).map(s => ({ ...s, pt: b.project.title, late: s.due_date < today }))).sort((a, b) => a.due_date.localeCompare(b.due_date));
  return topbar() + `<main><div class="wrap">${hnav()}
  <div class="secthead"><h1>${t('projects')}</h1>${creating ? '' : `<button class="primary" data-newp>${t('newProject')}</button>`}</div>
  ${homeTools()}${recv ? recvForm() : ''}
  ${creating ? newForm() : ''}
  ${!isAdmin() ? quickCard() : ''}
  ${B.length ? `<div class="filters" role="group" aria-label="${t('status')}">${['all', ...STATUSES].map(s => `<button data-pf="${s}" class="${pfilter === s ? 'on' : ''}" aria-pressed="${pfilter === s}">${s === 'all' ? t('all') : t('st_' + s)} <span class="cnt">${s === 'all' ? AP.length : count(s)}</span></button>`).join('')}</div>` : ''}
  ${B.length && contractors().length ? `<div class="filters" role="group" aria-label="${t('assignedTo')}">${[['all', t('everyone')], ...contractors().map(m => [m.user_id, m.name]), ['none', t('unassigned')]].map(([v, l]) => `<button data-af="${v}" class="${afilter === v ? 'on' : ''}" aria-pressed="${afilter === v}">${esc(l)} <span class="cnt">${AP.filter(b => v === 'all' || (v === 'none' ? !b.project.assigned_to : b.project.assigned_to === v)).length}</span></button>`).join('')}</div>` : ''}
  ${pushPrompt()}
  ${false && showInstall() ? `<div class="card" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><img src="icon-180.png" alt="" width="48" height="48" style="border-radius:11px"><div style="flex:1 1 220px"><b>${t('installT')}</b><p class="sub" style="margin:2px 0 0">${t('installS')}</p></div><button class="btn2" data-hideinstall>${t('hide')}</button></div>` : ''}
  ${B.length ? `<section class="card sum"><div class="sts">${stat(t('receivable'), sum('bal'))}${stat(t('profit'), sum('profit'), sum('profit') < 0 ? 'neg' : 'pos')}</div><div class="lns">${line(t('contracts'), sum('tot'))}${line(t('collected'), sum('paid'))}${line(t('spent'), sum('spent'))}</div>
  ${showShare() ? (() => { const sh = cs.map(shareOf), tot = k => sh.reduce((x, y) => x + y[k], 0); return shareFold({ s: tot('s'), earned: tot('earned'), pending: tot('pending'), after: tot('after') }, 'share-home'); })() : ''}</section>` : ''}
  ${(() => { const n = B.filter(b => rvOf(b.project) === 'review').length; return n ? `<button class="card rvbanner" data-hv="review"><b>${t(n === 1 ? 'nReview1' : 'nReview').replace('{n}', n)}</b><span>${t('reviewBtn')} →</span></button>` : ''; })()}
  ${approvalsCard()}
  ${budgetAlerts()}
  ${leadsCard()}
  <div class="plist">${shown.length ? '' : (B.length ? `<p class="sub">${t('noneInStatus')}</p>` : '')}${shown.map((b, i) => { const c = cs[i], u = unseen(b); return `<button class="pcard" data-open="${b.project.id}">${u ? `<span class="badge" title="${t('unread')}">${u}</span>` : ''}
    <span class="who2">${esc(b.project.client_name || '·')}</span><h3>${esc(b.project.title || t('project'))}</h3><span class="pill st-${stOf(b.project)}">${t('st_' + stOf(b.project))}</span> <span class="pill">${esc(nameOf(b.project.assigned_to) || t('unassigned'))}</span>
    <div class="bar"><i style="width:${c.pct}%"></i></div><small class="sub">${c.pct}% ${t('done')}</small>
    <dl><dt>${t(stOf(b.project) === 'estimate_sent' ? 'estTot' : 'contract')}</dt><dd>${c.tot > 0 ? money(c.tot) : `<span class="sub">${t('estNone')}</span>`}</dd><dt>${t('collected')}</dt><dd>${money(c.paid)}</dd><dt>${t('spent')}</dt><dd>${money(c.spent)} ${t('of')} ${money(c.bud)}</dd><dt>${t('profit')}</dt><dd style="color:${c.profit < 0 ? '#b23a26' : 'var(--ok)'}">${money(c.profit)}</dd>${showShare() ? `<dt>${t('share')} ${pct()}%</dt><dd><b>${money(shareOf(c).s)}</b></dd><dt>${t('shareEarned')}</dt><dd>${money(shareOf(c).earned)}</dd>` : ''}</dl></button>`; }).join('')}</div>
  ${B.length ? '' : `<div class="card" style="text-align:center"><p class="sub">${t('none')}</p><button class="btn2" data-sample>${t('sampleProject')}</button></div>`}
  <div class="cols" style="margin-top:18px"><div class="card week"><h2>${t('thisWeek')}</h2>${up.length ? `<ul>${up.map(s => `<li><time class="${s.late ? 'neg' : ''}">${fdate(s.due_date)}</time><div><b>${esc(s.title)}</b><small>${esc(s.pt)}</small></div></li>`).join('')}</ul>` : `<p class="sub">${t('noUpcoming')}</p>`}</div>
</div>
  ${B.length ? `<p style="text-align:center"><button class="btn2" data-sample>${t('sampleProject')}</button></p>` : ''}
  </div></main>`;
}

const fe = k => `<small class="ferr" id="err-${k}" role="alert"></small>`;
function newForm() {
  return `<form class="card npf" id="newpf" novalidate>
  <h2>${t('newProjectT')}</h2>
  <fieldset><legend><b>1</b>${t('npStep1')}</legend>
    <label>${t('fullName')} <i>*</i><input id="np-name" autocomplete="off" maxlength="200" placeholder="Ej. María López">${fe('name')}</label>
    <div class="grid2"><label>${t('phone1')} <i>*</i><input id="np-phone" type="tel" inputmode="tel" maxlength="40" placeholder="(801) 555-0134">${fe('phone')}</label>
    <label>${t('email')} <i>*</i><input id="np-email" type="email" inputmode="email" autocapitalize="off" maxlength="160" placeholder="nombre@gmail.com">${fe('email')}</label></div>
    <label>${t('phone2')}<input id="np-phone2" type="tel" inputmode="tel" maxlength="40"></label>
  </fieldset>
  <fieldset><legend><b>2</b>${t('npStep2')}</legend>
    <p class="lbl">${t('npJob')}</p><div class="jobchips" role="radiogroup" aria-label="${t('npJob')}">${S.SERVICES.map((s, i) => `<label class="jchip"><input type="radio" name="np-svc" value="${s}"${i === 0 ? ' checked' : ''}><span>${t('svc_' + s)}</span></label>`).join('')}</div>
    <label>${t('npPrice')}<input id="np-price" type="number" inputmode="decimal" min="0" step="any" placeholder="15000"><small class="hint" style="display:block;margin:4px 0 0">${t('npPriceH')}</small></label>
    <div class="grid2"><label>${t('status')}<select id="np-status">${STATUSES.map(s => `<option value="${s}">${t('st_' + s)}</option>`).join('')}</select></label></div>
    <label>${t('projAddress')}<input id="np-address" maxlength="300" autocomplete="off" placeholder="1234 E Main St, Lehi, UT"></label>
    <label>${t('ptitle')}<input id="np-title" maxlength="200" placeholder="${t('ptitleEx')}"><small class="hint" style="display:block;margin:4px 0 0">${t('titleAuto')}</small></label>
  </fieldset>
  <fieldset><legend><b>3</b>${t('npStep3')}</legend>
    <label>${t('details')}<textarea id="np-details" rows="5" maxlength="4000" placeholder="${t('detailsPh')}"></textarea><small class="hint" style="display:block;margin:4px 0 0">${t('detailsHint')}</small></label>
  </fieldset>
  <div class="npbar"><button class="btn2" type="button" data-cancelnew>${t('cancel')}</button><button class="primary" type="submit">${t('create')}</button></div>
  </form>`;
}
/* ---------- leads: pipeline ---------- */
let lstage = 'open';
const LSTAGES = ['new', 'contacted', 'quoted', 'won', 'lost', 'archived'];
const LOPEN = ['new', 'contacted', 'quoted'];
const svcName = x => { const k = 'svc_' + x, v = t(k); return v && v !== k ? v : x; };
const plusDays = n => new Date(Date.now() + n * 864e5 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const leadDue = l => LOPEN.includes(l.status) && l.next_follow_up && l.next_follow_up <= S.today();
const leadCounts = () => ({ fresh: leads.filter(l => l.status === 'new').length, due: leads.filter(leadDue).length });
function leadsCard() {
  const { fresh, due } = leadCounts();
  if (!fresh && !due) return '';
  const parts = [fresh ? t(fresh === 1 ? 'lNew1' : 'lNewN').replace('{n}', fresh) : '', due ? t(due === 1 ? 'lDue1' : 'lDueN').replace('{n}', due) : ''].filter(Boolean);
  return `<button class="card rvbanner" data-hv="leads"><b>${parts.join(' · ')}</b><span>${t('lSee')} →</span></button>`;
}
function leadWa(l) {
  const d = (l.phone || '').replace(/\D/g, ''); if (!d) return '';
  const svc = l.service ? svcName(l.service).toLowerCase() : '';
  const msg = l.lang === 'en'
    ? `Hi ${l.name.split(' ')[0]}, this is ${'C Plus'}. We got your request${svc ? ' for ' + svc : ''}. When is a good time for us to come take a look?`
    : `Hola ${l.name.split(' ')[0]}, te saluda ${'C Plus'}. Recibimos tu solicitud${svc ? ' de ' + svc : ''}. ¿Cuándo te queda bien que pasemos a ver el trabajo?`;
  return `https://wa.me/${d.length === 10 ? '1' + d : d}?text=${encodeURIComponent(msg)}`;
}
function leadCard(l) {
  const tel = (l.phone || '').replace(/[^\d+]/g, ''), wa = leadWa(l), due = leadDue(l), late = due && l.next_follow_up < S.today();
  const inp = (f, type, extra = '') => `data-t="leads" data-id="${l.id}" data-f="${f}" ${extra}`;
  return `<div class="co lead" id="lead-${l.id}"><div class="top2"><b>${esc(l.name)}</b><span>${due ? `<span class="pill ${late ? 'late' : 'pending'}">${t(late ? 'lLate' : 'lToday')}</span> ` : ''}<span class="pill ls-${l.status}">${t('lst_' + l.status)}</span></span></div>
  <small class="sub">${fdate(l.created_at)}${l.service ? ' · ' + esc(svcName(l.service)) : ''}${l.city ? ' · ' + esc(l.city) : ''} · ${l.lang === 'en' ? 'English' : 'Español'}${l.quote_amount != null && ['quoted', 'won'].includes(l.status) ? ' · <b>' + money(+l.quote_amount) + '</b>' : ''}</small>
  ${l.message ? `<p class="lmsg">${esc(l.message)}</p>` : ''}
  ${(l.photos || []).length ? `<div class="lpics">${l.photos.map((p, i) => leadUrls[p] ? `<a href="${esc(leadUrls[p])}" target="_blank" rel="noopener"><img src="${esc(leadUrls[p])}" alt="${t('photo')} ${i + 1}" width="88" height="88" loading="lazy"></a>` : '').join('')}</div>` : ''}
  <div class="lcontact">${tel ? `<a class="btn2" href="tel:${esc(tel)}">${t('call')}</a>` : ''}${wa ? `<a class="btn2" href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${l.email ? `<a class="btn2" href="mailto:${esc(l.email)}">${t('mail')}</a>` : ''}</div>
  ${tel ? `<small class="sub lsms">${l.sms_consent_at ? t('lSmsYes').replace('{d}', fdate(l.sms_consent_at)) : t('lSmsNo')}</small>` : ''}
  <details class="ledit"${l.status === 'new' ? '' : ' open'}><summary>${t('lManage')}</summary><div class="grid2">
    <label>${t('lStage')}<select ${inp('status')}>${LSTAGES.map(s => `<option value="${s}"${l.status === s ? ' selected' : ''}>${t('lst_' + s)}</option>`).join('')}</select></label>
    <label>${t('lFollow')}<input type="date" value="${esc(l.next_follow_up || '')}" ${inp('next_follow_up')}></label>
    ${['quoted', 'won'].includes(l.status) ? `<label>${t('lQuote')}<input type="number" min="0" step="1" inputmode="decimal" value="${l.quote_amount ?? ''}" ${inp('quote_amount')}></label>` : ''}
    ${l.status === 'lost' ? `<label>${t('lLost')}<input maxlength="200" value="${esc(l.lost_reason || '')}" placeholder="${t('lLostPh')}" ${inp('lost_reason')}></label>` : ''}
    <label class="full">${t('lNotes')}<textarea rows="2" maxlength="4000" placeholder="${t('lNotesPh')}" ${inp('notes')}>${esc(l.notes || '')}</textarea></label>
  </div></details>
  <div class="acts">${l.status !== 'won' ? `<button class="primary" data-leadp="${l.id}">${t('leadToProject')}</button>` : (l.project_id ? `<button class="btn2" data-open="${l.project_id}">${t('lOpenProj')}</button>` : '')}${l.status !== 'archived' ? `<button class="btn2" data-leadst="${l.id}:archived">${t('archive')}</button>` : ''}</div></div>`;
}
function leadsView() {
  const n = s => s === 'open' ? leads.filter(l => LOPEN.includes(l.status)).length : leads.filter(l => l.status === s).length;
  const list = leads.filter(l => lstage === 'open' ? LOPEN.includes(l.status) : l.status === lstage)
    .sort((x, y) => (leadDue(y) - leadDue(x)) || String(x.next_follow_up || '9').localeCompare(String(y.next_follow_up || '9')) || String(y.created_at).localeCompare(String(x.created_at)));
  const quoted = leads.filter(l => l.status === 'quoted').reduce((a, l) => a + (+l.quote_amount || 0), 0);
  const month = S.today().slice(0, 7), wonM = leads.filter(l => l.status === 'won' && String(l.updated_at || l.created_at).slice(0, 7) === month).length;
  const closed = leads.filter(l => l.status === 'won' || l.status === 'lost').length, rate = closed ? Math.round(100 * leads.filter(l => l.status === 'won').length / closed) : null;
  return `<div class="secthead"><h1>${t('leads')}</h1></div><p class="sub">${t('leadsSub')}</p>
  <section class="card sum"><div class="sts">${stat(t('lOpenQuoted'), quoted)}<div class="st"><small>${t('lWonMonth')}</small><b>${wonM}</b></div>${rate == null ? '' : `<div class="st"><small>${t('lRate')}</small><b>${rate}%</b></div>`}</div></section>
  <div class="filters" role="group" aria-label="${t('lStage')}">${['open', ...LSTAGES].map(s => `<button data-lf="${s}" class="${lstage === s ? 'on' : ''}" aria-pressed="${lstage === s}">${t(s === 'open' ? 'lOpen' : 'lst_' + s)} <span class="cnt">${n(s)}</span></button>`).join('')}</div>
  <div class="card" id="leads">${list.length ? list.map(leadCard).join('') : `<p class="sub">${t('lNone')}</p>`}</div>`;
}
function project() {
  const u = unseen(cur), p = cur.project;
  const tabs = staff() ? Object.assign({ dash: cDash, cost: cCost }, isRecv(p) ? { review: cReview } : {}, { team: cTeam }, isAdmin() ? { history: cHistory } : {}, { project: cProj, estimate: cEst, money: cMoney, pays: cPays, invoices: cPays, changes: cChanges, photos: cPhotos, checks: cChecks, logs: cLogs, progress: cWork, materials: cMats, docs: cDocs, messages: cMsgs })
    : { progress: cWork, photos: cPhotos, checks: cChecks, logs: cLogs, materials: cMats, hours: cHours, team: cTeam, messages: cMsgs, info: cInfo };
  const TN = { progress: 'workTab', pays: 'cobrosTab', invoices: 'cobrosTab', photos: 'photosTab', checks: 'checksTab', logs: 'logsTab', review: 'review', cost: 'costTab', team: 'teamTab', hours: 'hoursTab', history: 'history' };
  if (!tabs[ctab]) ctab = Object.keys(tabs)[0];
  const GR = staff() ? [['g_sum', ['dash', 'cost', 'review', 'history']], ['g_money', ['pays', 'changes', 'money', 'estimate']], ['g_work', ['progress', 'photos', 'checks', 'logs', 'materials']], ['g_team', ['team']], ['g_client', ['project', 'docs', 'messages']]]
    : [['g_work', ['progress', 'photos', 'checks', 'logs', 'materials', 'hours']], ['g_team', ['team']], ['g_client', ['messages']], ['info', ['info']]];
  const groups = GR.map(([g, ks]) => [g, ks.filter(k => tabs[k])]).filter(([, ks]) => ks.length);
  const curG = groups.find(([, ks]) => ks.includes(ctab)) || groups[0];
  const bdg = k => (k === 'review' && rvOf(p) === 'review' ? '<span class="badge">!</span>' : '') + (k === 'messages' && u ? `<span class="badge">${u}</span>` : '') + (k === 'team' && msgUnread(cur) ? `<span class="badge">${msgUnread(cur)}</span>` : '') + (k === 'cost' && staff() && jc(cur).st === 'over' ? '<span class="badge">!</span>' : '');
  const tl = k => k === 'project' && staff() ? t('clientTab') : t(TN[k] || k);
  const nav = `<nav class="cbar"><div class="wrap"><button data-home class="bk" aria-label="${t('back')}"><span aria-hidden="true">←</span><span class="bkt">${t('back').replace(/^←\s*/, '')}</span></button>${groups.map(([g, ks]) => `<button data-ctab="${ks[0]}" class="${curG[0] === g ? 'on' : ''}"${curG[0] === g ? ' aria-current="page"' : ''}>${t(g)}${ks.map(bdg).join('')}</button>`).join('')}</div></nav>
  ${curG[1].filter(k => !WORK_HIDE.includes(k) || k === ctab).length > 1 ? `<nav class="subbar" aria-label="${t(curG[0])}"><div class="wrap">${curG[1].filter(k => !WORK_HIDE.includes(k) || k === ctab).map(k => `<button data-ctab="${k}" class="${ctab === k ? 'on' : ''}"${ctab === k ? ' aria-current="true"' : ''}>${tl(k)}${bdg(k)}</button>`).join('')}</div></nav>` : ''}`;
  if (!staff()) return topbar() + nav + `
  <main class="ed"><div class="wrap"><div class="phead"><h1 class="titleinp" style="border:0">${esc(p.title || t('project'))}</h1><span class="pill st-${stOf(p)}">${t('st_' + stOf(p))}</span></div>
  <div class="pclient"><b>${esc(p.client_name || '·')}</b>${p.client_phone ? `<a href="tel:+${S.intl(p.client_phone)}">${esc(p.client_phone)}</a>` : ''}${p.address ? `<span>${esc(p.address)}</span>` : ''}</div>
  ${clockCard(cur)}${tabs[ctab]()}</div></main>`;
  return topbar() + nav + `
  <main class="ed"><div class="wrap">${pHeadStaff(p)}
  ${rvOf(p) !== 'approved' && ctab !== 'review' ? `<button class="card rvbanner rv-${rvOf(p)}" data-ctab="review"><b>${t('rv_' + rvOf(p))}${p.source_company ? ' · ' + esc(p.source_company) : ''}</b><span>${t('reviewBtn')} →</span></button>` : ''}
  ${ctab === 'project' ? crewCard(p) : ''}
  ${rvOf(p) === 'approved' && ctab === 'project' ? shareBar(p) + groupRow(p) : ''}${tabs[ctab]()}</div></main>`;
}
function buyForm() {
  return `<div class="card"><div class="secthead" style="margin:0"><h2 style="margin-inline-end:auto">${t('logBuy')}</h2><button class="primary cam" type="button" data-scan="${cur.project.id}">${camIco}${t('scanReceipt')}</button></div><form class="form" id="buyf" style="margin-top:12px">
  <label class="wide">${t('desc')}<input id="xe-desc" type="text"></label><label>${t('amt')}<input id="xe-amt" type="number" step="any" inputmode="decimal"></label><label>${t('date')}<input id="xe-date" type="date" value="${S.today()}"></label>
  <label>${t('cat')}<select id="xe-cat">${budOpts().map(([v, l], i) => `<option value="${esc(v)}"${i === 1 ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label><label>${t('store')}<input id="xe-store" type="text"></label><label>${t('taxCat')}<select id="xe-tax">${taxOpts().map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select></label><label>${t('payMethod')}<select id="xe-pay">${payOpts().map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select></label>
  <label class="wide">${t('linkMat')}<select id="xe-mat"><option value="">${t('noMat')}</option>${cur.materials.filter(m => !m.purchased).map(m => `<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select></label>
  <label class="wide">${t('receipt')}<input id="xe-file" type="file" accept="image/*,application/pdf"></label>
  <button class="primary" type="submit">${t('register')}</button></form></div>`;
}
function payForm() {
  return `<div class="card"><h2>${t('logPay')}</h2><form class="form" id="payf" style="margin-top:12px"><label>${t('amt')}<input id="xp-amt" type="number" step="any" inputmode="decimal"></label><label>${t('date')}<input id="xp-date" type="date" value="${S.today()}"></label><label>${t('note')}<input id="xp-note" type="text"></label><button class="primary" type="submit">${t('register')}</button></form></div>`;
}
function catBars(c) {
  return cur.budget.map(b => { const s = c.byCat(b.id), ov = s > b.amount, pc = b.amount ? Math.min(100, s / b.amount * 100) : 0;
    return `<div class="cat"><div class="top2"><b>${esc(b.category)}</b><span>${money(s)} ${t('of')} ${money(b.amount)}</span></div><div class="bar"><i class="${ov ? 'over' : ''}" style="width:${ov ? 100 : pc}%"></i></div>${ov ? `<small class="neg" style="font-weight:600">${t('over')}: ${money(s - b.amount)}</small>` : ''}</div>`; }).join('') || `<p class="sub">${t('none')}</p>`;
}
function cInfo() {
  const p = cur.project, maps = p.address ? 'https://maps.google.com/?q=' + encodeURIComponent(p.address) : '';
  return `<div class="card"><h2>${t('info')}</h2><dl class="info" style="display:grid;grid-template-columns:auto 1fr;gap:8px 16px;margin:12px 0 0">
  <dt>${t('fullName')}</dt><dd style="margin:0">${esc(p.client_name || '·')}</dd>
  ${p.client_phone ? `<dt>${t('phone1')}</dt><dd style="margin:0"><a href="tel:+${S.intl(p.client_phone)}">${esc(p.client_phone)}</a></dd>` : ''}
  ${p.address ? `<dt>${t('projAddress')}</dt><dd style="margin:0">${esc(p.address)} · <a href="${maps}" target="_blank" rel="noopener">${t('openMaps')}</a></dd>` : ''}
  ${p.service ? `<dt>${t('service')}</dt><dd style="margin:0">${t('svc_' + p.service)}</dd>` : ''}
  ${p.start_date ? `<dt>${t('start')}</dt><dd style="margin:0">${fdate(p.start_date)}</dd>` : ''}${p.end_date ? `<dt>${t('end')}</dt><dd style="margin:0">${fdate(p.end_date)}</dd>` : ''}</dl>
  ${p.details ? `<h3 style="margin-top:16px">${t('details')}</h3><p style="white-space:pre-wrap">${esc(p.details)}</p>` : ''}</div>`;
}
function cDash() {
  const c = S.calc(cur);
  const banner = stOf(cur.project) === 'estimate_accepted' && !cur.documents.some(x => x.kind === 'contract' && x.status !== 'void') ? `<div class="card" style="border-color:var(--cu);display:flex;gap:12px;align-items:center;flex-wrap:wrap"><b style="flex:1 1 260px">${t('contractBanner')}</b><button class="primary" data-ctab="docs">${t('goDocs')}</button></div>` : '';
  return nextCard() + approvalsCard(cur) + `<section class="card sum"><div class="sts">${stat(t('receivable'), c.bal)}${stat(t('profit'), c.profit, c.profit < 0 ? 'neg' : 'pos')}</div><div class="lns">${line(t('contract'), c.tot)}${line(t('collected'), c.paid)}</div>
  ${showShare() ? shareFold(shareOf(c), 'share-p') : ''}</section>` + budgetHealth(c) + `
  ${jcMini(jc(cur))}
  <div class="qacts"><button class="primary cam" data-scan="${cur.project.id}">${camIco}${t('scanReceipt')}</button><button class="btn2" data-ctab="team">${t('msgBtn')}</button><button class="btn2" data-ctab="money">+ ${t('qaExpense')}</button><button class="btn2" data-ctab="pays">+ ${t('qaPay')}</button></div>
  <div class="cols"><div class="card"><h2>${t('byCat')}</h2>${catBars(c)}</div><div class="card"><h2>${t('recent')}</h2>${expSorted().slice(0, 6).map(e => `<div class="mat"><div><b>${esc(e.description)}</b> ${apxPill(e)}<small>${fdate(e.spent_on)} · ${esc(e.vendor)} · ${esc(catName(e.budget_id))}</small></div><span class="n">${money(e.amount)}</span></div>`).join('') || `<p class="sub">${t('none')}</p>`}</div></div>
  ${allCard()}`;
}
const expSorted = () => cur.expenses.slice().sort((a, b) => String(b.spent_on).localeCompare(String(a.spent_on)));
function cMoney() {
  const c = S.calc(cur), bc = id => (cur.budget.find(x => x.id === id) || {}).category;
  const budRead = sorted('budget').map(b => { const sp = c.byCat(b.id), am = +b.amount || 0, u = am > 0 ? sp / am * 100 : 0;
    return `<div class="budrow"><div class="b1"><b>${esc(b.category || '·')}</b><span>${money(sp)} <small>/ ${money(am)}</small></span></div><div class="meter ${u > 100 ? 'over' : u >= 90 ? 'warn' : ''}"><i style="width:${Math.min(100, u)}%"></i></div></div>`; }).join('');
  return approvalsCard(cur) + buyForm2() + `<div class="card"><div class="cardhead"><h2>${t('budget')}</h2><button class="btn2 sm" data-budedit>${t(budEdit ? 'doneEdit' : 'budEditB')}</button></div><p class="sub">${money(c.spent)} ${t('of')} ${money(c.bud)} · ${t('left')}: <b>${money(c.left)}</b></p>
  ${budEdit ? sorted('budget').map(b => `<div class="row r-bud">${fld('budget', b, 'category', 'text', 'ct')}${fld('budget', b, 'amount', 'number', 'am')}<span class="spent">${money(c.byCat(b.id))}</span>${del('budget', b.id)}</div>`).join('') + `<button class="add" data-add="budget">${t('addCat')}</button>` : (budRead || `<p class="sub">${t('none')}</p><button class="add" data-add="budget">${t('addCat')}</button>`)}</div>
  <div class="card"><h2>${t('expLog')}</h2><p class="sub">${cur.expenses.length} · ${money(c.spent)}</p>
  ${expSorted().map(e => `<div class="exrow" data-exrow="${e.id}"><button class="excard" data-exedit="${e.id}" aria-label="${esc(t('exEdit') + ': ' + (e.description || ''))}"><span class="ex1"><b>${esc(e.description || t('expense'))}</b><b class="am">${money(e.amount)}</b></span><small class="ex2">${e.spent_on ? fdate(e.spent_on) : ''}${bc(e.budget_id) ? ' · ' + esc(bc(e.budget_id)) : ''}${e.vendor ? ' · ' + esc(e.vendor) : ''}${e.receipt ? '' : ` · <span class="norc">${t('noRcShort')}</span>`}</small></button>${e.receipt ? `<button class="icob" data-rcv="${esc(e.receipt)}" aria-label="${t('viewReceipt')}">${svgI('expense')}</button>` : `<button class="icob add" data-rc="${e.id}" aria-label="${t('addReceipt')}">${camIco}</button>`}<span hidden>${del('expenses', e.id)}</span></div>`).join('') || `<p class="sub">${t('none')}</p>`}</div>`;
}
function exSheet(id) {
  const e = cur.expenses.find(x => x.id === id); if (!e) return;
  const row = (l, h) => `<label class="exf">${l}${h}</label>`;
  const el = openSheet(`<div class="psheet exsheet"><h2>${t('exEdit')}</h2>
    ${row(t('f_description'), fld('expenses', e, 'description', 'text'))}
    <div class="grid2">${row(t('f_amount'), fld('expenses', e, 'amount', 'number'))}${row(t('f_spent_on'), fld('expenses', e, 'spent_on', 'date'))}</div>
    ${row(t('f_budget_id'), sel('expenses', e, 'budget_id', budOpts()))}
    <div class="grid2">${row(t('f_tax_cat'), sel('expenses', { ...e, tax_cat: e.tax_cat || 'materials' }, 'tax_cat', taxOpts()))}${row(t('f_vendor'), fld('expenses', e, 'vendor', 'text'))}</div>
    <div class="qacts"><button type="button" class="btn2 danger" data-exdel>${t('exDel')}</button><button type="button" class="primary" data-qclose>${t('doneEdit')}</button></div></div>`, t('exEdit'));
  el.addEventListener('change', async ev => {
    const n = ev.target, d = n.dataset; if (!d.f) return;
    let v = n.value; if (n.type === 'number') v = v === '' ? 0 : +v; if (n.type === 'date' && !v) v = null; if (d.f === 'budget_id' && !v) v = null;
    await save(d.t, d.id, d.f, v);
  });
  el.querySelector('[data-qclose]').addEventListener('click', () => { closeSheet(); render(); });
  el.querySelector('[data-exdel]').addEventListener('click', () => { closeSheet(); const b = app.querySelector(`[data-exrow="${id}"] [data-del]`); if (b) b.click(); });
}
const sorted = tb => cur[tb].slice().sort((a, b) => (a.sort || 0) - (b.sort || 0));
function cPaysOld() {
  const c = S.calc(cur);
  return `<div class="kpis">${kpi(t('contract'), c.tot)}${kpi(t('collected'), c.paid, 'pos')}${kpi(t('receivable'), c.bal)}</div>` + payForm() +
  `<div class="card"><h2>${t('schedule')}</h2><p class="sub">${t('msHint')} ${t('scheduleTotal')}: <b>${money(c.msTotal)}</b> · ${t('contract')}: <b>${money(c.tot)}</b></p>
  ${c.ms.map(m => `<div class="row r-ms">${fld('milestones', m, 'label', 'text', 'lb2')}${fld('milestones', m, 'amount', 'number', 'am')}<span class="pill ${m.st}">${t('ms_' + m.st)}</span>${del('milestones', m.id)}</div>`).join('')}<button class="add" data-add="milestones">${t('addMs')}</button></div>
  <div class="card"><h2>${t('history')}</h2>${cur.payments.slice().sort((a, b) => String(a.paid_on).localeCompare(String(b.paid_on))).map(x => `<div class="row r-pay">${fld('payments', x, 'paid_on', 'date', 'dt')}${fld('payments', x, 'note', 'text', 'nt')}${fld('payments', x, 'amount', 'number', 'am')}${del('payments', x.id)}</div>`).join('') || `<p class="sub">${t('none')}</p>`}</div>`;
}
function cChanges() {
  const sts = ['draft', 'pending', 'approved', 'declined'].map(s => [s, t('co_' + s)]);
  return `<div class="card"><h2>${t('changes')}</h2><p class="sub">${t('coHint')}</p>
  ${cur.change_orders.slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).map(co => `<div class="co"><div class="row r-co" style="border:0;padding:0">${fld('change_orders', co, 'title', 'text', 'tt')}${sel('change_orders', co, 'kind', kinds(), 'tp')}${fld('change_orders', co, 'amount', 'number', 'am')}${sel('change_orders', co, 'status', sts, 'stsel')}${del('change_orders', co.id)}
  <textarea class="det" rows="2" data-t="change_orders" data-id="${co.id}" data-f="details" aria-label="${t('f_details')}" style="display:block;width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg);font-size:16px">${esc(co.details)}</textarea></div>
  <div class="acts">${co.status === 'draft' ? `<button class="primary" data-sendco="${co.id}">${t('sendClient')}</button>` : `<span class="pill ${co.status}">${t('co_' + co.status)}</span>`}${co.decided_by ? `<small class="sub" style="margin:0">${t('by')} ${esc(co.decided_by)} · ${fdate(co.decided_at)}</small>` : ''}</div></div>`).join('') || `<p class="sub">${t('none')}</p>`}
  <button class="add" data-add="change_orders">${t('addCo')}</button></div>`;
}
let pending = [];
function cProgress() {
  const c = S.calc(cur);
  return `<div class="card"><h2>${t('updates')}</h2><label>${t('newUpd')}<textarea id="nu" rows="3"></textarea></label>
  <div class="acts" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:6px"><label class="btn2 drop" style="margin:0;color:var(--ink)">${t('addPhotos')}<input id="nuf" type="file" accept="image/*" multiple></label><span id="nuc" class="sub" style="margin:0">${pending.length ? pending.length + ' ' + t('photosSel') : ''}</span><button class="primary" data-post>${t('postUpd')}</button></div>
  ${cur.updates.slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).map(u => `<div class="upd" style="margin-top:16px"><small>${fdate(u.created_at)}</small><div class="row" style="grid-template-columns:minmax(0,1fr) 44px;border:0;padding:4px 0">${fld('updates', u, 'body')}${del('updates', u.id)}</div>${S.photos(u.photos)}</div>`).join('')}</div>
  <div class="card"><h2>${t('steps')}</h2><p class="sub">${c.sd} / ${cur.steps.length} · ${c.pct}%</p><div class="bar"><i style="width:${c.pct}%"></i></div>
  ${sorted('steps').map(s => `<div class="row r-step">${chk('steps', s, 'done', t('f_done') + ': ' + (s.title || ''))}${fld('steps', s, 'title', 'text', 'tt')}${fld('steps', s, 'due_date', 'date', 'd')}${del('steps', s.id)}</div>`).join('')}<button class="add" data-add="steps">${t('addStep')}</button></div>`;
}
function cMats() {
  const c = S.calc(cur);
  return `<div class="card"><h2>${t('materials')}</h2><p class="sub">${c.mb} / ${cur.materials.length} · ${t('matPriv')}</p>
  ${sorted('materials').map(m => `<div class="row r-mat2">${chk('materials', m, 'purchased', t('purchased') + ': ' + (m.name || ''))}${fld('materials', m, 'name', 'text', 'nm')}${fld('materials', m, 'qty', 'number', 'q')}${fld('materials', m, 'unit', 'text', 'u')}${fld('materials', m, 'purchased_on', 'date', 'dt')}${del('materials', m.id)}</div>`).join('')}
  ${cur.materials.length ? '' : `<p class="sub">${t('matEmpty')}</p>`}<button class="add" data-add="materials">${t('addMat')}</button><p class="hint">✓ = ${t('purchased')} · ${t('qty')} · ${t('unit')} · ${t('datePaid')}</p></div>`;
}
function cEst() {
  const c = S.calc(cur), p = cur.project;
  const coAmt = c.coOk.reduce((a, x) => a + (+x.amount || 0), 0), onlyAmt = !cur.items.length && +p.contract_amount > 0;
  return `<div class="card esttot"><div class="esttot-h"><div><small>${t('estTot')}</small><b>${c.tot > 0 ? money(c.tot) : '$0'}</b></div><button class="btn2" data-doc="estimate">${t('dlEstimate')}</button></div>
  ${c.tot > 0 ? `<dl class="estbk">${onlyAmt ? `<dt>${t('estAmt')}</dt><dd>${money(+p.contract_amount)}</dd>` : `<dt>${t('materials')}</dt><dd>${money(c.subM)}</dd><dt>${t('labor')}</dt><dd>${money(c.subL)}</dd><dt>${t('taxMat')}</dt><dd>${money(c.tax)}</dd>`}${coAmt ? `<dt>${t('estCo')}</dt><dd>${money(coAmt)}</dd>` : ''}</dl>` : `<p class="sub" style="margin:8px 0 0">${t('estEmpty')}</p>`}
  ${onlyAmt ? `<p class="hint" style="margin:8px 0 0">${t('estAmtH')}</p>` : ''}</div>
  <div class="card"><h2>${t('estLines')}</h2>
  ${sorted('items').map(x => `<div class="row r-item">${fld('items', x, 'description', 'text', 'dd')}${sel('items', x, 'kind', kinds(), 'tp')}${fld('items', x, 'qty', 'number', 'q')}${fld('items', x, 'price', 'number', 'p')}${del('items', x.id)}</div>`).join('')}
  <button class="add" data-add="items">${t('addItem')}</button><label style="max-width:220px;margin-top:14px">${t('taxp')}${fld('projects', p, 'tax_rate', 'number')}</label></div>`;
}
const ta = (tb, r, f, rows = 3) => `<textarea rows="${rows}" data-t="${tb}" data-id="${r.id ?? ''}" data-f="${f}" aria-label="${esc(t(f === 'warranty' ? 'warranty' : 'extraTerms'))}" style="display:block;width:100%;margin-top:4px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg);font-size:16px">${esc(r[f] || '')}</textarea>`;
let docLang = null;
function cDocs() {
  if (!esignSt) setTimeout(loadEsign, 0);
  const lang = docLang || S.L, miss = [['legal_name', 'legalName'], ['license_no', 'licenseNo'], ['address', 'bizAddress']].filter(([f]) => !String(settings[f] || '').trim()).map(([, k]) => t(k));
  const hasContract = cur.documents.some(x => x.kind === 'contract' && x.status !== 'void');
  const docs = cur.documents.slice().sort((x, y) => String(y.created_at).localeCompare(String(x.created_at)));
  const es = S.L === 'es';
  const main = hasContract ? `<button class="primary" data-mkdoc="completion">${t('mkCompletion')}</button>` : `<button class="primary" data-mkdoc="contract">${t('mkContract')}</button>`;
  const more = (hasContract ? `<button data-mkdoc="contract">${t('mkContract')}</button>` : `<button data-mkdoc="completion">${t('mkCompletion')}</button>`);
  return S.docPathHtml(cur, { act: x => x.doc && x.state === 'wait' && (x.key === 'pCon' || x.key === 'pDone') ? `<button class="btn2 dp-btn" data-upsigned="${x.doc.id}">${t('upSignedPdf')}</button>` : x.doc && x.state === 'done' && x.doc.file ? `<button class="btn2 dp-btn" data-dlsigned="${x.doc.id}">${t('dlSigned')}</button>` : '' }) + `<div class="card"><div class="top2"><h2>${t('docs')}</h2><label class="dlang"><span class="sr">${t('docLang')}</span><select id="doclang" aria-label="${t('docLang')}">${[['es', 'Español'], ['en', 'English']].map(([v, l]) => `<option value="${v}"${lang === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
  <p class="sub">${t('docsHint')}</p>
  ${miss.length ? `<a class="warnrow" href="#cdata"><b>${t('missingFor')}:</b> ${miss.join(', ')} <span aria-hidden="true">→</span></a>` : ''}
  <div class="acts docacts">${main}<button class="btn2" data-doc="estimate">${t('dlEstimate')}</button>${menu((es ? 'Más' : 'More') + ' ▾', more, 'r')}</div>
  ${hasContract ? '' : `<p class="hint">${t('noContractYet')}</p>`}
  <details class="fold upf"${fo('upload')}><summary><span>${t('upDoc')}</span></summary><p class="hint">${t('upDocHint')}</p><div class="acts"><label class="dlang"><span class="sr">${t('upKind')}</span><select id="upkind" aria-label="${t('upKind')}">${['contract', 'estimate', 'completion'].map(k => `<option value="${k}">${t('doc_' + k)}</option>`).join('')}</select></label><button class="btn2" data-updoc>${t('upDoc')}</button></div></details></div>
  ${docs.length ? `<div class="card"><h2>${es ? 'Documentos del proyecto' : 'Project documents'}</h2>${docs.map(x => `<div class="co doc"><div class="top2"><b>${t('doc_' + x.kind)}${x.snapshot && x.snapshot.items ? ' · ' + (x.lang || 'es').toUpperCase() : ' · ' + t('uploadedDoc')}</b><b class="amt">${m0(x.total)}</b></div>
    <small class="sub">${fdate(x.created_at)}${x.file ? ` · <span style="color:var(--ok);font-weight:600">✓ ${t('signedFile')}</span>` : ''}</small>
    <div class="acts">${sel('documents', x, 'status', ['draft', 'sent', 'signed', 'void'].map(s => [s, t('ds_' + s)]), 'stsel')}${x.file ? `<button class="primary" data-dlsigned="${x.id}">${t('dlSigned')}</button>` : x.snapshot && x.snapshot.items ? `<button class="btn2" data-dl="${x.id}">${t('download')}</button>` : ''}
    ${menu('<span aria-hidden="true">⋯</span><span class="sr">' + (es ? 'Más opciones' : 'More options') + '</span>', `${x.file && x.snapshot && x.snapshot.items ? `<button data-dl="${x.id}">${t('dlOriginal')}</button>` : ''}<button data-upsigned="${x.id}">${t('upSigned')}</button>${x.status === 'draft' || (x.file && !(x.snapshot && x.snapshot.items)) ? `<button data-del="documents:${x.id}">${t('delete')}</button>` : ''}`, 'r')}</div>
    ${esBlock(x)}
    ${x.status === 'signed' ? `<div class="grid2" style="margin-top:10px"><label>${t('signedBy')}${fld('documents', x, 'signed_by')}</label><label>${t('signedOn')}${fld('documents', x, 'signed_on', 'date')}</label></div>` : ''}</div>`).join('')}</div>` : ''}
  <details class="card fold" id="cdata" data-fold="cdata"${miss.length || OPENF.has('cdata') ? ' open' : ''}><summary><h2>${t('contractData')}</h2></summary><p class="sub">${t('contractDataSub')}</p><div class="grid2" style="margin-top:12px">
  <label>${t('legalName')}${fld('settings', settings, 'legal_name')}</label><label>${t('licenseNo')}${fld('settings', settings, 'license_no')}</label>
  <label>${t('bizAddress')}${fld('settings', settings, 'address')}</label><label>${t('phone')}${fld('settings', settings, 'phone', 'tel')}</label></div>
  <label>${t('warranty')}${ta('settings', settings, 'warranty')}</label><p class="hint">${t('warrantyHint')}</p>
  <label style="margin-top:12px">${t('extraTerms')}${ta('settings', settings, 'extra_terms', 4)}</label>
  <p class="hint" style="margin-top:12px">${t('legalNote')}</p></details>`;
}

function cMsgs() {
  const myName = (me && me.name) || settings.contact_name || t('contractor');
  return `<div class="card"><h2>${t('messages')}</h2><div class="chat" id="chat">${cur.comments.slice().sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))).map(m => `<div class="bub ${m.author === 'contractor' ? 'me' : ''}"><small>${esc(m.name || (m.author === 'client' ? t('client') : myName))} · ${fdate(m.created_at)}</small><p>${esc(m.body)}</p></div>`).join('') || `<p class="sub">${t('none')}</p>`}</div>
  <form class="sendrow" id="msgf"><textarea id="rp" rows="2" placeholder="${t('writeMsg')}" aria-label="${t('writeMsg')}"></textarea><button class="primary" type="submit">${t('send')}</button></form></div>`;
}
const clientLink = p => new URL('proyecto.html?p=' + p.client_token, location.href).href;
function shareBar(p) {
  const link = clientLink(p), digits = (p.client_phone || '').replace(/\D/g, ''), phone = digits.length === 10 ? '1' + digits : digits;
  const msg = encodeURIComponent(t('shareMsg').replace('{n}', (p.client_name || '').replace(/\s*\(.*\)\s*$/, '').replace(/^familia\s+/i, '').split(' ')[0] || '').replace(/\s+,/, ',') + link);
  return `<div class="sharebar"><div class="sbtxt"><b>${t('shareT')}</b><small>${t('shareS')}</small></div>
  <div class="sbbtn"><button class="primary" data-copylink="${esc(link)}">${t('copy')}</button>
  <a class="btn2" href="https://wa.me/${phone}?text=${msg}" target="_blank" rel="noopener">WhatsApp</a>
  <a class="btn2" href="sms:${phone ? '+' + phone : ''}?&body=${msg}">${t('sms')}</a>
  <a class="btn2" href="mailto:${esc(p.client_email || '')}?subject=${encodeURIComponent((S.L === 'es' ? 'Tu proyecto con C Plus: ' : 'Your project with C Plus: ') + (p.title || ''))}&body=${msg}">${t('mail')}</a>
  <a class="btn2" href="${esc(link)}" target="_blank" rel="noopener">${t('open')}</a></div>
  ${phone ? '' : `<small class="sbhint">${t('noPhone')}</small>`}</div>`;
}
const tx = (tb, r, f, rows = 4, ph = '') => `<textarea rows="${rows}" data-t="${tb}" data-id="${r.id}" data-f="${f}" aria-label="${esc(t('f_' + f))}" maxlength="4000" placeholder="${esc(ph)}" class="tarea">${esc(r[f] || '')}</textarea>`;
function contactBtns(p) {
  const ph = S.intl(p.client_phone), link = clientLink(p);
  return `<div class="cbtns">${p.client_phone ? `<a class="btn2" href="tel:+${ph}">${t('call')}</a><a class="btn2" href="sms:+${ph}">${t('textMsg')}</a><a class="btn2" href="https://wa.me/${ph}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${p.client_email ? `<a class="btn2" href="mailto:${esc(p.client_email)}">${t('mail')}</a>` : ''}</div>`;
}
function cProj() {
  const p = cur.project, link = clientLink(p);
  return `<div class="card"><h2>${t('clientCard')}</h2><p class="sub">${t('clientCardSub')}</p>
  <label>${t('fullName')}${fld('projects', p, 'client_name')}</label>
  <div class="grid2"><label>${t('phone1')}${fld('projects', p, 'client_phone', 'tel')}</label><label>${t('email')}${fld('projects', p, 'client_email', 'email')}</label>
  <label>${t('phone2')}${fld('projects', p, 'client_phone2', 'tel')}</label></div>
  ${contactBtns(p)}</div>
  <div class="card"><h2>${t('projCard')}</h2><div class="grid2" style="margin-top:12px">
  <label>${t('ptitle')}${fld('projects', p, 'title')}</label><label>${t('status')}${sel('projects', { ...p, status: stOf(p) }, 'status', STATUSES.map(s => [s, t('st_' + s)]))}</label>
  <label>${t('service')}${sel('projects', { ...p, service: p.service || 'other' }, 'service', S.SERVICES.map(s => [s, t('svc_' + s)]))}</label><label>${t('projAddress')}${fld('projects', p, 'address')}</label>
  <label>${t('start')}${fld('projects', p, 'start_date', 'date')}</label><label>${t('end')}${fld('projects', p, 'end_date', 'date')}</label></div>
  <label>${t('details')}${tx('projects', p, 'details', 5, t('detailsPh'))}</label><p class="hint">${t('detailsHint')}</p></div>
  <div class="card"><h2>${t('clientLink')}</h2><p class="sub">${t('linkHint')}</p><div class="linkbox"><code id="clink">${esc(link)}</code></div><p class="hint">${t('rotateHint')}</p><button class="btn2" data-rotate>${t('rotate')}</button></div>
  <div class="card"><div class="linkbox"><button class="btn2" data-dup>${t('duplicate')}</button></div></div>
  <div class="card"><h2>${t('deleteP')}</h2><p class="sub">${t('deleteConfirm')}</p><div class="linkbox"><input id="delc" style="flex:1 1 200px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg);min-height:44px;font-size:16px" aria-label="${t('deleteP')}"><button class="btn2 danger" data-delp>${t('deleteP')}</button></div></div>`;
}

/* ---------- render keeps focus where the user was typing ---------- */
function render() {
  const a = document.activeElement, ds = (a && a.dataset) || {};
  const key = ds.f ? `[data-t="${ds.t}"][data-id="${ds.id}"][data-f="${ds.f}"]` : ds.del ? `[data-del="${ds.del}"]` : (a && a.id ? '#' + a.id : null);
  const y = scrollY;
  app.innerHTML = view === 'setup' ? setup() : view === 'login' ? login() : view === 'first' ? first() : view === 'noaccess' ? noAccess() : view === 'home' ? home() : view === 'project' ? project() : S.skeleton(3);
  document.title = 'C Plus · ' + t('contractor');
  scrollTo(0, y);
  if (key) { const n = document.querySelector(key); if (n) n.focus({ preventScroll: true }); }
  const ch = $('#chat'); if (ch) ch.scrollTop = ch.scrollHeight;
  const on = document.querySelector('.cbar button.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const hon = document.querySelector('.hnav button.on'); if (hon && hon.parentNode.scrollWidth > hon.parentNode.clientWidth) hon.parentNode.scrollLeft = hon.offsetLeft - 8;
  paintNet();
  v8After();
  v11After();
  v13After();
}

/* ---------- data ---------- */
async function loadAll() {
  me = await API.me();
  if (!me || !me.active) { try { const ss = await API.session(); noEmail = ss && ss.user ? ss.user.email : ''; } catch (_) {} me = null; B = []; throw Object.assign(new Error('noaccess'), { noaccess: true }); }
  [settings, B, leads, team] = await Promise.all([API.getSettings().catch(() => ({})), API.loadAll(), staff() ? API.listLeads().catch(() => []) : [], API.team().catch(() => [])]);
  if (!staff()) ctab = 'progress';
  leadUrls = staff() ? await API.leadPhotoUrls(leads.flatMap(l => l.photos || [])).catch(() => ({})) : {};
  templates = await API.templates().catch(() => []);
}
function openProject(id) {
  pkind = 'all'; ptag = '';
  cur = B.find(b => b.project.id === id); if (!cur) { view = 'home'; return render(); }
  view = 'project'; ctab = ctab || 'dash'; try { history.replaceState(null, '', '#' + id); } catch (_) {}
  render(); scrollTo(0, 0);
}
const rowOf = (tb, id) => tb === 'leads' ? leads.find(r => r.id === id) : tb === 'projects' ? cur.project : tb === 'settings' ? settings : cur[tb].find(r => r.id === id);
const DEF = {
  items: () => ({ kind: 'mat', description: '', qty: 1, price: 0 }), materials: () => ({ name: '', qty: 1, unit: '' }), steps: () => ({ title: '' }),
  milestones: () => ({ label: '', amount: 0 }), budget: () => ({ category: '', amount: 0 }), change_orders: () => ({ title: '', kind: 'mat', amount: 0, status: 'draft' })
};

async function save(tb, id, f, v) {
  setDot(t('saving'));
  try {
    const row = rowOf(tb, id);
    if (tb === 'targets' && !row) { const r = await API.insert('targets', { project_id: cur.project.id, [f]: v }); cur.targets.push(r); setDot(t('saved') + ' ✓'); return true; }
    const patch = { [f]: v };
    if (tb === 'materials' && f === 'purchased' && v && !row.purchased_on) patch.purchased_on = S.today();
    if (tb === 'leads' && f === 'status') {
      if (v === 'contacted') { patch.last_contact_at = new Date().toISOString(); if (!row.next_follow_up || row.next_follow_up < S.today()) patch.next_follow_up = plusDays(3); }
      if (v === 'quoted' && (!row.next_follow_up || row.next_follow_up < S.today())) patch.next_follow_up = plusDays(5);
      if (['won', 'lost', 'archived'].includes(v)) patch.next_follow_up = null;
    }
    if (tb === 'leads' && f === 'quote_amount') patch.quote_amount = v === '' || v == null ? null : Math.max(0, +v || 0);
    const res = tb === 'settings' ? await API.saveSettings(patch) : await API.update(tb, id, patch);
    Object.assign(row, res || patch); setDot(t('saved') + ' ✓');
    return true;
  } catch (e) { setDot(''); fail(e); return false; }
}

app.addEventListener('change', async e => {
  const n = e.target, d = n.dataset;
  if (n.id === 'doclang') { docLang = n.value; return; }
  if (n.id === 'usageon') { window.Insights && window.Insights.setOff && window.Insights.setOff(!n.checked); S.toast(t('saved') + ' ✓'); return; }
  if (n.id === 'nuf') { pending = [...n.files]; const c = $('#nuc'); if (c) c.textContent = pending.length ? pending.length + ' ' + t('photosSel') : ''; return; }
  if (d.setrole) { try { const r = await API.setRole(d.setrole, n.value); Object.assign(team.find(m => m.user_id === d.setrole), r); S.toast(t('saved') + ' ✓'); } catch (x) { fail(x); } return render(); }
  if (!d.f) return;
  let v = n.type === 'checkbox' ? n.checked : n.value;
  if (n.type === 'number') v = v === '' ? (d.f === 'est_cost' || d.f === 'labor_rate' || d.f === 'approve_over' || d.f === 'quote_amount' ? null : 0) : +v;
  if (n.type === 'date' && !v) v = null;
  if ((d.f === 'budget_id' || d.f === 'assigned_to') && !v) v = null;
  if (d.t === 'projects' && (d.f === 'client_phone' || d.f === 'client_phone2') && v) { if (!S.phoneOk(v)) { S.toast(t('errPhone')); n.setAttribute('aria-invalid', 'true'); return n.focus(); } v = S.fmtPhone(v); n.value = v; n.removeAttribute('aria-invalid'); }
  if (d.t === 'projects' && d.f === 'client_email' && v) { if (!S.emailOk(v)) { S.toast(t('errEmail')); n.setAttribute('aria-invalid', 'true'); return n.focus(); } v = v.trim().toLowerCase(); n.value = v; n.removeAttribute('aria-invalid'); }
  if (d.t === 'projects' && d.f === 'client_name' && !String(v).trim()) { n.value = rowOf('projects', d.id).client_name || ''; return S.toast(t('errName')); }
  if (d.f === 'share_pct') { v = Math.min(100, Math.max(0, +v || 0)); n.value = v; }
  if (d.t === 'projects' && d.f === 'title' && !String(v).trim()) { n.value = rowOf('projects', d.id).title || ''; return n.focus(); }
  const okSaved = await save(d.t, d.id, d.f, v);
  if (okSaved && (n.type !== 'text' || d.t === 'projects' || /category|title/.test(d.f) && ctab !== 'progress') && n.tagName !== 'TEXTAREA') render();
});

app.addEventListener('focusout', e => {
  const n = e.target; if (n.id === 'np-phone' || n.id === 'np-phone2') n.value = S.fmtPhone(n.value);
});
app.addEventListener('submit', async e => {
  e.preventDefault(); const id = e.target.id, sb = e.target.querySelector('[type=submit]');
  if (id !== 'loginf') { if (sb && sb.disabled) return; if (sb) sb.disabled = true; }
  try {
    if (id === 'loginf') {
      lastEmail = $('#em').value.trim(); const pw = $('#pw').value; busy = true; err = ''; render();
      try { await API.signIn(lastEmail, pw); await loadAll(); view = 'home'; if (isAdmin() && hview === 'projects') { hview = 'dash'; loadDash(); } pushRefresh().then(() => { if (view === 'home') render(); }); const h = location.hash.slice(1); busy = false; if (h && B.some(b => b.project.id === h)) return openProject(h); }
      catch (x) { if (x.noaccess) view = 'noaccess'; else { err = x.message; view = 'login'; } }
      busy = false; return render();
    }
    if (id === 'firstf') {
      const code = $('#fc').value.trim(), name = $('#fn').value.trim(), email = $('#fe').value.trim().toLowerCase(), pw = $('#fp').value;
      if (pw.length < 8) { err = t('pwShort'); return render(); }
      busy = true; err = ''; render();
      try { await API.teamFn('bootstrap', { code, name, email, password: pw }); await API.signIn(email, pw); await loadAll(); view = 'home'; if (isAdmin() && hview === 'projects') { hview = 'dash'; loadDash(); } }
      catch (x) { err = x.message === 'code' ? t('errCode') : x.message === 'done' ? t('errDone') : x.message === 'exists' ? t('errExists') : x.message; }
      busy = false; return render();
    }
    if (id === 'teamf') {
      const v = k => $('#tm-' + k).value.trim(), body = { name: v('name'), email: v('email').toLowerCase(), role: v('role'), password: v('pw') };
      if (!body.name) return S.toast(t('errName'));
      if (!S.emailOk(body.email)) return S.toast(t('errEmail'));
      if (body.password.length < 8) return S.toast(t('pwShort'));
      try { await API.teamFn('create', body); } catch (x) { return S.toast(x.message === 'exists' ? t('errExists') : t('error') + ': ' + x.message); }
      lastCreated = body; team = await API.team(); return render();
    }
    if (id === 'pwf') {
      const pw = $('#npw').value; if (pw.length < 8) return S.toast(t('pwShort'));
      await API.changePassword(pw); $('#npw').value = ''; return S.toast(t('pwSaved'));
    }
    if (id === 'newpf') {
      const v = k => $('#np-' + k).value.trim(), errs = [];
      document.querySelectorAll('.npf .ferr').forEach(x => x.textContent = ''); document.querySelectorAll('.npf [aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
      if (!v('name') || v('name').split(/\s+/).length < 2 && v('name').length < 3) errs.push(['name', 'errName']);
      if (!S.phoneOk(v('phone'))) errs.push(['phone', 'errPhone']);
      if (!S.emailOk(v('email'))) errs.push(['email', 'errEmail']);
      if (v('phone2') && !S.phoneOk(v('phone2'))) errs.push(['phone2', 'errPhone']);
      if (errs.length) {
        errs.forEach(([k, m]) => { const n = $('#np-' + k); n.setAttribute('aria-invalid', 'true'); const e = $('#err-' + k); if (e) e.textContent = t(m); else S.toast(t(m)); });
        return $('#np-' + errs[0][0]).focus();
      }
      const svc = (document.querySelector('[name=np-svc]:checked') || {}).value || 'other', price = +$('#np-price').value || 0;
      const title = v('title') || `${t('svc_' + svc)} · ${v('name').split(/\s+/).slice(0, 2).join(' ')}`;
      const p = await API.insert('projects', { title, client_name: v('name'), client_phone: S.fmtPhone(v('phone')), client_phone2: v('phone2') ? S.fmtPhone(v('phone2')) : '', client_email: v('email').toLowerCase(), address: v('address'), service: svc, details: v('details'), status: $('#np-status').value, ...(price > 0 ? { contract_amount: price } : {}) });
      creating = false; const nb = blank(p); B.unshift(nb);
      if (price > 0) { try { const a1 = Math.round(price * 0.3), a2 = Math.round(price * 0.4); for (const [i, [l, am]] of [[t('msQ1'), a1], [t('msQ2'), a2], [t('msQ3'), Math.round((price - a1 - a2) * 100) / 100]].entries()) nb.milestones.push(await API.insert('milestones', { project_id: p.id, label: l, amount: am, sort: i })); await stQuick(nb); } catch (x) { console.warn('quick start', x); } }
      ctab = price > 0 ? 'dash' : 'project'; return openProject(p.id);
    }
    if (id === 'buyf') {
      const desc = $('#xe-desc').value.trim(), amount = +$('#xe-amt').value || 0, mat = $('#xe-mat').value, f = $('#xe-file').files[0];
      if (!desc && !amount) return $('#xe-desc').focus();
      const date = $('#xe-date').value || S.today(), btn = e.target.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = t('saving');
      let receipt = null;
      if (f) { const blob = await S.compress(f); receipt = await API.upload('receipts', `${cur.project.id}/${S.uid()}.${blob.type === 'application/pdf' ? 'pdf' : 'jpg'}`, blob); }
      const m = cur.materials.find(x => x.id === mat);
      let row;
      try { row = await API.insert('expenses', { project_id: cur.project.id, description: desc || (m ? m.name : ''), amount, spent_on: date, budget_id: $('#xe-cat').value || null, vendor: $('#xe-store').value.trim(), tax_cat: $('#xe-tax').value, pay_method: $('#xe-pay').value, receipt }); }
      catch (x) { if (receipt) API.removeFiles('receipts', [receipt]).catch(() => {}); throw x; }
      cur.expenses.push(row);
      if (m) Object.assign(m, await API.update('materials', m.id, { purchased: true, purchased_on: date }));
      render(); S.toast(t('buyOk'), async () => { await API.remove('expenses', row.id); cur.expenses = cur.expenses.filter(x => x.id !== row.id); render(); });
    }
    if (id === 'payf') {
      const amount = +$('#xp-amt').value || 0; if (!amount) return $('#xp-amt').focus();
      const row = await API.insert('payments', { project_id: cur.project.id, amount, paid_on: $('#xp-date').value || S.today(), note: $('#xp-note').value.trim() });
      cur.payments.push(row); render(); S.toast(t('payOk'), async () => { await API.remove('payments', row.id); cur.payments = cur.payments.filter(x => x.id !== row.id); render(); });
    }
    if (id === 'msgf') {
      const body = $('#rp').value.trim(); if (!body) return;
      cur.comments.push(await API.insert('comments', { project_id: cur.project.id, author: 'contractor', name: (me && me.name) || settings.contact_name || '', body, seen: true })); render(); $('#rp')?.focus();
    }
  } catch (x) { fail(x); render(); }
  finally { if (sb && id !== 'loginf') sb.disabled = false; }
});

app.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || (b.type === 'submit' && b.form) || b.dataset.busy) return; const d = b.dataset;
  const guard = !(d.lang || d.ctab || d.photo || d.rc || d.af || 'home' in d || 'print' in d || 'first' in d || 'tologin' in d || 'google' in d || 'hidecreds' in d);
  if (guard) { b.dataset.busy = '1'; b.disabled = true; }
  try {
    if (d.lang) { S.setLang(d.lang); render(); if (pushSt === 'on') curSub().then(x => x && API.pushLang(x.endpoint, d.lang)).catch(() => {}); }
    else if ('first' in d) { err = ''; view = 'first'; render(); }
    else if ('google' in d) { err = ''; try { await API.signInGoogle(); } catch (x) { err = x.message; render(); } }
    else if ('tologin' in d) { err = ''; view = 'login'; render(); }
    else if (d.af) { afilter = d.af; render(); }
    else if ('hidecreds' in d) { lastCreated = null; render(); }
    else if (d.resetpw) {
      const m = team.find(x => x.user_id === d.resetpw), pw = prompt(t('resetPw') + ': ' + (m ? m.name : ''), genPw());
      if (pw === null) return; if (pw.length < 8) return S.toast(t('pwShort'));
      await API.teamFn('set_password', { user_id: d.resetpw, password: pw });
      if (m) lastCreated = { name: m.name, email: m.email, password: pw }; render();
    }
    else if (d.rmm) {
      const m = team.find(x => x.user_id === d.rmm); if (!m || !(await holdAsk(t('removeConfirm').replace('{n}', m.name)))) return;
      await API.teamFn('remove', { user_id: d.rmm }); await loadAll(); render();
    }
    else if ('logout' in d) { await API.signOut(); pinAsked = false; pinMine = null; loginMode = pinDevice() ? 'pin' : 'email'; pinBuf = ''; B = []; cur = null; me = null; team = []; taxRows = null; hview = 'projects'; view = 'login'; render(); }
    else if ('hideinstall' in d) { try { localStorage.setItem('cplus-noinstall', '1'); } catch (_) {} render(); }
    else if (d.leadst) { const [id, st] = d.leadst.split(':'); const l = leads.find(x => x.id === id); Object.assign(l, await API.update('leads', id, { status: st, next_follow_up: null })); render(); }
    else if (d.lf) { lstage = d.lf; S.vt(() => render()); }
    else if (d.leadp) {
      const l = leads.find(x => x.id === d.leadp);
      const p = await API.insert('projects', { title: l.service || (S.L === 'es' ? 'Nuevo proyecto' : 'New project'), client_name: l.name, client_phone: S.fmtPhone(l.phone), client_email: (l.email || '').toLowerCase(), address: l.city, details: l.message || '', status: 'estimate_sent' });
      Object.assign(l, await API.update('leads', l.id, { status: 'won', project_id: p.id, next_follow_up: null }));
      const nb = blank(p);
      if (l.message) { try { nb.comments.push(await API.insert('comments', { project_id: p.id, author: 'client', name: l.name, body: l.message, seen: true })); } catch (_) {} }
      B.unshift(nb); ctab = 'project'; openProject(p.id);
    }
    else if (d.open) { const id = d.open, tab = d.ctabgo || 'dash'; S.vt(() => { ctab = tab; openProject(id); }, '.phead .titleinp', b.querySelector('h3')); }
    else if ('home' in d) { const back = cur && cur.project.id; S.vt(() => { view = 'home'; cur = null; try { history.replaceState(null, '', location.pathname); } catch (_) {} render(); scrollTo(0, 0); }, back ? `[data-open="${back}"] h3` : null, document.querySelector('.phead .titleinp')); }
    else if (d.ctab) { ctab = d.ctab; if (d.focus) setTimeout(() => { const f = document.querySelector(`[data-t="projects"][data-f="${d.focus}"]`); if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); } }, 30); if (ctab === 'messages' && unseen(cur)) { await API.markSeen(cur.project.id); cur.comments.forEach(c => c.seen = true); } S.vt(() => { render(); scrollTo(0, 0); }); }
    else if ('newp' in d) { creating = true; render(); $('#newpf')?.scrollIntoView({ block: 'start' }); $('#np-name')?.focus(); }
    else if ('cancelnew' in d) { creating = false; render(); }
    else if (d.pf) { pfilter = d.pf; render(); }
    else if ('sample' in d) { b.disabled = true; const id = await makeSample(); ctab = 'dash'; openProject(id); }
    else if (d.add) {
      const tb = d.add, row = await API.insert(tb, { project_id: cur.project.id, sort: cur[tb].length, ...DEF[tb]() });
      cur[tb].push(row); render(); document.querySelector(`[data-id="${row.id}"]:not([type=checkbox]):not(select)`)?.focus();
    }
    else if (d.del) {
      const [tb, id] = d.del.split(':'), row = rowOf(tb, id); await API.remove(tb, id);
      cur[tb] = cur[tb].filter(r => r.id !== id); render();
      const files = tb === 'updates' || tb === 'daily_logs' ? ['photos', row.photos || []] : tb === 'photos' ? ['photos', [row.path]] : tb === 'checklist_items' && row.photo ? ['photos', [row.photo]] : tb === 'expenses' && row.receipt ? ['receipts', [row.receipt]] : tb === 'documents' && row.file ? ['docs', [row.file]] : null;
      const tm = files && files[1].length ? setTimeout(() => API.removeFiles(files[0], files[1]).catch(er => console.warn('cleanup', er)), 6000) : null;
      S.toast(t('removed'), async () => { clearTimeout(tm); try { cur[tb].push(await API.insert(tb, row)); render(); } catch (x) { fail(x); } });
    }
    else if ('rotate' in d) {
      const tok = Array.from(crypto.getRandomValues(new Uint8Array(18)), x => x.toString(16).padStart(2, '0')).join('');
      if (await save('projects', cur.project.id, 'client_token', tok)) { render(); S.toast(t('rotated')); }
    }
    else if (d.sendco) { await save('change_orders', d.sendco, 'status', 'pending'); render(); }
    else if ('post' in d) {
      const body = $('#nu').value.trim(); if (!body && !pending.length) return $('#nu').focus();
      b.disabled = true; b.textContent = t('uploading');
      const photos = [];
      try {
        for (const f of pending) { const blob = await S.compress(f); photos.push(await API.upload('photos', `${cur.project.id}/${S.uid()}.jpg`, blob)); }
        cur.updates.push(await API.insert('updates', { project_id: cur.project.id, body, photos }));
      } catch (x) { API.removeFiles('photos', photos).catch(() => {}); b.textContent = t('postUpd'); throw x; }
      pending = []; render();
    }
    else if (d.photo) S.lightbox(d.photo);
    else if (d.rc) { const f = $('#rcfile'); f.dataset.id = d.rc; f.value = ''; f.click(); }
    else if (d.rcv) { const w = window.open('', '_blank'); const u = await API.receiptUrl(d.rcv); if (w) w.location = u; else location.href = u; }
    else if ('print' in d) S.printEstimate(cur, settings);
    else if (d.doc === 'estimate') { await S.docs.download('estimate', S.docs.snapshot(cur, settings, docLang || S.L)); }
    else if (d.mkdoc) {
      const lang = docLang || S.L;
      const contract = cur.documents.filter(x => x.kind === 'contract' && x.status !== 'void' && x.snapshot && x.snapshot.items).sort((x, y) => String(y.created_at).localeCompare(String(x.created_at)))[0];
      const snap = d.mkdoc === 'contract' ? S.docs.snapshot(cur, settings, lang) : S.docs.completionSnapshot(cur, settings, lang, contract);
      const row = await API.insert('documents', { project_id: cur.project.id, kind: d.mkdoc, lang, snapshot: snap, total: snap.totals.tot, status: 'draft' });
      cur.documents.push(row); render(); await S.docs.download(d.mkdoc, snap); S.toast(t('docMade'));
    }
    else if (d.copylink) { try { await navigator.clipboard.writeText(d.copylink); copied(b); } catch (_) { prompt(t('copy'), d.copylink); } }
    else if (d.dlsigned) { const x = cur.documents.find(y => y.id === d.dlsigned); const w = window.open('', '_blank'); API.signUrl('docs', x.file).then(u => { if (w) { w.opener = null; w.location = u; } else window.open(u, '_blank', 'noopener'); }); }
    else if (d.upsigned || 'updoc' in d) { const f = $('#docfile'); f.dataset.id = d.upsigned || ''; f.dataset.kind = d.upsigned ? '' : $('#upkind').value; f.value = ''; f.click(); }
    else if (d.dl) { const x = cur.documents.find(y => y.id === d.dl); await S.docs.download(x.kind, x.snapshot); }
    else if ('copy' in d) { try { await navigator.clipboard.writeText($('#clink').textContent); copied(b); } catch (_) { getSelection().selectAllChildren($('#clink')); } }
    else if ('dup' in d) { b.disabled = true; const id = await duplicate(cur); S.toast(t('dupOk')); ctab = 'project'; openProject(id); }
    else if ('delp' in d) {
      if (!/^(ELIMINAR|DELETE)$/i.test($('#delc').value.trim())) return $('#delc').focus();
      const pid = cur.project.id;
      for (const bk of ['photos', 'receipts', 'docs']) { try { await API.removeFiles(bk, await API.listFolder(bk, pid)); } catch (er) { console.warn('cleanup', er); } }
      await API.remove('projects', pid); B = B.filter(x => x !== cur); cur = null; view = 'home'; try { history.replaceState(null, '', location.pathname); } catch (_) {} render();
    }
  } catch (x) { fail(x); render(); }
  finally { if (guard) { delete b.dataset.busy; b.disabled = false; } }
});

$('#docfile').addEventListener('change', async e => {
  const f = e.target.files[0], id = e.target.dataset.id, kind = e.target.dataset.kind; if (!f) return;
  if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name) || f.size > 20 * 1024 * 1024) return S.toast(t('pdfOnly'));
  try {
    setDot(t('uploading'));
    const path = await API.upload('docs', `${cur.project.id}/${S.uid()}.pdf`, new Blob([f], { type: 'application/pdf' }));
    if (id) {
      const x = cur.documents.find(y => y.id === id), old = x.file;
      Object.assign(x, await API.update('documents', id, { file: path, status: 'signed', signed_on: x.signed_on || S.today() }));
      if (old) API.removeFiles('docs', [old]).catch(() => {});
    } else {
      const c = S.calc(cur);
      cur.documents.push(await API.insert('documents', { project_id: cur.project.id, kind, lang: S.L, snapshot: { uploaded: true, name: f.name, created: new Date().toISOString(), totals: { tot: c.tot } }, total: c.tot, status: 'signed', signed_on: S.today(), file: path }));
    }
    setDot(t('saved') + ' ✓'); render(); S.toast(t('savedSigned'));
  } catch (x) { fail(x); }
});
$('#rcfile').addEventListener('change', async e => {
  const f = e.target.files[0], id = e.target.dataset.id; if (!f || !id) return;
  try { setDot(t('uploading')); const blob = await S.compress(f); const path = await API.upload('receipts', `${cur.project.id}/${S.uid()}.${blob.type === 'application/pdf' ? 'pdf' : 'jpg'}`, blob); await save('expenses', id, 'receipt', path); render(); }
  catch (x) { fail(x); }
});

function blank(p) { const b = { project: p }; API.CHILD.forEach(t => b[t] = []); return b; }
async function copyRows(tb, from, pid, map) { const rows = from.map(r => { const x = { ...map(r), project_id: pid }; delete x.id; delete x.created_at; return x; }); return API.insertMany(tb, rows); }
async function duplicate(src) {
  const s = src.project, p = await API.insert('projects', { title: `${s.title} ${t('copySuffix')}`, status: 'estimate_sent', tax_rate: s.tax_rate });
  const b = blank(p);
  b.items = await copyRows('items', src.items, p.id, r => r);
  b.materials = await copyRows('materials', src.materials, p.id, r => ({ ...r, purchased: false, purchased_on: null }));
  b.steps = await copyRows('steps', src.steps, p.id, r => ({ ...r, done: false, due_date: null }));
  b.budget = await copyRows('budget', src.budget, p.id, r => r);
  b.milestones = await copyRows('milestones', src.milestones, p.id, r => r);
  B.unshift(b); return p.id;
}
async function makeSample() {
  const d0 = new Date(), dd = n => new Date(d0.getTime() + n * 864e5).toISOString().slice(0, 10);
  const p = await API.insert('projects', { title: 'Remodelación de cocina', client_name: 'Familia Rivera (ejemplo)', address: '1450 N Valley View Dr, Lehi, UT', start_date: dd(-18), end_date: dd(28), status: 'progress', tax_rate: 7.25 });
  const b = blank(p), pid = p.id, many = (tb, rows) => API.insertMany(tb, rows.map((r, i) => ({ ...r, project_id: pid, sort: i })));
  const I = (description, kind, qty, price) => ({ description, kind, qty, price });
  [b.items, b.materials, b.steps, b.budget, b.milestones] = await Promise.all([
    many('items', [I('Demolición y retiro de gabinetes y piso', 'lab', 1, 1850), I('Gabinetes shaker blancos', 'mat', 22, 270), I('Instalación de gabinetes', 'lab', 22, 115), I('Cubierta de cuarzo Calacatta (pie²)', 'mat', 58, 45), I('Fabricación e instalación de cuarzo (pie²)', 'lab', 58, 23), I('Piso LVP roble claro (pie²)', 'mat', 240, 3.5), I('Instalación de piso (pie²)', 'lab', 240, 3), I('Azulejo subway, adhesivo y boquilla', 'mat', 1, 450), I('Instalación de backsplash', 'lab', 1, 1000), I('Luces LED, cable y contactos', 'mat', 1, 600), I('Electricista: 6 luces empotradas', 'lab', 1, 1600), I('Fregadero y llave', 'mat', 1, 560), I('Plomería: fregadero y llave', 'lab', 1, 420), I('Pintura y primer', 'mat', 1, 250), I('Pintura de paredes y techo', 'lab', 1, 850)]),
    many('materials', [{ name: 'Gabinetes shaker blancos', qty: 22, unit: 'pzas', purchased: true, purchased_on: dd(-8) }, { name: 'Losa de cuarzo Calacatta', qty: 2, unit: 'losas', purchased: true, purchased_on: dd(-7) }, { name: 'Piso LVP roble claro', qty: 260, unit: 'pie²', purchased: true, purchased_on: dd(-12) }, { name: 'Azulejo subway 3x6', qty: 45, unit: 'pie²' }, { name: 'Luces empotradas LED 6"', qty: 6, unit: 'pzas', purchased: true, purchased_on: dd(-14) }, { name: 'Fregadero de acero inoxidable', qty: 1, unit: 'pza' }, { name: 'Llave de cocina extraíble', qty: 1, unit: 'pza' }, { name: 'Pintura y primer', qty: 4, unit: 'galones' }]),
    many('steps', [{ title: 'Firma del estimado y anticipo', done: true, due_date: dd(-23) }, { title: 'Demolición y retiro de escombros', done: true, due_date: dd(-16) }, { title: 'Electricidad y plomería en bruto', done: true, due_date: dd(-10) }, { title: 'Instalación de piso LVP', done: true, due_date: dd(-6) }, { title: 'Instalación de gabinetes', due_date: dd(3) }, { title: 'Medición e instalación de cuarzo', due_date: dd(12) }, { title: 'Backsplash, fregadero y llave', due_date: dd(19) }, { title: 'Pintura, detalles y revisión final', due_date: dd(27) }]),
    many('budget', [{ category: 'Materiales', amount: 11500 }, { category: 'Mano de obra', amount: 6500 }, { category: 'Subcontratistas', amount: 2400 }, { category: 'Permisos y basura', amount: 650 }]),
    many('milestones', [{ label: 'Anticipo al firmar (30%)', amount: 6700 }, { label: 'Al terminar piso y gabinetes (30%)', amount: 6700 }, { label: 'Al instalar cuarzo (25%)', amount: 5600 }, { label: 'Al entregar (saldo)', amount: 3369.63 }])
  ]);
  const bid = n => b.budget.find(x => x.category === n)?.id || null;
  const E = (spent_on, description, category, vendor, amount) => ({ project_id: pid, spent_on, description, budget_id: bid(category), vendor, amount });
  [b.expenses, b.payments, b.updates, b.change_orders] = await Promise.all([
    API.insertMany('expenses', [E(dd(-6), 'Ayudantes, semana 2', 'Mano de obra', 'Nómina', 1400), E(dd(-7), 'Losa de cuarzo Calacatta (2)', 'Materiales', 'MSI Stone', 2650), E(dd(-8), 'Gabinetes shaker blancos (22)', 'Materiales', 'Home Depot', 5940), E(dd(-10), 'Electricista: cableado en bruto', 'Subcontratistas', 'Subcontrato', 1200), E(dd(-10), 'Plomero: líneas del fregadero', 'Subcontratistas', 'Subcontrato', 650), E(dd(-12), 'Piso LVP roble claro', 'Materiales', 'Floor & Decor', 780), E(dd(-13), 'Ayudantes, semana 1', 'Mano de obra', 'Nómina', 1400), E(dd(-14), 'Luces empotradas LED (6)', 'Materiales', 'Home Depot', 168), E(dd(-17), 'Contenedor de basura 15 yd', 'Permisos y basura', 'Waste Mgmt', 420)]),
    API.insertMany('payments', [{ project_id: pid, paid_on: dd(-23), note: 'Anticipo 30%', amount: 6700 }, { project_id: pid, paid_on: dd(-6), note: 'Segundo pago: piso terminado', amount: 5000 }]),
    API.insertMany('updates', [{ project_id: pid, body: 'Inspección de electricidad aprobada. Las 6 luces empotradas ya tienen cableado.' }, { project_id: pid, body: 'El piso quedó instalado. Esta semana llegan los gabinetes.' }]),
    API.insertMany('change_orders', [{ project_id: pid, title: 'Isla de cocina con tomacorriente', details: 'Gabinete base de 6 pies, cubierta de cuarzo y un tomacorriente nuevo.', kind: 'mat', amount: 1850, status: 'pending' }])
  ]);
  B.unshift(b); return pid;
}

/* =====================================================================
   v5 · proyectos recibidos, herramientas de obra (como CompanyCam) y gastos para taxes
   ===================================================================== */
S.addText({esChecking:'Revisando la conexión con DocuSign...',esStillMissing:'Todavía falta guardar datos de DocuSign en Supabase.',esMissing:'Supabase todavía no tiene',esSentToday:'enviado hoy',es_sent:"Enviado a firmar",es_delivered:"Visto",es_completed:"Firmado",es_declined:"Rechazado",es_voided:"Anulado",esSignedOn:"firmado el",esSentAgo:"enviado hace {n} días",esRefresh:"Actualizar",esRemind:"Recordar",esVoid:"Anular firma",esSendAgain:"Enviar de nuevo",esSend:"Firmar con DocuSign",esFormT:"Mandar a firmar con DocuSign",esNotReady:"DocuSign todavía no está conectado.",esNeedConsent:"Falta dar permiso a la app en DocuSign.",esSigner:"Quién firma",esSignerEmail:"Su correo",esCplusToo:"{n} también firma por C Plus (después del cliente)",esSubject:"Asunto del correo",esMsg:"Mensaje",esMsgDflt:"Hola, le mandamos el documento para revisarlo y firmarlo en línea. Cualquier duda, con gusto le ayudamos.",esHint:"DocuSign manda el correo, recuerda cada 2 días si no firman y vence en 30 días. Cuando firmen, el PDF firmado se guarda solo en el proyecto.",esSendNow:"Enviar a firmar",esCardT:"Firmas",esCardS:"Qué proyectos necesitan firma y qué está esperando.",esOff:"DocuSign sin conectar",esNeedContract:"falta contrato firmado",esHaveDraft:"Hay un contrato creado sin mandar a firmar.",esNoDoc:"Todavía no hay contrato.",esNeedEnd:"falta firma de terminación",esNeedEndS:"El proyecto terminó y la terminación no está firmada.",esGo:"Ir a documentos",esAllGood:"Todo firmado. No hay nada pendiente.",esReady:"DocuSign conectado",esDemo:"modo de prueba",esReadyS:"Los documentos se pueden mandar a firmar desde Documentos en cada proyecto, y el estado se actualiza solo.",esConsentS:"Ya están las llaves. Falta un paso: dar permiso a la app una sola vez con la cuenta de DocuSign.",esGiveConsent:"Dar permiso en DocuSign",esCheck:"Revisar conexión",esSetupS:"Para conectar DocuSign:",esStep1:"Crea una app en DocuSign (Admin > Apps and Keys) y copia el Integration Key y tu User ID.",esStep2:"En la app, genera un par de llaves RSA y copia la llave privada.",esStep3:"Agrega la dirección de esta página como Redirect URI de la app.",esStep4:"Guarda los datos en Supabase > Edge Functions > Secrets (te ayudo con ese paso).",esVoidQ:"¿Anular la firma? El documento ya no se podrá firmar en DocuSign.",es_t_send:"Enviado a firmar. DocuSign le manda el correo.",es_t_refresh:"Estado actualizado",es_t_remind:"Recordatorio enviado",es_t_void:"Firma anulada",invOverQ:'Solo quedan {a} por facturar de este contrato. ¿Crear la factura de todos modos?',invoicesTab:"Facturas",invoice:"Factura",invSub:"Facturas a la constructora o al cliente. Al marcar una como pagada, el pago se registra solo.",invNew:"Nueva factura",invAmount:"Monto",invOfContract:"del contrato",invRest:"Lo que falta",invBillTo:"Facturar a",invEmail:"Correo para la factura",invIssued:"Fecha",invTerms:"Plazo",invOnReceipt:"Al recibir",invNote:"Concepto",invNotePh:"Ej. Anticipo 30%, avance de obra, pago final",invCreate:"Crear factura",invDue:"vence",invPaidOn:"pagada",invSend:"Enviar",invResend:"Reenviar",invMarkPaid:"Marcar pagada",invVoid:"Anular",invNone:"Todavía no hay facturas.",invBilled:"Facturado",invToBill:"por facturar",invOpen:"Facturas sin pagar",invOpenS:"enviadas y sin cobrar",inv_draft:"Borrador",inv_sent:"Enviada",inv_paid:"Pagada",inv_void:"Anulada",inv_late:"Vencida {n} días",invMade:"Factura {n} creada",invMailSubj:"Factura",invMailBody:"Hola {to},\n\nLe mandamos la factura {n} por el proyecto {p}.\nMonto: {a}\nVence: {d}\n\nVa adjunta en PDF. Cualquier duda, con gusto.\n\nGracias,\n{me}\nC Plus LLC",invSentToast:"Factura marcada como enviada. Adjunta el PDF descargado al correo.",invPaidToast:"Factura pagada y pago registrado.",invVoidQ:"¿Anular esta factura?",agT:"Facturas por cobrar",agS:"Lo que ya facturaste y no te han pagado, según cuánto lleva vencido.",ag_cur:"Al corriente",agInv1:"factura",agInvN:"facturas",agNone:"No hay facturas pendientes.",dLateInv1:"factura vencida",dLateInvN:"facturas vencidas",dByType:"Ganancia por tipo de trabajo",dByTypeS:"Qué trabajos dejan más margen (proyectos aprobados).",dByCoS2:"Valor y margen de cada constructora.",dBuilder:"Constructora",dMargin:"Margen",hv_dash:"Resumen",dashT:"Resumen del negocio",dashS:"Lo que entró, lo que salió y cómo van los proyectos. Entradas = pagos registrados; salidas = gastos registrados.",dPeriod:"Periodo",dpMonth:"Este mes",dpQ:"3 meses",dpYtd:"Este año",dp12:"12 meses",dCollected:"Cobrado",dCollectedS:"pagos recibidos",dSpent:"Gastado",dExpN:"gastos",dNet:"Neto",dNetS:"cobrado menos gastado",dOwed:"Por cobrar",dOwedS:"de proyectos aprobados",dWon:"Trabajo aprobado",dProj1:"proyecto",dProjN:"proyectos",dActive:"Proyectos activos",dActiveS:"aprobados y sin terminar",dAttention:"Necesita atención",dRev1:"proyecto por revisar",dRevN:"proyectos por revisar",dInContracts:"en contratos",dLate:"pasos atrasados",dNoRc:"gastos sin recibo",dNoRcS:"en este periodo; súbelos antes de los impuestos",dCashT:"Cobrado vs gastado por mes",dCashS:"Últimos 12 meses. Toca un mes para ver los números.",dTable:"Ver como tabla",dByCat:"¿En qué se va el dinero?",dByCatS:"Gastos del periodo por categoría",dByCo:"Trabajo por constructora",dByCoS:"Valor de los proyectos aprobados",dProjT:"Cómo va cada proyecto",dProjS:"Ganancia estimada = contrato menos el costo estimado (o lo gastado, si ya es mayor).",dProfitEst:"Ganancia est.",dOfBudget:"del presupuesto gastado",dOwedShort:"por cobrar",directClient:"Cliente directo",totalMonth:'Gastos del mes',month:'Mes',allYear:'Todo el año',showing:'Mostrando',dlNote:'las descargas usan este periodo',byMonth:'Gastos por mes',byMonthHint:'Toca un mes para ver y descargar solo ese mes.',rvaT:"Análisis del presupuesto",rvaS:"Revisa números y alcance antes de aprobar. No adivina precios del mercado: compara lo que te pagan contra lo que tú calculas que te va a costar.",rvaEst:"Tu costo estimado",rvaProfit:"Ganancia estimada",rvaMargin:"margen",rvaLine:"Línea",rvaRecv:"Te pagan",rvaOur:"Tu costo",rvaOurPh:"¿Cuánto te cuesta?",rvaLeft:"Te queda",rvaNoLines:"El proyecto no tiene líneas de presupuesto.",rvaSum:"Las líneas suman {a} y el contrato es {b}. Diferencia: {c}.",rvaLoss:"{l}: te cuesta {m} más de lo que te pagan.",rvaThin:"{l}: solo te queda {p}% en esta línea.",rvaNoEst:"Falta tu costo en {n} línea(s). Mientras tanto se cuenta lo que te pagan, así que la ganancia puede ser menor.",rvaZero:"{l}: la línea está en $0.",rvaDup:"{l} aparece dos veces.",rvaMissing:"No veo línea para: {l}. Puede estar dentro de otra línea; confírmalo.",rvaHist:"{l}: en {n} proyectos terminados gastaste en promedio {p}% más de lo que te pagaron.",rvaHistOn:"También compara con lo que de verdad gastaste en proyectos terminados.",rvaHistOff:"Cuando termines más proyectos, aquí también verás cuánto gastaste de verdad en cada tipo de línea.",rvaClean:"No encontré problemas en los números.",rvqT:"Preguntas para la empresa",rvqIntro:"Hola, antes de aprobar el proyecto tenemos estas preguntas:",rvqSum:"Las líneas del presupuesto no suman el total del contrato (diferencia de {c}). ¿Qué cubre esa diferencia?",rvqMissing:"¿Dónde está incluido {l}?",rvaConfirm:"El margen es de {p}% y hay {n} alerta(s) en rojo. ¿Aprobar de todos modos?",rvaFlag1:"alerta",rvaFlags:"alertas",sc_demo:"Demolición",sc_disposal:"Basura o dumpster",sc_permits:"Permisos",sc_plumbing:"Plomería",sc_electrical:"Electricidad",sc_framing:"Framing",sc_drywall:"Drywall",sc_paint:"Pintura",sc_flooring:"Pisos",sc_tile:"Azulejo",sc_insulation:"Aislante",sc_hvac:"Calefacción y aire (HVAC)",sc_concrete:"Concreto o zapatas",sc_cabinets:"Gabinetes",sc_counters:"Cubiertas",sc_contingency:"Contingencia",sc_cleanup:"Limpieza",installS:'En Safari toca Compartir y luego "Agregar a pantalla de inicio". Se abre como app y te pueden llegar notificaciones.',pushT:'Notificaciones',pushOn:'Notificaciones activadas en este dispositivo.',pushOnBtn:'Activar notificaciones',pushOffBtn:'Desactivar en este dispositivo',pushTest:'Enviar una prueba',pushSent:'Prueba enviada. Debe llegar en unos segundos.',pushWhyStaff:'Te avisamos cuando llegue un proyecto para revisar, un gasto pase el 90% del presupuesto, un cliente mande mensaje, entre una solicitud de cotización o la cuadrilla llene la bitácora.',pushWhyCrew:'Te avisamos cuando te asignen un proyecto o una tarea.',pushIOS:'En iPhone primero instala la app: en Safari toca Compartir y luego "Agregar a pantalla de inicio". Ábrela desde el ícono y vuelve aquí para activar las notificaciones.',pushHowIOS:'Cómo instalarla',pushDenied:'Las notificaciones están bloqueadas para este sitio. Actívalas en los ajustes del navegador o del teléfono.',pushNo:'Este navegador no permite notificaciones.',pushAskT:'¿Te aviso en el celular?',notNow:'Ahora no',installApp:'Instalar app',gLogin:'Entrar con Google',orEmail:'o con tu correo',settingsNav:'Ajustes',lang:'Idioma',g_sum:'Resumen',g_money:'Dinero',g_work:'Obra',g_client:'Cliente',qaExpense:'Gasto',qaPay:'Pago del cliente',

  hv_projects: 'Proyectos', hv_review: 'Por revisar', hv_feed: 'Actividad', hv_taxes: 'Gastos y taxes',
  search: 'Buscar proyecto, cliente, dirección o empresa', recvProject: 'Recibir proyecto', scanReceipt: 'Escanear factura',
  recvT: 'Recibir un proyecto de otra empresa', recvS: 'Para trabajos que llegan con su budget ya hecho. El project manager lo revisa y lo aprueba antes de empezar.',
  srcCompany: 'Empresa que manda el proyecto', srcRef: 'Número de orden o referencia', receivedOn: 'Fecha en que llegó', ownerName: 'Propietario o cliente final (opcional)',
  contractAmt: 'Monto total del budget', budgetLines: 'Budget por categoría', budgetLinesHint: 'Una categoría por línea, con su monto. Ej. "Materiales 12,500" o "Mano de obra: 6,000". Puedes dejarlo vacío y llenarlo al revisar.',
  budgetFile: 'Budget de la empresa (PDF o foto, opcional)', sendReview: 'Mandar a revisión', parsedLines: 'categorías leídas', unassignedAmt: 'Sin asignar a categoría',
  rv_review: 'Por revisar', rv_approved: 'Aprobado', rv_rejected: 'Rechazado', review: 'Revisión', reviewNote: 'Nota de la revisión',
  approve: 'Aprobar proyecto', reject: 'Rechazar', reopen: 'Volver a revisión', approvedBy: 'Aprobado por', rejectedBy: 'Rechazado por',
  reviewIntro: 'Revisa el budget que mandó la empresa. Al aprobarlo, el proyecto pasa a trabajo y el equipo asignado lo puede ver.',
  rvCheck1: 'El alcance del trabajo está claro', rvCheck2: 'El monto cubre materiales y mano de obra', rvCheck3: 'Las fechas se pueden cumplir', rvCheck4: 'Permisos, seguro y acceso están resueltos',
  catsTotal: 'Total en categorías', diffWarn: 'Las categorías no suman el monto del budget.', viewFile: 'Ver budget recibido', upFile: 'Subir budget recibido',
  pendingReview: 'Proyectos por revisar', noReview: 'No hay proyectos esperando revisión.', reviewBtn: 'Revisar',
  budgetAlerts: 'Alertas de budget', budgetOk: 'Ningún proyecto va pasado de su budget.', usedOf: 'usado de', overBy: 'pasado por', nearLimit: 'cerca del límite',
  budgetHealth: 'Gasto contra budget', remaining2: 'Queda',
  photosTab: 'Fotos', checksTab: 'Checklists', logsTab: 'Bitácora',
  takePhotos: 'Tomar o subir fotos', pk_before: 'Antes', pk_progress: 'Durante', pk_after: 'Después', pk_issue: 'Problema', allKinds: 'Todas',
  tagsL: 'Etiquetas', tagsPh: 'Ej. cocina, eléctrico (separadas por coma)', captionL: 'Descripción', shareClient: 'El cliente la ve', saveLoc: 'Guardar ubicación',
  uploadingN: 'Subiendo {n}…', photosUp: 'fotos subidas', noPhotos: 'Aún no hay fotos. Toma la primera desde la obra.', by2: 'por',
  annotate: 'Marcar en la foto', saveCopy: 'Guardar copia marcada', pen: 'Lápiz', arrow: 'Flecha', box: 'Cuadro', undo2: 'Deshacer', annotated: 'Foto marcada guardada',
  openMap: 'Ver en el mapa', downloadPh: 'Descargar', photoReport: 'Reporte con fotos (PDF)', reportMaking: 'Armando el reporte…', reportDone: 'Reporte descargado',
  fromUpdates: 'De avances y bitácora', beforeAfter: 'Antes y después',
  tasks: 'Tareas', addTask: 'Agregar tarea', taskPh: 'Qué hay que hacer', noTasks: 'Sin tareas.', myTasks: 'Mis tareas',
  checklists: 'Checklists', newChecklist: 'Nuevo checklist', fromTemplate: 'Desde plantilla', blankList: 'En blanco', addItem2: 'Agregar punto',
  needsPhoto: 'Pide foto', photoNeeded: 'Toma una foto para completar este punto.', saveTemplate: 'Guardar como plantilla', templates: 'Plantillas',
  templateSaved: 'Plantilla guardada', noChecklists: 'Agrega un checklist para que el equipo siga los mismos pasos en cada obra.', listTitle: 'Nombre del checklist',
  logs: 'Bitácora diaria', newLog: 'Registro del día', weather: 'Clima', crewL: 'Equipo en la obra', hours: 'Horas', workDone: 'Trabajo de hoy', nextSteps: 'Mañana sigue', issues: 'Problemas o retrasos',
  saveLog: 'Guardar registro', noLogs: 'Aún no hay registros.', logSaved: 'Registro guardado',
  crew: 'Equipo extra', crewHint: 'Personas que también ven y trabajan en este proyecto.',
  feedT: 'Actividad reciente', feedS: 'Lo último que pasó en todos los proyectos.', noFeed: 'Todavía no hay actividad.',
  ev_photos: 'subió {n} fotos', ev_photo1: 'subió 1 foto', ev_update: 'publicó un avance', ev_log: 'registró la bitácora', ev_check: 'completó', ev_task: 'terminó la tarea', ev_expense: 'Gasto', ev_payment: 'Pago recibido', ev_comment: 'Mensaje del cliente', ev_received: 'Proyecto recibido de', ev_approved: 'Proyecto aprobado por',
  taxesT: 'Gastos y taxes', taxesS: 'Todos los gastos del año, de proyectos y de la empresa, con su recibo. Para entregar al contador.', year: 'Año',
  totalExp: 'Gastos del año', salesTaxPaid: 'Impuesto de venta pagado', withReceipt: 'Con recibo', missingRc: 'sin recibo',
  byTaxCat: 'Por categoría para taxes', byProject: 'Por proyecto', general: 'Gasto general de la empresa', generalShort: 'General',
  t1099: 'Subcontratistas para 1099-NEC', t1099S: 'A quien le pagaste $600 o más en el año por trabajo (no materiales) normalmente le mandas una forma 1099-NEC. Pídeles su W-9.',
  none1099: 'Ningún subcontratista llega a $600 este año.', allExp: 'Todos los gastos', addGeneral: 'Agregar gasto general', csv: 'Descargar Excel (CSV)', zip: 'Descargar recibos (ZIP)', taxPdf: 'Resumen (PDF)',
  zipMaking: 'Juntando recibos…', taxNote: 'Las líneas son de la Schedule C del IRS, como guía. Si la LLC declara de otra forma (1065 o 1120-S), tu contador usa las mismas categorías. Confírmalo con tu contador.',
  taxCat: 'Categoría para taxes', payMethod: 'Forma de pago', salesTax: 'Impuesto de venta', notes2: 'Notas', project2: 'Proyecto',
  pm_card: 'Tarjeta', pm_cash: 'Efectivo', pm_check: 'Cheque', pm_transfer: 'Transferencia', pm_: 'Sin indicar',
  tc_materials: 'Materiales para obras', tc_subcontract: 'Subcontratistas', tc_wages: 'Sueldos de empleados', tc_equipment: 'Renta de equipo', tc_tools: 'Herramientas y suministros',
  tc_vehicle: 'Vehículo y gasolina', tc_permits: 'Permisos y licencias', tc_disposal: 'Basura y contenedores', tc_insurance: 'Seguros', tc_meals: 'Comidas de negocio',
  tc_office: 'Oficina y software', tc_advertising: 'Publicidad', tc_other: 'Otros gastos',
  scanT: 'Escanear factura', scanS: 'Toma una foto clara de la factura completa, sobre una mesa y con buena luz.', scanPick: 'Tomar foto de la factura', scanPick2: 'Elegir foto o PDF',
  st_ai: 'Leyendo la factura con IA…', st_load: 'Preparando el lector (solo la primera vez)…', st_read: 'Leyendo la factura…',
  scanReview: 'Revisa los datos antes de guardar', scanLow: 'No se leyó todo con seguridad: revisa el total y la fecha.', scanItems: 'Artículos leídos', saveExpense: 'Guardar gasto',
  scanSaved: 'Gasto guardado con su factura', scanAgain: 'Escanear otra', readFail: 'No se pudo leer la factura. Llena los datos a mano.',
  nReview1: '1 proyecto por revisar', nReview: '{n} proyectos por revisar', budgetCat: 'Categoría del budget', vendor: 'Tienda o proveedor', descr: 'Qué se compró'
}, {esChecking:'Checking the DocuSign connection...',esStillMissing:'DocuSign details are still missing in Supabase.',esMissing:'Supabase does not have yet',esSentToday:'sent today',es_sent:"Sent for signature",es_delivered:"Viewed",es_completed:"Signed",es_declined:"Declined",es_voided:"Voided",esSignedOn:"signed on",esSentAgo:"sent {n} days ago",esRefresh:"Refresh",esRemind:"Remind",esVoid:"Void signature",esSendAgain:"Send again",esSend:"Sign with DocuSign",esFormT:"Send for signature with DocuSign",esNotReady:"DocuSign is not connected yet.",esNeedConsent:"The app still needs permission in DocuSign.",esSigner:"Who signs",esSignerEmail:"Their email",esCplusToo:"{n} also signs for C Plus (after the client)",esSubject:"Email subject",esMsg:"Message",esMsgDflt:"Hi, here is the document to review and sign online. Let us know if you have any questions.",esHint:"DocuSign sends the email, reminds every 2 days if not signed and expires in 30 days. When signed, the signed PDF is saved to the project automatically.",esSendNow:"Send for signature",esCardT:"Signatures",esCardS:"Which projects need a signature and what is waiting.",esOff:"DocuSign not connected",esNeedContract:"no signed contract",esHaveDraft:"A contract exists but was not sent for signature.",esNoDoc:"No contract yet.",esNeedEnd:"completion not signed",esNeedEndS:"The project is finished and the completion is not signed.",esGo:"Go to documents",esAllGood:"Everything is signed. Nothing pending.",esReady:"DocuSign connected",esDemo:"test mode",esReadyS:"Documents can be sent for signature from Documents in each project, and the status updates by itself.",esConsentS:"The keys are in. One step left: give the app permission once with the DocuSign account.",esGiveConsent:"Give permission in DocuSign",esCheck:"Check connection",esSetupS:"To connect DocuSign:",esStep1:"Create an app in DocuSign (Admin > Apps and Keys) and copy the Integration Key and your User ID.",esStep2:"In the app, generate an RSA key pair and copy the private key.",esStep3:"Add this page address as the app Redirect URI.",esStep4:"Save them in Supabase > Edge Functions > Secrets (I can help with that step).",esVoidQ:"Void the signature? The document can no longer be signed in DocuSign.",es_t_send:"Sent for signature. DocuSign emails them.",es_t_refresh:"Status updated",es_t_remind:"Reminder sent",es_t_void:"Signature voided",invOverQ:'Only {a} is left to invoice on this contract. Create the invoice anyway?',invoicesTab:"Invoices",invoice:"Invoice",invSub:"Invoices to the builder or client. When you mark one paid, the payment is recorded automatically.",invNew:"New invoice",invAmount:"Amount",invOfContract:"of contract",invRest:"What is left",invBillTo:"Bill to",invEmail:"Invoice email",invIssued:"Date",invTerms:"Terms",invOnReceipt:"On receipt",invNote:"Description",invNotePh:"E.g. 30% deposit, progress draw, final payment",invCreate:"Create invoice",invDue:"due",invPaidOn:"paid",invSend:"Send",invResend:"Resend",invMarkPaid:"Mark paid",invVoid:"Void",invNone:"No invoices yet.",invBilled:"Invoiced",invToBill:"left to invoice",invOpen:"Unpaid invoices",invOpenS:"sent and not collected",inv_draft:"Draft",inv_sent:"Sent",inv_paid:"Paid",inv_void:"Void",inv_late:"{n} days late",invMade:"Invoice {n} created",invMailSubj:"Invoice",invMailBody:"Hi {to},\n\nPlease find invoice {n} for the project {p}.\nAmount: {a}\nDue: {d}\n\nThe PDF is attached. Let us know if you have any questions.\n\nThank you,\n{me}\nC Plus LLC",invSentToast:"Invoice marked as sent. Attach the downloaded PDF to the email.",invPaidToast:"Invoice paid and payment recorded.",invVoidQ:"Void this invoice?",agT:"Invoices to collect",agS:"What you invoiced and have not been paid, by how late it is.",ag_cur:"Not due",agInv1:"invoice",agInvN:"invoices",agNone:"No open invoices.",dLateInv1:"late invoice",dLateInvN:"late invoices",dByType:"Profit by type of work",dByTypeS:"Which jobs leave the best margin (approved projects).",dByCoS2:"Value and margin for each builder.",dBuilder:"Builder",dMargin:"Margin",hv_dash:"Overview",dashT:"Business overview",dashS:"What came in, what went out and how projects are doing. In = recorded payments; out = recorded expenses.",dPeriod:"Period",dpMonth:"This month",dpQ:"3 months",dpYtd:"This year",dp12:"12 months",dCollected:"Collected",dCollectedS:"payments received",dSpent:"Spent",dExpN:"expenses",dNet:"Net",dNetS:"collected minus spent",dOwed:"To collect",dOwedS:"from approved projects",dWon:"Work approved",dProj1:"project",dProjN:"projects",dActive:"Active projects",dActiveS:"approved and not finished",dAttention:"Needs attention",dRev1:"project to review",dRevN:"projects to review",dInContracts:"in contracts",dLate:"late steps",dNoRc:"expenses without a receipt",dNoRcS:"in this period; upload them before taxes",dCashT:"Collected vs spent by month",dCashS:"Last 12 months. Tap a month to see the numbers.",dTable:"View as table",dByCat:"Where does the money go?",dByCatS:"Expenses in the period by category",dByCo:"Work by builder",dByCoS:"Value of approved projects",dProjT:"How each project is doing",dProjS:"Estimated profit = contract minus estimated cost (or what was spent, if higher).",dProfitEst:"Est. profit",dOfBudget:"of budget spent",dOwedShort:"to collect",directClient:"Direct client",totalMonth:'Expenses this month',month:'Month',allYear:'Whole year',showing:'Showing',dlNote:'downloads use this period',byMonth:'Expenses by month',byMonthHint:'Tap a month to see and download only that month.',rvaT:"Budget check",rvaS:"Checks the numbers and scope before you approve. It does not guess market prices: it compares what you are paid with what you expect it to cost you.",rvaEst:"Your estimated cost",rvaProfit:"Estimated profit",rvaMargin:"margin",rvaLine:"Line",rvaRecv:"They pay",rvaOur:"Your cost",rvaOurPh:"What does it cost you?",rvaLeft:"You keep",rvaNoLines:"The project has no budget lines.",rvaSum:"The lines add up to {a} and the contract is {b}. Difference: {c}.",rvaLoss:"{l}: costs you {m} more than you are paid.",rvaThin:"{l}: you only keep {p}% on this line.",rvaNoEst:"Your cost is missing on {n} line(s). Until you add it, the amount paid is used, so profit may be lower.",rvaZero:"{l}: the line is $0.",rvaDup:"{l} appears twice.",rvaMissing:"No line for: {l}. It may be inside another line; confirm it.",rvaHist:"{l}: on {n} finished projects you spent {p}% more than you were paid, on average.",rvaHistOn:"It also compares with what you really spent on finished projects.",rvaHistOff:"As you finish more projects, this will also show what you really spent on each kind of line.",rvaClean:"No problems found in the numbers.",rvqT:"Questions for the company",rvqIntro:"Hi, before we approve the project we have these questions:",rvqSum:"The budget lines do not add up to the contract total (difference of {c}). What does that difference cover?",rvqMissing:"Where is {l} included?",rvaConfirm:"The margin is {p}% and there are {n} red alert(s). Approve anyway?",rvaFlag1:"alert",rvaFlags:"alerts",sc_demo:"Demolition",sc_disposal:"Dumpster or haul-off",sc_permits:"Permits",sc_plumbing:"Plumbing",sc_electrical:"Electrical",sc_framing:"Framing",sc_drywall:"Drywall",sc_paint:"Paint",sc_flooring:"Flooring",sc_tile:"Tile",sc_insulation:"Insulation",sc_hvac:"HVAC",sc_concrete:"Concrete or footings",sc_cabinets:"Cabinets",sc_counters:"Countertops",sc_contingency:"Contingency",sc_cleanup:"Cleanup",installS:'In Safari tap Share, then "Add to Home Screen". It opens like an app and can get notifications.',pushT:'Notifications',pushOn:'Notifications are on for this device.',pushOnBtn:'Turn on notifications',pushOffBtn:'Turn off on this device',pushTest:'Send a test',pushSent:'Test sent. It should arrive in a few seconds.',pushWhyStaff:'We let you know when a project arrives for review, an expense passes 90% of a budget, a client sends a message, a quote request comes in or the crew fills in the daily log.',pushWhyCrew:'We let you know when you are assigned a project or a task.',pushIOS:'On iPhone, install the app first: in Safari tap Share, then "Add to Home Screen". Open it from the icon and come back here to turn on notifications.',pushHowIOS:'How to install',pushDenied:'Notifications are blocked for this site. Turn them on in your browser or phone settings.',pushNo:'This browser does not support notifications.',pushAskT:'Want alerts on your phone?',notNow:'Not now',installApp:'Install app',gLogin:'Sign in with Google',orEmail:'or with your email',settingsNav:'Settings',lang:'Language',g_sum:'Overview',g_money:'Money',g_work:'Job',g_client:'Client',qaExpense:'Expense',qaPay:'Client payment',
  hv_projects: 'Projects', hv_review: 'To review', hv_feed: 'Activity', hv_taxes: 'Expenses and taxes',
  search: 'Search project, client, address or company', recvProject: 'Receive project', scanReceipt: 'Scan receipt',
  recvT: 'Receive a project from another company', recvS: 'For jobs that arrive with their budget already set. The project manager reviews and approves it before work starts.',
  srcCompany: 'Company sending the project', srcRef: 'Order or reference number', receivedOn: 'Date received', ownerName: 'Owner or end client (optional)',
  contractAmt: 'Total budget amount', budgetLines: 'Budget by category', budgetLinesHint: 'One category per line, with its amount. E.g. "Materials 12,500" or "Labor: 6,000". You can leave it empty and fill it in during review.',
  budgetFile: "Company's budget (PDF or photo, optional)", sendReview: 'Send to review', parsedLines: 'categories read', unassignedAmt: 'Not assigned to a category',
  rv_review: 'To review', rv_approved: 'Approved', rv_rejected: 'Rejected', review: 'Review', reviewNote: 'Review note',
  approve: 'Approve project', reject: 'Reject', reopen: 'Back to review', approvedBy: 'Approved by', rejectedBy: 'Rejected by',
  reviewIntro: 'Review the budget the company sent. Once approved, the project moves to work and the assigned crew can see it.',
  rvCheck1: 'The scope of work is clear', rvCheck2: 'The amount covers materials and labor', rvCheck3: 'The dates are doable', rvCheck4: 'Permits, insurance and access are sorted out',
  catsTotal: 'Total in categories', diffWarn: "The categories don't add up to the budget amount.", viewFile: 'View received budget', upFile: 'Upload received budget',
  pendingReview: 'Projects to review', noReview: 'No projects waiting for review.', reviewBtn: 'Review',
  budgetAlerts: 'Budget alerts', budgetOk: 'No project is over its budget.', usedOf: 'used of', overBy: 'over by', nearLimit: 'near the limit',
  budgetHealth: 'Spending against budget', remaining2: 'Left',
  photosTab: 'Photos', checksTab: 'Checklists', logsTab: 'Daily log',
  takePhotos: 'Take or upload photos', pk_before: 'Before', pk_progress: 'During', pk_after: 'After', pk_issue: 'Issue', allKinds: 'All',
  tagsL: 'Tags', tagsPh: 'E.g. kitchen, electrical (comma separated)', captionL: 'Caption', shareClient: 'Client can see it', saveLoc: 'Save location',
  uploadingN: 'Uploading {n}…', photosUp: 'photos uploaded', noPhotos: 'No photos yet. Take the first one at the job site.', by2: 'by',
  annotate: 'Mark up photo', saveCopy: 'Save marked copy', pen: 'Pen', arrow: 'Arrow', box: 'Box', undo2: 'Undo', annotated: 'Marked photo saved',
  openMap: 'View on map', downloadPh: 'Download', photoReport: 'Photo report (PDF)', reportMaking: 'Building the report…', reportDone: 'Report downloaded',
  fromUpdates: 'From updates and daily log', beforeAfter: 'Before and after',
  tasks: 'Tasks', addTask: 'Add task', taskPh: 'What needs to be done', noTasks: 'No tasks.', myTasks: 'My tasks',
  checklists: 'Checklists', newChecklist: 'New checklist', fromTemplate: 'From template', blankList: 'Blank', addItem2: 'Add item',
  needsPhoto: 'Needs photo', photoNeeded: 'Take a photo to complete this item.', saveTemplate: 'Save as template', templates: 'Templates',
  templateSaved: 'Template saved', noChecklists: 'Add a checklist so the crew follows the same steps on every job.', listTitle: 'Checklist name',
  logs: 'Daily log', newLog: "Today's entry", weather: 'Weather', crewL: 'Crew on site', hours: 'Hours', workDone: 'Work done today', nextSteps: 'Next up', issues: 'Problems or delays',
  saveLog: 'Save entry', noLogs: 'No entries yet.', logSaved: 'Entry saved',
  crew: 'Extra crew', crewHint: 'People who also see and work on this project.',
  feedT: 'Recent activity', feedS: 'The latest across all projects.', noFeed: 'No activity yet.',
  ev_photos: 'uploaded {n} photos', ev_photo1: 'uploaded 1 photo', ev_update: 'posted an update', ev_log: 'filled in the daily log', ev_check: 'completed', ev_task: 'finished the task', ev_expense: 'Expense', ev_payment: 'Payment received', ev_comment: 'Client message', ev_received: 'Project received from', ev_approved: 'Project approved by',
  taxesT: 'Expenses and taxes', taxesS: 'Every expense of the year, from projects and the company, with its receipt. Ready for your accountant.', year: 'Year',
  totalExp: 'Expenses this year', salesTaxPaid: 'Sales tax paid', withReceipt: 'With receipt', missingRc: 'missing receipt',
  byTaxCat: 'By tax category', byProject: 'By project', general: 'General company expense', generalShort: 'General',
  t1099: 'Subcontractors for 1099-NEC', t1099S: 'Anyone you paid $600 or more in the year for work (not materials) usually gets a 1099-NEC form. Ask them for a W-9.',
  none1099: 'No subcontractor reaches $600 this year.', allExp: 'All expenses', addGeneral: 'Add general expense', csv: 'Download Excel (CSV)', zip: 'Download receipts (ZIP)', taxPdf: 'Summary (PDF)',
  zipMaking: 'Gathering receipts…', taxNote: "The lines are from the IRS Schedule C, as a guide. If the LLC files another way (1065 or 1120-S), your accountant uses the same categories. Confirm with your accountant.",
  taxCat: 'Tax category', payMethod: 'Payment method', salesTax: 'Sales tax', notes2: 'Notes', project2: 'Project',
  pm_card: 'Card', pm_cash: 'Cash', pm_check: 'Check', pm_transfer: 'Transfer', pm_: 'Not set',
  tc_materials: 'Job materials', tc_subcontract: 'Subcontractors', tc_wages: 'Employee wages', tc_equipment: 'Equipment rental', tc_tools: 'Tools and supplies',
  tc_vehicle: 'Vehicle and fuel', tc_permits: 'Permits and licenses', tc_disposal: 'Dumpsters and disposal', tc_insurance: 'Insurance', tc_meals: 'Business meals',
  tc_office: 'Office and software', tc_advertising: 'Advertising', tc_other: 'Other expenses',
  scanT: 'Scan receipt', scanS: 'Take a clear photo of the whole receipt, flat on a table with good light.', scanPick: 'Take a photo of the receipt', scanPick2: 'Choose a photo or PDF',
  st_ai: 'Reading the receipt with AI…', st_load: 'Getting the reader ready (first time only)…', st_read: 'Reading the receipt…',
  scanReview: 'Check the details before saving', scanLow: 'Not everything was read with confidence: check the total and the date.', scanItems: 'Items read', saveExpense: 'Save expense',
  scanSaved: 'Expense saved with its receipt', scanAgain: 'Scan another', readFail: "Couldn't read the receipt. Fill in the details by hand.",
  nReview1: '1 project to review', nReview: '{n} projects to review', budgetCat: 'Budget category', vendor: 'Store or vendor', descr: 'What was bought'
});

/* líneas de la Schedule C (IRS) para cada categoría */
const TAXCATS = [['materials', 'Part III, 38'], ['subcontract', '11'], ['wages', '26'], ['equipment', '20a'], ['tools', '22'], ['vehicle', '9'], ['permits', '23'], ['disposal', '27a'], ['insurance', '15'], ['meals', '24b'], ['office', '18'], ['advertising', '8'], ['other', '27a']];
const taxOpts = () => TAXCATS.map(([k, l]) => [k, `${t('tc_' + k)} · ${l}`]);
const payOpts = () => ['', 'card', 'cash', 'check', 'transfer'].map(k => [k, t('pm_' + k)]);
const PKINDS = ['before', 'progress', 'after', 'issue'];
let hview = 'projects', recv = false, q = '', templates = [], pkind = 'all', ptag = '', taxYear = new Date().getFullYear(), taxMonth = 0, taxRows = null, taxUrls = {};
const isRecv = p => !!(p.source_company || (p.review_status && p.review_status !== 'approved'));
const rvOf = p => p.review_status || 'approved';
const myName = () => (me && me.name) || settings.contact_name || '';
const toLocal = d => { const x = new Date(d); return new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const inp = 'style="display:block;width:100%;margin-top:6px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg);min-height:44px;font-size:16px"';

/* "Materiales 12,500" → [{category, amount}] */
function parseLines(txt) {
  return String(txt || '').split(/\n/).map(l => l.trim()).filter(Boolean).map(l => {
    const m = l.match(/^(.*?)[\s:=\-–$]*\$?\s*(\d[\d,]*(?:\.\d{1,2})?)\s*$/);
    return m && m[1].trim() ? { category: m[1].replace(/[:\-–=$\s]+$/, '').trim().slice(0, 80), amount: +m[2].replace(/,/g, '') } : null;
  }).filter(Boolean);
}

/* ---------- inicio: barra de vistas ---------- */
/* ---------- e-signatures (DocuSign) ---------- */
let esignSt = null, esForm = null, esBusy = false;
async function loadEsign(force) {
  if (!staff() || (esignSt && !force)) return;
  try { esignSt = await API.esign('status'); } catch (x) { esignSt = { ok: false, state: 'error', error: x.message }; }
  render();
}
const esReady = () => esignSt && esignSt.state === 'ready';
const esPill = x => x.sign_status ? `<span class="pill es-${x.sign_status}">${t('es_' + x.sign_status)}</span>` : '';
const allDocs = () => B.flatMap(b => b.documents.map(x => ({ x, b })));
function esSignerDefaults(p) { return { name: p.client_name || '', email: p.client_email || '' }; }
function esBlock(x) {
  if (!x.snapshot || !x.snapshot.items || x.status === 'void') return '';
  const p = cur.project;
  if (x.sign_status && x.sign_status !== 'voided') {
    const days = x.sign_sent_at ? Math.floor((Date.now() - Date.parse(x.sign_sent_at)) / 864e5) : 0;
    return `<div class="esrow">${esPill(x)}<small class="sub">${esc(x.signer_name || '')}${x.signer_email ? ' · ' + esc(x.signer_email) : ''} · ${x.sign_status === 'completed' ? t('esSignedOn') + ' ' + fdate(x.sign_done_at) : (days ? t('esSentAgo').replace('{n}', days) : t('esSentToday'))}</small>
      ${x.sign_error ? `<small class="neg">${esc(x.sign_error)}</small>` : ''}
      <div class="acts">${x.sign_status !== 'completed' ? `<button class="btn2" data-esref="${x.id}">${t('esRefresh')}</button>` : ''}${['sent', 'delivered'].includes(x.sign_status) ? `<button class="btn2" data-esrem="${x.id}">${t('esRemind')}</button><button class="btn2 danger" data-esvoid="${x.id}">${t('esVoid')}</button>` : ''}${x.sign_status === 'declined' ? `<button class="primary" data-esopen="${x.id}">${t('esSendAgain')}</button>` : ''}</div></div>`;
  }
  if (esForm !== x.id) return `<div class="esrow"><button class="primary ds" data-esopen="${x.id}">${dsIco}${t('esSend')}</button>${x.sign_status === 'voided' ? `<small class="sub">${t('es_voided')}</small>` : ''}</div>`;
  const dflt = esSignerDefaults(p), mine = { name: settings.contact_name || (me && me.name) || '', email: settings.email || (me && me.email) || '' };
  return `<form class="esform" data-esform="${x.id}"><h3>${t('esFormT')}</h3>
    ${esReady() ? '' : `<p class="hint warnbox">${t(esignSt && esignSt.state === 'consent' ? 'esNeedConsent' : 'esNotReady')} <button type="button" class="linkbtn" data-hv="settings">${t('settingsNav')}</button></p>`}
    <div class="grid2"><label>${t('esSigner')}<input name="name" required maxlength="100" value="${esc(dflt.name)}"></label><label>${t('esSignerEmail')}<input name="email" type="email" required maxlength="160" value="${esc(dflt.email)}"></label></div>
    <label class="chk2"><input type="checkbox" name="cplus"${mine.email ? ' checked' : ''}><span>${t('esCplusToo').replace('{n}', esc(mine.name || 'C Plus'))}${mine.email ? ` <small class="sub">${esc(mine.email)}</small>` : ''}</span></label>
    <label>${t('esSubject')}<input name="subject" maxlength="100" value="${esc(`${t('doc_' + x.kind)} · ${p.title}`)}"></label>
    <label>${t('esMsg')}<textarea name="message" rows="3" maxlength="1500">${esc(t('esMsgDflt'))}</textarea></label>
    <p class="hint">${t('esHint')}</p>
    <div class="acts"><button class="primary" type="submit"${esBusy ? ' disabled' : ''}>${esBusy ? t('loading') : t('esSendNow')}</button><button class="btn2" type="button" data-escancel>${t('cancel')}</button></div></form>`;
}
const dsIco = '<svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" style="vertical-align:-3px;margin-inline-end:6px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="M3 17c3-4 5 2 8-2s2-6 5-5 2 6 5 5"/><path d="M3 21h18"/></svg>';
function esignCard() {
  const AP = B.filter(b => rvOf(b.project) === 'approved');
  const needs = AP.filter(b => stOf(b.project) !== 'done' && !b.documents.some(x => x.kind === 'contract' && x.status !== 'void' && (x.status === 'signed' || ['sent', 'delivered', 'completed'].includes(x.sign_status))));
  const needEnd = AP.filter(b => stOf(b.project) === 'done' && !b.documents.some(x => x.kind === 'completion' && (x.status === 'signed' || x.sign_status === 'completed')));
  const waiting = allDocs().filter(({ x }) => ['sent', 'delivered'].includes(x.sign_status)).sort((a, b) => String(a.x.sign_sent_at).localeCompare(String(b.x.sign_sent_at)));
  const done = allDocs().filter(({ x }) => x.sign_status === 'completed' && x.sign_done_at && Date.now() - Date.parse(x.sign_done_at) < 30 * 864e5).slice(0, 3);
  const row = (b, title, sub, btn) => `<div class="alrow"><span><b>${esc(b.project.title)} · ${title}</b><small>${sub}</small></span>${btn}</div>`;
  return `<div class="card escard"><div class="top2"><h2>${t('esCardT')}</h2>${esignSt ? `<span class="pill ${esReady() ? 'es-completed' : 'es-declined'}">${esReady() ? 'DocuSign ✓' : t('esOff')}</span>` : ''}</div><p class="sub">${t('esCardS')}</p>
  ${needs.map(b => row(b, t('esNeedContract'), t(b.documents.some(x => x.kind === 'contract' && x.status !== 'void') ? 'esHaveDraft' : 'esNoDoc'), `<button class="btn2" data-open="${b.project.id}" data-ctabgo="docs">${t('esGo')}</button>`)).join('')}
  ${needEnd.map(b => row(b, t('esNeedEnd'), t('esNeedEndS'), `<button class="btn2" data-open="${b.project.id}" data-ctabgo="docs">${t('esGo')}</button>`)).join('')}
  ${waiting.map(({ x, b }) => { const dd = Math.floor((Date.now() - Date.parse(x.sign_sent_at)) / 864e5); return row(b, t('doc_' + x.kind), `${esPill(x)} ${esc(x.signer_name || '')} · ${(dd ? t('esSentAgo').replace('{n}', dd) : t('esSentToday'))}`, `<button class="btn2" data-esrem="${x.id}">${t('esRemind')}</button>`); }).join('')}
  ${done.map(({ x, b }) => row(b, t('doc_' + x.kind), `<span class="pill es-completed">${t('es_completed')}</span> ${esc(x.signer_name || '')} · ${fdate(x.sign_done_at)}`, '')).join('')}
  ${needs.length + needEnd.length + waiting.length + done.length ? '' : `<p class="sub">${t('esAllGood')}</p>`}</div>`;
}
function esignSettings() {
  const s = esignSt;
  const body = !s || s.state === 'checking' ? `<p class="sub"><span class="spin"></span> ${t('esChecking')}</p>`
    : s.state === 'ready' ? `<p class="okline">✓ ${t('esReady')}${s.account ? ' · ' + esc(s.account) : ''}${s.env === 'demo' ? ` <span class="pill">${t('esDemo')}</span>` : ''}</p><p class="sub">${t('esReadyS')}</p>`
    : s.state === 'consent' ? `<p class="sub">${t('esConsentS')}</p><div class="acts"><a class="primary" href="${esc(s.consent)}" target="_blank" rel="noopener">${t('esGiveConsent')}</a><button class="btn2" data-esstat>${t('esCheck')}</button></div>`
    : s.state === 'setup' ? `${(s.missing || []).length ? `<p class="hint warnbox">${t('esMissing')}: <b>${s.missing.map(esc).join(', ')}</b></p>` : ''}<p class="sub">${t('esSetupS')}</p><ol class="steps2">${['esStep1', 'esStep2', 'esStep3', 'esStep4'].map(k => `<li>${t(k)}</li>`).join('')}</ol><div class="acts"><button class="btn2" data-esstat>${t('esCheck')}</button></div>`
    : `<p class="sub neg">${esc(s.error || 'Error')}</p><div class="acts"><button class="btn2" data-esstat>${t('esCheck')}</button></div>`;
  return `<div class="card"><h2>DocuSign</h2>${body}</div>`;
}
async function esAct(action, id) {
  const hit = allDocs().find(({ x }) => x.id === id); if (!hit) return;
  try { const r = await API.esign(action, { document_id: id }); if (r && r.doc) Object.assign(hit.x, r.doc); S.toast(t('es_t_' + action)); }
  catch (x) { S.toast(x.consent ? t('esNeedConsent') : t('error') + ': ' + x.message); }
  render();
}
const blobB64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });

/* ---------- invoices to the builder / client ---------- */
let invForm = false;
const invOf = b => (b.invoices || []);
const invDays = i => Math.floor((Date.parse(S.today()) - Date.parse(i.due_on)) / 864e5);
const invState = i => i.status === 'sent' && invDays(i) > 0 ? 'late' : i.status;
const invPill = i => { const st = invState(i); return `<span class="pill inv-${st}">${st === 'late' ? t('inv_late').replace('{n}', invDays(i)) : t('inv_' + i.status)}</span>`; };
function invTotals(b) {
  const c = S.calc(b), live = invOf(b).filter(i => i.status !== 'void');
  const billed = live.reduce((a, i) => a + (+i.amount || 0), 0), paid = live.filter(i => i.status === 'paid').reduce((a, i) => a + (+i.amount || 0), 0);
  return { c, billed, paid, open: billed - paid, left: Math.max(0, c.tot - billed) };
}
function cInvoices(emb) {
  const p = cur.project, T2 = invTotals(cur), list = invOf(cur).slice().sort((a, b) => String(b.issued_on).localeCompare(String(a.issued_on)) || String(b.number).localeCompare(String(a.number)));
  const quick = [[30, '30%'], [50, '50%']].map(([pc, l]) => [Math.round(T2.c.tot * pc / 100 * 100) / 100, `${l} ${t('invOfContract')}`]).concat(T2.left > 0 ? [[T2.left, t('invRest')]] : []);
  return `${emb ? '' : `<div class="kpis">${kpi(t('contract'), T2.c.tot)}${kpi(t('invBilled'), T2.billed, '', `${money(T2.left)} ${t('invToBill')}`)}${kpi(t('invOpen'), T2.open, T2.open > 0 ? '' : 'pos', t('invOpenS'))}</div>`}
  <div class="card" id="invcard"><div class="secthead" style="margin:0"><h2 style="margin-inline-end:auto">${t(emb ? 'invsT' : 'invoicesTab')}</h2>${invForm ? '' : `<button class="primary" data-invnew>${t('invNew')}</button>`}</div><p class="sub">${t('invSub')}</p>
  ${invForm ? `<form class="form npf" id="invf" style="margin-top:12px">
    <label class="wide">${t('invAmount')} <i>*</i><input id="iv-amt" type="number" step="any" min="0" inputmode="decimal" value="${quick.length ? quick[quick.length - 1][0] : ''}"></label>
    <div class="chips wide">${quick.map(([v, l]) => `<button type="button" class="btn2" data-invq="${v}">${esc(l)} · ${money(v)}</button>`).join('')}</div>
    <label>${t('invBillTo')}<input id="iv-to" maxlength="160" value="${esc(p.source_company || p.client_name || '')}"></label>
    <label>${t('invEmail')}<input id="iv-email" type="email" maxlength="160" value="${esc(p.source_company ? '' : (p.client_email || ''))}"></label>
    <label>${t('invIssued')}<input id="iv-date" type="date" value="${S.today()}"></label>
    <label>${t('invTerms')}<select id="iv-terms">${(() => { const md = invMs && (cur.milestones.find(z => z.id === invMs) || {}).due_on; return (md && md >= S.today() ? `<option value="ms" selected>${t('plInvDue').replace('{d}', fdate(md))}</option>` : '') + [[15, 'Net 15'], [30, 'Net 30'], [45, 'Net 45'], [0, t('invOnReceipt')]].map(([v, l]) => `<option value="${v}"${v === 30 && !(md && md >= S.today()) ? ' selected' : ''}>${l}</option>`).join(''); })()}</select></label>
    <label class="wide">${t('invNote')}<input id="iv-note" maxlength="300" placeholder="${t('invNotePh')}"></label>
    <div class="npbar wide"><button class="btn2" type="button" data-invcancel>${t('cancel')}</button><button class="primary" type="submit">${t('invCreate')}</button></div></form>` : ''}
  ${list.map(i => `<div class="co inv"><div class="top2"><b>${esc(i.number)} · ${esc(i.bill_to || '·')}</b><b class="amt">${money(i.amount)}</b></div>
    <small class="sub">${t('invIssued')} ${fdate(i.issued_on)} · ${t('invDue')} ${fdate(i.due_on)}${i.paid_on ? ` · ${t('invPaidOn')} ${fdate(i.paid_on)}` : ''}${i.note ? ' · ' + esc(i.note) : ''}</small>
    <div class="acts">${invPill(i)}<button class="btn2" data-invpdf="${i.id}">PDF</button>
    ${i.status === 'draft' || i.status === 'sent' ? `<button class="btn2" data-invsend="${i.id}">${i.status === 'sent' ? t('invResend') : t('invSend')}</button><button class="primary" data-invpaid="${i.id}">${t('invMarkPaid')}</button>` : ''}
    ${i.status === 'draft' ? `<button class="ico x" data-invdel="${i.id}" aria-label="${t('delete')}">✕</button>` : i.status !== 'void' && i.status !== 'paid' ? `<button class="btn2 danger" data-invvoid="${i.id}">${t('invVoid')}</button>` : ''}</div></div>`).join('') || (invForm ? '' : `<p class="sub">${t('invNone')}</p>`)}</div>`;
}
async function invoicePdf(i, save = true) {
  const jsPDF = window.jspdf && window.jspdf.jsPDF; if (!jsPDF) return; const K = S.pdfKit; await K.ready();
  const b = B.find(x => x.project.id === i.project_id), p = b.project, T2 = invTotals(b), es = S.L !== 'en';
  const L = es ? { inv: 'FACTURA', no: 'Número', iss: 'Fecha', due: 'Vence', to: 'Facturar a', from: 'De', proj: 'Proyecto', ref: 'Orden / referencia', desc: 'Concepto', amt: 'Monto', contract: 'Total del contrato', prev: 'Facturado antes', this: 'Esta factura', left: 'Queda por facturar', pay: 'Pagar a nombre de', thanks: 'Gracias por su preferencia.', total: 'TOTAL A PAGAR', terms: 'Términos' }
    : { inv: 'INVOICE', no: 'Number', iss: 'Date', due: 'Due', to: 'Bill to', from: 'From', proj: 'Project', ref: 'PO / reference', desc: 'Description', amt: 'Amount', contract: 'Contract total', prev: 'Previously invoiced', this: 'This invoice', left: 'Left to invoice', pay: 'Make payment to', thanks: 'Thank you for your business.', total: 'TOTAL DUE', terms: 'Terms' };
  const cl = v => String(v ?? '').normalize('NFC').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/²/g, '2');
  const d = K.doc(), PW = 612, MX = 48; let y;
  const m = v => money(v);
  K.header(d, { mx: MX, tagline: es ? 'CONSTRUCCIÓN Y REMODELACIÓN' : 'CONSTRUCTION & REMODELING', right: [cl(settings.legal_name || settings.company || 'C Plus LLC'), cl(settings.address), cl([settings.phone, settings.email].filter(Boolean).join(' · ')), settings.license_no ? cl('DOPL ' + settings.license_no) : ''] });
  d.heading(); d.setFontSize(30); d.setTextColor(...K.C.ink); d.text(L.inv, MX, 160);
  d.setFillColor(...K.C.soft); d.roundedRect(PW - MX - 170, 132, 170, 38, 4, 4, 'F'); d.setFont('helvetica', 'bold'); d.setFontSize(7.5); d.setTextColor(...K.C.cuT); d.text(L.no.toUpperCase(), PW - MX - 158, 147);
  d.heading(); d.setFontSize(15); d.setTextColor(...K.C.ink); d.text(cl(i.number), PW - MX - 158, 163);
  y = 204; d.setTextColor(23, 23, 26);
  const pair = (x, k, v) => { d.setFont('helvetica', 'bold'); d.setFontSize(8); d.setTextColor(...K.C.cuT); d.text(k.toUpperCase(), x, y); d.setFont('helvetica', 'normal'); d.setFontSize(11); d.setTextColor(23, 23, 26); d.text(d.splitTextToSize(cl(v || '-'), 240), x, y + 15); };
  pair(MX, L.to, [i.bill_to, i.bill_email].filter(Boolean).join('\n')); pair(330, L.iss, fdate(i.issued_on)); pair(450, L.due, fdate(i.due_on));
  y += 52; pair(MX, L.proj, [p.title, p.address].filter(Boolean).join('\n')); pair(330, L.ref, p.source_ref || '-');
  y += 62; d.setDrawColor(226, 222, 216); d.setFillColor(...K.C.dk); d.rect(MX, y, PW - 2 * MX, 24, 'F');
  d.setFont('helvetica', 'bold'); d.setFontSize(9); d.setTextColor(...K.C.cu); d.text(L.desc.toUpperCase(), MX + 10, y + 16); d.text(L.amt.toUpperCase(), PW - MX - 10, y + 16, { align: 'right' });
  y += 44; d.setFont('helvetica', 'normal'); d.setFontSize(11); d.setTextColor(23, 23, 26);
  const desc = d.splitTextToSize(cl(i.note || p.title), 360); d.text(desc, MX + 10, y); d.text(m(i.amount), PW - MX - 10, y, { align: 'right' });
  y += 16 * desc.length + 14; d.line(MX, y, PW - MX, y); y += 26;
  const prev = invOf(b).filter(x => x.status !== 'void' && x.id !== i.id && String(x.issued_on) <= String(i.issued_on)).reduce((a, x) => a + (+x.amount || 0), 0);
  const rows = [[L.contract, m(T2.c.tot)], [L.prev, m(prev)], [L.this, m(i.amount)], [L.left, m(Math.max(0, T2.c.tot - prev - +i.amount))]];
  d.setFontSize(10); rows.forEach(([k, v]) => { d.setTextColor(110, 106, 100); d.text(k, PW - MX - 220, y); d.setTextColor(23, 23, 26); d.text(v, PW - MX - 10, y, { align: 'right' }); y += 17; });
  y += 8; K.total(d, L.total, m(i.amount), PW - MX, y - 4, 250);
  y += 70; d.setTextColor(23, 23, 26); d.setFont('helvetica', 'normal'); d.setFontSize(10);
  const days = Math.round((Date.parse(i.due_on) - Date.parse(i.issued_on)) / 864e5);
  d.text(cl(`${L.terms}: ${days > 0 ? 'Net ' + days : (es ? 'Al recibir' : 'Due on receipt')}. ${L.pay} ${settings.legal_name || settings.company || 'C Plus LLC'}.`), MX, y); y += 16;
  d.setTextColor(110, 106, 100); d.text(L.thanks, MX, y);
  K.footer(d, cl(`${settings.legal_name || settings.company || 'C Plus LLC'}${settings.license_no ? ' · DOPL ' + settings.license_no : ''}`), { mx: MX, lang: es ? 'es' : 'en' });
  const file = `${i.number}-${(p.title || 'proyecto').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.pdf`;
  if (save) d.save(file);
  return { doc: d, file };
}
function agingCard() {
  const open = B.flatMap(b => invOf(b).filter(i => i.status === 'sent').map(i => ({ i, b })));
  const bk = [['cur', t('ag_cur')], ['30', '1-30'], ['60', '31-60'], ['90', '61-90'], ['90p', '90+']].map(([k, l]) => ({ k, l, v: 0, n: 0 }));
  open.forEach(({ i }) => { const dd = invDays(i), k = dd <= 0 ? 0 : dd <= 30 ? 1 : dd <= 60 ? 2 : dd <= 90 ? 3 : 4; bk[k].v += +i.amount || 0; bk[k].n++; });
  const tot = bk.reduce((a, x) => a + x.v, 0), max = Math.max(1, ...bk.map(x => x.v));
  const late = open.filter(x => invDays(x.i) > 0).sort((a, b) => invDays(b.i) - invDays(a.i));
  return `<div class="card"><h2>${t('agT')}</h2><p class="sub">${t('agS')}</p><p class="agtot">${money(tot)} <small>${open.length} ${t(open.length === 1 ? 'agInv1' : 'agInvN')}</small></p>
  <div class="aging">${bk.map(x => `<div class="agb ag-${x.k}"><span class="agv">${x.v ? kfmt(x.v) : '·'}</span><span class="agbar"><i style="height:${x.v ? Math.max(6, x.v / max * 100) : 0}%"></i></span><span class="agl">${x.l}</span></div>`).join('')}</div>
  ${late.slice(0, 4).map(({ i, b }) => `<button class="alrow" data-open="${b.project.id}" data-ctabgo="invoices"><span><b>${esc(i.number)} · ${esc(i.bill_to)}</b><small class="neg">${money(i.amount)} · ${t('inv_late').replace('{n}', invDays(i))}</small></span><span aria-hidden="true">→</span></button>`).join('')}
  ${open.length ? '' : `<p class="sub">${t('agNone')}</p>`}</div>`;
}

/* ---------- owner dashboard (admin) ---------- */
let dashRows = null, dper = 'ytd';
async function loadDash() {
  dashRows = null; render();
  const y = new Date().getFullYear();
  try { const [a, b] = await Promise.all([API.expensesYear(y), API.expensesYear(y - 1)]); dashRows = [...a, ...b]; }
  catch (x) { dashRows = []; fail(x); }
  render();
}
const ymd = d => d.toISOString().slice(0, 10);
function dRange(p) {
  const n = new Date(), y = n.getFullYear(), m = n.getMonth();
  if (p === 'month') return [ymd(new Date(Date.UTC(y, m, 1))), ymd(n)];
  if (p === 'q') return [ymd(new Date(Date.UTC(y, m - 2, 1))), ymd(n)];
  if (p === '12m') return [ymd(new Date(Date.UTC(y, m - 11, 1))), ymd(n)];
  return [`${y}-01-01`, ymd(n)];
}
const inR = (d, [a, b]) => d && String(d).slice(0, 10) >= a && String(d).slice(0, 10) <= b;
const kfmt = v => { const a = Math.abs(v); return (v < 0 ? '-$' : '$') + (a >= 1e6 ? (a / 1e6).toFixed(1) + 'M' : a >= 1e3 ? (a / 1e3).toFixed(a >= 1e4 ? 0 : 1) + 'k' : Math.round(a)); };
const mshort = m => new Date(2000, m, 1).toLocaleDateString(S.L === 'en' ? 'en-US' : 'es-MX', { month: 'short' }).replace('.', '').replace(/^./, c => c.toUpperCase());

function dashData() {
  const R = dRange(dper), pays = B.flatMap(b => b.payments.map(p => ({ ...p, pt: b.project.title })));
  const exps = dashRows || [];
  const rev = pays.filter(p => inR(p.paid_on, R)).reduce((a, p) => a + (+p.amount || 0), 0);
  const ePer = exps.filter(e => inR(e.spent_on, R)), spent = ePer.reduce((a, e) => a + (+e.amount || 0), 0);
  const AP = B.filter(b => rvOf(b.project) === 'approved');
  const active = AP.filter(b => stOf(b.project) !== 'done');
  const owed = AP.reduce((a, b) => a + Math.max(0, S.calc(b).bal), 0);
  const won = AP.filter(b => inR(b.project.reviewed_at || b.project.created_at, R));
  const review = B.filter(b => rvOf(b.project) === 'review');
  // last 12 months, cash in vs cash out
  const n = new Date(), months = [];
  for (let i = 11; i >= 0; i--) { const d = new Date(Date.UTC(n.getFullYear(), n.getMonth() - i, 1)); months.push({ k: ymd(d).slice(0, 7), m: d.getUTCMonth(), y: d.getUTCFullYear(), rev: 0, exp: 0 }); }
  const mk = Object.fromEntries(months.map(x => [x.k, x]));
  pays.forEach(p => { const x = mk[String(p.paid_on || '').slice(0, 7)]; if (x) x.rev += +p.amount || 0; });
  exps.forEach(e => { const x = mk[String(e.spent_on || '').slice(0, 7)]; if (x) x.exp += +e.amount || 0; });
  const byCat = TAXCATS.map(([k]) => ({ k, l: t('tc_' + k), v: ePer.filter(e => (e.tax_cat || 'materials') === k).reduce((a, e) => a + (+e.amount || 0), 0) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
  const projs = AP.map(b => { const c = S.calc(b), j = jc(b), est = b.budget.reduce((a, x) => a + (x.est_cost != null && x.est_cost !== '' ? +x.est_cost : +x.amount || 0), 0), cost = j.has ? j.fCost : Math.max(c.spent, est), profit = c.tot - cost;
    return { b, c, j, cost, profit, pct: c.tot ? profit / c.tot * 100 : 0, used: j.has ? j.usedPct : c.bud ? c.spent / c.bud * 100 : 0, done: stOf(b.project) === 'done' }; }).sort((a, b) => a.done - b.done || b.c.tot - a.c.tot);
  const group = keyOf => { const g = {}; projs.forEach(x => { const k = keyOf(x.b.project); const r = g[k] = g[k] || { k, n: 0, tot: 0, profit: 0, owed: 0, paid: 0 }; r.n++; r.tot += x.c.tot; r.profit += x.profit; r.owed += Math.max(0, x.c.bal); r.paid += x.c.paid; });
    return Object.values(g).map(r => ({ ...r, pct: r.tot ? r.profit / r.tot * 100 : 0 })).sort((a, b) => b.tot - a.tot); };
  const byType = group(p => p.service || 'other'), byCo = group(p => p.source_company || t('directClient'));
  const noRc = ePer.filter(e => !e.receipt).length;
  const overCats = AP.flatMap(b => { const c = S.calc(b); return b.budget.filter(x => +x.amount > 0 && c.byCat(x.id) > +x.amount).map(x => ({ b, x, over: c.byCat(x.id) - +x.amount })); });
  const late = active.flatMap(b => b.steps.filter(s => !s.done && s.due_date && s.due_date < S.today()).map(s => ({ b, s })));
  return { R, rev, spent, net: rev - spent, owed, active, won, review, months, byCat, projs, byType, byCo, noRc, overCats, late, nExp: ePer.length };
}

function cashChart(ms) {
  const sm = matchMedia('(max-width: 600px)').matches, W = sm ? 380 : 680, H = sm ? 250 : 250, L = sm ? 42 : 52, Rt = 4, T = 14, Bm = 30, iw = W - L - Rt, ih = H - T - Bm;
  const max = Math.max(1, ...ms.flatMap(x => [x.rev, x.exp])), step = Math.pow(10, Math.floor(Math.log10(max))), top = Math.ceil(max / step / (max / step > 5 ? 2 : 1)) * step * (max / step > 5 ? 2 : 1);
  const gw = iw / ms.length, bw = Math.max(4, (gw - (sm ? 6 : 10)) / 2 - 1), y = v => T + ih - v / top * ih;
  const bar = (x, v, cls) => { const h = Math.max(0, ih - (y(v) - T)), r = Math.min(4, h, bw / 2); if (h <= 0) return ''; const y0 = T + ih;
    return `<path class="${cls}" d="M${x},${y0} V${y0 - h + r} Q${x},${y0 - h} ${x + r},${y0 - h} H${x + bw - r} Q${x + bw},${y0 - h} ${x + bw},${y0 - h + r} V${y0} Z"/>`; };
  let g = '';
  for (let i = 0; i <= 4; i++) { const v = top * i / 4, yy = y(v); g += `<line class="gl" x1="${L}" x2="${W - Rt}" y1="${yy}" y2="${yy}"/><text class="ax" x="${L - 8}" y="${yy + 4}" text-anchor="end">${kfmt(v)}</text>`; }
  ms.forEach((m, i) => { const x0 = L + i * gw + (sm ? 3 : 5);
    g += bar(x0, m.rev, 'b1') + bar(x0 + bw + 2, m.exp, 'b2');
    g += `<text class="ax" x="${x0 + bw + 1}" y="${H - 9}" text-anchor="middle">${sm ? mshort(m.m).slice(0, 1) : mshort(m.m)}</text>`;
    g += `<rect class="hit" x="${L + i * gw}" y="${T}" width="${gw}" height="${ih + 8}" data-tip="${esc(`<b>${mshort(m.m)} ${m.y}</b><span><i class="sw b1"></i>${t('dCollected')}: ${money(m.rev)}</span><span><i class="sw b2"></i>${t('dSpent')}: ${money(m.exp)}</span><span>${t('dNet')}: <b>${money(m.rev - m.exp)}</b></span>`)}"/>`; });
  g += `<line class="base" x1="${L}" x2="${W - Rt}" y1="${T + ih}" y2="${T + ih}"/>`;
  return `<svg class="cash" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('dCashT')}">${g}</svg>`;
}
const hbars = (rows, fmt = money) => { const max = Math.max(1, ...rows.map(r => r[1]));
  return `<div class="hbars">${rows.map(([l, v, sub]) => `<div class="hb"><div class="hbl"><span>${esc(l)}</span><b>${fmt(v)}</b></div><div class="hbt"><i style="width:${Math.max(1.5, v / max * 100)}%"></i></div>${sub ? `<small>${sub}</small>` : ''}</div>`).join('')}</div>`; };

const mtable = (rows, lab, head) => rows.length ? `<table class="mtab"><thead><tr><th>${head}</th><th>${t('contract')}</th><th>${t('dMargin')}</th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(lab(r))}</b><small>${r.n} ${t(r.n === 1 ? 'dProj1' : 'dProjN')}${r.owed > 0 ? ' · ' + t('dOwedShort') + ' ' + money(r.owed) : ''}</small></td><td>${money(r.tot)}</td><td><b class="${r.pct < 10 ? 'neg' : r.pct < 20 ? 'warnt' : 'pos'}">${Math.round(r.pct)}%</b><small>${money(r.profit)}</small><span class="mbar"><i style="width:${Math.max(2, Math.min(100, r.pct / 40 * 100))}%" class="${r.pct < 10 ? 'neg' : r.pct < 20 ? 'warnt' : 'pos'}"></i></span></td></tr>`).join('')}</tbody></table>` : `<p class="sub">${t('none')}</p>`;
function dashView() {
  if (!esignSt) setTimeout(loadEsign, 0);
  if (!dashRows) return `<div class="card"><p>${t('loading')}</p></div>`;
  const d = dashData();
  const per = [['month', t('dpMonth')], ['q', t('dpQ')], ['ytd', t('dpYtd')], ['12m', t('dp12')]];
  const tile = (l, v, cls = '', e = '') => `<div class="kpi dk ${cls}"><small>${l}</small><b>${typeof v === 'number' ? money(v) : v}</b>${e ? `<em>${e}</em>` : ''}</div>`;
  const att = [];
  { const lc = leadCounts(); if (lc.fresh || lc.due) att.push(`<button class="alrow" data-hv="leads"><span><b>${[lc.fresh ? t(lc.fresh === 1 ? 'lNew1' : 'lNewN').replace('{n}', lc.fresh) : '', lc.due ? t(lc.due === 1 ? 'lDue1' : 'lDueN').replace('{n}', lc.due) : ''].filter(Boolean).join(' · ')}</b><small>${t('lSee')}</small></span><span aria-hidden="true">→</span></button>`); }
  if (d.review.length) att.push(`<button class="alrow" data-hv="review"><span><b>${d.review.length} ${t(d.review.length === 1 ? 'dRev1' : 'dRevN')}</b><small>${money(d.review.reduce((a, b) => a + (+b.project.contract_amount || 0), 0))} ${t('dInContracts')}</small></span><span aria-hidden="true">→</span></button>`);
  d.overCats.slice(0, 4).forEach(o => att.push(`<button class="alrow" data-open="${o.b.project.id}"><span><b>${esc(o.b.project.title)} · ${esc(o.x.category)}</b><small class="neg">${t('overBy')} ${money(o.over)}</small></span><span aria-hidden="true">→</span></button>`));
  if (d.late.length) att.push(`<div class="alrow"><span><b>${d.late.length} ${t('dLate')}</b><small>${d.late.slice(0, 3).map(x => esc(x.s.title) + ' · ' + esc(x.b.project.title)).join(' / ')}</small></span></div>`);
  { const li = B.flatMap(b => invOf(b).filter(i => invState(i) === 'late')); if (li.length) att.push(`<div class="alrow"><span><b>${li.length} ${t(li.length === 1 ? 'dLateInv1' : 'dLateInvN')}</b><small class="neg">${money(li.reduce((a, i) => a + (+i.amount || 0), 0))}</small></span></div>`); }
  d.projs.filter(x => !x.done && x.j.st === 'over').slice(0, 4).forEach(x => att.push(`<button class="alrow" data-open="${x.b.project.id}" data-ctabgo="cost"><span><b>${esc(x.b.project.title)} · ${t('jc_over').toLowerCase()}</b><small class="neg">${t('jcProfitF')} ${money(x.j.fProfit)} · ${t('jcProfitE').toLowerCase()} ${money(x.j.estProfit)}</small></span><span aria-hidden="true">→</span></button>`));
  if (d.noRc) att.push(`<button class="alrow" data-hv="taxes"><span><b>${d.noRc} ${t('dNoRc')}</b><small>${t('dNoRcS')}</small></span><span aria-hidden="true">→</span></button>`);
  const tbl = `<details class="dtable"><summary>${t('dTable')}</summary><table><thead><tr><th>${t('month')}</th><th>${t('dCollected')}</th><th>${t('dSpent')}</th><th>${t('dNet')}</th></tr></thead><tbody>${d.months.map(m => `<tr><td>${mshort(m.m)} ${m.y}</td><td>${money(m.rev)}</td><td>${money(m.exp)}</td><td class="${m.rev - m.exp < 0 ? 'neg' : ''}">${money(m.rev - m.exp)}</td></tr>`).join('')}</tbody></table></details>`;
  const attn = approvalsCard() + (att.length ? `<div class="card alerts"><h2>${t('dAttention')}</h2>${att.join('')}</div>` : '');
  return `<div class="ckhead">${greet()}</div>
  ${quickCard()}
  <div class="perrow"><span>${t('uiNums')}</span><div class="filters dper" role="group" aria-label="${t('dPeriod')}">${per.map(([k, l]) => `<button data-dper="${k}" class="${dper === k ? 'on' : ''}" aria-pressed="${dper === k}">${l}</button>`).join('')}</div></div>
  ${kpiCards(d)}
  <div class="cgrid"><div class="ccol cmain">
  <div class="card ckc cf"><h2>${t('cfT')}</h2><p class="sub">${t('cfS')}</p>${cashFlow()}</div>
  ${attn ? `<div class="ckatt" id="apx">${attn}</div>` : ''}
  ${activityCard()}
  </div><div class="ccol cside">
  ${profitCard(d)}
  ${typeCard(d)}
  ${teamToday()}
  </div></div><details class="repall"${fo('repall')}><summary><span><b>${t('uiReports')}</b><small>${t('uiRepAll')}</small></span></summary><div class="reps">
  ${rep('wk', weekCard())}
  ${rep('es', esignCard())}
  ${rep('jc', (() => { const A = d.projs.filter(x => !x.done), W = A.filter(x => x.j.has), E = W.reduce((a, x) => a + x.j.estProfit, 0), F = W.reduce((a, x) => a + x.j.fProfit, 0), n = st => W.filter(x => x.j.st === st).length, no = A.length - W.length;
    return A.length ? `<div class="card jcsum"><div class="top2"><h2>${t('dJcT')}</h2><button class="lnk" data-hv="crew">${t('hv_crew')} →</button></div><p class="sub">${t('dJcS')}</p>
    ${W.length ? `<div class="kpis dkpis">${tile(t('dJcE'), E)}${tile(t('dJcF'), F, F < E - 0.5 ? 'neg' : 'pos', (F - E >= 0 ? '+' : '') + money(F - E))}${tile(t('jc_over'), String(n('over')), n('over') ? 'neg' : '', t('dProjN'))}${tile(t('jc_watch'), String(n('watch')), '', t('dProjN'))}</div>` : ''}
    ${no ? `<p class="hint">${t('dJcNoEst').replace('{n}', no)}</p>` : ''}</div>` : ''; })())}
  ${rep('cash', `<div class="card"><div class="top2"><h2>${t('dCashT')}</h2><span class="legend"><span><i class="sw b1"></i>${t('dCollected')}</span><span><i class="sw b2"></i>${t('dSpent')}</span></span></div><p class="sub">${t('dCashS')}</p>
  <div class="chartwrap">${cashChart(d.months)}<div class="ctip" hidden></div></div>${tbl}</div>`)}
  ${rep('cat', `<div class="card"><h2>${t('dByCat')}</h2><p class="sub">${t('dByCatS')}</p>${d.byCat.length ? hbars(d.byCat.slice(0, 7).map(x => [x.l, x.v])) : `<p class="sub">${t('none')}</p>`}</div>`)}
  ${rep('aging', agingCard())}
  ${rep('type', `<div class="card"><h2>${t('dByType')}</h2><p class="sub">${t('dByTypeS')}</p>${mtable(d.byType, r => t('svc_' + r.k), t('service'))}</div>`)}
  ${rep('co', `<div class="card"><h2>${t('dByCo')}</h2><p class="sub">${t('dByCoS2')}</p>${mtable(d.byCo, r => r.k, t('dBuilder'))}</div>`)}
  ${rep('price', priceCard())}
  ${rep('proj', `<div class="card"><h2>${t('dProjT')}</h2><p class="sub">${t('dProjS')}</p>
  ${d.projs.map(x => `<button class="dproj" data-open="${x.b.project.id}"><div class="dp1"><b>${esc(x.b.project.title)}</b><span class="pill ${x.done ? '' : 'st-' + stOf(x.b.project)}">${t('st_' + stOf(x.b.project))}</span>${x.j.has ? jpill(x.j) : ''}</div>
    <div class="dp2"><span>${t('contract')} <b>${money(x.c.tot)}</b></span><span>${t('dSpent')} <b>${money(x.c.spent)}</b></span><span>${t('dProfitEst')} <b class="${x.profit < 0 ? 'neg' : 'pos'}">${money(x.profit)} · ${Math.round(x.pct)}%</b></span></div>
    <div class="meter ${x.used > 100 ? 'over' : x.used >= 90 ? 'warn' : ''}"><i style="width:${Math.min(100, x.used)}%"></i></div><small class="sub">${Math.round(x.used)}% ${t(x.j.has ? 'dOfEst' : 'dOfBudget')}${x.j.has && x.j.estH ? ` · ${hfmt(x.j.hrs)} / ${hfmt(x.j.estH)}` : ''}${x.c.bal > 0 ? ` · ${t('dOwedShort')} ${money(x.c.bal)}` : ''}</small></button>`).join('') || `<p class="sub">${t('none')}</p>`}</div>`)}</div></details>`;
}

function hnav() {
  const nr = B.filter(b => rvOf(b.project) === 'review').length;
  return `<div class="hnav" role="tablist">${[...(isAdmin() ? [['dash', t('hv_dash')]] : []), ['projects', t('hv_projects')], ['leads', t('hv_leads'), leadCounts().fresh + leadCounts().due], ['crew', t('hv_crew'), B.filter(b => rvOf(b.project) === 'approved' && stOf(b.project) !== 'done' && jc(b).st === 'over').length], ['inbox', t('hv_inbox'), allUnread()], ['review', t('hv_review'), nr], ['feed', t('hv_feed')], ['taxes', t('hv_taxes')], ...(isAdmin() ? [['history', t('hv_history')]] : [])].map(([k, l, n]) => `<button role="tab" data-hv="${k}" aria-selected="${hview === k}" class="${hview === k ? 'on' : ''}">${hvIco(k)}<span class="hvl">${l}</span>${n ? ` <span class="badge">${n}</span>` : ''}</button>`).join('')}${sideFoot()}</div>`;
}
function homeTools() {
  return `<div class="htools"><label class="search"><span class="sr">${t('search')}</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="hq" type="search" value="${esc(q)}" placeholder="${t('search')}" autocomplete="off"></label>
  <button class="btn2" data-recv>${t('recvProject')}</button><button class="btn2 cam" data-scan="">${camIco}${t('scanReceipt')}</button></div>`;
}
const camIco = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const matchQ = b => { if (!q) return true; const p = b.project, s = [p.title, p.client_name, p.address, p.source_company, p.source_ref].join(' ').toLowerCase(); return q.toLowerCase().split(/\s+/).every(w => s.includes(w)); };

function recvForm() {
  return `<form class="card npf" id="recvf" novalidate><h2>${t('recvT')}</h2><p class="sub">${t('recvS')}</p>
  <fieldset><legend><b>1</b>${t('srcCompany')}</legend><div class="grid2">
    <label>${t('srcCompany')} <i>*</i><input id="rv-company" maxlength="120" autocomplete="organization"></label>
    <label>${t('srcRef')}<input id="rv-ref" maxlength="80"></label>
    <label>${t('receivedOn')}<input id="rv-date" type="date" value="${S.today()}"></label>
    <label>${t('service')}<select id="rv-service">${svc}</select></label></div></fieldset>
  <fieldset><legend><b>2</b>${t('npStep2')}</legend>
    <label>${t('ptitle')}<input id="rv-title" maxlength="200" placeholder="${t('ptitleEx')}"></label>
    <div class="grid2"><label>${t('ownerName')}<input id="rv-owner" maxlength="200"></label><label>${t('projAddress')}<input id="rv-address" maxlength="300"></label></div>
    <label>${t('details')}<textarea id="rv-details" rows="3" maxlength="4000"></textarea></label></fieldset>
  <fieldset><legend><b>3</b>${t('budget')}</legend>
    <label>${t('contractAmt')} <i>*</i><input id="rv-amount" type="number" step="any" min="0" inputmode="decimal"></label>
    <label>${t('budgetLines')}<textarea id="rv-lines" rows="5" placeholder="Materiales 12,500&#10;Mano de obra 6,000&#10;Subcontratistas 2,400"></textarea><small class="hint" id="rv-parsed" style="display:block;margin:4px 0 0">${t('budgetLinesHint')}</small></label>
    <label>${t('budgetFile')}<input id="rv-file" type="file" accept="application/pdf,image/*"></label></fieldset>
  <div class="npbar"><button class="btn2" type="button" data-cancelrecv>${t('cancel')}</button><button class="primary" type="submit">${t('sendReview')}</button></div></form>`;
}

function reviewList() {
  const list = B.filter(b => rvOf(b.project) === 'review' && matchQ(b));
  const rej = B.filter(b => rvOf(b.project) === 'rejected' && matchQ(b));
  const row = b => { const p = b.project, bud = b.budget.reduce((a, x) => a + (+x.amount || 0), 0);
    return `<button class="pcard" data-openrv="${p.id}"><span class="who2">${esc(p.source_company || p.client_name || '·')}${p.source_ref ? ' · #' + esc(p.source_ref) : ''}</span><h3>${esc(p.title || t('project'))}</h3>
    <span class="pill rv-${rvOf(p)}">${t('rv_' + rvOf(p))}</span>${(() => { const a = rvAnalysis(b, p), n = a.flags.filter(x => x.lvl !== 'info').length; return ` <span class="pill lvl-${a.lvl}">${Math.round(a.pct)}% ${t('rvaMargin')}</span>${n ? ` <span class="pill">${n} ${t(n === 1 ? 'rvaFlag1' : 'rvaFlags')}</span>` : ''}`; })()}<dl><dt>${t('contractAmt')}</dt><dd><b>${money(p.contract_amount)}</b></dd><dt>${t('catsTotal')}</dt><dd>${money(bud)}</dd>${p.received_on ? `<dt>${t('receivedOn')}</dt><dd>${fdate(p.received_on)}</dd>` : ''}${p.address ? `<dt>${t('projAddress')}</dt><dd>${esc(p.address)}</dd>` : ''}</dl></button>`; };
  return `<div class="secthead"><h1>${t('pendingReview')}</h1><button class="primary" data-recv>${t('recvProject')}</button></div>${recv ? recvForm() : ''}
  <div class="plist">${list.map(row).join('') || `<div class="card"><p class="sub">${t('noReview')}</p></div>`}</div>
  ${rej.length ? `<h2 style="margin-top:22px">${t('rv_rejected')}</h2><div class="plist">${rej.map(row).join('')}</div>` : ''}`;
}

function budgetAlerts() {
  const al = [];
  B.filter(b => rvOf(b.project) === 'approved' && stOf(b.project) !== 'done').forEach(b => {
    const c = S.calc(b);
    if (c.bud > 0 && c.spent / c.bud >= .8) al.push({ b, name: b.project.title, used: c.spent, of: c.bud });
    b.budget.forEach(x => { const s = c.byCat(x.id); if (x.amount > 0 && s / x.amount >= .9) al.push({ b, name: `${b.project.title} · ${x.category}`, used: s, of: +x.amount }); });
  });
  if (!al.length) return '';
  return `<div class="card alerts"><h2>${t('budgetAlerts')}</h2>${al.slice(0, 8).map(a => { const pc = Math.round(a.used / a.of * 100), over = a.used > a.of;
    return `<button class="alrow" data-open="${a.b.project.id}"><span><b>${esc(a.name)}</b><small>${money(a.used)} ${t('usedOf')} ${money(a.of)}${over ? ` · <em>${t('overBy')} ${money(a.used - a.of)}</em>` : ` · ${t('nearLimit')}`}</small></span><span class="meter ${over ? 'over' : 'warn'}"><i style="width:${Math.min(100, pc)}%"></i></span><b class="pc ${over ? 'neg' : ''}">${pc}%</b></button>`; }).join('')}</div>`;
}

/* ---------- actividad ---------- */
function events(bs, max = 60) {
  const ev = [];
  bs.forEach(b => {
    const p = b.project, pid = p.id;
    const groups = {}; b.photos.forEach(x => { const k = (x.by_name || '') + '|' + toLocal(x.created_at); (groups[k] = groups[k] || []).push(x); });
    Object.values(groups).forEach(g => ev.push({ at: g[0].created_at, pid, who: g[0].by_name, txt: g.length === 1 ? t('ev_photo1') : t('ev_photos').replace('{n}', g.length), pics: g.slice(0, 4).map(x => x.path) }));
    b.updates.forEach(u => ev.push({ at: u.created_at, pid, txt: t('ev_update'), body: u.body, pics: (u.photos || []).slice(0, 4) }));
    b.daily_logs.forEach(l => ev.push({ at: l.created_at, pid, who: l.by_name, txt: t('ev_log'), body: l.work_done }));
    b.checklist_items.filter(i => i.done && i.done_at).forEach(i => ev.push({ at: i.done_at, pid, who: i.done_by, txt: t('ev_check') + ': ' + i.body, pics: i.photo ? [i.photo] : [] }));
    b.tasks.filter(x => x.done && x.done_at).forEach(x => ev.push({ at: x.done_at, pid, who: nameOf(x.assigned_to), txt: t('ev_task') + ': ' + x.title }));
    if (staff()) {
      b.expenses.forEach(e => ev.push({ at: e.created_at || e.spent_on, pid, txt: `${t('ev_expense')}: ${e.description || e.vendor} · ${money(e.amount)}` }));
      b.payments.forEach(x => ev.push({ at: x.paid_on, pid, txt: `${t('ev_payment')} · ${money(x.amount)}` }));
      if (p.source_company && p.created_at) ev.push({ at: p.created_at, pid, txt: `${t('ev_received')} ${p.source_company}` });
      if (p.reviewed_at && rvOf(p) === 'approved') ev.push({ at: p.reviewed_at, pid, txt: `${t('ev_approved')} ${p.reviewed_by || ''}` });
    }
    b.comments.filter(c => c.author === 'client').forEach(c => ev.push({ at: c.created_at, pid, who: c.name, txt: t('ev_comment'), body: c.body }));
  });
  return ev.filter(e => e.at).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, max);
}
function feedHtml(evs, showProj = true) {
  if (!evs.length) return `<p class="sub">${t('noFeed')}</p>`;
  return `<ol class="feed">${evs.map(e => { const pr = B.find(b => b.project.id === e.pid)?.project;
    return `<li><time>${fdate(e.at)}</time><div><p>${e.who ? `<b>${esc(e.who)}</b> ` : ''}${esc(e.txt)}</p>${showProj && pr ? `<button class="plink" data-open="${pr.id}">${esc(pr.title || t('project'))}</button>` : ''}${e.body ? `<p class="fbody">${esc(String(e.body).slice(0, 220))}</p>` : ''}${e.pics && e.pics.length ? `<div class="fpics">${e.pics.map(x => `<button class="ph" data-photo="${esc(API.photoUrl(x))}" aria-label="${t('photo')}"><img src="${esc(API.photoUrl(x))}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}</div></li>`; }).join('')}</ol>`;
}

/* ---------- revisión del proyecto recibido ---------- */

/* ---------- budget review: checks we can stand behind (no invented market prices) ---------- */
const norm = x => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const SCOPE = {
  demo: ['demol', 'retiro', 'tear out', 'teardown'], disposal: ['dumpster', 'basura', 'escombro', 'disposal', 'haul', 'waste', 'desecho'],
  permits: ['permiso', 'permit', 'inspecc', 'inspection'], plumbing: ['plomer', 'plumb'], electrical: ['electric'],
  framing: ['framing', 'estructura', 'frame'], drywall: ['drywall', 'tablaroca', 'sheetrock'], paint: ['pintura', 'paint'],
  flooring: ['piso', 'floor', 'lvp', 'alfombra', 'carpet'], tile: ['azulejo', 'tile', 'loseta'], insulation: ['aislante', 'insulat'],
  hvac: ['hvac', 'calefac', 'ducto', 'duct', 'furnace'], concrete: ['concreto', 'concrete', 'footing', 'zapata', 'cimiento'],
  cabinets: ['gabinete', 'cabinet'], counters: ['cubierta', 'countertop', 'cuarzo', 'granito', 'quartz', 'granite'],
  contingency: ['contingen', 'imprevist'], cleanup: ['limpieza', 'clean']
};
const EXPECT = {
  basement: ['framing', 'electrical', 'plumbing', 'insulation', 'drywall', 'paint', 'flooring', 'hvac', 'permits', 'disposal', 'contingency'],
  remodel: ['demo', 'disposal', 'plumbing', 'electrical', 'tile', 'paint', 'permits', 'contingency'],
  kitchen: ['demo', 'disposal', 'cabinets', 'counters', 'plumbing', 'electrical', 'paint', 'permits', 'contingency'],
  deck: ['concrete', 'permits', 'contingency'], pergola: ['concrete', 'permits', 'contingency'],
  tile: ['demo', 'tile', 'disposal'], flooring: ['demo', 'flooring', 'disposal'], repair: ['contingency'], other: ['permits', 'contingency']
};
const groupOf = cat => { const c = norm(cat); return Object.keys(SCOPE).find(k => SCOPE[k].some(w => c.includes(w))) || null; };
function rvAnalysis(bdl, p) {
  const lines = bdl.budget, contract = +p.contract_amount || 0;
  const recv = lines.reduce((a, x) => a + (+x.amount || 0), 0);
  const withEst = lines.filter(x => x.est_cost !== null && x.est_cost !== undefined && x.est_cost !== '');
  const est = withEst.reduce((a, x) => a + (+x.est_cost || 0), 0) + lines.filter(x => !withEst.includes(x)).reduce((a, x) => a + (+x.amount || 0), 0);
  const profit = contract - est, pct = contract ? profit / contract * 100 : 0;
  const flags = [], qs = [];
  const f = (lvl, txt) => flags.push({ lvl, txt });
  if (!lines.length) f('red', t('rvaNoLines'));
  if (lines.length && Math.abs(contract - recv) > .5) { f('amber', t('rvaSum').replace('{a}', money(recv)).replace('{b}', money(contract)).replace('{c}', money(contract - recv))); qs.push(t('rvqSum').replace('{c}', money(Math.abs(contract - recv)))); }
  withEst.forEach(x => { const m = +x.amount - +x.est_cost;
    if (m < 0) f('red', t('rvaLoss').replace('{l}', x.category || '·').replace('{m}', money(-m)));
    else if (+x.amount > 0 && m / +x.amount < .1) f('amber', t('rvaThin').replace('{l}', x.category || '·').replace('{p}', Math.round(m / +x.amount * 100))); });
  const noEst = lines.length - withEst.length;
  if (noEst) f('info', t('rvaNoEst').replace('{n}', noEst));
  lines.filter(x => !(+x.amount > 0)).forEach(x => f('amber', t('rvaZero').replace('{l}', x.category || '·')));
  const seen = {}; lines.forEach(x => { const k = norm(x.category).trim(); if (k && seen[k]) f('amber', t('rvaDup').replace('{l}', x.category)); seen[k] = 1; });
  const have = new Set(lines.map(x => groupOf(x.category)).filter(Boolean));
  const miss = (EXPECT[p.service] || EXPECT.other).filter(g => !have.has(g));
  if (miss.length) { f('info', t('rvaMissing').replace('{l}', miss.map(g => t('sc_' + g)).join(', '))); miss.forEach(g => qs.push(t('rvqMissing').replace('{l}', t('sc_' + g).toLowerCase()))); }
  // C Plus history: finished projects, real spending vs what the builder paid per line
  const hist = {};
  B.filter(o => o.project.id !== p.id && rvOf(o.project) === 'approved' && stOf(o.project) === 'done').forEach(o => { const c = S.calc(o);
    o.budget.forEach(x => { const g = groupOf(x.category); if (!g || !(+x.amount > 0)) return; (hist[g] = hist[g] || []).push(c.byCat(x.id) / +x.amount); }); });
  const histNotes = [];
  lines.forEach(x => { const g = groupOf(x.category), h = g && hist[g]; if (!h || h.length < 2) return;
    const avg = h.reduce((a, y) => a + y, 0) / h.length;
    if (avg > 1.05) { f('amber', t('rvaHist').replace('{l}', x.category).replace('{n}', h.length).replace('{p}', Math.round((avg - 1) * 100))); }
    histNotes.push(x.category); });
  const lvl = profit < 0 || pct < 10 ? 'red' : pct < 20 ? 'amber' : 'green';
  return { contract, recv, est, profit, pct, lvl, flags, qs, noEst, histN: Object.values(hist).reduce((a, h) => Math.max(a, h.length), 0) };
}
function rvAnalysisCard(a) {
  const ico = { red: '●', amber: '●', info: '○' };
  const order = { red: 0, amber: 1, info: 2 };
  const qtxt = a.qs.length ? t('rvqIntro') + '\n' + a.qs.map((q, i) => `${i + 1}. ${q}`).join('\n') : '';
  return `<div class="card rva"><h2>${t('rvaT')}</h2><p class="sub">${t('rvaS')}</p>
  <div class="rvamt lvl-${a.lvl}"><div><small>${t('contractAmt')}</small><b>${money(a.contract)}</b></div><div><small>${t('rvaEst')}</small><b>${money(a.est)}</b></div><div><small>${t('rvaProfit')}</small><b>${money(a.profit)}</b><em>${Math.round(a.pct)}% ${t('rvaMargin')}</em></div></div>
  ${a.flags.length ? `<ul class="rvflags">${a.flags.sort((x, y) => order[x.lvl] - order[y.lvl]).map(x => `<li class="f-${x.lvl}"><span aria-hidden="true">${ico[x.lvl]}</span>${esc(x.txt)}</li>`).join('')}</ul>` : `<p class="okline">✓ ${t('rvaClean')}</p>`}
  <p class="hint">${a.histN >= 2 ? t('rvaHistOn') : t('rvaHistOff')}</p>
  ${qtxt ? `<details class="rvq"><summary>${t('rvqT')} (${a.qs.length})</summary><pre>${esc(qtxt)}</pre><button class="btn2" data-copylink="${esc(qtxt)}">${t('copy')}</button></details>` : ''}</div>`;
}

function cReview() {
  const p = cur.project, st = rvOf(p), c = S.calc(cur), bud = cur.budget.reduce((a, x) => a + (+x.amount || 0), 0), diff = (+p.contract_amount || 0) - bud;
  return `<div class="card rvcard rv-${st}"><div class="top2"><h2>${t('review')}</h2><span class="pill rv-${st}">${t('rv_' + st)}</span></div>
  <p class="sub">${st === 'review' ? t('reviewIntro') : `${t(st === 'approved' ? 'approvedBy' : 'rejectedBy')} ${esc(p.reviewed_by || '')} · ${fdate(p.reviewed_at)}`}</p>
  <div class="grid2" style="margin-top:12px"><label>${t('srcCompany')}${fld('projects', p, 'source_company')}</label><label>${t('srcRef')}${fld('projects', p, 'source_ref')}</label>
  <label>${t('receivedOn')}${fld('projects', p, 'received_on', 'date')}</label><label>${t('contractAmt')}${fld('projects', p, 'contract_amount', 'number')}</label>
  <label>${t('service')}${sel('projects', { ...p, service: p.service || 'other' }, 'service', S.SERVICES.map(s => [s, t('svc_' + s)]))}</label></div>
  <div class="linkbox" style="margin-top:10px">${p.budget_file ? `<button class="btn2" data-rcv="${esc(p.budget_file)}">${t('viewFile')}</button>` : ''}<button class="btn2" data-upbud>${t('upFile')}</button></div></div>
  <div class="card"><h2>${t('budgetLines')}</h2><p class="sub">${t('catsTotal')}: <b>${money(bud)}</b> · ${t('contractAmt')}: <b>${money(p.contract_amount)}</b>${Math.abs(diff) > .5 ? ` · <span style="color:#b23a26;font-weight:600">${t('unassignedAmt')}: ${money(diff)}</span>` : ''}</p>
  <div class="rvhead" aria-hidden="true"><span>${t('rvaLine')}</span><span>${t('rvaRecv')}</span><span>${t('rvaOur')}</span><span>${t('rvaLeft')}</span><span></span></div>
  ${sorted('budget').map(b => { const has = b.est_cost !== null && b.est_cost !== undefined && b.est_cost !== '', m = has ? +b.amount - +b.est_cost : null;
    return `<div class="row r-rv">${fld('budget', b, 'category', 'text', 'ct')}<label class="cell"><small>${t('rvaRecv')}</small>${fld('budget', b, 'amount', 'number', 'am')}</label><label class="cell"><small>${t('rvaOur')}</small><input class="ec" type="number" step="any" inputmode="decimal" min="0" data-t="budget" data-id="${b.id}" data-f="est_cost" value="${esc(b.est_cost ?? '')}" placeholder="${t('rvaOurPh')}" aria-label="${t('rvaOur')}"></label><span class="mg ${m === null ? '' : m < 0 ? 'neg' : (+b.amount && m / +b.amount < .1) ? 'warn' : 'pos'}"><small>${t('rvaLeft')}</small>${m === null ? '·' : money(m)}</span>${del('budget', b.id)}</div>`; }).join('')}<button class="add" data-add="budget">${t('addCat')}</button></div>
  ${rvAnalysisCard(rvAnalysis(cur, p))}
  <div class="card"><h2>${t('reviewNote')}</h2><ul class="rvchecks">${['rvCheck1', 'rvCheck2', 'rvCheck3', 'rvCheck4'].map(k => `<li>${t(k)}</li>`).join('')}</ul>
  ${tx('projects', p, 'review_note', 3)}
  <div class="acts" style="margin-top:12px">${st !== 'approved' ? `<button class="primary" data-rvset="approved">${t('approve')}</button>` : ''}${st !== 'rejected' ? `<button class="btn2 danger" data-rvset="rejected">${t('reject')}</button>` : ''}${st !== 'review' ? `<button class="btn2" data-rvset="review">${t('reopen')}</button>` : ''}</div></div>`;
}

function budgetHealth(c) {
  if (!c.bud) return '';
  const pc = Math.round(c.spent / c.bud * 100), over = c.spent > c.bud;
  return `<div class="card bh"><div class="top2"><b>${t('budgetHealth')}</b><span>${money(c.spent)} ${t('of')} ${money(c.bud)} · ${t('remaining2')}: <b class="${over ? 'neg' : ''}">${money(c.bud - c.spent)}</b></span></div>
  <div class="meter big ${over ? 'over' : pc >= 80 ? 'warn' : ''}"><i style="width:${Math.min(100, pc)}%"></i></div></div>`;
}

/* ---------- fotos ---------- */
function allPhotos(b) {
  const own = b.photos.map(x => ({ ...x, src: 'photos' }));
  const extra = [];
  b.updates.forEach(u => (u.photos || []).forEach(path => extra.push({ id: 'u:' + u.id + path, path, caption: u.body, kind: 'progress', taken_at: u.created_at, src: 'updates' })));
  b.daily_logs.forEach(l => (l.photos || []).forEach(path => extra.push({ id: 'l:' + l.id + path, path, caption: l.work_done, kind: 'progress', taken_at: l.created_at, by_name: l.by_name, src: 'logs' })));
  b.checklist_items.filter(i => i.photo).forEach(i => extra.push({ id: 'c:' + i.id, path: i.photo, caption: i.body, kind: 'progress', taken_at: i.done_at, by_name: i.done_by, src: 'checks' }));
  return own.concat(extra).sort((a, b) => String(b.taken_at).localeCompare(String(a.taken_at)));
}
function cPhotos() {
  const all = allPhotos(cur), tags = [...new Set(cur.photos.flatMap(x => x.tags || []))].sort();
  const shown = all.filter(x => (pkind === 'all' || x.kind === pkind) && (!ptag || (x.tags || []).includes(ptag)));
  const days = {}; shown.forEach(x => { const d = toLocal(x.taken_at || x.created_at); (days[d] = days[d] || []).push(x); });
  return `<div class="card"><div class="secthead" style="margin:0"><h2 style="margin-inline-end:auto">${t('photosTab')}</h2><button class="btn2" data-report>${t('photoReport')}</button></div>
  <form id="phf" class="phup"><div class="camrow"><label class="primary bigcam">${camIco}<span>${t('takePhotos')}</span><input id="phfile" type="file" accept="image/*" multiple></label><label class="btn2 bigcam vidbtn">${vidIco}<span>${t('takeVideo')}</span><input id="vdfile" type="file" accept="video/*"></label></div>
  <div class="grid2" style="margin-top:12px"><label>${t('kind')}<select id="ph-kind" ${inp}>${PKINDS.map(k => `<option value="${k}"${k === 'progress' ? ' selected' : ''}>${t('pk_' + k)}</option>`).join('')}</select></label>
  <label>${t('tagsL')}<input id="ph-tags" list="taglist" placeholder="${t('tagsPh')}" ${inp}><datalist id="taglist">${tags.map(x => `<option value="${esc(x)}">`).join('')}</datalist></label></div>
  <label>${t('captionL')}<input id="ph-cap" maxlength="1000" ${inp}></label>
  <div class="checks"><label><input type="checkbox" id="ph-share" checked> ${t('shareClient')}</label><label><input type="checkbox" id="ph-geo"> ${t('saveLoc')}</label></div>
  <p id="phmsg" class="sub" aria-live="polite"></p></form></div>
  <div class="card"><div class="filters">${['all', ...PKINDS].map(k => `<button data-pk="${k}" class="${pkind === k ? 'on' : ''}" aria-pressed="${pkind === k}">${k === 'all' ? t('allKinds') : t('pk_' + k)} <span class="cnt">${k === 'all' ? all.length : all.filter(x => x.kind === k).length}</span></button>`).join('')}</div>
  ${tags.length ? `<div class="filters">${tags.map(x => `<button data-ptag="${esc(x)}" class="${ptag === x ? 'on' : ''}">#${esc(x)}</button>`).join('')}</div>` : ''}
  ${Object.keys(days).length ? Object.entries(days).map(([d, xs]) => `<h3 class="dayh">${fdate(d)} <small>${xs.length}</small></h3><div class="pgrid">${xs.map(x => x.media === 'video' ? vcell(x) : `<button class="pcell" data-pv="${esc(x.id)}">${pend(x)}<img src="${esc(API.photoUrl(x.path))}" alt="${esc(x.caption || '')}" loading="lazy"><span class="pk pk-${x.kind}">${t('pk_' + x.kind)}</span>${x.src === 'photos' && !x.shared ? '<span class="lock2" title="privada">🔒</span>' : ''}${x.caption ? `<small>${esc(x.caption)}</small>` : ''}</button>`).join('')}</div>`).join('') : `<p class="sub">${t('noPhotos')}</p>`}</div>`;
}

async function geo() {
  if (!navigator.geolocation) return {};
  return new Promise(ok => navigator.geolocation.getCurrentPosition(p => ok({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }), () => ok({}), { timeout: 8000, maximumAge: 60000 }));
}
async function uploadPhotos(files, meta = {}) {
  const at = meta.geo ? await geo() : {};
  const rows = [];
  for (let i = 0; i < files.length; i++) {
    const m = $('#phmsg'); if (m) m.textContent = t('uploadingN').replace('{n}', `${i + 1} / ${files.length}`);
    const blob = await S.compress(files[i]);
    const path = await API.upload('photos', `${cur.project.id}/${S.uid()}.jpg`, blob);
    try { rows.push(await API.insert('photos', { project_id: cur.project.id, path, kind: meta.kind || 'progress', tags: meta.tags || [], caption: meta.caption || '', shared: meta.shared !== false, by_name: myName(), ...at })); }
    catch (x) { API.removeFiles('photos', [path]).catch(() => {}); throw x; }
  }
  cur.photos.push(...rows); return rows;
}

/* visor de foto con datos, mapa, descarga y marcado */
function photoViewer(id) {
  const x = allPhotos(cur).find(y => y.id === id); if (!x) return;
  const own = x.src === 'photos', url = API.photoUrl(x.path);
  const d = document.createElement('div'); d.className = 'pvw'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  d.innerHTML = `<div class="pvbox"><div class="pvimg"><img src="${esc(url)}" alt="${esc(x.caption || '')}"></div><div class="pvside">
    <button class="ghost pvx" aria-label="${t('close')}">✕</button>
    <small class="sub">${fdate(x.taken_at)}${x.by_name ? ' · ' + t('by2') + ' ' + esc(x.by_name) : ''}</small>
    ${own ? `<label>${t('kind')}<select data-pvf="kind" ${inp}>${PKINDS.map(k => `<option value="${k}"${x.kind === k ? ' selected' : ''}>${t('pk_' + k)}</option>`).join('')}</select></label>
    <label>${t('captionL')}<textarea data-pvf="caption" rows="3" ${inp}>${esc(x.caption || '')}</textarea></label>
    <label>${t('tagsL')}<input data-pvf="tags" value="${esc((x.tags || []).join(', '))}" ${inp}></label>
    <label class="checks"><input type="checkbox" data-pvf="shared"${x.shared ? ' checked' : ''}> ${t('shareClient')}</label>` : `<p>${esc(x.caption || '')}</p><p class="hint">${t('fromUpdates')}</p>`}
    <div class="acts"><button class="primary" data-pvann>${t('annotate')}</button><a class="btn2" href="${esc(url)}" download target="_blank" rel="noopener">${t('downloadPh')}</a>${x.lat ? `<a class="btn2" target="_blank" rel="noopener" href="https://maps.google.com/?q=${x.lat},${x.lng}">${t('openMap')}</a>` : ''}${own ? `<button class="btn2 danger" data-pvdel>${t('delete')}</button>` : ''}</div></div></div>`;
  const close = () => { d.remove(); removeEventListener('keydown', key); render(); };
  const key = e => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', key);
  d.addEventListener('click', async e => {
    if (e.target === d || e.target.closest('.pvx')) return close();
    if (e.target.closest('[data-pvann]')) { d.remove(); removeEventListener('keydown', key); return annotate(x); }
    if (e.target.closest('[data-pvdel]')) { try { await API.remove('photos', x.id); cur.photos = cur.photos.filter(y => y.id !== x.id); setTimeout(() => API.removeFiles('photos', [x.path]).catch(() => {}), 4000); close(); S.toast(t('removed')); } catch (er) { fail(er); } }
  });
  d.addEventListener('change', async e => {
    const f = e.target.dataset.pvf; if (!f) return;
    let v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    if (f === 'tags') v = String(v).split(',').map(s => s.trim().toLowerCase()).filter(Boolean).slice(0, 20);
    try { const r = await API.update('photos', x.id, { [f]: v }); Object.assign(cur.photos.find(y => y.id === x.id), r); setDot(t('saved') + ' ✓'); } catch (er) { fail(er); }
  });
  document.body.appendChild(d); d.querySelector('.pvx').focus();
}

/* marcado: lápiz, flecha y cuadro; guarda una copia nueva */
function annotate(x) {
  const d = document.createElement('div'); d.className = 'pvw ann'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  const COLORS = ['#e5372b', '#ffd400', '#ffffff', '#111111'];
  d.innerHTML = `<div class="annbar"><div class="seg2">${['pen', 'arrow', 'box'].map((k, i) => `<button data-tool="${k}" aria-pressed="${i === 0}">${t(k)}</button>`).join('')}</div>
    <div class="cols2">${COLORS.map((c, i) => `<button class="sw" data-col="${c}" aria-pressed="${i === 0}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>
    <button class="btn2" data-undo>${t('undo2')}</button><button class="btn2" data-cancel>${t('cancel')}</button><button class="primary" data-save>${t('saveCopy')}</button></div>
    <div class="annwrap"><canvas></canvas></div>`;
  document.body.appendChild(d);
  const cv = d.querySelector('canvas'), ctx = cv.getContext('2d'), img = new Image();
  let tool = 'pen', col = COLORS[0], strokes = [], curS = null;
  img.crossOrigin = 'anonymous';
  img.onload = () => { const k = Math.min(1, 1600 / Math.max(img.width, img.height)); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); draw(); };
  API.signUrl('photos', x.path).then(u => { img.src = u + (u.includes('?') ? '&' : '?') + 'a=1'; });
  const lw = () => Math.max(4, cv.width / 220);
  function draw() {
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
    for (const s of strokes.concat(curS ? [curS] : [])) {
      ctx.strokeStyle = s.c; ctx.fillStyle = s.c; ctx.lineWidth = lw(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const p = s.p; if (!p.length) continue;
      if (s.t === 'pen') { ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); p.forEach(q2 => ctx.lineTo(q2[0], q2[1])); ctx.stroke(); }
      else { const [a, b] = [p[0], p[p.length - 1]];
        if (s.t === 'box') ctx.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
        else { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), h = lw() * 4;
          ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0] - h * Math.cos(ang - .45), b[1] - h * Math.sin(ang - .45)); ctx.lineTo(b[0] - h * Math.cos(ang + .45), b[1] - h * Math.sin(ang + .45)); ctx.closePath(); ctx.fill(); } }
    }
  }
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); curS = { t: tool, c: col, p: [pt(e)] }; draw(); });
  cv.addEventListener('pointermove', e => { if (!curS) return; if (curS.t === 'pen') curS.p.push(pt(e)); else curS.p[1] = pt(e); draw(); });
  const end = () => { if (curS && curS.p.length > 1) strokes.push(curS); curS = null; draw(); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  const close = () => { d.remove(); render(); };
  d.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tool) { tool = b.dataset.tool; d.querySelectorAll('[data-tool]').forEach(y => y.setAttribute('aria-pressed', y === b)); }
    if (b.dataset.col) { col = b.dataset.col; d.querySelectorAll('[data-col]').forEach(y => y.setAttribute('aria-pressed', y === b)); }
    if ('undo' in b.dataset) { strokes.pop(); draw(); }
    if ('cancel' in b.dataset) close();
    if ('save' in b.dataset) {
      b.disabled = true; b.textContent = t('saving');
      try {
        const blob = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .88));
        const path = await API.upload('photos', `${cur.project.id}/${S.uid()}.jpg`, blob);
        cur.photos.push(await API.insert('photos', { project_id: cur.project.id, path, kind: x.kind || 'progress', tags: [...new Set([...(x.tags || []), 'marcada'])], caption: x.caption || '', shared: x.shared !== false, by_name: myName() }));
        S.toast(t('annotated')); close();
      } catch (er) { fail(er); b.disabled = false; b.textContent = t('saveCopy'); }
    }
  });
}

/* reporte PDF con fotos, checklists y bitácora */
async function photoReport() {
  const jsPDF = window.jspdf && window.jspdf.jsPDF; if (!jsPDF) return;
  S.toast(t('reportMaking')); const K = S.pdfKit; await K.ready();
  const p = cur.project, doc = K.doc(), W = 612, M = 44;
  let y = M;
  const newPage = () => { doc.addPage(); doc.setFillColor(...K.C.dk); doc.rect(0, 0, W, 10, 'F'); doc.setFillColor(...K.C.cu); doc.rect(0, 10, W, 2, 'F'); y = 54; };
  const toData = path => new Promise(ok => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { const k = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok({ d: c.toDataURL('image/jpeg', .8), w: c.width, h: c.height }); }; im.onerror = () => ok(null); API.signUrl('photos', path).then(u => { im.src = u; }, () => ok(null)); });
  const line = (txt, size = 10, bold = false, col = [30, 30, 30]) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor(...col); doc.splitTextToSize(String(txt), W - 2 * M).forEach(l => { if (y > 730) newPage(); doc.text(l, M, y); y += size * 1.35; }); };
  const h2 = txt => { if (y > 690) newPage(); y += 10; K.h2(doc, txt, M, y, W - 2 * M); y += 24; };
  const es = S.L !== 'en';
  y = K.header(doc, { mx: M, tagline: es ? 'CONSTRUCCIÓN Y REMODELACIÓN' : 'CONSTRUCTION & REMODELING', kicker: `${t('photoReport').replace(' (PDF)', '')} · ${fdate(S.today())}`, title: p.title || t('project'),
    sub: [p.client_name, p.address, p.source_company ? `${t('srcCompany')}: ${p.source_company}${p.source_ref ? ' #' + p.source_ref : ''}` : ''].filter(Boolean).join(' · '),
    right: [settings.legal_name || settings.company || 'C Plus LLC', settings.phone, settings.email] });
  if (cur.checklists.length) {
    h2(t('checklists'));
    sorted('checklists').forEach(cl => { const its = cur.checklist_items.filter(i => i.checklist_id === cl.id).sort((a, b) => (a.sort || 0) - (b.sort || 0)); line(`${cl.title} (${its.filter(i => i.done).length}/${its.length})`, 11, true); its.forEach(i => line(`${i.done ? '[x]' : '[ ]'} ${i.body}${i.done_by ? ' · ' + i.done_by : ''}`, 10)); y += 4; });
    y += 6;
  }
  const logs = cur.daily_logs.slice().sort((a, b) => String(b.log_date).localeCompare(String(a.log_date))).slice(0, 10);
  if (logs.length) { h2(t('logs')); logs.forEach(l => { line(`${fdate(l.log_date)}${l.weather ? ' · ' + l.weather : ''}${l.crew ? ' · ' + l.crew : ''}`, 10, true); [l.work_done, l.issues && t('issues') + ': ' + l.issues, l.next_steps && t('nextSteps') + ': ' + l.next_steps].filter(Boolean).forEach(s => line(s, 10)); y += 4; }); y += 6; }
  const ph = allPhotos(cur).filter(x => x.media !== 'video' && (pkind === 'all' || x.kind === pkind)).slice(0, 60).reverse();
  if (ph.length) {
    if (y > 560) newPage();
    h2(t('photosTab'));
    const cw = (W - 2 * M - 16) / 2, ch = cw * .75;
    for (let i = 0; i < ph.length; i++) {
      const col = i % 2; if (col === 0 && y + ch + 40 > 740) newPage();
      const im = await toData(ph[i].path), x0 = M + col * (cw + 16);
      doc.setFillColor(...K.C.soft); doc.roundedRect(x0, y, cw, ch, 4, 4, 'F');
      if (im) { const k = Math.min(cw / im.w, ch / im.h); doc.addImage(im.d, 'JPEG', x0 + (cw - im.w * k) / 2, y + (ch - im.h * k) / 2, im.w * k, im.h * k); }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...K.C.cuT); doc.text(`${t('pk_' + ph[i].kind)} · ${fdate(ph[i].taken_at)}`, x0, y + ch + 12);
      doc.setFont('helvetica', 'normal'); doc.setTextColor(40, 40, 40); doc.text(doc.splitTextToSize(String(ph[i].caption || ''), cw).slice(0, 2), x0, y + ch + 24);
      if (col === 1 || i === ph.length - 1) y += ch + 44;
    }
  }
  K.footer(doc, settings.legal_name || settings.company || 'C Plus LLC', { mx: M, lang: es ? 'es' : 'en' });
  doc.save(`${(p.title || 'proyecto').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\- ]/g, '').trim().replace(/\s+/g, '-')}-reporte.pdf`); S.toast(t('reportDone'));
}

/* ---------- checklists y tareas ---------- */
function cChecks() {
  const ts = cur.tasks.slice().sort((a, b) => (a.done - b.done) || String(a.due_date || '9').localeCompare(String(b.due_date || '9')));
  const people = [['', t('unassigned')], ...team.filter(m => m.active).map(m => [m.user_id, m.name])];
  return `<div class="card"><h2>${t('tasks')}</h2>
  ${ts.map(x => `<div class="row r-task${x.done ? ' done' : ''}">${chk('tasks', x, 'done', x.title)}${fld('tasks', x, 'title', 'text', 'tt')}${sel('tasks', { ...x, assigned_to: x.assigned_to || '' }, 'assigned_to', people, 'as')}${fld('tasks', x, 'due_date', 'date', 'd')}${del('tasks', x.id)}</div>`).join('') || `<p class="sub">${t('noTasks')}</p>`}
  <form id="taskf" class="addrow"><input id="tk-title" placeholder="${t('taskPh')}" maxlength="200" aria-label="${t('taskPh')}"><button class="btn2" type="submit">${t('addTask')}</button></form></div>
  ${sorted('checklists').map(cl => { const its = cur.checklist_items.filter(i => i.checklist_id === cl.id).sort((a, b) => (a.sort || 0) - (b.sort || 0)), dn = its.filter(i => i.done).length;
    return `<div class="card cl"><div class="top2">${staff() ? fld('checklists', cl, 'title', 'text', 'cltitle') : `<h2>${esc(cl.title)}</h2>`}<b class="clc">${dn}/${its.length}</b></div><div class="meter"><i style="width:${its.length ? dn / its.length * 100 : 0}%"></i></div>
    ${its.map(i => `<div class="clitem${i.done ? ' done' : ''}"><button class="clbox" data-clk="${i.id}" aria-pressed="${i.done}" aria-label="${esc(i.body)}">${i.done ? '✓' : ''}</button>
      <div class="cltext">${staff() ? fld('checklist_items', i, 'body', 'text') : `<span>${esc(i.body)}</span>`}<small>${i.needs_photo ? `${camIco} ${t('needsPhoto')}` : ''}${i.done_by ? ` · ${esc(i.done_by)} · ${fdate(i.done_at)}` : ''}</small></div>
      ${i.photo ? `<button class="ph clph" data-photo="${esc(API.photoUrl(i.photo))}" aria-label="${t('photo')}"><img src="${esc(API.photoUrl(i.photo))}" alt="" loading="lazy"></button>` : ''}
      ${staff() ? `<button class="ico camt${i.needs_photo ? ' on' : ''}" data-clphoto="${i.id}" title="${t('needsPhoto')}" aria-pressed="${!!i.needs_photo}">${camIco}</button>${del('checklist_items', i.id)}` : ''}</div>`).join('')}
    ${staff() ? `<div class="acts"><button class="add" data-clitem="${cl.id}">${t('addItem2')}</button><button class="btn2" data-cltpl="${cl.id}">${t('saveTemplate')}</button>${del('checklists', cl.id)}</div>` : ''}</div>`; }).join('')}
  ${cur.checklists.length ? '' : `<div class="card"><p class="sub">${t('noChecklists')}</p></div>`}
  ${staff() ? `<div class="card"><h2>${t('newChecklist')}</h2><div class="linkbox"><select id="cl-tpl" style="min-height:44px;flex:1 1 220px"><option value="">${t('blankList')}</option>${templates.map(x => `<option value="${x.id}">${esc(x.name)} (${(x.items || []).length})</option>`).join('')}</select><button class="primary" data-newcl>${t('newChecklist')}</button></div>
  ${templates.length ? `<p class="hint" style="margin-top:12px">${t('templates')}: ${templates.map(x => `<span class="chip">${esc(x.name)} <button class="ico x" data-deltpl="${x.id}" aria-label="${t('delete')}">✕</button></span>`).join(' ')}</p>` : ''}</div>` : ''}`;
}
let clPending = null;

/* ---------- bitácora diaria ---------- */
function cLogs() {
  const logs = cur.daily_logs.slice().sort((a, b) => String(b.log_date).localeCompare(String(a.log_date)) || String(b.created_at).localeCompare(String(a.created_at)));
  return `<form class="card" id="logf"><h2>${t('newLog')}</h2><div class="grid2" style="margin-top:12px">
  <label>${t('date')}<input id="lg-date" type="date" value="${S.today()}" ${inp}></label><label>${t('weather')}<input id="lg-weather" maxlength="80" placeholder="Soleado, 45°F" ${inp}></label>
  <label>${t('crewL')}<input id="lg-crew" maxlength="200" value="${esc(myName())}" ${inp}></label><label>${t('hours')}<input id="lg-hours" type="number" step="0.5" min="0" inputmode="decimal" ${inp}></label></div>
  <label>${t('workDone')}<textarea id="lg-work" rows="3" maxlength="4000" ${inp}></textarea></label>
  <label>${t('issues')}<textarea id="lg-issues" rows="2" maxlength="4000" ${inp}></textarea></label>
  <label>${t('nextSteps')}<textarea id="lg-next" rows="2" maxlength="4000" ${inp}></textarea></label>
  <div class="acts"><label class="btn2 drop" style="margin:0">${camIco}${t('addPhotos')}<input id="lg-files" type="file" accept="image/*" multiple></label><span id="lgc" class="sub" style="margin:0"></span><button class="primary" type="submit">${t('saveLog')}</button></div></form>
  <div class="card"><h2>${t('logs')}</h2>${logs.map(l => `<div class="log"><div class="top2"><b>${fdate(l.log_date)}</b><span class="sub" style="margin:0">${[l.weather, l.crew, l.hours ? l.hours + ' h' : ''].filter(Boolean).map(esc).join(' · ')}</span></div>
    ${l.work_done ? `<p>${esc(l.work_done)}</p>` : ''}${l.issues ? `<p class="iss"><b>${t('issues')}:</b> ${esc(l.issues)}</p>` : ''}${l.next_steps ? `<p><b>${t('nextSteps')}:</b> ${esc(l.next_steps)}</p>` : ''}${S.photos(l.photos)}
    <div class="acts" style="margin-top:4px"><small class="sub" style="margin:0">${esc(l.by_name || '')}</small>${staff() || l.by_name === myName() ? del('daily_logs', l.id) : ''}</div></div>`).join('') || `<p class="sub">${t('noLogs')}</p>`}</div>`;
}

/* ---------- equipo del proyecto ---------- */
function crewCard(p) {
  const people = team.filter(m => m.active && m.user_id !== p.assigned_to && m.role === 'contractor'), crew = p.crew || [];
  return `<div class="card crewc"><div class="crow"><b>${t('assignedTo')}</b><span class="csel">${sel('projects', { ...p, assigned_to: p.assigned_to || '' }, 'assigned_to', assignOpts())}</span></div>
  ${people.length ? `<div class="crow"><b>${t('crew')}</b><span class="chips">${people.map(m => `<label class="chip2"><input type="checkbox" data-crew="${m.user_id}"${crew.includes(m.user_id) ? ' checked' : ''}> ${esc(m.name)}</label>`).join('')}</span></div><small class="sub">${t('crewHint')}</small>` : ''}</div>`;
}

/* ---------- gastos y taxes ---------- */
const monthName = m => new Date(2000, m - 1, 1).toLocaleDateString(S.L === 'en' ? 'en-US' : 'es-MX', { month: 'long' }).replace(/^./, c => c.toUpperCase());
const TR = () => taxMonth ? (taxRows || []).filter(e => +String(e.spent_on || '').slice(5, 7) === taxMonth) : (taxRows || []);
const taxTag = () => taxYear + (taxMonth ? '-' + String(taxMonth).padStart(2, '0') : '');
function taxView() {
  if (!taxRows) return `<div class="card"><p>${t('loading')}</p></div>`;
  const R = TR(), sum = xs => xs.reduce((a, x) => a + (+x.amount || 0), 0), tot = sum(R), stx = R.reduce((a, x) => a + (+x.sales_tax || 0), 0), withR = R.filter(x => x.receipt).length;
  const pname = id => id ? (B.find(b => b.project.id === id)?.project.title || '·') : t('generalShort');
  const byCat = TAXCATS.map(([k, l]) => ({ k, l, v: sum(R.filter(x => (x.tax_cat || 'materials') === k)) })).filter(x => x.v);
  const byProj = {}; R.forEach(x => { const k = x.project_id || ''; byProj[k] = (byProj[k] || 0) + (+x.amount || 0); });
  const subs = {}; taxRows.filter(x => x.tax_cat === 'subcontract').forEach(x => { const v = (x.vendor || '·').trim(); subs[v] = (subs[v] || 0) + (+x.amount || 0); });
  const n1099 = Object.entries(subs).filter(([, v]) => v >= 600).sort((a, b) => b[1] - a[1]);
  const years = []; for (let y = new Date().getFullYear(); y >= 2024; y--) years.push(y);
  const projOpts = [['', t('general')], ...B.map(b => [b.project.id, b.project.title || t('project')])];
  return `<div class="secthead"><h1>${t('taxesT')}</h1><div class="yrsels"><label class="yrsel">${t('year')} <select id="taxyear">${years.map(y => `<option${y === taxYear ? ' selected' : ''}>${y}</option>`).join('')}</select></label><label class="yrsel">${t('month')} <select id="taxmonth"><option value="0">${t('allYear')}</option>${[1,2,3,4,5,6,7,8,9,10,11,12].map(m => `<option value="${m}"${m === taxMonth ? ' selected' : ''}>${monthName(m)}</option>`).join('')}</select></label></div></div>
  <p class="periodline">${t('showing')}: <b>${taxMonth ? monthName(taxMonth) + ' ' + taxYear : t('allYear') + ' ' + taxYear}</b> · ${t('dlNote')}</p><p class="sub">${t('taxesS')}</p>
  <div class="acts taxacts" style="margin:12px 0 18px"><button class="primary cam" data-scan="general">${camIco}${t('scanReceipt')}</button><button class="btn2" data-addgen>${t('addGeneral')}</button><button class="btn2" data-csv>${t('csv')}</button><button class="btn2" data-zip>${t('zip')}</button><button class="btn2" data-taxpdf>${t('taxPdf')}</button><button class="btn2" data-qbo>${t('qbo')}</button></div>
  <div class="kpis">${kpi(taxMonth ? t('totalMonth') : t('totalExp'), tot)}${kpi(t('salesTaxPaid'), stx)}<div class="kpi"><small>${t('withReceipt')}</small><b>${R.length ? Math.round(withR / R.length * 100) : 0}%</b><em>${R.length - withR} ${t('missingRc')}</em></div></div>
  <div class="cols"><div class="card"><h2>${t('byTaxCat')}</h2>${byCat.map(x => `<div class="mat"><div><b>${t('tc_' + x.k)}</b><small>Schedule C · ${x.l}</small></div><span class="n">${money(x.v)}</span></div>`).join('') || `<p class="sub">${t('none')}</p>`}<p class="hint">${t('taxNote')}</p></div>
  <div class="card"><h2>${t('byProject')}</h2>${Object.entries(byProj).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="mat"><div><b>${esc(pname(k))}</b></div><span class="n">${money(v)}</span></div>`).join('') || `<p class="sub">${t('none')}</p>`}
  <h2 style="margin-top:18px">${t('t1099')}</h2><p class="sub">${t('t1099S')}</p>${n1099.map(([v, a]) => `<div class="mat"><div><b>${esc(v)}</b></div><span class="n">${money(a)}</span></div>`).join('') || `<p class="sub">${t('none1099')}</p>`}</div></div>
  ${taxMonth ? '' : `<div class="card"><h2>${t('byMonth')}</h2><div class="months">${[1,2,3,4,5,6,7,8,9,10,11,12].map(m => { const v = sum(taxRows.filter(e => +String(e.spent_on || '').slice(5, 7) === m)); return `<button class="mbtn${v ? '' : ' empty'}" data-taxm="${m}"><span>${monthName(m).slice(0, 3)}</span><b>${v ? money(v).replace(/\.\d\d$/, '') : '·'}</b></button>`; }).join('')}</div><p class="hint">${t('byMonthHint')}</p></div>`}
  <div class="card"><h2>${t('allExp')} <small class="sub">${R.length}</small></h2>
  ${R.map(e => `<div class="xrow"><div class="x1"><input type="date" data-tx="${e.id}" data-tf="spent_on" value="${esc(e.spent_on || '')}" aria-label="${t('date')}"><input data-tx="${e.id}" data-tf="description" value="${esc(e.description || '')}" aria-label="${t('descr')}"><input type="number" step="any" data-tx="${e.id}" data-tf="amount" value="${esc(e.amount)}" aria-label="${t('amt')}" class="am"></div>
    <div class="x2"><input data-tx="${e.id}" data-tf="vendor" value="${esc(e.vendor || '')}" placeholder="${t('vendor')}" aria-label="${t('vendor')}">
    <select data-tx="${e.id}" data-tf="tax_cat" aria-label="${t('taxCat')}">${taxOpts().map(([v, l]) => `<option value="${v}"${(e.tax_cat || 'materials') === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>
    <select data-tx="${e.id}" data-tf="project_id" aria-label="${t('project2')}">${projOpts.map(([v, l]) => `<option value="${esc(v)}"${(e.project_id || '') === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>
    <select data-tx="${e.id}" data-tf="pay_method" aria-label="${t('payMethod')}">${payOpts().map(([v, l]) => `<option value="${v}"${(e.pay_method || '') === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>
    ${e.receipt ? `<button class="btn2 rc" data-rcv="${esc(e.receipt)}">${t('viewReceipt')}</button>` : `<button class="btn2 rc warn" data-rctx="${e.id}">${t('addReceipt')}</button>`}<button class="ico x" data-deltx="${e.id}" aria-label="${t('delete')}">✕</button></div></div>`).join('') || `<p class="sub">${t('none')}</p>`}</div>`;
}
async function loadTax() { taxRows = null; render(); try { taxRows = await API.expensesYear(taxYear); } catch (x) { taxRows = []; fail(x); } render(); }
const csvCell = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
function taxCsv() {
  const pname = id => id ? (B.find(b => b.project.id === id)?.project.title || '') : t('generalShort');
  const head = ['Date', 'Vendor', 'Description', 'Amount', 'Sales tax', 'Tax category', 'Schedule C line', 'Project', 'Payment method', 'Receipt file', 'Notes'];
  const rows = TR().map(e => { const tc = e.tax_cat || 'materials'; return [e.spent_on, e.vendor, e.description, (+e.amount || 0).toFixed(2), (+e.sales_tax || 0).toFixed(2), t('tc_' + tc), (TAXCATS.find(x => x[0] === tc) || [])[1], pname(e.project_id), t('pm_' + (e.pay_method || '')), e.receipt ? e.receipt.split('/').pop() : '', e.notes]; });
  const blob = new Blob(['﻿' + [head, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  saveBlob(blob, `cplus-gastos-${taxTag()}.csv`);
}
function saveBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }
async function taxZip() {
  if (!window.JSZip) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/jszip.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  S.toast(t('zipMaking'));
  const withR = TR().filter(e => e.receipt), urls = await API.receiptUrls(withR.map(e => e.receipt)), zip = new JSZip();
  for (const e of withR) {
    const u = urls[e.receipt]; if (!u) continue;
    try { const b = await (await fetch(u)).blob(); const ext = e.receipt.split('.').pop(); zip.file(`${e.spent_on || 'sin-fecha'}_${(e.vendor || 'gasto').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\- ]/g, '').trim().replace(/\s+/g, '-').slice(0, 30)}_${(+e.amount || 0).toFixed(2)}.${ext}`, b); } catch (_) {}
  }
  saveBlob(await zip.generateAsync({ type: 'blob' }), `cplus-recibos-${taxTag()}.zip`);
}
async function taxPdf() {
  const jsPDF = window.jspdf && window.jspdf.jsPDF; if (!jsPDF || !taxRows) return; const RF = TR(); const K = S.pdfKit; await K.ready();
  const doc = K.doc(), M = 48, es = S.L !== 'en'; let y = 50, zi = 0;
  const ln = (a, b = '', bold = false) => { if (y > 730) { doc.addPage(); doc.setFillColor(...K.C.dk); doc.rect(0, 0, 612, 10, 'F'); doc.setFillColor(...K.C.cu); doc.rect(0, 10, 612, 2, 'F'); y = 54; } if (!bold && zi++ % 2) { doc.setFillColor(...K.C.soft); doc.rect(M - 4, y - 11, 612 - 2 * M + 8, 16, 'F'); } doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setTextColor(...K.C.ink); doc.text(String(a), M, y); if (b !== '') doc.text(String(b), 612 - M, y, { align: 'right' }); y += 16; };
  const h2 = txt => { y += 12; K.h2(doc, txt, M, y, 612 - 2 * M); y += 24; zi = 0; doc.setFontSize(10); };
  y = K.header(doc, { mx: M, tagline: es ? 'CONSTRUCCIÓN Y REMODELACIÓN' : 'CONSTRUCTION & REMODELING', kicker: t('taxesT'), title: `${taxMonth ? monthName(taxMonth) + ' ' : ''}${taxYear}`, right: [settings.legal_name || settings.company || 'C Plus LLC', settings.phone, settings.email] }); doc.setFontSize(10);
  const sum = xs => xs.reduce((a, x) => a + (+x.amount || 0), 0);
  K.total(doc, t('totalExp'), money(sum(RF)), 612 - M, y - 14, 260); y += 40; doc.setFontSize(10); ln(t('salesTaxPaid'), money(RF.reduce((a, x) => a + (+x.sales_tax || 0), 0)), true);
  h2(t('byTaxCat')); TAXCATS.forEach(([k, l]) => { const v = sum(RF.filter(x => (x.tax_cat || 'materials') === k)); if (v) ln(`${t('tc_' + k)} (Schedule C ${l})`, money(v)); });
  h2(t('allExp')); RF.slice().sort((a, b) => String(a.spent_on).localeCompare(String(b.spent_on))).forEach(e => ln(`${e.spent_on || ''}  ${(e.vendor || '').slice(0, 28)}  ${(e.description || '').slice(0, 40)}`, money(e.amount)));
  y += 10; doc.setFontSize(8); doc.setTextColor(...K.C.mute); doc.text(doc.splitTextToSize(t('taxNote'), 612 - 2 * M), M, y);
  K.footer(doc, settings.legal_name || settings.company || 'C Plus LLC', { mx: M, lang: es ? 'es' : 'en' });
  doc.save(`cplus-taxes-${taxTag()}.pdf`);
}

/* ---------- escanear factura ---------- */
function scanner(pid) {
  const d = document.createElement('div'); d.className = 'pvw scan'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  let data = null, file = null, preview = '';
  const projOpts = () => [['', t('general')], ...B.filter(b => rvOf(b.project) !== 'rejected').map(b => [b.project.id, b.project.title || t('project')])];
  const budOf = id => (B.find(b => b.project.id === id)?.budget || []);
  const view = (step, msg = '') => {
    if (step === 'pick') d.innerHTML = `<div class="scbox"><button class="ghost pvx" aria-label="${t('close')}">✕</button><h2>${t('scanT')}</h2><p class="sub">${t('scanS')}</p>
      <label class="primary bigcam">${camIco}<span>${t('scanPick')}</span><input type="file" accept="image/*" capture="environment" data-scf></label>
      <label class="btn2" style="justify-content:center;display:flex;margin-top:10px">${t('scanPick2')}<input type="file" accept="image/*,application/pdf" data-scf hidden></label></div>`;
    if (step === 'busy') d.innerHTML = `<div class="scbox"><h2>${t('scanT')}</h2>${preview ? `<img class="scprev" src="${preview}" alt="">` : ''}<p class="scbusy"><span class="spin"></span>${esc(msg)}</p></div>`;
    if (step === 'form') {
      const x = data || {}, sp = pid ?? '', bud = budOf(sp);
      d.innerHTML = `<form class="scbox scform" data-scsave><button type="button" class="ghost pvx" aria-label="${t('close')}">✕</button><h2>${t('scanReview')}</h2>
      ${x.source && x.confidence !== 'high' ? `<p class="hint warnbox">${t('scanLow')}</p>` : ''}${msg ? `<p class="hint warnbox">${esc(msg)}</p>` : ''}
      <div class="scgrid">${preview ? `<a class="scthumb" href="${preview}" target="_blank" rel="noopener"><img src="${preview}" alt=""></a>` : ''}<div>
      <label>${t('amt')} <i>*</i><input name="amount" type="number" step="any" inputmode="decimal" required value="${esc(x.total || '')}" ${inp}></label>
      <div class="grid2"><label>${t('date')}<input name="spent_on" type="date" value="${esc(x.date || S.today())}" ${inp}></label><label>${t('salesTax')}<input name="sales_tax" type="number" step="any" inputmode="decimal" value="${esc(x.sales_tax ?? '')}" ${inp}></label></div></div></div>
      <label>${t('vendor')}<input name="vendor" maxlength="120" value="${esc(x.vendor || '')}" ${inp}></label>
      <label>${t('descr')}<input name="description" maxlength="300" value="${esc(x.summary || '')}" ${inp}></label>
      <div class="grid2"><label>${t('project2')}<select name="project_id" ${inp}>${projOpts().map(([v, l]) => `<option value="${esc(v)}"${String(sp) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <label>${t('budgetCat')}<select name="budget_id" ${inp}><option value="">${t('noCat')}</option>${bud.map(b => `<option value="${b.id}">${esc(b.category)}</option>`).join('')}</select></label>
      <label>${t('taxCat')}<select name="tax_cat" ${inp}>${taxOpts().map(([v, l]) => `<option value="${v}"${(x.tax_cat || 'materials') === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <label>${t('payMethod')}<select name="pay_method" ${inp}>${payOpts().map(([v, l]) => `<option value="${v}"${(x.pay_method || '') === v ? ' selected' : ''}>${esc(l)}${v === 'card' && x.card_last4 ? ' ••' + esc(x.card_last4) : ''}</option>`).join('')}</select></label></div>
      <label>${t('notes2')}<input name="notes" maxlength="1000" value="${esc(x.card_last4 ? '•••• ' + x.card_last4 : '')}" ${inp}></label>
      ${x.items && x.items.length ? `<details><summary>${t('scanItems')} (${x.items.length})</summary><ul class="scitems">${x.items.map(i => `<li><span>${esc(i.desc)}</span><b>${money(i.amount)}</b></li>`).join('')}</ul></details>` : ''}
      <div class="acts" style="margin-top:14px"><button class="primary" type="submit">${t('saveExpense')}</button><button class="btn2" type="button" data-scretry>${t('scanAgain')}</button></div></form>`;
      const ps = d.querySelector('[name=project_id]'), bs = d.querySelector('[name=budget_id]');
      ps.onchange = () => { bs.innerHTML = `<option value="">${t('noCat')}</option>` + budOf(ps.value).map(b => `<option value="${b.id}">${esc(b.category)}</option>`).join(''); guessBud(); };
      const guessBud = () => { const opts = budOf(ps.value), tc = d.querySelector('[name=tax_cat]').value, re = { materials: /materi/i, subcontract: /subcontr/i, wages: /mano|labor/i, permits: /permis|basura/i, disposal: /basura|dispos/i, equipment: /equip/i }[tc]; const m = re && opts.find(o => re.test(o.category)); if (m) bs.value = m.id; };
      d.querySelector('[name=tax_cat]').onchange = guessBud; guessBud();
      d.querySelector('[name=amount]').focus();
    }
  };
  const close = () => { d.remove(); removeEventListener('keydown', key); if (preview) URL.revokeObjectURL(preview); render(); };
  const key = e => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', key);
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('.pvx')) close(); if (e.target.closest('[data-scretry]')) { data = null; file = null; view('pick'); } });
  d.addEventListener('change', async e => {
    if (!e.target.matches('[data-scf]')) return;
    file = e.target.files[0]; if (!file) return;
    const isPdf = /pdf/i.test(file.type);
    preview = isPdf ? '' : URL.createObjectURL(file);
    if (isPdf) { data = {}; return view('form'); }
    view('busy', t('st_read'));
    try { data = await S.receipt.read(file, s => view('busy', t('st_' + s))); view('form'); }
    catch (er) { console.warn(er); data = {}; view('form', t('readFail')); }
  });
  d.addEventListener('submit', async e => {
    e.preventDefault(); const f = new FormData(e.target), btn = e.target.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = t('saving');
    const projectId = f.get('project_id') || null;
    let receipt = null;
    try {
      const blob = data && data.blob ? data.blob : /pdf/i.test(file.type) ? file : await S.compress(file);
      receipt = await API.upload('receipts', `${projectId || 'general'}/${S.uid()}.${/pdf/i.test(blob.type) ? 'pdf' : 'jpg'}`, blob);
      const scanned = data && data.source ? { source: data.source, vendor: data.vendor, total: data.total, date: data.date, items: (data.items || []).slice(0, 15) } : null;
      const row = await API.insert('expenses', { project_id: projectId, amount: +f.get('amount') || 0, spent_on: f.get('spent_on') || S.today(), sales_tax: +f.get('sales_tax') || 0, vendor: String(f.get('vendor') || '').trim(), description: String(f.get('description') || '').trim(), budget_id: projectId ? (f.get('budget_id') || null) : null, tax_cat: f.get('tax_cat'), pay_method: f.get('pay_method'), notes: String(f.get('notes') || '').trim(), receipt, scanned });
      const b = projectId && B.find(x => x.project.id === projectId); if (b) b.expenses.push(row);
      if (taxRows && String(row.spent_on).startsWith(String(taxYear))) taxRows.unshift(row);
      S.toast(t('scanSaved')); close();
    } catch (er) { if (receipt) API.removeFiles('receipts', [receipt]).catch(() => {}); fail(er); btn.disabled = false; btn.textContent = t('saveExpense'); }
  });
  view('pick'); document.body.appendChild(d); d.querySelector('.bigcam')?.focus();
}

/* ---------- eventos nuevos ---------- */
app.addEventListener('input', e => {
  if (e.target.id === 'hq') { q = e.target.value; clearTimeout(window._hq); window._hq = setTimeout(() => { const pos = e.target.selectionStart; render(); const n = $('#hq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 180); }
  if (e.target.id === 'rv-lines') { const ls = parseLines(e.target.value), s = ls.reduce((a, x) => a + x.amount, 0), h = $('#rv-parsed'); if (h) h.textContent = ls.length ? `${ls.length} ${t('parsedLines')} · ${money(s)}` : t('budgetLinesHint'); }
});
app.addEventListener('change', async e => {
  const n = e.target, d = n.dataset;
  if (n.id === 'taxyear') { taxYear = +n.value; return loadTax(); }
  if (n.id === 'taxmonth') { taxMonth = +n.value; return render(); }
  if (n.id === 'phfile') {
    const files = [...n.files]; if (!files.length) return;
    const tags = ($('#ph-tags').value || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    try { const rows = await uploadPhotos(files, { kind: $('#ph-kind').value, tags, caption: $('#ph-cap').value.trim(), shared: $('#ph-share').checked, geo: $('#ph-geo').checked }); S.toast(rows.some(r => r.__pending) ? t('photosQueued').replace('{n}', files.length) : `${files.length} ${t('photosUp')}`); render(); } catch (x) { fail(x); render(); }
    return;
  }
  if (n.id === 'lg-files') { const c = $('#lgc'); if (c) c.textContent = n.files.length ? n.files.length + ' ' + t('photosSel') : ''; return; }
  if (d.crew) {
    const crew = new Set(cur.project.crew || []); n.checked ? crew.add(d.crew) : crew.delete(d.crew);
    if (await save('projects', cur.project.id, 'crew', [...crew])) render(); return;
  }
  if (d.tx) {
    const r = taxRows.find(x => x.id === d.tx); let v = n.value;
    const f = d.tf; if (f === 'amount') v = +v || 0; if (f === 'project_id' && !v) v = null; if (f === 'spent_on' && !v) return;
    const patch = { [f]: v }; if (f === 'project_id') patch.budget_id = null;
    try { Object.assign(r, await API.update('expenses', r.id, patch)); B.forEach(b => { b.expenses = b.expenses.filter(x => x.id !== r.id); }); const b = r.project_id && B.find(x => x.project.id === r.project_id); if (b) b.expenses.push(r); setDot(t('saved') + ' ✓'); if (f !== 'description' && f !== 'vendor') render(); } catch (x) { fail(x); }
  }
});
app.addEventListener('submit', async e => {
  const id = e.target.id; if (!['recvf', 'taskf', 'logf', 'invf'].includes(id)) return;
  const sb = e.target.querySelector('[type=submit]'); if (sb && sb.disabled) return; if (sb) sb.disabled = true;
  try {
    if (id === 'recvf') {
      const v = k => $('#rv-' + k).value.trim(), amount = +$('#rv-amount').value || 0;
      if (!v('company')) { $('#rv-company').setAttribute('aria-invalid', 'true'); return $('#rv-company').focus(); }
      if (!amount) { $('#rv-amount').setAttribute('aria-invalid', 'true'); return $('#rv-amount').focus(); }
      const svc = $('#rv-service').value, f = $('#rv-file').files[0];
      const p = await API.insert('projects', { title: v('title') || `${t('svc_' + svc)} · ${v('company')}`, client_name: v('owner') || v('company'), address: v('address'), service: svc, details: v('details'), source_company: v('company'), source_ref: v('ref'), received_on: v('date') || S.today(), contract_amount: amount, review_status: 'review', status: 'estimate_sent' });
      const nb = blank(p);
      nb.budget = await API.insertMany('budget', parseLines($('#rv-lines').value).map((x, i) => ({ ...x, project_id: p.id, sort: i })));
      if (f) { try { const blob = /pdf/i.test(f.type) ? f : await S.compress(f); const path = await API.upload('receipts', `${p.id}/budget-${S.uid()}.${/pdf/i.test(f.type) ? 'pdf' : 'jpg'}`, blob); Object.assign(p, await API.update('projects', p.id, { budget_file: path })); } catch (x) { fail(x); } }
      recv = false; B.unshift(nb); ctab = 'review'; return openProject(p.id);
    }
    if (id === 'invf') {
      const amount = +$('#iv-amt').value || 0; if (!amount) { $('#iv-amt').setAttribute('aria-invalid', 'true'); return $('#iv-amt').focus(); }
      { const L2 = invTotals(cur).left; if (amount > L2 + 0.5 && !confirm(t('invOverQ').replace('{a}', money(L2)))) return; }
      const issued = $('#iv-date').value || S.today(), due = $('#iv-terms').value === 'ms' ? (cur.milestones.find(z => z.id === invMs) || {}).due_on || issued : new Date(Date.parse(issued) + (+$('#iv-terms').value) * 864e5).toISOString().slice(0, 10);
      const row = await API.insert('invoices', { project_id: cur.project.id, amount, bill_to: $('#iv-to').value.trim(), bill_email: $('#iv-email').value.trim(), issued_on: issued, due_on: due, note: $('#iv-note').value.trim(), milestone_id: invMs || null });
      (cur.invoices = cur.invoices || []).push(row); invForm = false; invMs = null; render(); S.toast(t('invMade').replace('{n}', row.number)); return;
    }
    if (id === 'taskf') {
      const title = $('#tk-title').value.trim(); if (!title) return $('#tk-title').focus();
      cur.tasks.push(await API.insert('tasks', { project_id: cur.project.id, title, assigned_to: staff() ? (cur.project.assigned_to || null) : me.user_id })); render(); $('#tk-title')?.focus();
    }
    if (id === 'logf') {
      const v = k => $('#lg-' + k).value.trim(), files = [...$('#lg-files').files];
      if (!v('work') && !v('issues') && !files.length) return $('#lg-work').focus();
      const photos = [];
      try { for (const f of files) photos.push(await API.upload('photos', `${cur.project.id}/${S.uid()}.jpg`, await S.compress(f)));
        cur.daily_logs.push(await API.insert('daily_logs', { project_id: cur.project.id, log_date: v('date') || S.today(), weather: v('weather'), crew: v('crew'), hours: +v('hours') || 0, work_done: v('work'), issues: v('issues'), next_steps: v('next'), photos, by_name: myName() }));
      } catch (x) { API.removeFiles('photos', photos).catch(() => {}); throw x; }
      render(); S.toast(t('logSaved'));
    }
  } catch (x) { fail(x); render(); }
  finally { if (sb) sb.disabled = false; }
});
app.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  try {
    if (d.taxm) { taxMonth = +d.taxm; render(); scrollTo(0, 0); return; }
    if ('pushon' in d) {
      if (!pushKeyV) pushKeyV = await API.pushKey().catch(() => null);
      if (!pushKeyV || !window.PWAKit) { S.toast(t('pushNo')); return; }
      const r = await PWAKit.subscribePush(pushKeyV, sub => API.savePush(sub, S.L));
      if (!r.ok && r.reason === 'denied') S.toast(t('pushDenied'));
      await pushRefresh(); render(); if (pushSt === 'on') S.toast(t('pushOn'));
      return;
    }
    if ('pushoff' in d) { const sub = await curSub(); if (sub) { await API.removePush(sub.endpoint).catch(() => {}); await sub.unsubscribe(); } await pushRefresh(); render(); return; }
    if ('pushtest' in d) { await API.pushTest(); S.toast(t('pushSent')); return; }
    if ('pushlater' in d) { try { localStorage.setItem('cplus-pushlater', '1'); } catch (_) {} render(); return; }
    if ('ioshint' in d) { window.PWAKit && PWAKit.showIOSHint(true); return; }
    if (d.dper) { dper = d.dper; render(); return; }
    if (d.esopen) { esForm = d.esopen; render(); return; }
    if ('escancel' in d) { esForm = null; render(); return; }
    if (d.esref) { await esAct('refresh', d.esref); return; }
    if (d.esrem) { await esAct('remind', d.esrem); return; }
    if (d.esvoid) { if (!(await holdAsk(t('esVoidQ')))) return; await esAct('void', d.esvoid); return; }
    if ('esstat' in d) { esignSt = { state: 'checking' }; render(); await loadEsign(true); S.toast(esReady() ? t('esReady') : esignSt.state === 'consent' ? t('esNeedConsent') : esignSt.state === 'setup' ? t('esStillMissing') : t('error') + ': ' + (esignSt.error || '')); return; }
    if ('invnew' in d) { invForm = true; render(); $('#iv-amt')?.focus(); return; }
    if ('invcancel' in d) invMs = null;
    if ('invcancel' in d) { invForm = false; render(); return; }
    if (d.invq) { const n = $('#iv-amt'); if (n) n.value = d.invq; return; }
    if (d.invpdf) { await invoicePdf(cur.invoices.find(x => x.id === d.invpdf)); return; }
    if (d.invsend) {
      const i = cur.invoices.find(x => x.id === d.invsend), r = await invoicePdf(i), p = cur.project;
      const subj = `${t('invMailSubj')} ${i.number} · ${p.title}`, body = t('invMailBody').replace('{to}', i.bill_to || '').replace('{n}', i.number).replace('{p}', p.title + (p.source_ref ? ' (' + p.source_ref + ')' : '')).replace('{a}', money(i.amount)).replace('{d}', fdate(i.due_on)).replace('{me}', (me && me.name) || settings.contact_name || 'C Plus');
      if (i.bill_email) location.href = `mailto:${encodeURIComponent(i.bill_email)}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
      Object.assign(i, await API.update('invoices', i.id, { status: 'sent', sent_at: new Date().toISOString() })); render(); S.toast(t('invSentToast')); return;
    }
    if (d.invpaid) {
      const i = cur.invoices.find(x => x.id === d.invpaid);
      const pay = await API.insert('payments', { project_id: cur.project.id, milestone_id: i.milestone_id || null, paid_on: S.today(), amount: +i.amount, note: `${t('invoice')} ${i.number}${i.note ? ' · ' + i.note : ''}` });
      cur.payments.push(pay); receiptFile(pay).then(f => f && API.update('payments', pay.id, { receipt_file: f }).then(u => { Object.assign(pay, u); render(); })).catch(er => console.error(er)); Object.assign(i, await API.update('invoices', i.id, { status: 'paid', paid_on: S.today(), payment_id: pay.id })); render(); S.toast(t('invPaidToast')); return;
    }
    if (d.invvoid) { if (!(await holdAsk(t('invVoidQ')))) return; const i = cur.invoices.find(x => x.id === d.invvoid); Object.assign(i, await API.update('invoices', i.id, { status: 'void' })); render(); return; }
    if (d.invdel) { await API.remove('invoices', d.invdel); cur.invoices = cur.invoices.filter(x => x.id !== d.invdel); render(); return; }
    if (d.hv) { if (view !== 'home') { view = 'home'; cur = null; try { history.replaceState(null, '', location.pathname); } catch (_) {} } hview = d.hv; recv = false; if (hview === 'taxes' && !taxRows) return loadTax(); if (hview === 'dash' && !dashRows) return loadDash(); render(); scrollTo(0, 0); }
    else if ('recv' in d) { if (hview !== 'review' && hview !== 'projects') hview = 'review'; recv = true; render(); $('#recvf')?.scrollIntoView({ block: 'start' }); $('#rv-company')?.focus(); }
    else if ('cancelrecv' in d) { recv = false; render(); }
    else if (d.openrv) { ctab = 'review'; openProject(d.openrv); }
    else if ('scan' in d) scanner(d.scan === 'general' ? '' : (d.scan || (cur && view === 'project' ? cur.project.id : '')));
    else if (d.rvset) {
      if (d.rvset === 'approved') { const a = rvAnalysis(cur, cur.project), reds = a.flags.filter(x => x.lvl === 'red').length;
        if ((reds || a.lvl === 'red') && !confirm(t('rvaConfirm').replace('{p}', Math.round(a.pct)).replace('{n}', reds))) return; }
      const patch = { review_status: d.rvset, reviewed_by: myName(), reviewed_at: new Date().toISOString() };
      if (d.rvset === 'approved' && stOf(cur.project) === 'estimate_sent') patch.status = 'estimate_accepted';
      Object.assign(cur.project, await API.update('projects', cur.project.id, patch)); render(); S.toast(t('rv_' + d.rvset));
    }
    else if ('upbud' in d) { const f = $('#rcfile'); f.dataset.id = ''; f.dataset.bud = cur.project.id; f.value = ''; f.click(); }
    else if (d.pk) { pkind = d.pk; render(); }
    else if (d.ptag !== undefined) { ptag = ptag === d.ptag ? '' : d.ptag; render(); }
    else if (d.pv) photoViewer(d.pv);
    else if ('report' in d) { b.disabled = true; try { await photoReport(); } finally { b.disabled = false; } }
    else if (d.clk) {
      const it = cur.checklist_items.find(x => x.id === d.clk);
      if (!it.done && it.needs_photo && !it.photo) { clPending = it.id; const f = $('#clfile'); f.value = ''; f.click(); return S.toast(t('photoNeeded')); }
      const patch = it.done ? { done: false, done_by: null, done_at: null } : { done: true, done_by: myName(), done_at: new Date().toISOString() };
      Object.assign(it, await API.update('checklist_items', it.id, patch)); render();
    }
    else if (d.clphoto) { const it = cur.checklist_items.find(x => x.id === d.clphoto); Object.assign(it, await API.update('checklist_items', it.id, { needs_photo: !it.needs_photo })); render(); }
    else if (d.clitem) { const n = cur.checklist_items.filter(x => x.checklist_id === d.clitem).length; const row = await API.insert('checklist_items', { project_id: cur.project.id, checklist_id: d.clitem, body: '', sort: n }); cur.checklist_items.push(row); render(); document.querySelector(`[data-t="checklist_items"][data-id="${row.id}"]`)?.focus(); }
    else if ('newcl' in d) {
      const tp = templates.find(x => x.id === $('#cl-tpl').value);
      const cl = await API.insert('checklists', { project_id: cur.project.id, title: tp ? tp.name : t('newChecklist'), sort: cur.checklists.length });
      cur.checklists.push(cl);
      if (tp) cur.checklist_items.push(...await API.insertMany('checklist_items', (tp.items || []).map((x, i) => ({ project_id: cur.project.id, checklist_id: cl.id, body: x.body, needs_photo: !!x.needs_photo, sort: i }))));
      render(); if (!tp) document.querySelector(`[data-t="checklists"][data-id="${cl.id}"]`)?.focus();
    }
    else if (d.cltpl) {
      const cl = cur.checklists.find(x => x.id === d.cltpl), items = cur.checklist_items.filter(x => x.checklist_id === cl.id).sort((a, b) => (a.sort || 0) - (b.sort || 0)).map(x => ({ body: x.body, needs_photo: !!x.needs_photo }));
      const name = prompt(t('templates'), cl.title); if (!name) return;
      templates.push(await API.insert('templates', { name: name.slice(0, 80), items })); render(); S.toast(t('templateSaved'));
    }
    else if (d.deltpl) { await API.remove('templates', d.deltpl); templates = templates.filter(x => x.id !== d.deltpl); render(); }
    else if ('addgen' in d) { const r = await API.insert('expenses', { project_id: null, description: '', amount: 0, spent_on: S.today(), tax_cat: 'other' }); taxRows.unshift(r); render(); document.querySelector(`[data-tx="${r.id}"][data-tf="description"]`)?.focus(); }
    else if (d.deltx) { const r = taxRows.find(x => x.id === d.deltx); await API.remove('expenses', r.id); taxRows = taxRows.filter(x => x !== r); B.forEach(x => { x.expenses = x.expenses.filter(y => y.id !== r.id); }); render(); if (r.receipt) setTimeout(() => API.removeFiles('receipts', [r.receipt]).catch(() => {}), 4000); S.toast(t('removed')); }
    else if (d.rctx) { const f = $('#rcfile'); f.dataset.id = ''; f.dataset.tx = d.rctx; f.value = ''; f.click(); }
    else if ('csv' in d) taxCsv();
    else if ('zip' in d) { b.disabled = true; try { await taxZip(); } finally { b.disabled = false; } }
    else if ('taxpdf' in d) taxPdf();
  } catch (x) { fail(x); render(); }
});
/* foto que completa un punto del checklist */
const clfile = document.createElement('input'); clfile.type = 'file'; clfile.accept = 'image/*'; clfile.setAttribute('capture', 'environment'); clfile.id = 'clfile'; clfile.hidden = true; document.body.appendChild(clfile);
clfile.addEventListener('change', async () => {
  const f = clfile.files[0], it = cur && cur.checklist_items.find(x => x.id === clPending); if (!f || !it) return;
  try { setDot(t('uploading')); const path = await API.upload('photos', `${cur.project.id}/${S.uid()}.jpg`, await S.compress(f));
    Object.assign(it, await API.update('checklist_items', it.id, { photo: path, done: true, done_by: myName(), done_at: new Date().toISOString() })); setDot(t('saved') + ' ✓'); render(); }
  catch (x) { fail(x); }
});
/* recibo para un gasto de la lista de taxes, o el budget recibido de un proyecto */
$('#rcfile').addEventListener('change', async e => {
  const f = e.target.files[0], tx = e.target.dataset.tx, bud = e.target.dataset.bud; e.target.dataset.tx = ''; e.target.dataset.bud = '';
  if (!f || (!tx && !bud)) return;
  try {
    setDot(t('uploading')); const blob = /pdf/i.test(f.type) ? f : await S.compress(f), ext = /pdf/i.test(blob.type) ? 'pdf' : 'jpg';
    if (tx) { const r = taxRows.find(x => x.id === tx); const path = await API.upload('receipts', `${r.project_id || 'general'}/${S.uid()}.${ext}`, blob); Object.assign(r, await API.update('expenses', r.id, { receipt: path })); }
    if (bud) { const path = await API.upload('receipts', `${bud}/budget-${S.uid()}.${ext}`, blob); const old = cur.project.budget_file; Object.assign(cur.project, await API.update('projects', bud, { budget_file: path })); if (old) API.removeFiles('receipts', [old]).catch(() => {}); }
    setDot(t('saved') + ' ✓'); render();
  } catch (x) { fail(x); }
}, true);

app.addEventListener('submit', async e => {
  const f = e.target.closest && e.target.closest('[data-esform]'); if (!f) return; e.preventDefault();
  const x = cur.documents.find(y => y.id === f.dataset.esform); if (!x || esBusy) return;
  const v = Object.fromEntries(new FormData(f)); const mine = { name: settings.contact_name || (me && me.name) || '', email: settings.email || (me && me.email) || '' };
  if (!S.emailOk(String(v.email || ''))) { S.toast(t('errEmail')); return; }
  esBusy = true; render();
  try {
    const { blob, file } = await S.docs.blob(x.kind, x.snapshot);
    const r = await API.esign('send', { document_id: x.id, pdf: await blobB64(blob), file_name: file, signer_name: String(v.name).trim(), signer_email: String(v.email).trim(), cplus_name: v.cplus ? mine.name : '', cplus_email: v.cplus ? mine.email : '', subject: v.subject, message: v.message });
    Object.assign(x, r.doc); esForm = null; S.toast(t('es_t_send'));
  } catch (er) { S.toast(er.consent ? t('esNeedConsent') : er.message === 'not_configured' ? t('esNotReady') : t('error') + ': ' + er.message); }
  finally { esBusy = false; render(); }
});

/* chart tooltip */
const tipAt = e => { const h = e.target.closest && e.target.closest('[data-tip]'), wrap = e.target.closest && e.target.closest('.chartwrap'); if (!wrap) return; const tip = wrap.querySelector('.ctip');
  wrap.querySelectorAll('.hit.on').forEach(x => x !== h && x.classList.remove('on'));
  if (!h) { tip.hidden = true; return; } h.classList.add('on'); tip.innerHTML = h.dataset.tip; tip.hidden = false;
  const r = wrap.getBoundingClientRect(), hr = h.getBoundingClientRect(), tw = tip.offsetWidth;
  tip.style.left = Math.max(4, Math.min(r.width - tw - 4, hr.left - r.left + hr.width / 2 - tw / 2)) + 'px'; tip.style.top = '4px'; };
document.addEventListener('pointermove', tipAt); document.addEventListener('pointerdown', tipAt);
document.addEventListener('pointerleave', e => { if (e.target.classList && e.target.classList.contains('chartwrap')) { const t2 = e.target.querySelector('.ctip'); if (t2) t2.hidden = true; } }, true);

/* ---------- v8: costo vs estimado, horas, mensajes del equipo, vista por contratista ---------- */
const LABOR_TC = ['wages', 'subcontract'];
const nnum = v => v === null || v === undefined || v === '' ? null : +v;
const LOC = () => S.L === 'en' ? 'en-US' : 'es-MX';
const hfmt = v => (Math.round((+v || 0) * 10) / 10).toLocaleString(LOC()) + ' h';
const sumBy = (xs, f) => xs.reduce((a, x) => a + (+f(x) || 0), 0);
const ftime = d => { const x = new Date(d); return x.toLocaleDateString(LOC(), { month: 'short', day: 'numeric' }) + ' ' + x.toLocaleTimeString(LOC(), { hour: 'numeric', minute: '2-digit' }); };
const coRate = () => nnum(settings.labor_rate) ?? 35;
const initial = n => esc((n || '?').trim().charAt(0).toUpperCase() || '?');

/* job cost: what was estimated against what really went out */
function jc(b) {
  const tg = (b.targets || [])[0] || null, c = S.calc(b), ex = b.expenses || [], te = b.time_entries || [];
  const rate = nnum(tg && tg.labor_rate) ?? coRate();
  const logH = sumBy(b.daily_logs || [], l => l.hours), hrs = te.length ? sumBy(te, x => x.hours) : logH;
  const matAct = sumBy(ex.filter(e => !LABOR_TC.includes(e.tax_cat)), e => e.amount), subAct = sumBy(ex.filter(e => LABOR_TC.includes(e.tax_cat)), e => e.amount);
  const estMat = tg ? +tg.est_mat || 0 : 0, estH = tg ? +tg.est_hours || 0 : 0, estSub = tg ? +tg.est_sub || 0 : 0;
  const has = estMat + estH + estSub > 0, done = stOf(b.project) === 'done', rev = c.sub;
  const estLab = estH * rate, labAct = hrs * rate, estCost = estMat + estLab + estSub, actCost = matAct + labAct + subAct;
  const fo = (e, a) => done ? a : Math.max(e, a), fCost = has ? fo(estMat, matAct) + fo(estLab, labAct) + fo(estSub, subAct) : actCost;
  const usedPct = estCost ? actCost / estCost * 100 : 0, hPct = estH ? hrs / estH * 100 : 0, prog = c.pct, burn = Math.max(usedPct, hPct);
  const st = !has ? 'none' : actCost > estCost + 0.5 || (estH > 0 && hrs > estH) ? 'over'
    : !done && (burn >= 85 || (b.steps.length > 0 && burn >= 40 && burn - prog >= 20)) ? 'watch' : 'ok';
  return { tg, c, rate, hrs, hSrc: te.length ? 'time' : logH ? 'logs' : 'none', estMat, estH, estSub, estLab, matAct, subAct, labAct, estCost, actCost, fCost, rev, estProfit: rev - estCost, fProfit: rev - fCost, usedPct, hPct, prog, st, has, done };
}
const jpill = j => `<span class="pill jc jc-${j.st}">${t('jc_' + j.st)}</span>`;
const mgn = (p, r) => r ? Math.round(p / r * 100) + '%' : '·';
function jbar(label, est, act, fmt, sub = '') {
  const over = est > 0 && act > est + 0.005, w = est > 0 ? Math.min(100, act / est * 100) : (act > 0 ? 100 : 0), d = act - est;
  return `<div class="jr"><div class="jl"><b>${label}</b>${est > 0 ? `<span class="jd ${over ? 'neg' : 'pos'}">${over ? '+' + fmt(d) + ' ' + t('jcOver') : fmt(-d) + ' ' + t('jcLeft')}</span>` : act > 0 ? `<span class="jd">${t('jcNoEst')}</span>` : ''}</div>
  <div class="meter ${over ? 'over' : w >= 85 ? 'warn' : ''}"><i style="width:${w}%"></i></div>
  <div class="jn"><span>${t('jcEst')} <b>${est > 0 ? fmt(est) : '·'}</b></span><span>${t('jcReal')} <b>${fmt(act)}</b></span>${est > 0 ? `<span><b>${Math.round(act / est * 100)}%</b></span>` : ''}</div>${sub ? `<small class="sub">${sub}</small>` : ''}</div>`;
}
const dual = j => `<div class="dual" aria-hidden="true"><div class="meter thin prog"><i style="width:${j.prog}%"></i></div><div class="meter thin ${j.st === 'over' ? 'over' : j.st === 'watch' ? 'warn' : 'cost'}"><i style="width:${Math.min(100, j.usedPct)}%"></i></div></div>`;

function cCost() {
  const j = jc(cur), tg = j.tg || {};
  const reviewEst = cur.budget.reduce((a, x) => a + (x.est_cost != null && x.est_cost !== '' ? +x.est_cost : 0), 0);
  const tfld = (f, ph = '') => `<input type="number" step="any" inputmode="decimal" min="0" data-t="targets" data-id="${tg.id || ''}" data-f="${f}" value="${esc(tg[f] ?? '')}" placeholder="${esc(ph)}" aria-label="${esc(t('jf_' + f))}">`;
  const head = `<div class="card jchead jc-${j.st}"><div class="top2"><h2>${t('jcT')}</h2>${jpill(j)}</div>
    ${j.has ? `<div class="jbig"><div><small>${t(j.done ? 'jcProfitFinal' : 'jcProfitF')}</small><b class="${j.fProfit < 0 ? 'neg' : 'pos'}">${money(j.fProfit)}</b><em>${mgn(j.fProfit, j.rev)} ${t('rvaMargin')}</em></div><div><small>${t('jcProfitE')}</small><b>${money(j.estProfit)}</b><em>${mgn(j.estProfit, j.rev)} ${t('rvaMargin')}</em></div><div><small>${t('jcProg')}</small><b>${j.prog}%</b><em>${t('jcUsed').replace('{p}', Math.round(j.usedPct))}</em></div></div>
    ${dual(j)}<div class="legend2"><span><i class="sw p"></i>${t('jcProg')}</span><span><i class="sw c"></i>${t('jcCostUsed')}</span></div><p class="sub jwhy">${t('jcWhy_' + j.st)}</p>`
    : `<p class="sub">${t('jcNoneS')}</p>`}</div>`;
  const est = `<div class="card ed"><h2>${t('jcEstT')}</h2><p class="sub">${t('jcEstS')}</p><div class="grid2 jgrid">
    <label>${t('jf_est_mat')}${tfld('est_mat', reviewEst ? String(Math.round(reviewEst)) : '0')}</label>
    <label>${t('jf_est_hours')}${tfld('est_hours', '0')}</label>
    <label>${t('jf_labor_rate')}${tfld('labor_rate', String(coRate()))}<small class="hint">${t('jcRateHint').replace('{r}', money(coRate()))}</small></label>
    <label>${t('jf_est_sub')}${tfld('est_sub', '0')}<small class="hint">${t('jcSubHint')}</small></label></div>
    ${histSuggest(j)}${reviewEst ? `<p class="hint">${t('jcReviewEst').replace('{a}', money(reviewEst))}</p>` : ''}</div>`;
  const cmp = `<div class="card"><h2>${t('jcCmpT')}</h2><p class="sub">${t('jcContract')} <b>${money(j.rev)}</b></p>
    ${jbar(t('jcMat'), j.estMat, j.matAct, money)}
    ${jbar(t('jcHours'), j.estH, j.hrs, hfmt, j.hSrc === 'logs' ? t('jcFromLogs') : '')}
    ${jbar(t('jcLab').replace('{r}', money(j.rate)), j.estLab, j.labAct, money)}
    ${j.estSub || j.subAct ? jbar(t('jcSub'), j.estSub, j.subAct, money) : ''}
    ${jbar(t('jcTotal'), j.estCost, j.actCost, money)}</div>`;
  return j.has ? head + `<div class="jcol"><div>${cmp}</div><div>${siteCard()}${est}</div></div>` + hoursCard() : head + `<div class="jcol"><div>${est}</div><div>${cmp}${siteCard()}</div></div>` + hoursCard();
}

function hoursCard() {
  const te = (cur.time_entries || []).slice().sort((a, b) => String(b.work_date).localeCompare(String(a.work_date)) || String(b.created_at).localeCompare(String(a.created_at)));
  const mine = !staff(), rows = mine ? te.filter(x => x.user_id === me.user_id) : te;
  const by = {}; rows.forEach(x => { const r = by[x.user_id] = by[x.user_id] || { u: x.user_id, h: 0 }; r.h += +x.hours || 0; });
  const ppl = Object.values(by).sort((a, b) => b.h - a.h), mx = Math.max(1, ...ppl.map(x => x.h));
  const people = staff() ? team.filter(m => m.active) : [], p = cur.project;
  const def = people.some(m => m.user_id === p.assigned_to) ? p.assigned_to : me.user_id;
  return `<div class="card"><div class="top2"><h2>${t(mine ? 'hrsMine' : 'hrsT')}</h2>${rows.length ? `<b>${hfmt(sumBy(rows, x => x.hours))}</b>` : ''}</div><p class="sub">${t(mine ? 'hrsMineS' : 'hrsS')}</p>
  <form id="hrsf" class="hrsf">${staff() ? `<label>${t('hrsWho')}<select id="hr-who">${people.map(m => `<option value="${m.user_id}"${m.user_id === def ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>` : ''}
  <label>${t('date')}<input id="hr-date" type="date" value="${S.today()}" max="${S.today()}"></label>
  <label>${t('hrsH')}<input id="hr-h" type="number" step="0.25" min="0.25" max="24" inputmode="decimal" placeholder="8"></label>
  <label class="wide">${t('hrsNote')}<input id="hr-note" maxlength="500" placeholder="${t('hrsNotePh')}"></label>
  <button class="primary" type="submit">${t('hrsAdd')}</button></form>
  ${!mine && ppl.length ? `<div class="hbars2">${ppl.map(x => `<div class="hb"><span>${esc(nameOf(x.u) || '·')}</span><div class="meter"><i style="width:${x.h / mx * 100}%"></i></div><b>${hfmt(x.h)}</b></div>`).join('')}</div>` : ''}
  ${rows.length ? `<div class="hlist">${rows.slice(0, 12).map(x => `<div class="hrow"><time>${fdate(x.work_date)}</time><div><b>${x.hours ? hfmt(x.hours) : t('ckNow')}</b>${mine ? '' : ` · ${esc(nameOf(x.user_id) || '·')}`}${x.note ? `<small>${esc(x.note)}</small>` : ''}${clockLine(x)}</div>${staff() || x.user_id === me.user_id ? del('time_entries', x.id) : ''}</div>`).join('')}</div>${rows.length > 12 ? `<p class="sub">+${rows.length - 12}</p>` : ''}` : `<p class="sub">${t('hrsNone')}</p>`}</div>`;
}
const cHours = () => hoursCard();

/* team messages (internal, never shown to the client) */
let tmTo = '', dmFor = null;
const isUnread = m => m.from_user !== me.user_id && !(m.read_by || []).includes(me.user_id) && (!m.to_user || m.to_user === me.user_id);
const msgUnread = b => (b.team_msgs || []).filter(isUnread).length;
const allUnread = () => B.reduce((a, b) => a + msgUnread(b), 0);
const byTime = xs => xs.slice().sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
const projPeople = b => { const p = b.project, ids = new Set([p.assigned_to, ...(p.crew || []), ...team.filter(m => m.role === 'admin' || m.role === 'manager').map(m => m.user_id)].filter(Boolean)); return team.filter(m => m.active && ids.has(m.user_id)); };
function cTeam() {
  const ms = byTime(cur.team_msgs || []), ppl = projPeople(cur).filter(m => m.user_id !== me.user_id);
  if (tmTo && !ppl.some(m => m.user_id === tmTo)) tmTo = '';
  return `<div class="card"><h2>${t('teamT')}</h2><p class="sub">${t('teamS')}</p>
  ${ppl.length ? `<div class="tppl" role="group" aria-label="${t('to')}">${ppl.map(m => `<button class="tp${tmTo === m.user_id ? ' on' : ''}" data-tmto="${m.user_id}" aria-pressed="${tmTo === m.user_id}"><span class="av">${initial(m.name)}</span><span><b>${esc(m.name)}</b><small>${t('role_' + m.role)}</small></span></button>`).join('')}</div>` : ''}
  <div class="chat tchat" id="chat">${ms.map(m => `<div class="bub ${m.from_user === me.user_id ? 'me' : ''}${m.to_user ? ' dm' : ''}"><small>${esc(nameOf(m.from_user) || '·')} → ${m.to_user ? esc(m.to_user === me.user_id ? t('you') : nameOf(m.to_user) || '·') : t('everyone')} · ${ftime(m.created_at)}</small><p>${esc(m.body)}</p></div>`).join('') || `<p class="sub">${t('teamNone')}</p>`}</div>
  <form class="tsend" id="tmf"><label class="tto">${t('to')}<select id="tm-to"><option value="">${t('teamAll')}</option>${ppl.map(m => `<option value="${m.user_id}"${tmTo === m.user_id ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>
  <div class="sendrow"><textarea id="tm-body" rows="2" maxlength="2000" placeholder="${t('writeMsg')}" aria-label="${t('writeMsg')}"></textarea><button class="primary" type="submit">${t('send')}</button></div></form></div>`;
}

/* last thing someone did on a project */
function lastAct(b, uid) {
  const nm = nameOf(uid), ds = [
    ...(b.photos || []).filter(x => !uid || x.by_user === uid).map(x => x.taken_at || x.created_at),
    ...(b.time_entries || []).filter(x => !uid || x.user_id === uid).map(x => x.created_at),
    ...(b.daily_logs || []).filter(x => !uid || (nm && x.by_name === nm)).map(x => x.created_at),
    ...(b.team_msgs || []).filter(x => !uid || x.from_user === uid).map(x => x.created_at)].filter(Boolean).sort();
  return ds.length ? ds[ds.length - 1] : null;
}
const agoTxt = d => { if (!d) return t('noAct'); const n = Math.floor((Date.now() - new Date(d)) / 864e5); return n <= 0 ? t('today') : n === 1 ? t('yesterday') : t('daysAgo').replace('{n}', n); };
function crewProj(b, j, uid) {
  const id = b.project.id, la = lastAct(b, uid), stale = !la || Date.now() - new Date(la) > 3 * 864e5;
  return `<div class="cprow"><button class="cpmain" data-open="${id}" data-ctabgo="cost"><div class="cp1"><b>${esc(b.project.title || t('project'))}</b>${jpill(j)}</div>
  <div class="cp2"><span>${t('jcProg')} <b>${j.prog}%</b></span><span>${t('jcCostUsed')} <b>${j.has ? Math.round(j.usedPct) + '%' : '·'}</b></span><span>${t('jcHours')} <b>${hfmt(j.hrs)}${j.estH ? ' / ' + hfmt(j.estH) : ''}</b></span><span>${t('jcProfitF')} <b class="${j.fProfit < 0 ? 'neg' : ''}">${money(j.fProfit)}</b></span></div>
  ${dual(j)}<small class="sub${stale ? ' stale' : ''}">${t('lastAct')}: ${agoTxt(la)}</small></button>
  <div class="cpacts"><button class="btn2" data-open="${id}" data-ctabgo="team">${t('teamTab')}${msgUnread(b) ? ` <span class="badge">${msgUnread(b)}</span>` : ''}</button><button class="btn2" data-open="${id}" data-ctabgo="photos">${t('photosTab')}</button><button class="btn2" data-open="${id}" data-ctabgo="logs">${t('logsTab')}</button><button class="btn2" data-open="${id}" data-ctabgo="money">${t('rcT')}</button></div></div>`;
}
const dmForm = (m, bs) => bs.length ? `<form class="dmf" data-dmform="${m.user_id}"><label>${t('dmProj')}<select name="pid">${bs.map(b => `<option value="${b.project.id}">${esc(b.project.title || t('project'))}</option>`).join('')}</select></label>
  <textarea name="body" id="dm-body" rows="3" maxlength="2000" placeholder="${esc(t('dmPh').replace('{n}', (m.name || '').split(' ')[0]))}" aria-label="${t('writeMsg')}"></textarea>
  <div class="acts"><button class="btn2" type="button" data-dmfor="">${t('cancel')}</button><button class="primary" type="submit">${t('send')}</button></div></form>` : `<p class="hint">${t('crewNeedProj')}</p>`;
function crewView() {
  const AP = B.filter(b => rvOf(b.project) === 'approved' && stOf(b.project) !== 'done');
  const wk = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const card = (m, bs, rows = true) => {
    const hw = sumBy(B.flatMap(b => (b.time_entries || []).filter(x => x.user_id === m.user_id && x.work_date >= wk)), x => x.hours);
    const unr = B.reduce((a, b) => a + (b.team_msgs || []).filter(x => x.from_user === m.user_id && isUnread(x)).length, 0);
    const js = bs.map(b => ({ b, j: jc(b) })).sort((x, y) => ({ over: 0, watch: 1, ok: 2, none: 3 })[x.j.st] - ({ over: 0, watch: 1, ok: 2, none: 3 })[y.j.st]);
    const nOver = js.filter(x => x.j.st === 'over').length, nWatch = js.filter(x => x.j.st === 'watch').length;
    return `<div class="card crewcard"><div class="cch"><span class="av lg">${initial(m.name)}</span><div class="cci"><h2>${esc(m.name)}${unr ? ` <span class="badge" title="${t('unread')}">${unr}</span>` : ''}</h2>
    <small class="sub">${t('role_' + m.role)}${rows ? ` · ${bs.length} ${t(bs.length === 1 ? 'dProj1' : 'dProjN')} · ${hfmt(hw)} ${t('thisWk')}` : ''}</small>
    ${rows && (nOver || nWatch) ? `<div class="ccflags">${nOver ? `<span class="pill jc jc-over">${t('ccOver').replace('{n}', nOver)}</span>` : ''}${nWatch ? `<span class="pill jc jc-watch">${t('ccWatch').replace('{n}', nWatch)}</span>` : ''}</div>` : ''}</div>
    <button class="primary" data-dmfor="${dmFor === m.user_id ? '' : m.user_id}" aria-expanded="${dmFor === m.user_id}">${t('msgBtn')}</button></div>
    ${dmFor === m.user_id ? dmForm(m, bs) : ''}
    ${rows ? js.map(({ b, j }) => crewProj(b, j, m.user_id)).join('') || `<p class="sub">${t('crewNoProj')}</p>` : ''}</div>`;
  };
  const cs = contractors().map(m => ({ m, bs: AP.filter(b => b.project.assigned_to === m.user_id || (b.project.crew || []).includes(m.user_id)) }));
  const un = AP.filter(b => !b.project.assigned_to), mgrs = team.filter(m => m.active && m.role === 'manager' && m.user_id !== me.user_id);
  return `<div class="secthead"><h1>${t('crewT')}</h1></div><p class="sub">${t('crewS')}</p>
  <div class="legend2 top"><span><i class="sw p"></i>${t('jcProg')}</span><span><i class="sw c"></i>${t('jcCostUsed')}</span></div>
  <div class="crewgrid">${cs.length ? cs.map(x => card(x.m, x.bs)).join('') : `<div class="card"><p class="sub">${t('crewNone')}</p></div>`}
  ${un.length ? `<div class="card crewcard"><div class="cch"><span class="av lg">?</span><div class="cci"><h2>${t('unassigned')}</h2><small class="sub">${un.length} ${t(un.length === 1 ? 'dProj1' : 'dProjN')}</small></div></div>${un.map(b => crewProj(b, jc(b))).join('')}</div>` : ''}</div>
  ${mgrs.length ? `<h2 class="sech">${t('crewMgrs')}</h2>${mgrs.map(m => card(m, AP, false)).join('')}` : ''}`;
}

function inboxRows(max = 50) {
  return B.map(b => { const ms = byTime(b.team_msgs || []); return { b, last: ms[ms.length - 1], n: msgUnread(b) }; }).filter(x => x.last)
    .sort((a, b) => (b.n > 0) - (a.n > 0) || String(b.last.created_at).localeCompare(String(a.last.created_at))).slice(0, max)
    .map(x => `<button class="alrow inrow${x.n ? ' new' : ''}" data-open="${x.b.project.id}" data-ctabgo="team"><span><b>${esc(x.b.project.title || t('project'))}${x.n ? ` <span class="badge">${x.n}</span>` : ''}</b><small>${esc(nameOf(x.last.from_user) || '·')}: ${esc(x.last.body.slice(0, 110))}</small></span><time>${ftime(x.last.created_at)}</time></button>`).join('');
}
function inboxView() {
  const rows = inboxRows();
  return `<div class="secthead"><h1>${t('inboxT')}</h1></div><p class="sub">${t('inboxS')}</p><div class="card">${rows || `<p class="sub">${t('teamNone')}</p>`}</div>`;
}

/* project overview additions */
function jcMini(j) {
  return `<button class="card jcmini jc-${j.st}" data-ctab="cost"><span class="top2"><b class="h2">${t('jcT')}</b>${jpill(j)}</span>
  ${j.has ? `${dual(j)}<span class="cp2"><span>${t('jcProg')} <b>${j.prog}%</b></span><span>${t('jcCostUsed')} <b>${Math.round(j.usedPct)}%</b></span><span>${t('jcHours')} <b>${hfmt(j.hrs)}${j.estH ? ' / ' + hfmt(j.estH) : ''}</b></span><span>${t('jcProfitF')} <b class="${j.fProfit < 0 ? 'neg' : 'pos'}">${money(j.fProfit)}</b></span></span>` : `<span class="sub">${t('jcNoneS')}</span>`}
  <span class="more">${t(j.has ? 'jcOpen' : 'jcSet')} →</span></button>`;
}
function allCard() {
  const phs = allPhotos(cur), ph = phs.slice().sort((a, b) => String(b.taken_at || b.created_at).localeCompare(String(a.taken_at || a.created_at))).slice(0, 8);
  const docs = cur.documents.filter(x => x.status !== 'void').sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  const rc = expSorted().filter(e => e.receipt), lg = (cur.daily_logs || []).slice().sort((a, b) => String(b.log_date).localeCompare(String(a.log_date)))[0];
  const tm = byTime(cur.team_msgs || []).pop();
  const sec = (title, n, tab, body) => `<section><div class="top2"><h3>${title}${n !== '' ? ` <small>${n}</small>` : ''}</h3><button class="lnk" data-ctab="${tab}">${t('seeAll')} →</button></div>${body}</section>`;
  return `<div class="card allc"><h2>${t('allT')}</h2><div class="allg">
  ${sec(t('photosTab'), phs.length, 'photos', ph.length ? `<div class="thumbs">${ph.map(x => x.media === 'video' ? `<button class="th vth" data-vv="${esc(x.path)}" aria-label="${t('playVideo')}"><video src="${esc(API.photoUrl(x.path))}#t=0.1" preload="metadata" muted playsinline></video><span class="play" aria-hidden="true"></span></button>` : `<button class="th" data-pv="${esc(x.id)}" aria-label="${t('open')}"><img src="${esc(API.photoUrl(x.path))}" alt="${esc(x.caption || '')}" loading="lazy"></button>`).join('')}</div>` : `<p class="sub">${t('noPhotos')}</p>`)}
  ${sec(t('docs'), docs.length, 'docs', docs.length ? docs.slice(0, 4).map(x => `<div class="mini"><span>${t('doc_' + x.kind)}</span><span class="pill">${x.sign_status ? t('es_' + x.sign_status) : t('ds_' + x.status)}</span></div>`).join('') : `<p class="sub">${t('none')}</p>`)}
  ${sec(t('rcT'), '', 'money', `<p class="sub">${t('rcOf').replace('{a}', rc.length).replace('{b}', cur.expenses.length)}</p>${rc.slice(0, 4).map(e => `<div class="mini"><span>${esc(e.vendor || e.description || '·')} · ${money(e.amount)}</span><button class="lnk" data-rcv="${esc(e.receipt)}">${t('viewReceipt')}</button></div>`).join('')}`)}
  ${sec(t('lastLog'), '', 'logs', lg ? `<p class="mini2"><b>${fdate(lg.log_date)}${lg.by_name ? ' · ' + esc(lg.by_name) : ''}${+lg.hours ? ' · ' + hfmt(lg.hours) : ''}</b><span>${esc((lg.work_done || '').slice(0, 160))}</span>${lg.issues ? `<span class="neg">${esc(lg.issues.slice(0, 120))}</span>` : ''}</p>` : `<p class="sub">${t('none')}</p>`)}
  ${sec(t('lastMsg'), msgUnread(cur) ? `<span class="badge">${msgUnread(cur)}</span>` : '', 'team', tm ? `<p class="mini2"><b>${esc(nameOf(tm.from_user) || '·')} · ${ftime(tm.created_at)}</b><span>${esc(tm.body.slice(0, 160))}</span></p>` : `<p class="sub">${t('teamNone')}</p>`)}
  </div></div>`;
}

/* contractor home: unread team messages */
function crewHomeExtra() {
  const n = allUnread(), wk = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const hw = sumBy(B.flatMap(b => (b.time_entries || []).filter(x => x.user_id === me.user_id && x.work_date >= wk)), x => x.hours);
  const rows = inboxRows(4);
  return `${rows ? `<div class="card"><div class="top2"><h2>${t('teamT')}${n ? ` <span class="badge">${n}</span>` : ''}</h2></div>${rows}</div>` : ''}
  <div class="kpis"><div class="kpi"><small>${t('hrsMine')}</small><b>${hfmt(hw)}</b><em>${t('thisWk')}</em></div></div>`;
}

/* mark as read once the chat is on screen */
let readBusy = false;
function v8After() {
  if (view !== 'project' || ctab !== 'team' || !cur || readBusy || !msgUnread(cur)) return;
  readBusy = true; const b = cur;
  (b.team_msgs || []).forEach(m => { if (isUnread(m)) m.read_by = [...(m.read_by || []), me.user_id]; });
  Promise.resolve(API.msgsRead ? API.msgsRead(b.project.id) : null).catch(() => {}).finally(() => { readBusy = false; });
  setTimeout(render, 0);
}

app.addEventListener('submit', async e => {
  const f = e.target, id = f.id, dm = f.dataset ? f.dataset.dmform : undefined;
  if (id !== 'hrsf' && id !== 'tmf' && dm === undefined) return; e.preventDefault();
  const sb = f.querySelector('[type=submit]'); if (f.dataset.busy) return; f.dataset.busy = '1'; if (sb) sb.disabled = true;
  try {
    if (id === 'hrsf') {
      const h = +$('#hr-h').value; if (!(h > 0 && h <= 24)) { S.toast(t('hrsBad')); return $('#hr-h').focus(); }
      const row = await API.insert('time_entries', { project_id: cur.project.id, user_id: staff() ? $('#hr-who').value : me.user_id, work_date: $('#hr-date').value || S.today(), hours: h, note: $('#hr-note').value.trim() });
      cur.time_entries.push(row); render(); S.toast(t('hrsOk').replace('{h}', hfmt(h)));
    } else if (id === 'tmf') {
      const body = $('#tm-body').value.trim(); if (!body) return $('#tm-body').focus();
      const to = $('#tm-to').value || null;
      const row = await API.insert('team_msgs', { project_id: cur.project.id, from_user: me.user_id, to_user: to, body });
      cur.team_msgs.push(row); tmTo = to || ''; render(); $('#tm-body')?.focus();
    } else {
      const fd = new FormData(f), pid = fd.get('pid'), body = String(fd.get('body') || '').trim(); if (!body) return $('#dm-body')?.focus();
      const row = await API.insert('team_msgs', { project_id: pid, from_user: me.user_id, to_user: dm, body });
      const b = B.find(x => x.project.id === pid); if (b) b.team_msgs.push(row);
      dmFor = null; render(); S.toast(t('dmSent').replace('{n}', nameOf(dm)));
    }
  } catch (x) { fail(x); } finally { delete f.dataset.busy; if (sb && sb.isConnected) sb.disabled = false; }
});
const syncTo = () => { const s = $('#tm-to'); if (s) s.value = tmTo; document.querySelectorAll('[data-tmto]').forEach(b => { const on = b.dataset.tmto === tmTo; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); };
app.addEventListener('click', e => {
  const n = e.target.closest && e.target.closest('[data-tmto],[data-dmfor]'); if (!n) return;
  if (n.dataset.tmto !== undefined) { tmTo = tmTo === n.dataset.tmto ? '' : n.dataset.tmto; syncTo(); $('#tm-body')?.focus(); }
  else { dmFor = n.dataset.dmfor || null; render(); if (dmFor) $('#dm-body')?.focus(); }
});
app.addEventListener('change', e => { if (e.target.id === 'tm-to') { tmTo = e.target.value; syncTo(); } });

/* new team messages arrive without reloading */
setInterval(async () => {
  if (document.visibilityState !== 'visible' || !me || !API.listMsgs || (view !== 'home' && view !== 'project')) return;
  try {
    const ms = await API.listMsgs(), by = {}; ms.forEach(m => (by[m.project_id] = by[m.project_id] || []).push(m));
    let changed = false;
    B.forEach(b => { const nx = by[b.project.id] || [], old = b.team_msgs || [];
      if (nx.length !== old.length || nx.some(m => { const o = old.find(x => x.id === m.id); return !o || (o.read_by || []).length !== (m.read_by || []).length; })) { b.team_msgs = nx; changed = true; } });
    if (!changed) return;
    const a = document.activeElement, typing = (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) || [...document.querySelectorAll('textarea')].some(x => x.value.trim());
    if (!typing) render();
  } catch (_) {}
}, 30000);

S.addText({costTab:'Costo vs estimado',teamTab:'Equipo',g_team:'Equipo',hoursTab:'Horas',hv_crew:'Por contratista',hv_inbox:'Mensajes',
jc_none:'Sin estimado',jc_ok:'Va bien',jc_watch:'Vigilar',jc_over:'Sobre el estimado',jcT:'Costo vs estimado',jcProfitF:'Ganancia proyectada',jcProfitFinal:'Ganancia final',jcProfitE:'Ganancia estimada al inicio',jcProg:'Avance',jcUsed:'{p}% del costo estimado usado',
jcWhy_ok:'El gasto y las horas van de acuerdo con el avance de la obra.',jcWhy_watch:'El presupuesto se está usando más rápido de lo que avanza la obra. Pregúntale al equipo qué está pasando.',jcWhy_over:'Ya se pasó del costo o de las horas estimadas. Cada dólar de más sale de la ganancia.',jcWhy_none:'',
jcNoneS:'Pon el costo estimado de materiales y las horas de mano de obra para comparar contra lo real.',jcSet:'Poner el estimado',jcOpen:'Ver costo vs estimado',jcEstT:'Estimado del proyecto',jcEstS:'Lo que calculas que te va a costar. Se guarda solo.',
jf_est_mat:'Materiales y gastos ($)',jf_est_hours:'Horas de mano de obra',jf_labor_rate:'Costo por hora ($)',jf_est_sub:'Subcontratos y nómina ($)',jcRateHint:'Vacío = el de la empresa ({r}/h)',jcSubHint:'Lo que registras como gasto con categoría Subcontratistas o Sueldos de empleados. Si a la cuadrilla ya la pagas así, deja las horas fuera del costo (costo por hora en 0) para no contarla dos veces.',jcReviewEst:'En la revisión del presupuesto calculaste un costo total de {a}.',
jcCmpT:'Estimado vs real',jcContract:'Contrato',jcMat:'Materiales y gastos',jcHours:'Horas',jcLab:'Mano de obra ({r}/h)',jcSub:'Subcontratos y nómina',jcTotal:'Costo total',jcEst:'Estimado',jcReal:'Real',jcOver:'de más',jcLeft:'disponible',jcNoEst:'sin estimado',
jcFromLogs:'Tomado de la bitácora diaria (todavía no hay horas registradas por persona).',jcCostUsed:'Costo usado',
hrsT:'Horas trabajadas',hrsS:'Cada quien registra sus horas desde su celular. Aquí ves el total por persona.',hrsMine:'Mis horas',hrsMineS:'Registra las horas que trabajaste en este proyecto.',hrsWho:'Quién',hrsH:'Horas',hrsNote:'Qué se hizo (opcional)',hrsNotePh:'Ej. drywall en la cocina',hrsAdd:'Registrar horas',hrsNone:'Todavía no hay horas registradas.',hrsBad:'Pon entre 0.25 y 24 horas.',hrsOk:'{h} registradas',
teamT:'Mensajes del equipo',teamS:'Solo los ve el equipo de C Plus, nunca el cliente. Toca a una persona para escribirle solo a ella.',teamNone:'Todavía no hay mensajes.',teamAll:'Todos en el proyecto',to:'Para',you:'ti',msgBtn:'Mensaje',
crewT:'Proyectos por contratista',crewS:'Cómo va cada quien. Barra azul = avance de la obra; barra naranja = costo usado. Si la naranja va más adelante, se está gastando más rápido de lo que avanza.',thisWk:'esta semana',crewNoProj:'Sin proyectos activos.',crewNone:'Todavía no hay contratistas en el equipo. Agrégalos en Ajustes.',crewNeedProj:'Asígnale un proyecto para poder escribirle.',crewMgrs:'Gerentes de proyecto',
dmProj:'Sobre el proyecto',dmPh:'Escríbele a {n}...',dmSent:'Mensaje enviado a {n}',lastAct:'Última actividad',noAct:'sin actividad',today:'hoy',yesterday:'ayer',daysAgo:'hace {n} días',ccOver:'{n} sobre el estimado',ccWatch:'{n} para vigilar',
inboxT:'Mensajes del equipo',inboxS:'Conversaciones con contratistas y gerentes, por proyecto. Lo nuevo sale primero.',allT:'Todo del proyecto',seeAll:'Ver todo',rcT:'Recibos',rcOf:'{a} de {b} gastos tienen recibo',lastLog:'Última bitácora',lastMsg:'Último mensaje del equipo',
laborRate:'Costo por hora de mano de obra ($)',laborHint:'El costo por hora convierte las horas registradas en dinero. Cada proyecto puede tener el suyo.',
dJcT:'Estimado vs real',dJcS:'Proyectos activos con estimado: la ganancia que esperabas contra la que va a quedar si siguen así.',dJcE:'Ganancia estimada',dJcF:'Ganancia proyectada',dJcNoEst:'{n} proyecto(s) activo(s) sin estimado. Ponlo en Costo vs estimado de cada proyecto.',dOfEst:'del costo estimado usado',
dProjS:'Ganancia proyectada = contrato menos el costo estimado (o lo gastado, si ya es mayor).',
pushWhyCrew:'Te avisamos cuando te asignen un proyecto o una tarea, o te escriban del equipo.',pushWhyStaff:'Te avisamos cuando llegue un proyecto para revisar, un gasto pase el 90% del presupuesto, alguien del equipo o un cliente mande mensaje, entre una solicitud de cotización o la cuadrilla llene la bitácora.'
}, {costTab:'Cost vs estimate',teamTab:'Team',g_team:'Team',hoursTab:'Hours',hv_crew:'By contractor',hv_inbox:'Messages',
jc_none:'No estimate',jc_ok:'On track',jc_watch:'Watch',jc_over:'Over estimate',jcT:'Cost vs estimate',jcProfitF:'Projected profit',jcProfitFinal:'Final profit',jcProfitE:'Profit estimated at start',jcProg:'Progress',jcUsed:'{p}% of estimated cost used',
jcWhy_ok:'Spending and hours are in line with the progress of the job.',jcWhy_watch:'The budget is being used faster than the job is moving. Ask the team what is going on.',jcWhy_over:'It is already past the estimated cost or hours. Every extra dollar comes out of profit.',jcWhy_none:'',
jcNoneS:'Enter the estimated material cost and labor hours to compare them with the real numbers.',jcSet:'Set the estimate',jcOpen:'See cost vs estimate',jcEstT:'Project estimate',jcEstS:'What you expect it to cost you. Saves automatically.',
jf_est_mat:'Materials and expenses ($)',jf_est_hours:'Labor hours',jf_labor_rate:'Cost per hour ($)',jf_est_sub:'Subcontracts and payroll ($)',jcRateHint:'Empty = company rate ({r}/h)',jcSubHint:'What you record as expenses in the Subcontractors or Employee wages category. If you already pay the crew that way, keep hours out of the cost (cost per hour 0) so it is not counted twice.',jcReviewEst:'In the budget review you estimated a total cost of {a}.',
jcCmpT:'Estimate vs actual',jcContract:'Contract',jcMat:'Materials and expenses',jcHours:'Hours',jcLab:'Labor ({r}/h)',jcSub:'Subcontracts and payroll',jcTotal:'Total cost',jcEst:'Estimate',jcReal:'Actual',jcOver:'over',jcLeft:'left',jcNoEst:'no estimate',
jcFromLogs:'Taken from the daily log (no hours logged per person yet).',jcCostUsed:'Cost used',
hrsT:'Hours worked',hrsS:'Everyone logs their hours from their phone. Here you see the total per person.',hrsMine:'My hours',hrsMineS:'Log the hours you worked on this project.',hrsWho:'Who',hrsH:'Hours',hrsNote:'What was done (optional)',hrsNotePh:'E.g. kitchen drywall',hrsAdd:'Log hours',hrsNone:'No hours logged yet.',hrsBad:'Enter between 0.25 and 24 hours.',hrsOk:'{h} logged',
teamT:'Team messages',teamS:'Only the C Plus team sees these, never the client. Tap a person to write only to them.',teamNone:'No messages yet.',teamAll:'Everyone on the project',to:'To',you:'you',msgBtn:'Message',
crewT:'Projects by contractor',crewS:'How everyone is doing. Blue bar = job progress; orange bar = cost used. If the orange one is ahead, money is going out faster than the work moves.',thisWk:'this week',crewNoProj:'No active projects.',crewNone:'No contractors on the team yet. Add them in Settings.',crewNeedProj:'Assign them a project to message them.',crewMgrs:'Project managers',
dmProj:'About the project',dmPh:'Write to {n}...',dmSent:'Message sent to {n}',lastAct:'Last activity',noAct:'no activity',today:'today',yesterday:'yesterday',daysAgo:'{n} days ago',ccOver:'{n} over estimate',ccWatch:'{n} to watch',
inboxT:'Team messages',inboxS:'Conversations with contractors and managers, by project. New ones first.',allT:'Everything on this project',seeAll:'See all',rcT:'Receipts',rcOf:'{a} of {b} expenses have a receipt',lastLog:'Latest daily log',lastMsg:'Latest team message',
laborRate:'Labor cost per hour ($)',laborHint:'The cost per hour turns logged hours into money. Each project can have its own.',
dJcT:'Estimate vs actual',dJcS:'Active projects with an estimate: the profit you expected versus where it is heading.',dJcE:'Estimated profit',dJcF:'Projected profit',dJcNoEst:'{n} active project(s) without an estimate. Add it in Cost vs estimate on each project.',dOfEst:'of estimated cost used',
dProjS:'Projected profit = contract minus the estimated cost (or what was spent, if higher).',
pushWhyCrew:'We let you know when you are assigned a project or a task, or someone on the team writes to you.',pushWhyStaff:'We let you know when a project arrives for review, an expense passes 90% of a budget, a teammate or client sends a message, a quote request comes in or the crew fills in the daily log.'
});

/* ---------- v9: aprobación de gastos, entrada con ubicación, resumen semanal, costo real por tipo de trabajo, historial ---------- */
const OPEN = () => B.flatMap(b => (b.time_entries || []).filter(x => x.user_id === (me && me.user_id) && x.clock_in && !x.clock_out).map(x => ({ x, b })))[0] || null;
const hm = d => new Date(d).toLocaleTimeString(LOC(), { hour: 'numeric', minute: '2-digit' });
const distTxt = m => m == null ? '' : m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km';
const NEAR = 300;
const distPill = (m, label) => m == null ? `<span class="pill gp">${label}: ${t('ckNoLoc')}</span>` : `<span class="pill gp ${m <= NEAR ? 'gp-ok' : 'gp-far'}">${label}: ${m <= NEAR ? t('ckAtSite') : t('ckAway').replace('{d}', distTxt(m))}</span>`;

/* toast when an expense needs approval, whatever screen created it */
{ const ins = API.insert; API.insert = async (tb, row) => { const r = await ins(tb, row); if (tb === 'expenses' && r && r.approval === 'pending') setTimeout(() => S.toast(t('apxPendingToast').replace('{a}', money(settings.approve_over ?? 500))), 700); return r; }; }

/* ----- approvals ----- */
const pendingExp = () => B.flatMap(b => (b.expenses || []).filter(e => e.approval === 'pending').map(e => ({ e, b })));
function approvalsCard(only) {
  const xs = pendingExp().filter(x => !only || x.b === only); if (!xs.length) return '';
  return `<div class="card apx"><div class="top2"><h2>${t('apxT')} <span class="badge">${xs.length}</span></h2></div><p class="sub">${t(isAdmin() ? 'apxS' : 'apxSMgr').replace('{a}', money(settings.approve_over ?? 500))}</p>
  ${xs.map(({ e, b }) => `<div class="apxrow"><div><b>${money(e.amount)} · ${esc(e.vendor || e.description || '·')}</b><small>${esc(e.description || '')}${only ? '' : ' · ' + esc(b.project.title || '')} · ${fdate(e.spent_on)}${e.created_by ? ' · ' + esc(nameOf(e.created_by)) : ''}</small></div>
  <div class="acts">${e.receipt ? `<button class="btn2" data-rcv="${esc(e.receipt)}">${t('viewReceipt')}</button>` : ''}${isAdmin() ? `<button class="btn2 danger" data-apx="${e.id}:rejected">${t('apxNo')}</button><button class="primary" data-apx="${e.id}:approved">${t('apxYes')}</button>` : `<span class="pill jc jc-watch">${t('apx_pending')}</span>`}</div></div>`).join('')}</div>`;
}
const apxPill = e => e.approval === 'pending' ? `<span class="pill jc jc-watch">${t('apx_pending')}</span>` : e.approval === 'rejected' ? `<span class="pill jc jc-over" title="${esc(e.approval_note || '')}">${t('apx_rejected')}</span>` : '';

/* ----- clock in / out ----- */
async function siteFor(b) {
  const p = b.project; if (p.site_lat != null) return true;
  if (!p.address) return false;
  try {
    const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&q=' + encodeURIComponent(p.address + ', Utah'), { headers: { 'Accept-Language': 'en' } });
    const j = await r.json(); if (!j[0]) return false;
    const lat = +(+j[0].lat).toFixed(6), lng = +(+j[0].lon).toFixed(6);
    await API.setSite(p.id, lat, lng); p.site_lat = lat; p.site_lng = lng; return true;
  } catch (_) { return false; }
}
function clockCard(b) {
  const o = OPEN(); const here = o && o.b === b;
  if (o && !here) return `<div class="card ck ck-else"><b>${t('ckElse').replace('{p}', esc(o.b.project.title || ''))}</b><button class="btn2" data-open="${o.b.project.id}" data-ctabgo="hours">${t('ckGo')}</button></div>`;
  if (!here) return `<div class="card ck"><div><b>${t('ckT')}</b><small class="sub">${t('ckS')}</small></div><button class="primary ckbtn" data-ckin="${b.project.id}">${t('ckIn')}</button></div>`;
  const long = Date.now() - new Date(o.x.clock_in) > 12 * 36e5;
  return `<div class="card ck ck-on"><div><b>${t('ckOn').replace('{t}', hm(o.x.clock_in))}</b><small class="sub">${t('ckOnS').replace('{h}', hfmt((Date.now() - new Date(o.x.clock_in)) / 36e5))}</small>${distPill(o.x.in_dist, t('ckInL'))}</div>
  ${long ? `<form class="ckfix" id="ckfix"><label>${t('ckForgot')}<input type="time" id="ck-out" value="${new Date(new Date(o.x.clock_in).getTime() + 8 * 36e5).toTimeString().slice(0, 5)}"></label><button class="primary" type="submit">${t('ckOut')}</button></form>` : `<button class="primary ckbtn out" data-ckout="${o.x.id}">${t('ckOut')}</button>`}</div>`;
}
function clockBanner() {
  const o = OPEN(); if (!o) return '';
  return `<button class="card ck ck-on bn" data-open="${o.b.project.id}" data-ctabgo="hours"><span><b>${t('ckOnP').replace('{p}', esc(o.b.project.title || '')).replace('{t}', hm(o.x.clock_in))}</b><small class="sub">${t('ckTapOut')}</small></span><span aria-hidden="true">→</span></button>`;
}
function siteCard() {
  const p = cur.project, maps = p.site_lat != null ? `https://maps.google.com/?q=${p.site_lat},${p.site_lng}` : '';
  return `<div class="card site"><div><b>${t('siteT')}</b><small class="sub">${p.site_lat != null ? t('siteOk') : t('siteNo')}</small></div><div class="acts">${maps ? `<a class="btn2" href="${maps}" target="_blank" rel="noopener">${t('openMaps')}</a>` : ''}<button class="btn2" data-siteaddr>${t('siteAddr')}</button><button class="btn2" data-sitehere>${t('siteHere')}</button></div></div>`;
}
const clockLine = x => x.clock_in ? `<small class="ckline">${hm(x.clock_in)} → ${x.clock_out ? hm(x.clock_out) : t('ckNow')} ${distPill(x.in_dist, t('ckInL'))}${x.clock_out ? ' ' + distPill(x.out_dist, t('ckOutL')) : ''}</small>` : '';

/* ----- real cost by type of work (finished jobs) ----- */
function costHistory() {
  const done = B.filter(b => rvOf(b.project) === 'approved' && stOf(b.project) === 'done').map(b => ({ b, j: jc(b) })).filter(x => x.j.rev > 0);
  const g = {}; done.forEach(x => { const k = x.b.project.service || 'other', r = g[k] = g[k] || { k, n: 0, rev: 0, cost: 0, mat: 0, sub: 0, hrs: 0, lab: 0, est: 0, estN: 0, act: 0 };
    r.n++; r.rev += x.j.rev; r.cost += x.j.actCost; r.mat += x.j.matAct; r.sub += x.j.subAct; r.hrs += x.j.hrs; r.lab += x.j.labAct; if (x.j.has) { r.est += x.j.estCost; r.act += x.j.actCost; r.estN++; } });
  return Object.values(g).map(r => ({ ...r, marg: (r.rev - r.cost) / r.rev * 100, matP: r.mat / r.rev, subP: r.sub / r.rev, hPer1k: r.hrs / (r.rev / 1000), over: r.est ? (r.act / r.est - 1) * 100 : null })).sort((a, b) => b.n - a.n || b.rev - a.rev);
}
function priceCard() {
  const H = costHistory();
  return `<div class="card"><h2>${t('pxT')}</h2><p class="sub">${t('pxS')}</p>
  ${H.length ? `<div class="mscroll" tabindex="0" role="region" aria-label="${t('pxT')}"><table class="mtab pxtab"><thead><tr><th>${t('service')}</th><th>${t('pxJobs')}</th><th>${t('pxMargin')}</th><th>${t('pxMat')}</th><th>${t('pxHours')}</th><th>${t('pxSub')}</th><th>${t('pxOver')}</th></tr></thead><tbody>
  ${H.map(r => `<tr><td><b>${t('svc_' + r.k)}</b><small>${money(r.rev / r.n)} ${t('pxAvg')}</small></td><td>${r.n}</td><td class="${r.marg < 10 ? 'neg' : ''}">${Math.round(r.marg)}%</td><td>${Math.round(r.matP * 100)}%</td><td>${hfmt(r.hPer1k)}</td><td>${Math.round(r.subP * 100)}%</td><td class="${r.over > 5 ? 'neg' : ''}">${r.over == null ? '·' : (r.over > 0 ? '+' : '') + Math.round(r.over) + '%'}</td></tr>`).join('')}</tbody></table></div><p class="hint">${t('pxHint')}</p>` : `<p class="sub">${t('pxNone')}</p>`}</div>`;
}
function histSuggest(j) {
  const H = costHistory(); if (!H.length) return '';
  const svc = cur.project.service || 'other', own = H.find(r => r.k === svc);
  const r = own || H.reduce((a, x) => ({ k: 'all', n: a.n + x.n, rev: a.rev + x.rev, mat: a.mat + x.mat, sub: a.sub + x.sub, hrs: a.hrs + x.hrs, cost: a.cost + x.cost }), { n: 0, rev: 0, mat: 0, sub: 0, hrs: 0, cost: 0 });
  const k = j.rev / r.rev, sm = Math.round(r.mat * k), sh = Math.round(r.hrs * k), ss = Math.round(r.sub * k);
  return `<div class="hsug"><b>${t(own ? 'pxSug' : 'pxSugAll').replace('{n}', r.n).replace('{s}', t('svc_' + svc))}</b>
  <span>${t('jcMat')} ${money(sm)} · ${t('jcHours')} ${hfmt(sh)} · ${t('jcSub')} ${money(ss)} · ${t('pxMargin')} ${Math.round((r.rev - r.cost) / r.rev * 100)}%</span>
  <button class="btn2" data-usehist="${sm}:${sh}:${ss}">${t('pxUse')}</button></div>`;
}
async function setTargets(patch) {
  const tg = (cur.targets || [])[0];
  if (tg) Object.assign(tg, await API.update('targets', tg.id, patch));
  else cur.targets.push(await API.insert('targets', { project_id: cur.project.id, ...patch }));
}

/* ----- weekly summary (same numbers as the Monday email) ----- */
function weekCard() {
  const wk = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10), today = S.today();
  const rev = sumBy(B.flatMap(b => b.payments.filter(p => String(p.paid_on) >= wk)), p => p.amount);
  const spent = sumBy(B.flatMap(b => b.expenses.filter(e => String(e.spent_on) >= wk)), e => e.amount);
  const AP = B.filter(b => rvOf(b.project) === 'approved' && stOf(b.project) !== 'done').map(b => jc(b));
  const late = B.flatMap(b => (b.invoices || []).filter(i => i.status === 'sent' && String(i.due_on) < today));
  const hrs = {}; B.forEach(b => (b.time_entries || []).filter(x => x.hours && x.work_date >= wk).forEach(x => hrs[x.user_id] = (hrs[x.user_id] || 0) + +x.hours));
  const hr = Object.entries(hrs).sort((a, b) => b[1] - a[1]);
  const tile = (l, v, cls = '', e = '') => `<div class="kpi dk ${cls}"><small>${l}</small><b>${v}</b>${e ? `<em>${e}</em>` : ''}</div>`;
  return `<div class="card wkc"><div class="top2"><h2>${t('wkT')}</h2>${isAdmin() ? `<button class="btn2" data-wktest>${t('wkSend')}</button>` : ''}</div><p class="sub">${t('wkS')}</p>
  <div class="kpis dkpis">${tile(t('dCollected'), money(rev))}${tile(t('dSpent'), money(spent))}${tile(t('dNet'), money(rev - spent), rev - spent < 0 ? 'neg' : 'pos')}
  ${tile(t('jc_over'), String(AP.filter(j => j.st === 'over').length), AP.some(j => j.st === 'over') ? 'neg' : '', t('dProjN'))}${tile(t('apxT'), String(pendingExp().length), pendingExp().length ? 'neg' : '')}${tile(t('dLateInvN'), String(late.length), late.length ? 'neg' : '', money(sumBy(late, i => i.amount)))}</div>
  ${hr.length ? `<div class="hbars2">${hr.map(([u, h]) => `<div class="hb"><span>${esc(nameOf(u) || '·')}</span><div class="meter"><i style="width:${h / hr[0][1] * 100}%"></i></div><b>${hfmt(h)}</b></div>`).join('')}</div>` : ''}</div>`;
}

/* ----- change history (admins) ----- */
let audit = {}; // key: project id or '*'
const TBL = { projects: 'auProject', expenses: 'auExpense', payments: 'auPayment', invoices: 'auInvoice', budget: 'auBudget', targets: 'auTargets', change_orders: 'auChange', documents: 'auDoc', time_entries: 'auHours', items: 'auItem', milestones: 'auMilestone', team: 'auTeam', settings: 'auSettings' };
const MONEYF = ['amount', 'contract_amount', 'est_cost', 'est_mat', 'est_sub', 'labor_rate', 'price', 'approve_over', 'total', 'sales_tax'];
const tr1 = v => { for (const pre of ['st_', 'rv_', 'ds_', 'inv_', 'apx_', 'es_', 'role_', 'svc_', 'tc_']) { const x = t(pre + v); if (x && x !== pre + v) return esc(x); } return null; };
const fv = (k, v) => typeof v === 'string' && /^(status|review_status|approval|sign_status|role|service|tax_cat|kind)$/.test(k) && tr1(v) ? tr1(v) : v === null || v === undefined || v === '' ? '∅' : MONEYF.includes(k) && isFinite(+v) ? money(+v) : typeof v === 'boolean' ? (v ? '✓' : '✕') : /^\d{4}-\d\d-\d\dT/.test(String(v)) ? ftime(v) : /^[0-9a-f-]{36}$/.test(String(v)) ? esc(nameOf(v) || '…') : Array.isArray(v) ? esc(v.map(x => nameOf(x) || x).join(', ')) : esc(String(v).slice(0, 80));
const fl = k => { const x = t('f_' + k); return x && x !== 'f_' + k ? x : k.replace(/_/g, ' '); };
function auRow(r, showProj) {
  const pt = showProj && r.project_id ? (B.find(b => b.project.id === r.project_id) || {}).project : null;
  const what = r.action === 'update' ? Object.entries(r.changes).slice(0, 6).map(([k, [o, n]]) => `<li><b>${esc(fl(k))}</b>: ${fv(k, o)} → ${fv(k, n)}</li>`).join('')
    : `<li>${esc(['description', 'title', 'vendor', 'number', 'category', 'name', 'note'].map(k => r.changes[k]).filter(Boolean)[0] || '')}${r.changes.amount != null ? ' · ' + money(+r.changes.amount) : r.changes.hours != null ? ' · ' + hfmt(r.changes.hours) : ''}</li>`;
  return `<div class="aurow au-${r.action}"><time>${ftime(r.at)}</time><div><b>${esc(r.who || t('auSystem'))}</b> ${t('au_' + r.action)} <span class="pill">${t(TBL[r.tbl] || r.tbl)}</span>${pt ? ` · <button class="lnk" data-open="${pt.id}">${esc(pt.title)}</button>` : ''}<ul>${what}</ul></div></div>`;
}
async function loadAudit(key) { try { audit[key] = await API.audit(key === '*' ? null : key); } catch (x) { audit[key] = []; fail(x); } render(); }
function cHistory() {
  const k = cur.project.id; if (!audit[k]) { setTimeout(() => loadAudit(k), 0); return `<div class="card"><p>${t('loading')}</p></div>`; }
  return `<div class="card"><h2>${t('auT')}</h2><p class="sub">${t('auS')}</p>${audit[k].map(r => auRow(r)).join('') || `<p class="sub">${t('none')}</p>`}</div>`;
}
let auFilter = 'all';
function historyView() {
  if (!audit['*']) { setTimeout(() => loadAudit('*'), 0); return `<div class="card"><p>${t('loading')}</p></div>`; }
  const rows = audit['*'].filter(r => auFilter === 'all' || (auFilter === 'money' ? ['expenses', 'payments', 'invoices', 'budget', 'targets', 'change_orders'].includes(r.tbl) : auFilter === 'del' ? r.action === 'delete' : r.tbl === auFilter));
  const F = [['all', t('all')], ['money', t('g_money')], ['del', t('auDeleted')], ['time_entries', t('auHours')], ['team', t('auTeam')]];
  return `<div class="secthead"><h1>${t('auT')}</h1></div><p class="sub">${t('auS2')}</p>
  <div class="filters" role="group">${F.map(([v, l]) => `<button data-auf="${v}" class="${auFilter === v ? 'on' : ''}" aria-pressed="${auFilter === v}">${l}</button>`).join('')}</div>
  <div class="card">${rows.map(r => auRow(r, true)).join('') || `<p class="sub">${t('none')}</p>`}</div>`;
}

/* ----- events ----- */
app.addEventListener('click', async e => {
  const n = e.target.closest && e.target.closest('[data-apx],[data-ckin],[data-ckout],[data-siteaddr],[data-sitehere],[data-usehist],[data-wktest],[data-auf]'); if (!n) return;
  const d = n.dataset; if (n.disabled) return;
  try {
    if (d.auf) { auFilter = d.auf; return render(); }
    if (d.apx) {
      const [id, st] = d.apx.split(':'); const hit = pendingExp().find(x => x.e.id === id); if (!hit) return;
      if (st === 'approved' && !(await holdAsk(t('apxHoldQ').replace('{a}', money(hit.e.amount)).replace('{d}', hit.e.description || ''), t('apxHoldB')))) return;
      let note = '';
      if (st === 'rejected') { note = prompt(t('apxWhy')) ; if (note === null) return; note = note.trim().slice(0, 500); }
      Object.assign(hit.e, await API.update('expenses', id, { approval: st, approval_note: note })); render();
      S.toast(t(st === 'approved' ? 'apxOk' : 'apxRej'));
    }
    if (d.ckin) {
      const b = B.find(x => x.project.id === d.ckin); n.disabled = true; n.textContent = t('ckLocating');
      const [pos] = await Promise.all([geo(), siteFor(b)]);
      const row = await API.insert('time_entries', { project_id: b.project.id, user_id: me.user_id, clock_in: new Date().toISOString(), work_date: S.today(), in_lat: pos.lat ?? null, in_lng: pos.lng ?? null });
      b.time_entries.push(row); render();
      S.toast(row.in_dist == null ? t(pos.lat == null ? 'ckInNoGps' : 'ckInNoSite') : row.in_dist <= NEAR ? t('ckInOk') : t('ckInFar').replace('{d}', distTxt(row.in_dist)));
    }
    if (d.ckout) await clockOut(new Date().toISOString(), n);
    if ('siteaddr' in d) { cur.project.site_lat = null; n.disabled = true; const ok = await siteFor(cur); render(); S.toast(t(ok ? 'siteSaved' : 'siteNoAddr')); }
    if ('sitehere' in d) { n.disabled = true; const pos = await geo(); if (pos.lat == null) { n.disabled = false; return S.toast(t('ckNoGps')); } await API.setSite(cur.project.id, pos.lat, pos.lng); cur.project.site_lat = pos.lat; cur.project.site_lng = pos.lng; render(); S.toast(t('siteSaved')); }
    if (d.usehist) { const [m, h, s] = d.usehist.split(':').map(Number); await setTargets({ est_mat: m, est_hours: h, est_sub: s }); render(); S.toast(t('saved') + ' ✓'); }
    if ('wktest' in d) { n.disabled = true; const r = await API.weeklyTest(); S.toast(r.email === 'sent' ? t('wkSentMail').replace('{e}', (r.to || []).join(', ')) : t('wkSentPush')); n.disabled = false; }
  } catch (x) { fail(x); render(); }
});
async function clockOut(iso, btn) {
  const o = OPEN(); if (!o) return; if (btn) { btn.disabled = true; btn.textContent = t('ckLocating'); }
  const pos = await geo();
  Object.assign(o.x, await API.update('time_entries', o.x.id, { clock_out: iso, out_lat: pos.lat ?? null, out_lng: pos.lng ?? null }));
  render(); S.toast(t('ckOutOk').replace('{h}', hfmt(o.x.hours)));
}
app.addEventListener('submit', async e => {
  if (e.target.id !== 'ckfix') return; e.preventDefault();
  const o = OPEN(); if (!o) return; const [hh, mm] = ($('#ck-out').value || '17:00').split(':').map(Number);
  const out = new Date(o.x.clock_in); out.setHours(hh, mm, 0, 0); if (out <= new Date(o.x.clock_in)) out.setDate(out.getDate() + 1);
  try { await clockOut(out.toISOString()); } catch (x) { fail(x); }
});

S.addText({ckT:'Entrar a la obra',ckS:'Marca tu entrada al llegar y tu salida al irte. Las horas se cuentan solas y se guarda dónde estabas.',ckIn:'Entrar a la obra',ckOut:'Salir de la obra',ckOn:'En la obra desde las {t}',ckOnS:'Llevas {h}. Al irte, toca Salir.',ckOnP:'En la obra: {p}, desde las {t}',ckTapOut:'Toca para marcar tu salida.',ckElse:'Tienes la entrada abierta en {p}.',ckGo:'Ir ahí',ckForgot:'¿Olvidaste salir? ¿A qué hora saliste?',ckLocating:'Buscando ubicación...',
ckInOk:'Entrada registrada en la obra ✓',ckInFar:'Entrada registrada, pero estás a {d} de la obra.',ckInNoGps:'Entrada registrada sin ubicación (el teléfono no la dio).',ckInNoSite:'Entrada registrada. La obra todavía no tiene ubicación para comparar.',ckOutOk:'Salida registrada: {h}',ckNoGps:'El teléfono no dio la ubicación. Revisa el permiso de ubicación.',
ckAtSite:'en la obra',ckAway:'a {d}',ckNoLoc:'sin ubicación',ckInL:'Entrada',ckOutL:'Salida',ckNow:'ahora',siteT:'Ubicación de la obra',siteOk:'Guardada. Se usa para revisar que las entradas sean en la obra.',siteNo:'Todavía no hay ubicación. Búscala por la dirección o párate en la obra y toca "Estoy en la obra".',siteAddr:'Buscar por dirección',siteHere:'Estoy en la obra',siteSaved:'Ubicación de la obra guardada',siteNoAddr:'No encontré esa dirección. Usa "Estoy en la obra" cuando estés ahí.',
apxT:'Gastos por aprobar',apxS:'Gastos de más de {a} que registró alguien que no es admin. Apruébalos o recházalos.',apxSMgr:'Gastos de más de {a} esperando que un admin los apruebe.',apxYes:'Aprobar',apxNo:'Rechazar',apxWhy:'¿Por qué lo rechazas? (se le avisa a quien lo registró)',apxOk:'Gasto aprobado',apxRej:'Gasto rechazado; se le avisó a quien lo registró',apx_pending:'Por aprobar',apx_rejected:'Rechazado',apxPendingToast:'Guardado. Es más de {a}, así que un admin lo tiene que aprobar.',
approveOver:'Gastos que necesitan aprobación: más de ($)',approveHint:'Si un gerente registra un gasto mayor, le llega un aviso a los admins para aprobarlo. Vacío = sin límite.',weeklyOn:'Mandar el resumen semanal los lunes a las 7 a. m.',weeklyHint:'Llega como notificación a los admins y por correo si el correo está conectado.',
wkT:'Esta semana',wkS:'Lo mismo que llega el lunes: últimos 7 días.',wkSend:'Mandármelo ahora',wkSentMail:'Resumen enviado a {e}',wkSentPush:'Resumen enviado como notificación. Para que también llegue por correo falta conectar el correo (te ayudo).',
pxT:'Para cotizar: lo que cuesta de verdad cada tipo de trabajo',pxS:'Sale de los proyectos terminados. Úsalo para revisar si lo que te pagan en un presupuesto nuevo alcanza.',pxJobs:'Trabajos',pxMargin:'Margen real',pxMat:'Materiales',pxHours:'Horas por $1,000',pxSub:'Subcontratos',pxOver:'Vs. estimado',pxAvg:'promedio',pxHint:'Materiales y subcontratos son % del contrato. "Vs. estimado" = cuánto más (o menos) costó de lo que estimaste.',pxNone:'Cuando termines proyectos, aquí vas a ver cuánto cuesta de verdad cada tipo de trabajo.',
pxSug:'Según {n} trabajo(s) de {s} terminados, para este contrato:',pxSugAll:'Según {n} trabajo(s) terminados (todavía no hay de {s}), para este contrato:',pxUse:'Usar como estimado',
auT:'Historial de cambios',auS:'Quién cambió qué en este proyecto y cuándo.',auS2:'Quién cambió qué y cuándo, en todos los proyectos. Solo lo ven los admins.',au_insert:'agregó',au_update:'cambió',au_delete:'borró',auSystem:'Sistema',auDeleted:'Borrados',history:'Historial',hv_history:'Historial',
auProject:'Proyecto',auExpense:'Gasto',auPayment:'Pago',auInvoice:'Factura',auBudget:'Presupuesto',auTargets:'Estimado',auChange:'Cambio de obra',auDoc:'Documento',auHours:'Horas',auItem:'Línea del estimado',auMilestone:'Pago programado',auTeam:'Equipo',auSettings:'Ajustes',
f_approval:'Aprobación',f_approval_note:'Motivo',f_est_mat:'Materiales estimados',f_est_hours:'Horas estimadas',f_est_sub:'Subcontratos estimados',f_labor_rate:'Costo por hora',f_hours:'Horas',f_work_date:'Fecha',f_clock_in:'Entrada',f_clock_out:'Salida',f_contract_amount:'Contrato',f_review_status:'Revisión',f_assigned_to:'Asignado a',f_crew:'Cuadrilla',f_role:'Rol',f_active:'Activo',f_tax_cat:'Categoría de impuestos',f_receipt:'Recibo',f_est_cost:'Tu costo'
}, {ckT:'Clock in at the job',ckS:'Clock in when you arrive and out when you leave. Hours count themselves and your location is saved.',ckIn:'Clock in',ckOut:'Clock out',ckOn:'On site since {t}',ckOnS:'{h} so far. Tap Clock out when you leave.',ckOnP:'On site: {p}, since {t}',ckTapOut:'Tap to clock out.',ckElse:'You are still clocked in at {p}.',ckGo:'Go there',ckForgot:'Forgot to clock out? What time did you leave?',ckLocating:'Finding location...',
ckInOk:'Clocked in at the job site ✓',ckInFar:'Clocked in, but you are {d} from the job site.',ckInNoGps:'Clocked in without location (the phone did not give it).',ckInNoSite:'Clocked in. The job has no location yet to compare.',ckOutOk:'Clocked out: {h}',ckNoGps:'The phone did not give a location. Check the location permission.',
ckAtSite:'at the job',ckAway:'{d} away',ckNoLoc:'no location',ckInL:'In',ckOutL:'Out',ckNow:'now',siteT:'Job site location',siteOk:'Saved. Used to check that clock-ins happen at the job.',siteNo:'No location yet. Look it up by address, or stand at the job and tap "I am at the job".',siteAddr:'Find by address',siteHere:'I am at the job',siteSaved:'Job site location saved',siteNoAddr:'Could not find that address. Use "I am at the job" when you are there.',
apxT:'Expenses to approve',apxS:'Expenses over {a} entered by someone who is not an admin. Approve or reject them.',apxSMgr:'Expenses over {a} waiting for an admin to approve them.',apxYes:'Approve',apxNo:'Reject',apxWhy:'Why are you rejecting it? (the person who entered it is notified)',apxOk:'Expense approved',apxRej:'Expense rejected; the person who entered it was notified',apx_pending:'To approve',apx_rejected:'Rejected',apxPendingToast:'Saved. It is over {a}, so an admin has to approve it.',
approveOver:'Expenses that need approval: over ($)',approveHint:'If a manager enters a larger expense, the admins get an alert to approve it. Empty = no limit.',weeklyOn:'Send the weekly summary on Mondays at 7 a.m.',weeklyHint:'Admins get it as a notification, and by email once email is connected.',
wkT:'This week',wkS:'The same as the Monday summary: last 7 days.',wkSend:'Send it to me now',wkSentMail:'Summary sent to {e}',wkSentPush:'Summary sent as a notification. To also get it by email, email still needs to be connected (I can help).',
pxT:'For quoting: what each type of work really costs',pxS:'Taken from finished projects. Use it to check whether a new budget pays enough.',pxJobs:'Jobs',pxMargin:'Real margin',pxMat:'Materials',pxHours:'Hours per $1,000',pxSub:'Subcontracts',pxOver:'Vs. estimate',pxAvg:'average',pxHint:'Materials and subcontracts are % of the contract. "Vs. estimate" = how much more (or less) it cost than you estimated.',pxNone:'As you finish projects, this shows what each type of work really costs.',
pxSug:'Based on {n} finished {s} job(s), for this contract:',pxSugAll:'Based on {n} finished job(s) (no {s} yet), for this contract:',pxUse:'Use as estimate',
auT:'Change history',auS:'Who changed what on this project, and when.',auS2:'Who changed what and when, across all projects. Only admins see it.',au_insert:'added',au_update:'changed',au_delete:'deleted',auSystem:'System',auDeleted:'Deleted',history:'History',hv_history:'History',
auProject:'Project',auExpense:'Expense',auPayment:'Payment',auInvoice:'Invoice',auBudget:'Budget',auTargets:'Estimate',auChange:'Change order',auDoc:'Document',auHours:'Hours',auItem:'Estimate line',auMilestone:'Scheduled payment',auTeam:'Team',auSettings:'Settings',
f_approval:'Approval',f_approval_note:'Reason',f_est_mat:'Estimated materials',f_est_hours:'Estimated hours',f_est_sub:'Estimated subcontracts',f_labor_rate:'Cost per hour',f_hours:'Hours',f_work_date:'Date',f_clock_in:'Clock in',f_clock_out:'Clock out',f_contract_amount:'Contract',f_review_status:'Review',f_assigned_to:'Assigned to',f_crew:'Crew',f_role:'Role',f_active:'Active',f_tax_cat:'Tax category',f_receipt:'Receipt',f_est_cost:'Your cost'
});

/* ---------- v10: sin señal, video desde la obra, exportar a QuickBooks ---------- */
let netSt = { n: 0, offline: false };
function paintNet() {
  const el = $('#netst'); if (!el) return; const { n, offline } = netSt;
  const fresh = netSt.fresh && !offline && !n;
  el.hidden = !offline && !n && !fresh; el.className = 'netst' + (offline ? ' off' : '');
  el.textContent = offline ? t('netOff') + (n ? ' · ' + t('netWait').replace('{n}', n) : '') : n ? t('netUp').replace('{n}', n) : fresh ? t('netFresh') : '';
}
addEventListener('cplus-outbox', e => { netSt = Object.assign({}, e.detail, { fresh: netSt.fresh }); paintNet(); });
addEventListener('cplus-synced', async e => {
  const { done, failed } = e.detail;
  if (done && me) { try { const id = cur && cur.project.id, tab = ctab; await loadAll(); ctab = tab; if (id) cur = B.find(b => b.project.id === id) || cur; render(); } catch (_) {} S.toast(t('syncDone').replace('{n}', done)); }
  if (failed) setTimeout(() => S.toast(t('syncFail').replace('{n}', failed)), 1500);
});

const VMAX = 50;
const vidIco = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3z"/></svg>';
const pend = x => x.__pending ? `<span class="pend">${t('pendUp')}</span>` : '';
const vcell = x => `<button class="pcell vcell" data-vv="${esc(x.path)}" aria-label="${t('playVideo')}"><video src="${esc(API.photoUrl(x.path))}#t=0.1" preload="metadata" muted playsinline></video><span class="play" aria-hidden="true"></span><span class="pk pk-${x.kind}">${t('pk_' + x.kind)}</span>${pend(x)}${x.caption ? `<small>${esc(x.caption)}</small>` : ''}</button>`;
function videoBox(url) {
  const d = document.createElement('div'); d.className = 'lb vlb'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', t('playVideo'));
  d.innerHTML = `<video src="${esc(url)}" controls autoplay playsinline></video><button class="ghost" aria-label="${t('close')}">✕</button>`;
  const back = document.activeElement, close = () => { d.remove(); removeEventListener('keydown', key); back && back.focus && back.focus(); };
  const key = ev => { if (ev.key === 'Escape') close(); };
  d.addEventListener('click', ev => { if (ev.target === d || ev.target.closest('button')) close(); }); addEventListener('keydown', key);
  document.body.appendChild(d); d.querySelector('button').focus();
}
app.addEventListener('click', e => { const n = e.target.closest && e.target.closest('[data-vv]'); if (n) { e.preventDefault(); API.signUrl('photos', n.dataset.vv).then(u => videoBox(u)); } });
app.addEventListener('change', async e => {
  if (e.target.id !== 'vdfile') return; const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const mb = f.size / 1048576; if (mb > VMAX) return S.toast(t('vidBig').replace('{m}', Math.round(mb)).replace('{x}', VMAX));
  const m = $('#phmsg'); if (m) m.textContent = t('vidUp').replace('{m}', mb.toFixed(1));
  const tags = ($('#ph-tags').value || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const at = $('#ph-geo').checked ? await geo() : {}, ext = ((f.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4').slice(0, 5);
  try {
    const path = await API.upload('photos', `${cur.project.id}/${S.uid()}.${ext}`, f);
    const row = await API.insert('photos', { project_id: cur.project.id, path, media: 'video', kind: $('#ph-kind').value, tags, caption: $('#ph-cap').value.trim(), shared: $('#ph-share').checked, by_name: myName(), ...at });
    cur.photos.push(row); render(); S.toast(t(row.__pending ? 'vidQueued' : 'vidOk'));
  } catch (x) { fail(x); render(); }
});

/* QuickBooks Online: bank-transaction CSV (Date, Description, Amount) for expenses and payments, invoice import CSV for invoices */
async function qboExport() {
  const mm = String(taxMonth).padStart(2, '0'), a = taxMonth ? `${taxYear}-${mm}-01` : `${taxYear}-01-01`, z = taxMonth ? `${taxYear}-${mm}-31` : `${taxYear}-12-31`;
  const inP = d => d && String(d).slice(0, 10) >= a && String(d).slice(0, 10) <= z;
  const md = d => { const [y, m, dd] = String(d).slice(0, 10).split('-'); return `${m}/${dd}/${y}`; };
  const one = s => String(s || '').replace(/[\r\n]+/g, ' ').trim();
  const pname = id => id ? (B.find(b => b.project.id === id)?.project.title || '') : t('generalShort');
  const exp = TR().filter(e => +e.amount > 0).map(e => [md(e.spent_on), one([e.vendor, e.description, t('tc_' + (e.tax_cat || 'materials')), pname(e.project_id)].filter(Boolean).join(' · ')), (-(+e.amount)).toFixed(2)]);
  const pays = B.flatMap(b => b.payments.filter(p => inP(p.paid_on) && +p.amount > 0).map(p => [md(p.paid_on), one([t('qboPayment'), b.project.title, p.note].filter(Boolean).join(' · ')), (+p.amount).toFixed(2)]));
  const invs = B.flatMap(b => (b.invoices || []).filter(i => (i.status === 'sent' || i.status === 'paid') && inP(i.issued_on) && +i.amount > 0).map(i => [i.number, one(i.bill_to || b.project.source_company || b.project.client_name), md(i.issued_on), md(i.due_on || i.issued_on), t('qboItem'), one(i.note || b.project.title), (+i.amount).toFixed(2), one(b.project.title)]));
  const csv = rows => rows.map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
  if (!window.JSZip) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/jszip.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const zip = new JSZip(), tag = taxTag();
  zip.file(`gastos-quickbooks-${tag}.csv`, csv([['Date', 'Description', 'Amount'], ...exp]));
  zip.file(`pagos-recibidos-quickbooks-${tag}.csv`, csv([['Date', 'Description', 'Amount'], ...pays]));
  zip.file(`facturas-quickbooks-${tag}.csv`, csv([['Invoice No', 'Customer', 'Invoice Date', 'Due Date', 'Item(Product/Service)', 'Item Description', 'Item Amount', 'Memo'], ...invs]));
  zip.file('LEEME-README.txt', t('qboReadme').replace('{p}', tag).replace('{e}', exp.length).replace('{d}', pays.length).replace('{i}', invs.length));
  saveBlob(await zip.generateAsync({ type: 'blob' }), `cplus-quickbooks-${tag}.zip`);
  S.toast(t('qboDone').replace('{e}', exp.length).replace('{d}', pays.length).replace('{i}', invs.length));
}
app.addEventListener('click', async e => { const n = e.target.closest && e.target.closest('[data-qbo]'); if (!n || n.disabled) return; n.disabled = true; try { await qboExport(); } catch (x) { fail(x); } finally { n.disabled = false; } });

S.addText({privT:'Privacidad',privUsage:'Compartir datos de uso para mejorar la app',privUsageS:'Solo qué botones y pantallas se usan, nunca nombres, teléfonos, montos ni mensajes. Puedes apagarlo cuando quieras.',netFresh:'Actualizando...',netOff:'Sin señal',netWait:'{n} por subir',netUp:'Subiendo {n}...',syncDone:'Listo: se subieron {n} cosas que estaban guardadas en el celular.',syncFail:'{n} cosa(s) no se pudieron subir. Revisa que sigan bien y vuelve a intentarlo.',pendUp:'Por subir',photosQueued:'Sin señal: {n} foto(s) guardadas en el celular, se suben solas cuando vuelva la señal',
takeVideo:'Grabar video',playVideo:'Ver video',vidUp:'Subiendo video ({m} MB)...',vidOk:'Video guardado en el proyecto',vidQueued:'Sin señal: el video se sube solo cuando vuelva la señal',vidBig:'El video pesa {m} MB y el máximo es {x} MB. Graba un clip más corto (menos de 45 segundos) o en 720p.',
qbo:'Exportar a QuickBooks',qboItem:'Servicios de construcción',qboPayment:'Pago recibido',qboDone:'Listo para QuickBooks: {e} gastos, {d} pagos y {i} facturas.',
qboReadme:'C Plus · Exportación para QuickBooks Online · {p}\r\n\r\n1) gastos-quickbooks: {e} gastos. En QuickBooks: Transacciones > Banca > Subir transacciones > elige este archivo y la cuenta con la que se pagaron (tarjeta o banco). Columnas: Date, Description, Amount (los gastos van en negativo).\r\n2) pagos-recibidos-quickbooks: {d} pagos recibidos, mismo formato, en la cuenta de banco donde se depositaron.\r\n3) facturas-quickbooks: {i} facturas. En QuickBooks: Ajustes > Importar datos > Facturas. Marca "Agregar clientes nuevos" y "Agregar productos y servicios nuevos". QuickBooks no deja importar facturas si tiene el impuesto de ventas (sales tax) configurado.\r\n\r\nSi ya conectaste el banco o la tarjeta a QuickBooks, no subas los archivos 1 y 2: los movimientos ya están ahí y saldrían dobles. Úsalos para revisar.\r\n\r\n---\r\nC Plus · QuickBooks Online export · {p}\r\n1) Expenses: Transactions > Banking > Upload transactions, pick the account they were paid from.\r\n2) Payments received: same, into the deposit account.\r\n3) Invoices: Settings > Import data > Invoices (not possible if sales tax is set up).\r\nIf your bank or card is already connected to QuickBooks, do not upload files 1 and 2 or the transactions will be doubled.\r\n'
}, {privT:'Privacy',privUsage:'Share usage data to improve the app',privUsageS:'Only which buttons and screens are used, never names, phone numbers, amounts or messages. You can turn it off anytime.',netFresh:'Updating...',netOff:'No signal',netWait:'{n} waiting to upload',netUp:'Uploading {n}...',syncDone:'Done: {n} items saved on the phone were uploaded.',syncFail:'{n} item(s) could not be uploaded. Check them and try again.',pendUp:'Waiting to upload',photosQueued:'No signal: {n} photo(s) saved on the phone, they upload when the signal returns',
takeVideo:'Record video',playVideo:'Play video',vidUp:'Uploading video ({m} MB)...',vidOk:'Video saved to the project',vidQueued:'No signal: the video uploads by itself when the signal returns',vidBig:'The video is {m} MB and the limit is {x} MB. Record a shorter clip (under 45 seconds) or in 720p.',
qbo:'Export to QuickBooks',qboItem:'Construction services',qboPayment:'Payment received',qboDone:'Ready for QuickBooks: {e} expenses, {d} payments and {i} invoices.',
qboReadme:'C Plus · QuickBooks Online export · {p}\r\n\r\n1) gastos-quickbooks: {e} expenses. In QuickBooks: Transactions > Banking > Upload transactions > pick this file and the account they were paid from. Columns: Date, Description, Amount (expenses are negative).\r\n2) pagos-recibidos-quickbooks: {d} payments received, same format, into the deposit account.\r\n3) facturas-quickbooks: {i} invoices. In QuickBooks: Settings > Import data > Invoices. Check "Add new customers" and "Add new products and services". QuickBooks does not allow importing invoices when sales tax is set up.\r\n\r\nIf your bank or card is already connected to QuickBooks, do not upload files 1 and 2: those transactions are already there and would be doubled. Use them to review.\r\n'
});

/* ---------- v11: owner cockpit (desktop sidebar with sliding highlight, smart greeting, KPI cards, cash flow forecast) ---------- */
S.addText({ckpGood:'Buenos días',ckpAfter:'Buenas tardes',ckpEve:'Buenas noches',ckpIn:'Esta semana entran {a} de {w}.',ckpInLate:'Tienes {a} en facturas vencidas.',ckpApx1:'1 gasto espera tu aprobación.',ckpApxN:'{n} gastos esperan tu aprobación.',ckpOver1:'{p} va sobre el estimado.',ckpOverN:'{n} proyectos van sobre el estimado.',ckpCalm:'Todo en orden por hoy.',
  kCollected:'Cobrado',kVsPrev:'vs {a} el periodo anterior',kNew:'sin cobros el periodo anterior',kProfit:'Ganancia real',kMargin:'Margen {p}% · cobrado menos gastado',kOwed:'Por cobrar',kOpenInv1:'1 factura abierta',kOpenInvN:'{n} facturas abiertas',kLate:'{n} vencida(s)',kApx:'Gastos por aprobar',kApxNone:'Nada por aprobar',kApxOver:'Más de {a}',kReview:'Revisar ahora',
  cfT:'Flujo de caja: hoy y lo que viene',cfS:'Lo que entró menos lo que salió en los últimos 60 días, y lo que viene con las facturas enviadas y lo que falta gastar según el estimado.',cfNow:'Neto 60 días',cfIn:'Entra (30 días)',cfOut:'Sale (30 días, estimado)',cfEnd:'Proyectado',cfLeg1:'Neto acumulado',cfLeg2:'Proyección',cfLeg3:'Factura por cobrar',cfToday:'Hoy',cfNone:'Todavía no hay pagos ni gastos para dibujar el flujo.',cfLateLbl:'vencida',
  ppT:'Ganancia por proyecto',ppS:'Proyectada al terminar · toca para abrir',
  tmT:'Equipo hoy',tmOn:'En la obra',tmAway:'A {d} m',tmOut:'Salió {t}',tmNone:'Sin entrada hoy',tmSince:'desde {t}',tmCount:'{a} de {b} en obra',
  acT:'Actividad reciente',
  sbWeek:'Por cobrar esta semana',sbWeekS1:'1 pago · vence {d}',sbWeekSN:'{n} pagos · el próximo {d}',sbLate1:'1 pago vencido',sbLateN:'{n} pagos vencidos',sbOwed:'Por cobrar',sbOwedS:'de proyectos aprobados',sbAdmin:'Admin',sbMgr:'Project manager'},
 {ckpGood:'Good morning',ckpAfter:'Good afternoon',ckpEve:'Good evening',ckpIn:'{a} comes in this week from {w}.',ckpInLate:'You have {a} in late invoices.',ckpApx1:'1 expense is waiting for your approval.',ckpApxN:'{n} expenses are waiting for your approval.',ckpOver1:'{p} is over the estimate.',ckpOverN:'{n} projects are over the estimate.',ckpCalm:'All good for today.',
  kCollected:'Collected',kVsPrev:'vs {a} the period before',kNew:'nothing collected the period before',kProfit:'Real profit',kMargin:'{p}% margin · collected minus spent',kOwed:'To collect',kOpenInv1:'1 open invoice',kOpenInvN:'{n} open invoices',kLate:'{n} late',kApx:'Expenses to approve',kApxNone:'Nothing to approve',kApxOver:'Over {a}',kReview:'Review now',
  cfT:'Cash flow: today and what is coming',cfS:'What came in minus what went out over the last 60 days, and what is coming from sent invoices and the cost still to spend on the estimate.',cfNow:'Net 60 days',cfIn:'In (30 days)',cfOut:'Out (30 days, estimated)',cfEnd:'Projected',cfLeg1:'Running net',cfLeg2:'Projection',cfLeg3:'Invoice to collect',cfToday:'Today',cfNone:'There are no payments or expenses yet to draw the cash flow.',cfLateLbl:'late',
  ppT:'Profit by project',ppS:'Projected at completion · tap to open',
  tmT:'Crew today',tmOn:'On site',tmAway:'{d} m away',tmOut:'Left {t}',tmNone:'No check-in today',tmSince:'since {t}',tmCount:'{a} of {b} on site',
  acT:'Recent activity',
  sbWeek:'To collect this week',sbWeekS1:'1 payment · due {d}',sbWeekSN:'{n} payments · next {d}',sbLate1:'1 late payment',sbLateN:'{n} late payments',sbOwed:'To collect',sbOwedS:'from approved projects',sbAdmin:'Admin',sbMgr:'Project manager'});

const HVI = { dash: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', projects: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  crew: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/>', inbox: '<path d="M4 5h16v11H8l-4 4z"/>', leads: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  review: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>', feed: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  taxes: '<path d="M6 2h9l4 4v16H6z"/><path d="M14 2v5h5"/><path d="M9 13h6M9 17h4"/>', history: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' };
const hvIco = k => HVI[k] ? `<svg class="hvi" viewBox="0 0 24 24" aria-hidden="true">${HVI[k]}</svg>` : '';
const firstName = () => (myName() || '').split(' ')[0];
const wday = d => new Date(d + 'T12:00:00').toLocaleDateString(LOC(), { weekday: 'long' });
const addDays = (n, from = S.today()) => { const d = new Date(from + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const openInv = () => B.flatMap(b => invOf(b).filter(i => i.status === 'sent').map(i => ({ i, b })));
function weekIn() {
  const end = addDays(7), xs = openInv().filter(x => x.i.due_on && x.i.due_on <= end).sort((a, b) => String(a.i.due_on).localeCompare(String(b.i.due_on)));
  return { xs, sum: xs.reduce((a, x) => a + (+x.i.amount || 0), 0) };
}
function sideFoot() {
  const w = weekIn(), owed = B.filter(b => rvOf(b.project) === 'approved').reduce((a, b) => a + Math.max(0, S.calc(b).bal), 0);
  const nx = w.xs.find(x => x.i.due_on >= S.today()) || w.xs[0];
  const lateAll = w.xs.every(x => x.i.due_on < S.today());
  const card = w.xs.length ? `<small>${t('sbWeek')}</small><b class="${lateAll ? 'neg' : 'pos'}">${m0(w.sum)}</b><small>${lateAll ? (w.xs.length === 1 ? t('sbLate1') : t('sbLateN').replace('{n}', w.xs.length)) : (w.xs.length === 1 ? t('sbWeekS1') : t('sbWeekSN').replace('{n}', w.xs.length)).replace('{d}', wday(nx.i.due_on))}</small>`
    : `<small>${t('sbOwed')}</small><b>${m0(owed)}</b><small>${t('sbOwedS')}</small>`;
  const nm = myName() || '·', ini = nm.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase();
  return `<div class="hfoot"><div class="hcash">${card}</div><div class="hme"><span class="hav">${esc(ini)}</span><span><b>${esc(nm)}</b><small>${t(isAdmin() ? 'sbAdmin' : 'sbMgr')}</small></span></div></div>`;
}

/* the sliding highlight: the leading edge moves first, the trailing edge catches up */
const PILLS = {};
let PILLWIRED = false;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function pillsResync() { for (const k in PILLS) delete PILLS[k]; slidePill('main .hnav', 'hnav'); slidePill('.filters.dper', 'dper'); }
function slidePill(sel, key) {
  if (!PILLWIRED) { PILLWIRED = true; addEventListener('resize', () => requestAnimationFrame(pillsResync)); document.fonts?.ready.then(pillsResync); }
  document.querySelectorAll(sel).forEach(box => {
    const on = box.querySelector('button.on'); let p = box.querySelector(':scope > .spill');
    if (!on) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement('i'); p.className = 'spill'; p.setAttribute('aria-hidden', 'true'); box.prepend(p); }
    box.classList.add('haspill');
    const r = { l: on.offsetLeft, t: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight };
    const set = x => `translate(${x.l}px,${x.t}px)`;
    Object.assign(p.style, { width: r.w + 'px', height: r.h + 'px', transform: set(r) });
    const prev = PILLS[key]; PILLS[key] = r;
    if (!prev || (prev.l === r.l && prev.t === r.t && prev.w === r.w) || calm() || !p.animate) return;
    // caterpillar: the leading edge arrives first, the trailing edge catches up
    const vert = Math.abs(r.t - prev.t) > Math.abs(r.l - prev.l), LEAD = 360, TRAIL = 550, N = 18;
    const e3o = k => 1 - Math.pow(1 - k, 3), e3io = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, lp = (a, b, k) => a + (b - a) * k;
    const A = vert ? [prev.t, prev.t + prev.h, prev.l, prev.l + prev.w] : [prev.l, prev.l + prev.w, prev.t, prev.t + prev.h];
    const Z = vert ? [r.t, r.t + r.h, r.l, r.l + r.w] : [r.l, r.l + r.w, r.t, r.t + r.h];
    const fwd = Z[0] > A[0], frames = [];
    for (let i = 0; i <= N; i++) {
      const ms = i / N * TRAIL, kl = e3o(Math.min(1, ms / LEAD)), kt = e3io(ms / TRAIL);
      const s0 = lp(A[0], Z[0], fwd ? kt : kl), s1 = lp(A[1], Z[1], fwd ? kl : kt), c0 = lp(A[2], Z[2], kt), c1 = lp(A[3], Z[3], kt);
      const x = vert ? { l: c0, t: s0, w: c1 - c0, h: s1 - s0 } : { l: s0, t: c0, w: s1 - s0, h: c1 - c0 };
      frames.push({ width: x.w + 'px', height: x.h + 'px', transform: set(x) });
    }
    p.getAnimations().forEach(a => a.cancel());
    p.animate(frames, { duration: TRAIL, easing: 'linear' });
  });
}

/* greeting with the day's news */
function greet() {
  const money = m0;
  const h = new Date().getHours(), hi = t(h < 12 ? 'ckpGood' : h < 19 ? 'ckpAfter' : 'ckpEve');
  const w = weekIn(), late = w.xs.filter(x => x.i.due_on < S.today()), soon = w.xs.filter(x => x.i.due_on >= S.today());
  const bits = [];
  if (soon.length) { const who = [...new Set(soon.map(x => x.i.bill_to || x.b.project.client_name || x.b.project.title))].slice(0, 2).join(', ');
    bits.push(t('ckpIn').replace('{a}', `<b class="pos">${money(soon.reduce((a, x) => a + (+x.i.amount || 0), 0))}</b>`).replace('{w}', esc(who))); }
  if (late.length) bits.push(t('ckpInLate').replace('{a}', `<b class="neg">${money(late.reduce((a, x) => a + (+x.i.amount || 0), 0))}</b>`));
  const ap = pendingExp().length; if (ap && isAdmin()) bits.push(`<b>${ap === 1 ? t('ckpApx1') : t('ckpApxN').replace('{n}', ap)}</b>`);
  const ov = B.filter(b => rvOf(b.project) === 'approved' && stOf(b.project) !== 'done' && jc(b).st === 'over');
  if (ov.length) bits.push(ov.length === 1 ? t('ckpOver1').replace('{p}', esc(ov[0].project.title)) : t('ckpOverN').replace('{n}', ov.length));
  const dt = new Date().toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long' });
  return `<div class="greet"><small>${esc(dt.charAt(0).toUpperCase() + dt.slice(1))}</small><h1>${hi}${firstName() ? ', ' + esc(firstName()) : ''}</h1><p>${bits.join(' ') || t('ckpCalm')}</p></div>`;
}

/* KPI cards */
function prevRange(p) {
  const n = new Date(), y = n.getFullYear(), m = n.getMonth(), d = n.getDate();
  if (p === 'month') { const a = new Date(Date.UTC(y, m - 1, 1)), b = new Date(Date.UTC(y, m - 1, Math.min(d, new Date(y, m, 0).getDate()))); return [ymd(a), ymd(b)]; }
  if (p === 'q') return [ymd(new Date(Date.UTC(y, m - 5, 1))), ymd(new Date(Date.UTC(y, m - 2, 0)))];
  if (p === '12m') return [ymd(new Date(Date.UTC(y, m - 23, 1))), ymd(new Date(Date.UTC(y, m - 11, 0)))];
  return [`${y - 1}-01-01`, `${y - 1}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`];
}
const spark = (vals, cls) => { if (vals.length < 2) return ''; const mn = Math.min(...vals), mx = Math.max(...vals), rg = mx - mn || 1;
  return `<svg class="spark ${cls}" viewBox="0 0 200 36" preserveAspectRatio="none" aria-hidden="true"><path d="${vals.map((v, i) => `${i ? 'L' : 'M'}${(i / (vals.length - 1) * 200).toFixed(1)} ${(32 - (v - mn) / rg * 28).toFixed(1)}`).join(' ')}"/></svg>`; };
function kpiCards(d) {
  const pays = B.flatMap(b => b.payments), PR = prevRange(dper), prev = pays.filter(p => inR(p.paid_on, PR)).reduce((a, p) => a + (+p.amount || 0), 0);
  const chg = prev ? Math.round((d.rev - prev) / prev * 100) : null, last = d.months.slice(-6);
  const oi = openInv(), late = oi.filter(x => invState(x.i) === 'late'), ap = pendingExp(), apSum = ap.reduce((a, x) => a + (+x.e.amount || 0), 0);
  const marg = d.rev ? Math.round(d.net / d.rev * 100) : 0;
  return `<section class="cpkrow" aria-label="${t('dPeriod')}">
  <article class="cpk hero"><div class="cpkh"><span>${t('kCollected')}</span>${chg != null ? `<em>${chg >= 0 ? '▲' : '▼'} ${Math.abs(chg)}%</em>` : ''}</div><b data-count="${Math.round(d.rev)}">${m0(d.rev)}</b><small>${prev ? t('kVsPrev').replace('{a}', m0(prev)) : t('kNew')}</small>${spark(last.map(m => m.rev), 'dk')}</article>
  <article class="cpk"><div class="cpkh"><span>${t('kProfit')}</span>${d.rev ? `<em class="${d.net < 0 ? 'neg' : 'pos'}">${marg}%</em>` : ''}</div><b class="${d.net < 0 ? 'neg' : ''}" data-count="${Math.round(d.net)}">${m0(d.net)}</b><small>${t('kMargin').replace('{p}', marg)}</small>${spark(last.map(m => m.rev - m.exp), 'ok')}</article>
  <article class="cpk"><div class="cpkh"><span>${t('kOwed')}</span>${late.length ? `<em class="neg">${t('kLate').replace('{n}', late.length)}</em>` : ''}</div><b data-count="${Math.round(d.owed)}">${m0(d.owed)}</b><small>${oi.length === 1 ? t('kOpenInv1') : t('kOpenInvN').replace('{n}', oi.length)}</small></article>
  <article class="cpk"><div class="cpkh"><span>${t('kApx')}</span>${ap.length ? `<em class="cu">${t('kApxOver').replace('{a}', m0(settings.approve_over ?? 500))}</em>` : ''}</div><b>${ap.length ? `${ap.length} · ${m0(apSum)}` : '0'}</b><small>${ap.length ? esc([...new Set(ap.map(x => x.e.vendor || x.e.description).filter(Boolean))].slice(0, 2).join(', ')) : t('kApxNone')}</small>${ap.length && isAdmin() ? `<a class="btn2 cklink" href="#apx">${t('kReview')} →</a>` : ''}</article></section>`;
}

/* cash flow: running net for 60 days, then a 30-day projection from sent invoices and the cost still to spend */
function cashFlow() {
  const today = S.today(), P = 60, F = 30, day = i => addDays(i - P);
  const pays = B.flatMap(b => b.payments), exps = dashRows || [];
  const net = Array(P + 1).fill(0);
  pays.forEach(p => { const k = String(p.paid_on || '').slice(0, 10); for (let i = 0; i <= P; i++) if (k === day(i)) net[i] += +p.amount || 0; });
  exps.forEach(e => { const k = String(e.spent_on || '').slice(0, 10); for (let i = 0; i <= P; i++) if (k === day(i)) net[i] -= +e.amount || 0; });
  if (!pays.some(p => inR(p.paid_on, [day(0), today])) && !exps.some(e => inR(e.spent_on, [day(0), today]))) return `<p class="sub">${t('cfNone')}</p>`;
  const cum = []; net.reduce((a, v, i) => (cum[i] = a + v), 0);
  const inv = openInv().map(x => ({ ...x, at: Math.max(1, Math.min(F, Math.round((Date.parse(x.i.due_on < today ? addDays(3) : x.i.due_on) - Date.parse(today)) / 864e5))) })).filter(x => x.at <= F && Date.parse(x.i.due_on) <= Date.parse(addDays(F)));
  const out = Array(F + 1).fill(0);
  B.filter(b => rvOf(b.project) === 'approved' && stOf(b.project) !== 'done').forEach(b => { const j = jc(b); if (!j.has) return;
    const left = Math.max(0, j.fCost - (j.matAct + j.subAct + j.labAct)); if (!left) return;
    const end = b.project.end_date && b.project.end_date > today ? Math.round((Date.parse(b.project.end_date) - Date.parse(today)) / 864e5) : F;
    const days = Math.max(1, end), per = left / days; for (let i = 1; i <= Math.min(F, days); i++) out[i] += per; });
  const fc = [cum[P]]; for (let i = 1; i <= F; i++) fc[i] = fc[i - 1] - out[i] + inv.filter(x => x.at === i).reduce((a, x) => a + (+x.i.amount || 0), 0);
  const all = [...cum, ...fc], mn = Math.min(0, ...all), mx = Math.max(0, ...all) || (mn ? 0 : 1), W = 720, H = 240, L = 46, T = 30, Bt = 26, iw = W - L - 8, ih = H - T - Bt;
  const X = i => L + i / (P + F) * iw, Y = v => T + ih - (v - mn) / (mx - mn || 1) * ih;
  const pth = (arr, o) => arr.map((v, i) => `${i ? 'L' : 'M'}${X(i + o).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
  let g = ''; for (let k = 0; k <= 3; k++) { const v = mn + (mx - mn) * k / 3; g += `<line class="gl" x1="${L}" x2="${W - 8}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ax" x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${kfmt(v)}</text>`; }
  if (mn < 0) g += `<line class="zero" x1="${L}" x2="${W - 8}" y1="${Y(0)}" y2="${Y(0)}"/>`;
  g += `<path class="cfa" d="${pth(cum, 0)} L${X(P)} ${Y(mn)} L${X(0)} ${Y(mn)} Z"/><path class="cfl" d="${pth(cum, 0)}"/><path class="cff" d="${pth(fc, P)}"/>`;
  g += `<line class="tdy" x1="${X(P)}" x2="${X(P)}" y1="${T - 6}" y2="${T + ih}"/><rect class="tdyb" x="${X(P) - 24}" y="2" width="48" height="20" rx="6"/><text class="tdyt" x="${X(P)}" y="16" text-anchor="middle">${t('cfToday')}</text>`;
  inv.forEach(x => { const cx = X(P + x.at), cy = Y(fc[x.at]); g += `<circle class="cfd" cx="${cx}" cy="${cy}" r="6"><title>${esc((x.i.bill_to || x.b.project.title) + ' · ' + m0(x.i.amount))}</title></circle>`; });
  inv.slice(0, 4).forEach(x => { g += `<text class="cfdl" x="${X(P + x.at)}" y="${Y(fc[x.at]) - 11}" text-anchor="middle">${esc(String(x.i.bill_to || x.b.project.client_name || x.b.project.title).split(' ')[0])} ${kfmt(+x.i.amount || 0)}</text>`; });
  const ld = (i, o) => { const dd = new Date(addDays(i - P + o) + 'T12:00:00'); return dd.toLocaleDateString(LOC(), { day: 'numeric', month: 'short' }); };
  [0, 30, 60, 75, 90].forEach(i => { g += `<text class="ax" x="${X(i)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === 90 ? 'end' : 'middle'}">${ld(i, 0)}</text>`; });
  const inSum = inv.reduce((a, x) => a + (+x.i.amount || 0), 0), outSum = out.reduce((a, v) => a + v, 0);
  return `<div class="cfchips"><span><small>${t('cfNow')}</small><b class="${cum[P] < 0 ? 'neg' : ''}">${m0(cum[P])}</b></span><span><small>${t('cfIn')}</small><b class="pos">+${m0(inSum)}</b></span><span><small>${t('cfOut')}</small><b class="cu">-${m0(outSum)}</b></span><span><small>${t('cfEnd')} ${ld(90, 0)}</small><b>${m0(fc[F])}</b></span></div>
  <svg class="cflow" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t('cfT'))}: ${m0(cum[P])} → ${m0(fc[F])}">${g}</svg>
  <div class="legend cfleg"><span><i class="ln"></i>${t('cfLeg1')}</span><span><i class="ln dash"></i>${t('cfLeg2')}</span><span><i class="dot"></i>${t('cfLeg3')}</span></div>`;
}

function profitCard(d) {
  const A = d.projs.filter(x => !x.done).slice(0, 6); if (!A.length) return '';
  const mx = Math.max(1, ...A.map(x => Math.abs(x.profit)));
  return `<div class="card ckc pp"><h2>${t('ppT')}</h2><p class="sub">${t('ppS')}</p>${A.map(x => { const bad = x.profit < 0 || x.j.st === 'over';
    return `<button class="pprow" data-open="${x.b.project.id}"><span class="ppl"><b>${esc(x.b.project.title)}</b><em class="${bad ? 'neg' : 'pos'}">${m0(x.profit)} · ${Math.round(x.pct)}%</em></span><span class="ppt"><i class="${x.profit < 0 || x.j.st === 'over' ? 'bad' : ''}" style="width:${Math.max(3, Math.abs(x.profit) / mx * 100)}%"></i></span>${x.j.st === 'over' ? `<small class="neg">${t('jc_over')}</small>` : ''}</button>`; }).join('')}</div>`;
}

function teamToday() {
  const today = S.today(), te = B.flatMap(b => (b.time_entries || []).filter(x => x.work_date === today && x.clock_in).map(x => ({ x, b })));
  const people = team.filter(m => m.active && (m.role === 'contractor' || m.role === 'manager'));
  if (!people.length) return '';
  const tm = s => new Date(s).toLocaleTimeString(LOC(), { hour: 'numeric', minute: '2-digit' });
  const rows = people.map(m => { const mine = te.filter(y => y.x.user_id === m.user_id).sort((a, b) => String(b.x.clock_in).localeCompare(String(a.x.clock_in)))[0];
    const ini = (m.name || '·').split(' ').map(z => z[0]).join('').slice(0, 2).toUpperCase();
    let st = `<em class="mut">${t('tmNone')}</em>`, sub = '', on = 0;
    if (mine) { const open = !mine.x.clock_out; sub = esc(mine.b.project.title) + ' · ' + t('tmSince').replace('{t}', tm(mine.x.clock_in));
      st = open ? (+mine.x.in_dist > 300 ? `<em class="cu">${t('tmAway').replace('{d}', Math.round(mine.x.in_dist))}</em>` : `<em class="pos">${t('tmOn')}</em>`) : `<em class="mut">${t('tmOut').replace('{t}', tm(mine.x.clock_out))}</em>`; on = open ? 2 : 1; }
    return { on, h: `<div class="tmrow"><span class="hav ${mine ? '' : 'off'}">${esc(ini)}</span><span class="tmn"><b>${esc(m.name || '·')}</b><small>${sub || t(m.role === 'manager' ? 'sbMgr' : 'contractor')}</small></span>${st}</div>` }; }).sort((a, b) => b.on - a.on);
  return `<div class="card ckc tm"><div class="top2"><h2>${t('tmT')}</h2><small class="sub">${t('tmCount').replace('{a}', rows.filter(r => r.on === 2).length).replace('{b}', rows.length)}</small></div>${rows.slice(0, 6).map(r => r.h).join('')}</div>`;
}

function activityCard() {
  const ev = events(B, 6); if (!ev.length) return '';
  return `<div class="card ckc ac"><h2>${t('acT')}</h2><ol class="acl">${ev.map(e => { const pr = B.find(b => b.project.id === e.pid)?.project;
    return `<li><i aria-hidden="true"></i><span><b>${e.who ? esc(e.who) + ' · ' : ''}${esc(e.txt)}</b><small>${pr ? esc(pr.title) + ' · ' : ''}${fdate(e.at)}</small></span></li>`; }).join('')}</ol></div>`;
}

/* numbers count up once when the dashboard first shows */
let ckCounted = false;
function v11After() {
  slidePill('main .hnav', 'hnav'); slidePill('.filters.dper', 'dper');
  enterCards();
  if (ckCounted || calm()) return;
  const els = document.querySelectorAll('.cpkrow [data-count]'); if (!els.length) return; ckCounted = true;
  els.forEach(el => { const end = +el.dataset.count, t0 = performance.now(), dur = 900;
    const step = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = m0(Math.round(end * e)); if (k < 1) requestAnimationFrame(step); else el.textContent = m0(end); };
    requestAnimationFrame(step); });
}

/* ---------- v12: screen build-in, work-type revenue, quick search and create ---------- */
S.addText({
  tyT: 'Ingresos por tipo de trabajo', tyS: 'Valor de los proyectos aprobados y cuánto deja cada tipo.', tyOther: 'Otros', tyProfit: 'deja', tyNone: 'Todavía no hay proyectos aprobados.',
  cmSearch: 'Buscar', cmPh: 'Busca un proyecto, cliente o factura', cmNew: 'Nuevo', cmNewProj: 'Estimado o proyecto nuevo', cmNewExp: 'Gasto (escanear recibo)', cmNewInv: 'Factura',
  cmCreate: 'Crear', cmProjects: 'Proyectos', cmClients: 'Clientes', cmInvoices: 'Facturas', cmGo: 'Ir a', cmNone: 'No encontré nada con eso.', cmPickInv: '¿Para qué proyecto es la factura?',
  cmHint: '↑ ↓ para moverte · Enter para abrir · Esc para cerrar', cmProj1: 'proyecto', cmProjN: 'proyectos', cmClose: 'Cerrar'
}, {
  tyT: 'Revenue by type of work', tyS: 'Value of approved projects and what each type leaves.', tyOther: 'Other', tyProfit: 'leaves', tyNone: 'No approved projects yet.',
  cmSearch: 'Search', cmPh: 'Search a project, client or invoice', cmNew: 'New', cmNewProj: 'Estimate or new project', cmNewExp: 'Expense (scan receipt)', cmNewInv: 'Invoice',
  cmCreate: 'Create', cmProjects: 'Projects', cmClients: 'Clients', cmInvoices: 'Invoices', cmGo: 'Go to', cmNone: 'Nothing found for that.', cmPickInv: 'Which project is the invoice for?',
  cmHint: '↑ ↓ to move · Enter to open · Esc to close', cmProj1: 'project', cmProjN: 'projects', cmClose: 'Close'
});

/* cards build in one after another when the section changes */
let ENTERKEY = null;
function enterCards() {
  const key = [view, hview, cur && cur.project && cur.project.id, ctab].join('|');
  if (key === ENTERKEY) return; ENTERKEY = key;
  if (calm() || !document.body.animate) return;
  const wrap = document.querySelector('main .wrap'); if (!wrap) return;
  const out = [];
  [...wrap.children].forEach(c => {
    if (c.matches('.hnav, .cbar, script, style')) return;
    if (c.matches('.cgrid, .cpkrow, .reps')) out.push(...c.children); else out.push(c);
  });
  const H = innerHeight;
  out.filter(el => { const r = el.getBoundingClientRect(); return r.height && r.top < H; }).slice(0, 14)
    .forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
      { duration: 280, delay: i * 40, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }));
}

/* revenue by type of work: one bar split by type, a row per type */
function typeCard(d) {
  const rows = (d.byType || []).filter(r => r.tot > 0);
  if (!rows.length) return `<div class="card ckc ty"><h2>${t('tyT')}</h2><p class="sub">${t('tyNone')}</p></div>`;
  let list = rows.slice(0, 5);
  if (rows.length > 5) { const rest = rows.slice(5), o = { k: '_other', n: 0, tot: 0, profit: 0 }; rest.forEach(r => { o.n += r.n; o.tot += r.tot; o.profit += r.profit; }); o.pct = o.tot ? o.profit / o.tot * 100 : 0; list = [...list, o]; }
  const all = list.reduce((a, r) => a + r.tot, 0), name = r => r.k === '_other' ? t('tyOther') : t('svc_' + r.k);
  const best = list.filter(r => r.k !== '_other').reduce((a, r) => !a || r.pct > a.pct ? r : a, null);
  return `<div class="card ckc ty"><h2>${t('tyT')}</h2><p class="sub">${t('tyS')}</p>
  <div class="tybar" role="img" aria-label="${esc(list.map(r => `${name(r)} ${Math.round(r.tot / all * 100)}%`).join(', '))}">${list.map((r, i) => `<i class="ty${r.k === '_other' ? 'x' : i + 1}" style="flex-grow:${r.tot}" title="${esc(name(r))} · ${m0(r.tot)}"></i>`).join('')}</div>
  <ul class="tyl">${list.map((r, i) => `<li><i class="ty${r.k === '_other' ? 'x' : i + 1}" aria-hidden="true"></i><span><b>${esc(name(r))}</b><small>${r.n} ${t(r.n === 1 ? 'cmProj1' : 'cmProjN')} · ${Math.round(r.tot / all * 100)}%</small></span><span class="tyv"><b>${m0(r.tot)}</b><small class="${r.profit < 0 ? 'neg' : r === best ? 'pos' : ''}">${t('tyProfit')} ${m0(r.profit)} · ${Math.round(r.pct)}%</small></span></li>`).join('')}</ul></div>`;
}

/* top bar: search and + New */
const SRCH = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>';
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
function topTools() {
  return `<button class="ghost tsrch" data-cmdk aria-label="${t('cmSearch')} (${isMac() ? '⌘' : 'Ctrl'}+K)" title="${t('cmSearch')} (${isMac() ? '⌘' : 'Ctrl'}+K)">${SRCH}<span class="gt">${t('cmSearch')}</span><kbd>${isMac() ? '⌘' : 'Ctrl'} K</kbd></button>
  ${menu(`<span aria-hidden="true">+</span><span class="gt"> ${t('cmNew')}</span>`, `<button data-qn="proj">${t('cmNewProj')}</button><button data-qn="exp">${t('cmNewExp')}</button><button data-qn="inv">${t('cmNewInv')}</button>`, 'r tnew')}`;
}

/* run an existing app action by clicking a hidden button, so every handler stays in one place */
function act(ds) { const b = document.createElement('button'); b.hidden = true; Object.assign(b.dataset, ds); app.appendChild(b); b.click(); b.remove(); }
const later = f => setTimeout(f, 30);
function quickNew(k) {
  if (k === 'proj') { act({ hv: 'projects' }); later(() => act({ newp: '' })); }
  else if (k === 'exp') act({ scan: 'general' });
  else if (k === 'inv') cmdkOpen('inv');
}
function newInvoiceFor(id) { act({ open: id, ctabgo: 'invoices' }); later(() => { invForm = true; render(); $('#iv-amt')?.focus(); }); }

/* command palette */
let CM = null;
const cmNorm = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function cmItems(mode, qq) {
  const w = cmNorm(qq).split(/\s+/).filter(Boolean), hit = (...f) => { const s = cmNorm(f.join(' ')); return w.every(x => s.includes(x)); };
  const G = [];
  const proj = b => ({ l: b.project.title || t('project'), s: [b.project.client_name, b.project.address].filter(Boolean).join(' · '), run: () => mode === 'inv' ? newInvoiceFor(b.project.id) : act({ open: b.project.id }) });
  if (mode === 'inv') {
    const xs = B.filter(b => rvOf(b.project) === 'approved' && (!w.length || hit(b.project.title, b.project.client_name, b.project.address)));
    xs.sort((a, b) => (stOf(a.project) === 'done') - (stOf(b.project) === 'done'));
    G.push([t('cmPickInv'), xs.slice(0, 12).map(proj)]); return G;
  }
  if (!w.length) {
    G.push([t('cmCreate'), [['proj', t('cmNewProj')], ['exp', t('cmNewExp')], ['inv', t('cmNewInv')]].map(([k, l]) => ({ l: '+ ' + l, run: () => quickNew(k), keep: k === 'inv' }))]);
    G.push([t('cmProjects'), B.filter(b => rvOf(b.project) === 'approved' && stOf(b.project) !== 'done').slice(0, 6).map(proj)]);
    return G;
  }
  G.push([t('cmProjects'), B.filter(b => hit(b.project.title, b.project.client_name, b.project.address, b.project.source_company, b.project.source_ref)).slice(0, 6).map(proj)]);
  const cl = {}; B.forEach(b => { const n = (b.project.client_name || '').trim(); if (n && hit(n)) (cl[n] = cl[n] || []).push(b); });
  G.push([t('cmClients'), Object.entries(cl).slice(0, 4).map(([n, bs]) => ({ l: n, s: `${bs.length} ${t(bs.length === 1 ? 'cmProj1' : 'cmProjN')}`, run: () => bs.length === 1 ? act({ open: bs[0].project.id }) : (q = n, act({ hv: 'projects' })) }))]);
  G.push([t('cmInvoices'), B.flatMap(b => invOf(b).map(i => ({ i, b }))).filter(({ i, b }) => hit(i.number, i.bill_to, b.project.title, b.project.client_name, i.amount)).slice(0, 5)
    .map(({ i, b }) => ({ l: `${i.number || t('invoice')} · ${m0(+i.amount || 0)}`, s: `${b.project.title || ''} · ${t('inv_' + (invState(i) === 'late' ? 'sent' : invState(i)))}${invState(i) === 'late' ? ' · ' + t('inv_late').replace('{n}', invDays(i)) : ''}`, run: () => act({ open: b.project.id, ctabgo: 'invoices' }) }))]);
  const secs = [...(isAdmin() ? [['dash', t('hv_dash')]] : []), ['projects', t('hv_projects')], ['leads', t('hv_leads')], ['crew', t('hv_crew')], ['inbox', t('hv_inbox')], ['review', t('hv_review')], ['feed', t('hv_feed')], ['taxes', t('hv_taxes')], ['settings', t('settingsNav')]];
  G.push([t('cmGo'), secs.filter(([, l]) => hit(l)).map(([k, l]) => ({ l, run: () => act({ hv: k }) }))]);
  return G.filter(g => g[1].length);
}
function cmdkOpen(mode = 'find') {
  if (!staff() || !(view === 'home' || view === 'project')) return;
  if (CM) { CM.mode = mode; CM.input.value = ''; return CM.draw(); }
  const back = document.activeElement, el = document.createElement('div');
  el.className = 'cmdk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t('cmSearch'));
  el.innerHTML = `<div class="cmbox"><div class="cmin">${SRCH}<input type="text" role="combobox" aria-expanded="true" aria-controls="cmlist" aria-autocomplete="list" autocomplete="off" spellcheck="false"><button class="cmx" aria-label="${t('cmClose')}">Esc</button></div><div class="cmlist" id="cmlist" role="listbox"></div><p class="cmft">${t('cmHint')}</p></div>`;
  document.body.appendChild(el);
  const input = el.querySelector('input'), list = el.querySelector('.cmlist');
  CM = { el, input, mode, act: 0, flat: [] };
  CM.draw = () => {
    input.placeholder = CM.mode === 'inv' ? t('cmPickInv') : t('cmPh');
    const G = cmItems(CM.mode, input.value); CM.flat = G.flatMap(g => g[1]); CM.act = Math.min(CM.act, Math.max(0, CM.flat.length - 1));
    let n = 0;
    list.innerHTML = CM.flat.length ? G.map(([h, xs]) => `<div class="cmg" role="group" aria-label="${esc(h)}"><div class="cmgh" aria-hidden="true">${esc(h)}</div>${xs.map(x => { const i = n++; return `<div class="cmo${i === CM.act ? ' on' : ''}" role="option" id="cmo-${i}" data-i="${i}" aria-selected="${i === CM.act}"><b>${esc(x.l)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ''}</div>`; }).join('')}</div>`).join('') : `<p class="cmnone">${t('cmNone')}</p>`;
    input.setAttribute('aria-activedescendant', CM.flat.length ? 'cmo-' + CM.act : '');
  };
  const mark = i => { CM.act = i; list.querySelectorAll('.cmo').forEach(o => { const on = +o.dataset.i === i; o.classList.toggle('on', on); o.setAttribute('aria-selected', on); if (on) o.scrollIntoView({ block: 'nearest' }); }); input.setAttribute('aria-activedescendant', 'cmo-' + i); };
  const close = () => { if (!CM) return; removeEventListener('keydown', key, true); el.remove(); CM = null; if (back && back.isConnected) back.focus({ preventScroll: true }); };
  const run = i => { const x = CM.flat[i]; if (!x) return; if (x.keep) return x.run(); close(); x.run(); };
  const key = e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (CM.mode === 'inv' && !input.value) { CM.mode = 'find'; return CM.draw(); } return close(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (CM.flat.length) mark((CM.act + (e.key === 'ArrowDown' ? 1 : -1) + CM.flat.length) % CM.flat.length); }
    else if (e.key === 'Enter') { e.preventDefault(); run(CM.act); }
    else if (e.key === 'Tab') { e.preventDefault(); input.focus(); }
  };
  addEventListener('keydown', key, true);
  input.addEventListener('input', () => { CM.act = 0; CM.draw(); });
  list.addEventListener('mousemove', e => { const o = e.target.closest('.cmo'); if (o && +o.dataset.i !== CM.act) mark(+o.dataset.i); });
  list.addEventListener('click', e => { const o = e.target.closest('.cmo'); if (o) run(+o.dataset.i); });
  el.addEventListener('mousedown', e => { if (e.target === el) close(); });
  el.querySelector('.cmx').addEventListener('click', close);
  CM.close = close; CM.draw(); input.focus();
}
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') { if (staff() && (view === 'home' || view === 'project')) { e.preventDefault(); cmdkOpen(); } return; }
  if (e.key === '/' && !CM && !e.target.closest('input, textarea, select, [contenteditable="true"]') && staff() && (view === 'home' || view === 'project')) { e.preventDefault(); cmdkOpen(); }
});
app.addEventListener('click', e => {
  const c = e.target.closest('[data-cmdk]'); if (c) { e.preventDefault(); return cmdkOpen(); }
  const n = e.target.closest('[data-qn]'); if (n) { e.preventDefault(); const m = n.closest('details.menu'); if (m) m.open = false; quickNew(n.dataset.qn); }
});

/* ---------- v13: PIN keypad, quick actions, voice and the phone bottom bar ---------- */
S.addText({
  pinT: 'Entra a C Plus', pinS: 'Escribe tu PIN de 6 números', pinWrong: 'Ese PIN no es. Intenta otra vez.', pinLocked: 'Demasiados intentos. Espera 15 minutos o entra con tu correo.', pinErr: 'No se pudo entrar. Revisa tu internet e intenta otra vez.',
  pinBusy: 'Entrando…', useEmail: 'Entrar con correo o Google', usePin: 'Entrar con PIN', pinDel: 'Borrar', pinKeys: 'Teclado del PIN', pinOf: '{n} de 6 números',
  pinNew: 'Elige tu PIN', pinNewS: '6 números que te acuerdes. Con esto entras a la app.', pinAgain: 'Escríbelo otra vez', pinAgainS: 'Para confirmar.', pinNoMatch: 'No coinciden. Empieza otra vez.',
  pinWeak: 'Ese PIN es muy fácil de adivinar. Usa otros números.', pinTaken: 'Ese PIN ya lo usa otra persona del equipo. Elige otro.', pinSaved: 'Listo. Ya puedes entrar con tu PIN.',
  pinFor: 'PIN para {n}', pinForS: '6 números. {n} los va a usar para entrar.', pinShowT: 'PIN de {n}', pinShowS: 'Díselo en persona o mándaselo por mensaje. No lo vas a volver a ver aquí.',
  pinSet: 'Poner PIN', pinChange: 'Cambiar PIN', pinMine: 'PIN para entrar', pinMineS: 'Entras con 6 números en vez de correo y contraseña.', pinHas: 'Tienes PIN', pinNone: 'Sin PIN todavía',
  pinAskT: 'Entra más fácil con un PIN', pinAskS: 'Elige 6 números y la próxima vez entras con eso, sin correo ni contraseña.', pinAskBtn: 'Crear mi PIN', done2: 'Listo', cancel2: 'Cancelar', close2: 'Cerrar', copied2: 'Copiado',
  qaT: '¿Qué vas a hacer?', qaMic: 'Dime qué quieres hacer', qa_photo: 'Subir foto o avance', qa_expense: 'Anotar gasto o recibo', qa_done: 'Marcar trabajo terminado', qa_change: 'Agregar un cambio', qa_pay: 'Anotar un pago', qa_mats: 'Ver materiales',
  qa_hours: 'Anotar mis horas', qa_log: 'Reporte del día', qa_msgs: 'Mandar un mensaje',
  qaWhich: '¿De qué proyecto?', qaListen: 'Te escucho…', qaSay: 'Por ejemplo: "anotar un gasto en Lehi" o "ver los materiales de Johnson"', qaType: 'O escríbelo aquí', qaGo: 'Ir', qaNo: 'No te entendí. ¿Es alguno de estos?',
  qaNoMic: 'Este teléfono no deja usar el micrófono aquí. Escríbelo o toca el micrófono del teclado.', qaMicOff: 'Permite el micrófono para C Plus en los ajustes del teléfono, o escríbelo aquí.', qaNoProj: 'Todavía no hay proyectos.',
  pinBigS: 'Rápido, con 6 números', orOther: 'o entra con tu cuenta', bnHome: 'Inicio', bnTalk: 'Hablar', bnMore: 'Más', bnMoreT: 'Más opciones'
}, {
  pinT: 'Sign in to C Plus', pinS: 'Enter your 6-digit PIN', pinWrong: 'That PIN is not right. Try again.', pinLocked: 'Too many tries. Wait 15 minutes or sign in with your email.', pinErr: 'Could not sign in. Check your internet and try again.',
  pinBusy: 'Signing in…', useEmail: 'Sign in with email or Google', usePin: 'Sign in with PIN', pinDel: 'Delete', pinKeys: 'PIN keypad', pinOf: '{n} of 6 digits',
  pinNew: 'Choose your PIN', pinNewS: '6 digits you will remember. You use them to sign in.', pinAgain: 'Enter it again', pinAgainS: 'To confirm.', pinNoMatch: 'They do not match. Start again.',
  pinWeak: 'That PIN is too easy to guess. Use other digits.', pinTaken: 'Someone else on the team already uses that PIN. Pick another.', pinSaved: 'Done. You can now sign in with your PIN.',
  pinFor: 'PIN for {n}', pinForS: '6 digits. {n} will use them to sign in.', pinShowT: '{n}\'s PIN', pinShowS: 'Tell them in person or send it by message. You will not see it here again.',
  pinSet: 'Set PIN', pinChange: 'Change PIN', pinMine: 'Sign-in PIN', pinMineS: 'Sign in with 6 digits instead of email and password.', pinHas: 'You have a PIN', pinNone: 'No PIN yet',
  pinAskT: 'Sign in faster with a PIN', pinAskS: 'Choose 6 digits and next time you sign in with them, no email or password.', pinAskBtn: 'Create my PIN', done2: 'Done', cancel2: 'Cancel', close2: 'Close', copied2: 'Copied',
  qaT: 'What do you need to do?', qaMic: 'Tell me what you need', qa_photo: 'Post a photo or update', qa_expense: 'Log an expense or receipt', qa_done: 'Mark work as done', qa_change: 'Add a change', qa_pay: 'Log a payment', qa_mats: 'See materials',
  qa_hours: 'Log my hours', qa_log: 'Daily report', qa_msgs: 'Send a message',
  qaWhich: 'Which project?', qaListen: 'Listening…', qaSay: 'For example: "log an expense on Lehi" or "see the Johnson materials"', qaType: 'Or type it here', qaGo: 'Go', qaNo: 'I did not get that. Is it one of these?',
  qaNoMic: 'This phone does not allow the microphone here. Type it or tap the keyboard microphone.', qaMicOff: 'Allow the microphone for C Plus in the phone settings, or type it here.', qaNoProj: 'There are no projects yet.',
  pinBigS: 'Fast, with 6 digits', orOther: 'or sign in with your account', bnHome: 'Home', bnTalk: 'Talk', bnMore: 'More', bnMoreT: 'More options'
});

const QI = {
  photo: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  expense: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  done: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  change: '<path d="M12 5v14M5 12h14"/>',
  pay: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  mats: '<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 12l9 4 9-4M3 17l9 4 9-4"/>',
  hours: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  log: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7"/>',
  msgs: '<path d="M4 5h16v11H9l-5 4z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>'
};
const svgI = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${QI[k] || HVI[k] || ''}</svg>`;

/* ---- bottom sheet used by the PIN, the project picker and the voice screen ---- */
let SHEETBACK = null;
function closeSheet() { const s = document.querySelector('.qsheet'); if (s) { s.remove(); } stopRec(); if (SHEETBACK && SHEETBACK.isConnected) SHEETBACK.focus({ preventScroll: true }); SHEETBACK = null; }
function openSheet(html, label) {
  const had = document.querySelector('.qsheet'); if (had) had.remove(); else SHEETBACK = document.activeElement;
  const el = document.createElement('div'); el.className = 'qsheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', label);
  el.innerHTML = `<div class="qbox">${html}</div>`;
  el.addEventListener('mousedown', e => { if (e.target === el) closeSheet(); });
  document.body.appendChild(el);
  const f = el.querySelector('[autofocus], input, button:not([data-qclose])'); f && f.focus({ preventScroll: true });
  return el;
}

/* ---- PIN keypad ---- */
// PIN_ON turns on when the v17 migration and the pin-login function are live in Supabase
const PIN_ON = true;
// the keypad opens first on devices where someone already uses a PIN; elsewhere email first, with a link to the PIN
const pinDevice = () => { try { return localStorage.getItem('cplus-pinmode') === '1'; } catch (_) { return false; } };
const pinRemember = () => { try { localStorage.setItem('cplus-pinmode', '1'); } catch (_) {} };
let loginMode = pinDevice() ? 'pin' : 'email', pinBuf = '', pinMine = null, pinAsked = false;
const pinDots = (n, id = 'pdots') => `<div class="pdots" id="${id}" role="img" aria-label="${t('pinOf').replace('{n}', n)}">${[0, 1, 2, 3, 4, 5].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
const pinKeys = attr => `<div class="pkeys" role="group" aria-label="${t('pinKeys')}">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map(k => k === '' ? '<span></span>' : k === 'del'
  ? `<button type="button" class="pk pkdel" ${attr}="del" aria-label="${t('pinDel')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11v12H9l-6-6z"/><path d="m12 10 4 4M16 10l-4 4"/></svg></button>`
  : `<button type="button" class="pk" ${attr}="${k}">${k}</button>`).join('')}</div>`;
const legalBits = () => `<p class="legal" style="margin-top:14px;font-size:13px;opacity:.75"><a href="${S.L === 'en' ? 'privacy.html' : 'privacidad.html'}" target="_blank" rel="noopener">${t('privacyLink')}</a> · <a href="${S.L === 'en' ? 'terms.html' : 'terminos.html'}" target="_blank" rel="noopener">${t('termsLink')}</a></p><div style="margin-top:16px">${S.langSeg()}</div>`;
function login() {
  if (!PIN_ON || loginMode !== 'pin' || new URLSearchParams(location.search).has('first')) return loginEmail();
  return `<div class="lock"><div class="box pinbox${busy ? ' wait' : ''}">${S.MARK('l')}<h1>${t('pinT')}</h1><p>${busy ? t('pinBusy') : t('pinS')}</p>
  ${pinDots(pinBuf.length)}<div class="err" role="alert" id="pinerr">${esc(err)}</div>${pinKeys('data-pk')}
  <button type="button" class="back" data-loginmode="email">${t('useEmail')}</button>${legalBits()}</div></div>`;
}
function pinPress(k) {
  if (busy) return;
  if (k === 'del') pinBuf = pinBuf.slice(0, -1); else if (pinBuf.length < 6) pinBuf += k;
  const d = $('#pdots'); if (d) d.outerHTML = pinDots(pinBuf.length);
  if (pinBuf.length === 6) pinLogin();
}
async function afterSignIn() {
  await loadAll(); view = 'home'; if (isAdmin() && hview === 'projects') { hview = 'dash'; loadDash(); }
  pushRefresh().then(() => { if (view === 'home') render(); });
  busy = false; const h = location.hash.slice(1); if (h && B.some(b => b.project.id === h)) return openProject(h);
  render();
}
async function pinLogin() {
  busy = true; err = ''; render();
  try { await API.pinSignIn(pinBuf); pinBuf = ''; pinRemember(); await afterSignIn(); }
  catch (x) {
    if (x.noaccess) { view = 'noaccess'; busy = false; pinBuf = ''; return render(); }
    err = x.code === 'wrong_pin' ? t('pinWrong') : x.code === 'locked' ? t('pinLocked') : t('pinErr');
    busy = false; pinBuf = ''; view = 'login'; render();
    const bx = $('.pinbox'); if (bx && !calm()) bx.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-10px)' }, { transform: 'translateX(10px)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(0)' }], { duration: 320 });
    try { navigator.vibrate && navigator.vibrate(80); } catch (_) {}
  }
}
/* choose or change a PIN: for me, or (admin) for someone on the team */
function pinSheet(uid) {
  const mine = uid === me.user_id, m = team.find(x => x.user_id === uid) || me, nm = esc((m.name || '').split(' ')[0]);
  const st = { step: 1, first: '', buf: '' };
  const draw = (msg = '') => {
    const h = st.step === 1 ? (mine ? t('pinNew') : t('pinFor').replace('{n}', nm)) : t('pinAgain');
    const s = st.step === 1 ? (mine ? t('pinNewS') : t('pinForS').replace('{n}', nm)) : t('pinAgainS');
    return `<h2>${h}</h2><p class="sub">${s}</p>${pinDots(st.buf.length, 'spdots')}<div class="err" role="alert">${esc(msg)}</div>${pinKeys('data-spk')}<div class="qacts"><button class="btn2" data-qclose>${t('cancel2')}</button></div>`;
  };
  let el = openSheet(draw(), mine ? t('pinNew') : t('pinFor').replace('{n}', nm)); el.classList.add('pinsheet');
  const redraw = msg => { const qb = el.querySelector('.qbox'); qb.classList.remove('wait'); qb.innerHTML = draw(msg); el.querySelector('.pk').focus({ preventScroll: true }); };
  const save = async pin => {
    el.querySelector('.qbox').classList.add('wait');
    try { await API.teamFn(mine ? 'set_my_pin' : 'set_pin', { user_id: uid, pin }); }
    catch (x) { st.step = 1; st.first = ''; st.buf = ''; return redraw(x.message === 'weak' ? t('pinWeak') : x.message === 'taken' ? t('pinTaken') : t('error') + ': ' + x.message); }
    pinMine = pinMine || new Set(); pinMine.add(uid);
    if (mine) { pinRemember(); closeSheet(); S.toast(t('pinSaved')); return render(); }
    el.querySelector('.qbox').innerHTML = `<h2>${t('pinShowT').replace('{n}', nm)}</h2><p class="bigpin">${pin.split('').join(' ')}</p><p class="sub">${t('pinShowS')}</p>
      <div class="qacts"><button class="btn2" data-copypin="${pin}">${t('copy')}</button><button class="primary" data-qclose>${t('done2')}</button></div>`;
    el.querySelector('.primary').focus(); render();
  };
  el.pinKey = k => {
    if (el.querySelector('.qbox.wait') || el.querySelector('.bigpin')) return;
    if (k === 'del') st.buf = st.buf.slice(0, -1); else if (st.buf.length < 6) st.buf += k;
    el.querySelector('#spdots').outerHTML = pinDots(st.buf.length, 'spdots');
    if (st.buf.length < 6) return;
    if (st.step === 1) { st.first = st.buf; st.buf = ''; st.step = 2; return setTimeout(() => redraw(), 120); }
    if (st.buf !== st.first) { st.step = 1; st.first = ''; st.buf = ''; return setTimeout(() => redraw(t('pinNoMatch')), 120); }
    save(st.buf);
  };
}
const pinLater = () => { try { return Date.now() - (+localStorage.getItem('cplus-pinlater') || 0) < 7 * 864e5; } catch (_) { return false; } };
function pinAsk() {
  if (!PIN_ON || !me || !pinMine || pinMine.has(me.user_id) || pinLater()) return '';
  return `<div class="card pinask"><div><b>${t('pinAskT')}</b><p class="sub">${t('pinAskS')}</p></div><div class="acts"><button class="primary" data-mypin>${t('pinAskBtn')}</button><button class="btn2" data-pinlater>${t('notNow')}</button></div></div>`;
}
function loadPinMine() { API.pinStatus().then(a => { pinMine = new Set(a); if (view === 'home') render(); }).catch(() => { pinMine = null; }); }

/* ---- quick actions and voice ---- */
const QA = {
  photo: { tab: 'progress', sel: '#nu', w: ['foto', 'fotos', 'imagen', 'avance', 'avances', 'actualiz', 'photo', 'picture', 'pic', 'update', 'progress'] },
  expense: { tab: 'money', sel: '[data-scan]', staff: 1, w: ['gasto', 'gastos', 'gaste', 'recibo', 'recibos', 'compre', 'expense', 'receipt', 'spent', 'bought'] },
  done: { tab: 'progress', sel: '.r-step', w: ['termin', 'listo', 'lista', 'complet', 'paso', 'pasos', 'etapa', 'acab', 'finish', 'done', 'complete', 'step'] },
  change: { tab: 'changes', sel: '[data-add=change_orders]', staff: 1, w: ['cambio', 'cambios', 'extra', 'adicional', 'change', 'changes'] },
  pay: { tab: 'pays', sel: '@paysheet', staff: 1, w: ['pago', 'pagos', 'cobr', 'abono', 'anticipo', 'deposit', 'payment', 'paid', 'pay', 'collect'] },
  invoice: { tab: 'pays', sel: '@invoice', staff: 1, w: ['factura', 'facturas', 'invoice', 'bill'] },
  mats: { tab: 'materials', sel: '.r-mat2', w: ['material', 'materiales', 'materials', 'comprar', 'shopping'] },
  hours: { tab: 'hours', sel: '#hr-h', crew: 1, w: ['hora', 'horas', 'hours', 'hour', 'tiempo', 'time'] },
  log: { tab: 'logs', sel: '#lg-work', w: ['reporte', 'diario', 'bitacora', 'report', 'daily', 'log'] },
  msgs: { tab: 'messages', sel: 'textarea', w: ['mensaje', 'mensajes', 'chat', 'escrib', 'message', 'messages', 'text'] },
  docs: { tab: 'docs', sel: '', staff: 1, w: ['contrato', 'document', 'firma', 'firmar', 'docusign', 'contract', 'sign'] },
  est: { tab: 'estimate', sel: '', staff: 1, w: ['estimado', 'presupuesto', 'cotiz', 'precio', 'estimate', 'quote', 'price'] },
  cost: { tab: 'cost', sel: '', staff: 1, w: ['costo', 'ganancia del proyecto', 'cost', 'margin', 'margen'] },
  client: { tab: 'project', sel: '', staff: 1, w: ['cliente', 'telefono', 'direccion', 'correo', 'client', 'phone', 'address', 'email'] },
  team: { tab: 'team', sel: '', w: ['equipo', 'contratista', 'asignar', 'crew', 'team', 'assign'] },
  // without a project
  dash: { nav: 'dash', admin: 1, w: ['resumen', 'inicio', 'tablero', 'overview', 'dashboard', 'home'] },
  projects: { nav: 'projects', w: ['proyectos', 'trabajos', 'projects', 'jobs'] },
  leads: { nav: 'leads', staff: 1, w: ['prospecto', 'prospectos', 'lead', 'leads', 'solicitud', 'solicitudes'] },
  inbox: { nav: 'inbox', staff: 1, w: ['bandeja', 'inbox', 'mensajes nuevos'] },
  review: { nav: 'review', staff: 1, w: ['revisar', 'por revisar', 'review', 'aprobar', 'approve'] },
  taxes: { nav: 'taxes', staff: 1, w: ['impuesto', 'impuestos', 'taxes', 'tax'] },
  crew: { nav: 'crew', staff: 1, w: ['por contratista', 'contratistas', 'contractors'] },
  feed: { nav: 'feed', staff: 1, w: ['actividad', 'activity'] },
  settings: { nav: 'settings', w: ['ajuste', 'ajustes', 'configur', 'pin', 'settings'] }
};
const qaOk = k => { const a = QA[k]; return a && !(a.staff && !staff()) && !(a.crew && staff()) && !(a.admin && !isAdmin()); };
const qaTiles = () => (staff() ? ['photo', 'expense', 'done', 'change', 'pay', 'mats'] : ['photo', 'done', 'hours', 'log', 'mats', 'msgs']).filter(qaOk);
const qn = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
const QSTOP = new Set(['para', 'proyecto', 'project', 'casa', 'home', 'cliente', 'nuevo', 'familia', 'family', 'with', 'from', 'that', 'this', 'esta', 'este']);
const qaList = () => { const a = B.filter(b => (!staff() || rvOf(b.project) === 'approved') && stOf(b.project) !== 'done'); return a.length ? a : B; };
function qParse(text) {
  const n = ' ' + qn(text) + ' ';
  let best = null;
  for (const [k, a] of Object.entries(QA)) if (qaOk(k)) for (const w of a.w) { const i = n.indexOf(' ' + w); if (i >= 0 && (!best || i < best.i || (i === best.i && w.length > best.l))) best = { k, i, l: w.length }; }
  let proj = null, ps = 0;
  for (const b of B) {
    const toks = qn([b.project.client_name, b.project.title, b.project.address].join(' ')).split(' ').filter(x => x.length >= 4 && !QSTOP.has(x) && !/^\d+$/.test(x));
    const sc = new Set(toks.filter(x => n.includes(' ' + x))).size;
    if (sc > ps) { ps = sc; proj = b; }
  }
  let step = null;
  if (proj && best && best.k === 'done') step = proj.steps.find(s => !s.done && qn(s.title).split(' ').some(x => x.length >= 5 && n.includes(' ' + x)));
  return { action: best && best.k, proj, step };
}
function qaGo(action, proj, step) {
  const a = QA[action]; if (!a) return;
  if (a.nav) { closeSheet(); cur = null; view = 'home'; hview = a.nav; if (a.nav === 'dash') loadDash(); try { history.replaceState(null, '', location.pathname); } catch (_) {} render(); return scrollTo(0, 0); }
  const list = qaList();
  if (!proj) {
    if (!list.length) { closeSheet(); return S.toast(t('qaNoProj')); }
    if (list.length === 1) proj = list[0]; else return qaPick(action, list);
  }
  closeSheet();
  try { localStorage.setItem('cplus-qa-last', proj.project.id); } catch (_) {}
  ctab = a.tab; openProject(proj.project.id);
  qaFocus(step ? `[data-id="${step.id}"]` : a.sel);
}
function qaPick(action, list) {
  const last = (() => { try { return localStorage.getItem('cplus-qa-last'); } catch (_) { return null; } })();
  list = list.slice().sort((x, y) => (y.project.id === last) - (x.project.id === last));
  const el = openSheet(`<h2>${t('qaWhich')}</h2><p class="sub">${esc(t('qa_' + action) || '')}</p><div class="qpick">${list.map(b => `<button data-qp="${b.project.id}"><b>${esc(b.project.title || t('project'))}</b><small>${esc([b.project.client_name, b.project.address].filter(Boolean).join(' · '))}</small></button>`).join('')}</div><div class="qacts"><button class="btn2" data-qclose>${t('cancel2')}</button></div>`, t('qaWhich'));
  el.addEventListener('click', e => { const b = e.target.closest('[data-qp]'); if (b) qaGo(action, list.find(x => x.project.id === b.dataset.qp)); });
}
function qaFocus(sel) {
  if (!sel) return;
  if (sel === '@paysheet') return setTimeout(() => { const m = S.calc(cur).ms.find(z => z.st === 'next' || z.st === 'partial'); paySheet(m ? m.id : null); }, 160);
  if (sel === '@invoice') return setTimeout(() => { invForm = true; render(); qaFocus('#iv-amt'); }, 60);
  setTimeout(() => {
    let el = document.querySelector(sel); if (!el) return;
    if (sel === '.r-step') el = [...document.querySelectorAll('.r-step')].find(r => !(r.querySelector('input[type=checkbox]') || {}).checked) || el;
    if (sel === '.r-mat2') el = el.closest('.card') || el;
    if (sel.startsWith('[data-id=')) el = el.closest('.row') || el;
    el.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
    const box = el.closest('.row,.card') || el; box.classList.remove('qhit'); void box.offsetWidth; box.classList.add('qhit');
    if (/^(INPUT|TEXTAREA)$/.test(el.tagName)) el.focus({ preventScroll: true });
  }, 160);
}
let rec = null;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function stopRec() { if (rec) { try { rec.abort(); } catch (_) {} rec = null; } }
function qaVoice() {
  const el = openSheet(`<div class="qmic" aria-hidden="true">${svgI('mic')}</div><h2 id="qv-h">${SR ? t('qaListen') : t('qaMic')}</h2><p id="qv-said" class="qsaid" aria-live="polite">${t('qaSay')}</p>
    <form id="qv-f" class="qtype"><label class="sr" for="qv-in">${t('qaType')}</label><input id="qv-in" type="text" enterkeyhint="go" autocomplete="off" placeholder="${t('qaType')}"><button class="primary" type="submit">${t('qaGo')}</button></form>
    <div id="qv-sug"></div><div class="qacts"><button class="btn2" data-qclose>${t('cancel2')}</button></div>`, t('qaMic'));
  const said = el.querySelector('#qv-said'), inp = el.querySelector('#qv-in');
  const handle = text => {
    const r = qParse(text);
    if (r.action) return qaGo(r.action, r.proj, r.step);
    if (r.proj) { closeSheet(); ctab = 'dash'; return openProject(r.proj.project.id); }
    el.querySelector('#qv-h').textContent = t('qaNo');
    el.querySelector('#qv-sug').innerHTML = `<div class="qa-grid qa-sm">${qaTiles().slice(0, 4).map(k => `<button data-qa="${k}">${svgI(k)}<span>${t('qa_' + k)}</span></button>`).join('')}</div>`;
  };
  el.querySelector('#qv-f').addEventListener('submit', e => { e.preventDefault(); stopRec(); if (inp.value.trim()) handle(inp.value); });
  el.addEventListener('click', e => { const b = e.target.closest('[data-qa]'); if (b) qaGo(b.dataset.qa); });
  if (!SR) { said.textContent = t('qaNoMic'); inp.focus(); return; }
  try {
    rec = new SR(); rec.lang = S.L === 'en' ? 'en-US' : 'es-US'; rec.interimResults = true; rec.maxAlternatives = 1;
    let final = '';
    rec.onresult = ev => { let txt = ''; for (const r of ev.results) { txt += r[0].transcript; if (r.isFinal) final = txt; } said.textContent = '"' + txt + '"'; };
    rec.onerror = ev => { said.textContent = ev.error === 'not-allowed' || ev.error === 'service-not-allowed' ? t('qaMicOff') : t('qaNoMic'); const m = el.querySelector('.qmic'); m && m.classList.remove('on'); inp.focus(); };
    rec.onend = () => { const m = el.querySelector('.qmic'); m && m.classList.remove('on'); if (final && document.body.contains(el)) handle(final); rec = null; };
    rec.start(); el.querySelector('.qmic').classList.add('on');
  } catch (_) { said.textContent = t('qaNoMic'); inp.focus(); }
}
function quickCard() {
  if (!B.length || creating) return pinAsk();
  return pinAsk() + `<section class="card qa" aria-labelledby="qa-h"><h2 id="qa-h">${t('qaT')}</h2>
  <div class="qa-grid">${qaTiles().map(k => `<button data-qa="${k}">${svgI(k)}<span>${t('qa_' + k)}</span></button>`).join('')}</div>
  <button class="micbtn" data-qvoice>${svgI('mic')}<span>${t('qaMic')}</span></button></section>`;
}

/* ---- phone bottom bar: four places and the microphone in the middle ---- */
function bnavItems() {
  const nr = B.filter(b => rvOf(b.project) === 'review').length, lc = leadCounts();
  const all = staff() ? [...(isAdmin() ? [['dash', t('bnHome')]] : []), ['projects', t('hv_projects')], ['inbox', t('hv_inbox'), allUnread()], ['review', t('hv_review'), nr], ['leads', t('hv_leads'), lc.fresh + lc.due], ['crew', t('hv_crew')], ['feed', t('hv_feed')], ['taxes', t('hv_taxes')], ...(isAdmin() ? [['history', t('hv_history')]] : [])] : [['projects', t('bnHome')]];
  return all;
}
function bnav() {
  if (!(view === 'home' || view === 'project') || !me) return '';
  const all = bnavItems(), main = all.slice(0, staff() ? 3 : 1), rest = all.slice(main.length);
  const at = view === 'project' ? 'projects' : hview, restN = rest.reduce((a, x) => a + (x[2] || 0), 0), restOn = rest.some(x => x[0] === at) || hview === 'settings' && view === 'home';
  const btn = ([k, l, n]) => `<button data-bn="${k}" class="${at === k ? 'on' : ''}"${at === k ? ' aria-current="page"' : ''}>${k === 'dash' ? svgI('home') : (HVI[k] ? svgI(k) : svgI('home'))}<span>${l}</span>${n ? `<em class="badge">${n}</em>` : ''}</button>`;
  const left = staff() ? main.slice(0, 2) : main, right = staff() ? main.slice(2) : [];
  return `<nav class="bnav" aria-label="${t('bnMoreT')}">${left.map(btn).join('')}<button class="bmic" data-qvoice aria-label="${t('qaMic')}">${svgI('mic')}<span>${t('bnTalk')}</span></button>${right.map(btn).join('')}
  <button data-bnmore class="${restOn ? 'on' : ''}" aria-haspopup="dialog">${svgI('more')}<span>${t('bnMore')}</span>${restN ? `<em class="badge">${restN}</em>` : ''}</button></nav>`;
}
function moreSheet() {
  const all = bnavItems(), rest = all.slice(staff() ? 3 : 1);
  openSheet(`<h2>${t('bnMoreT')}</h2><div class="qmore">${rest.map(([k, l, n]) => `<button data-bn="${k}">${svgI(k)}<span>${l}</span>${n ? `<em class="badge">${n}</em>` : ''}</button>`).join('')}
  ${staff() ? `<button data-qcmdk>${SRCH}<span>${t('cmSearch')}</span></button>` : ''}<button data-bn="settings">${svgI('gear')}<span>${t('settingsNav')}</span></button></div>
  <div class="qacts"><button class="btn2" data-qclose>${t('close2')}</button></div>`, t('bnMoreT'));
}
function v13After() {
  if (view === 'home' && me && !instTried && S.installSheet) { instTried = true; setTimeout(() => { if (view === 'home' && !document.querySelector('.qsheet,.cmdk')) S.installSheet('admin'); }, 1800); }
  if (view === 'home' || view === 'project') { const h = bnav(); if (h) app.insertAdjacentHTML('beforeend', h); document.body.classList.toggle('hasbnav', !!h); } else document.body.classList.remove('hasbnav');
  if (PIN_ON && !pinAsked && me && (view === 'home' || view === 'project')) { pinAsked = true; loadPinMine(); }
}

/* one listener, first in line, for everything above */
document.addEventListener('click', e => {
  const x = e.target.closest('[data-pk],[data-spk],[data-loginmode],[data-qa],[data-qvoice],[data-qclose],[data-bn],[data-bnmore],[data-mypin],[data-setpin],[data-pinlater],[data-copypin],[data-qcmdk]');
  if (!x) return;
  const d = x.dataset; e.preventDefault(); e.stopPropagation();
  if (d.pk) return pinPress(d.pk);
  if (d.spk) { const s = x.closest('.qsheet'); return s && s.pinKey && s.pinKey(d.spk); }
  if (d.loginmode) { loginMode = d.loginmode; err = ''; pinBuf = ''; render(); const f = $(loginMode === 'pin' ? '.pk' : '#em'); return f && f.focus(); }
  if ('qclose' in d) return closeSheet();
  if ('qcmdk' in d) { closeSheet(); return cmdkOpen(); }
  if (d.qa) { if (!x.closest('.qsheet')) closeSheet(); return qaGo(d.qa); }
  if ('qvoice' in d) return qaVoice();
  if ('bnmore' in d) return moreSheet();
  if (d.bn) { closeSheet(); return qaGo(d.bn); }
  if ('mypin' in d) return pinSheet(me.user_id);
  if (d.setpin) return pinSheet(d.setpin);
  if ('pinlater' in d) { try { localStorage.setItem('cplus-pinlater', String(Date.now())); } catch (_) {} return render(); }
  if (d.copypin) { try { navigator.clipboard.writeText(d.copypin); S.toast(t('copied2')); } catch (_) {} }
}, true);
document.addEventListener('keydown', e => {
  const sh = document.querySelector('.qsheet');
  if (sh && e.key === 'Escape') { e.preventDefault(); return closeSheet(); }
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea, select')) return;
  const k = /^[0-9]$/.test(e.key) ? e.key : e.key === 'Backspace' ? 'del' : null; if (!k) return;
  if (sh && sh.pinKey) { e.preventDefault(); return sh.pinKey(k); }
  if (!sh && view === 'login' && loginMode === 'pin') { e.preventDefault(); pinPress(k); }
});

/* ---------- v14: getting paid by stage, short project header, scan-first expenses, document path, same client, install guide ---------- */
S.addText({
  cobrosTab: 'Cobros', stageN: 'Etapa {n}', paidOf: 'Pagado {a} de {b}', stillDue: 'Falta {a}', paidFull: 'Pagado completo', logPayBtn: 'Registrar pago', logOtherPay: 'Registrar otro pago',
  invoiceBtn: 'Factura', invForStage: 'Crear factura', payAll: 'Todo', half: 'Mitad', whereGoes: '¿A dónde va el dinero?', spEst: 'Como el estimado ({p}% material)', spMat: 'Todo material', spLab: 'Todo mano de obra', spCustom: 'Yo lo separo',
  noSplit: 'Sin separar', willBeFull: 'Con esto la etapa queda pagada completa.', willBePart: 'Pago parcial: quedará {a} pendiente en esta etapa.', savePay: 'Guardar pago', savingPay: 'Guardando…', payOk: 'Pago guardado', payOkRcpt: 'Pago guardado con su recibo',
  receiptBtn: 'Recibo', noMs: 'Todavía no hay calendario de pagos. Agrega las etapas (por ejemplo: anticipo, a mitad de obra, al terminar).', msEditBtn: 'Editar etapas', doneEdit: 'Listo', optional: 'Opcional', mat2: 'Material', lab2: 'Mano de obra',
  invsT: 'Facturas', receiptT: 'RECIBO DE PAGO', contactBtn: 'Contactar', callBtn: 'Llamar', textBtn: 'Mensaje', mapsBtn: 'Cómo llegar', buyManual: 'Anotar a mano', buyScanS: 'Toma una foto de la factura y la app llena los datos por ti.',
  grpT: 'Mismo cliente', grpS: 'Une este proyecto con otro del mismo cliente. Con cualquiera de sus links, el cliente ve todos sus proyectos en una sola página.', grpNone: 'Solo este proyecto', grpWith: 'El cliente también ve: {x}', grpPick: 'Unir con…', nProj: '{n} proyectos'
}, {
  cobrosTab: 'Payments', stageN: 'Stage {n}', paidOf: 'Paid {a} of {b}', stillDue: '{a} left', paidFull: 'Paid in full', logPayBtn: 'Log payment', logOtherPay: 'Log another payment',
  invoiceBtn: 'Invoice', invForStage: 'Create invoice', payAll: 'All', half: 'Half', whereGoes: 'Where does the money go?', spEst: 'Like the estimate ({p}% materials)', spMat: 'All materials', spLab: 'All labor', spCustom: 'I will split it',
  noSplit: 'Not split', willBeFull: 'This pays the stage in full.', willBePart: 'Partial payment: {a} will still be due on this stage.', savePay: 'Save payment', savingPay: 'Saving…', payOk: 'Payment saved', payOkRcpt: 'Payment saved with its receipt',
  receiptBtn: 'Receipt', noMs: 'There is no payment schedule yet. Add the stages (for example: deposit, halfway, at the end).', msEditBtn: 'Edit stages', doneEdit: 'Done', optional: 'Optional', mat2: 'Materials', lab2: 'Labor',
  invsT: 'Invoices', receiptT: 'PAYMENT RECEIPT', contactBtn: 'Contact', callBtn: 'Call', textBtn: 'Text', mapsBtn: 'Directions', buyManual: 'Type it in', buyScanS: 'Take a photo of the receipt and the app fills in the details for you.',
  grpT: 'Same client', grpS: 'Link this project with another one for the same client. With any of their links, the client sees all their projects on one page.', grpNone: 'Only this project', grpWith: 'The client also sees: {x}', grpPick: 'Link with…', nProj: '{n} projects'
});

/* ---- 1. getting paid: colored stage cards, a payment sheet, partial payments, saved receipts, invoices in the same place ---- */
let msEdit = false, invMs = null;
const PAYM = ['Zelle', 'Efectivo', 'Cheque', 'Transferencia', 'Tarjeta', 'Otro'], PAYM_EN = { Efectivo: 'Cash', Cheque: 'Check', Transferencia: 'Bank transfer', Tarjeta: 'Card', Otro: 'Other' };
const payM = m => S.L === 'en' ? (PAYM_EN[m] || m) : m;
const paySorted = () => cur.payments.slice().sort((a, b) => String(a.paid_on).localeCompare(String(b.paid_on)) || String(a.created_at || '').localeCompare(String(b.created_at || '')));
function estMix() { let lab = 0, mat = 0; (cur.items || []).forEach(i => { const v = (+i.qty || 0) * (+i.price || 0); if (i.kind === 'lab') lab += v; else mat += v; }); return lab + mat > 0 ? mat / (lab + mat) : 0.5; }
const MSICO = { paid: '<path d="m6 12 4 4 8-9"/>', partial: '<path d="M12 4a8 8 0 1 0 8 8h-8z"/>', next: '<path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="8"/>', later: '<circle cx="12" cy="12" r="8"/>' };
function cPays() {
  const c = S.calc(cur), pays = paySorted(), pct = c.tot > 0 ? Math.min(100, Math.round(c.paid / c.tot * 100)) : 0;
  const matIn = pays.reduce((a, x) => a + (+x.material_amount || 0), 0), labIn = pays.reduce((a, x) => a + (+x.labor_amount || 0), 0), noSplit = Math.max(0, c.paid - matIn - labIn);
  const invFor = m => invOf(cur).find(i => i.milestone_id === m.id && i.status !== 'void');
  const card = (m, i) => { const iv = invFor(m);
    return `<div class="mscard st-${m.st}"><div class="msc-top"><span class="msc-ico" aria-hidden="true"><svg viewBox="0 0 24 24">${MSICO[m.st]}</svg></span><div class="msc-t"><b>${esc(m.label || t('stageN').replace('{n}', i + 1))}</b><span class="msc-pill">${t('ms_' + m.st)}</span></div><span class="msc-amt">${m0(m.amount)}</span></div>
    ${msDue(m)}
    ${m.st === 'partial' ? `<div class="msc-bar" role="img" aria-label="${Math.round(m.covered / m.amount * 100)}%"><i style="width:${Math.round(m.covered / m.amount * 100)}%"></i></div><p class="msc-line">${t('paidOf').replace('{a}', m0(m.covered)).replace('{b}', m0(m.amount))} · <b>${t('stillDue').replace('{a}', m0(m.left))}</b></p>` : ''}
    ${m.st === 'paid' ? `<p class="msc-line">${t('paidFull')}</p>` : ''}
    ${m.pays.length ? `<p class="msc-pays">${m.pays.map(x => `${fdate(x.paid_on)} · ${m0(x.amount)}${x.method ? ' · ' + esc(payM(x.method)) : ''}`).join('<br>')}</p>` : ''}
    ${iv ? `<div class="msc-inv">${invPill(iv)}<span>${esc(iv.number)} · ${m0(iv.amount)}</span><button class="btn2 sm" data-invpdf="${iv.id}">PDF</button>${iv.status === 'draft' || iv.status === 'sent' ? `<button class="btn2 sm" data-invsend="${iv.id}">${iv.status === 'sent' ? t('invResend') : t('invSend')}</button>` : ''}</div>` : ''}
    ${m.st !== 'paid' ? `<div class="msc-acts"><button class="${m.st === 'next' || m.st === 'partial' ? 'primary' : 'btn2'}" data-paysheet="${m.id}">${t('logPayBtn')}</button>${iv ? '' : `<button class="btn2" data-invms="${m.id}">${t('invForStage')}</button>`}<button class="btn2" data-plan="${m.id}">${t(m.st === 'partial' ? 'plLeftBtn' : 'plBtn')}</button></div>` : ''}</div>`; };
  return `<section class="paysum card"><div class="ps-row"><div><small>${t('collected')}</small><b class="ps-in">${m0(c.paid)}</b></div><div class="ps-r"><small>${t('receivable')}</small><b class="ps-due">${m0(c.bal)}</b></div></div>
    <div class="ps-bar" role="img" aria-label="${pct}% ${t('collected')}"><i style="width:${pct}%"></i></div><p class="ps-of">${pct}% ${t('of')} ${m0(c.tot)}</p>
    ${c.paid ? `<div class="ps-split"><span class="sw-mat"></span>${t('mat2')} <b>${m0(matIn)}</b><span class="sw-lab"></span>${t('lab2')} <b>${m0(labIn)}</b>${noSplit > 0.5 ? `<span class="sw-no"></span>${t('noSplit')} <b>${m0(noSplit)}</b>` : ''}</div>` : ''}</section>
  <div class="card"><div class="cardhead"><h2>${t('schedule')}</h2><button class="btn2 sm" data-msedit aria-pressed="${msEdit}">${msEdit ? t('doneEdit') : t('msEditBtn')}</button></div>
    ${msEdit ? `<p class="sub">${t('msHint')} ${t('scheduleTotal')}: <b>${money(c.msTotal)}</b> · ${t('contract')}: <b>${money(c.tot)}</b></p>${c.ms.map(m => `<div class="row r-ms">${fld('milestones', m, 'label', 'text', 'lb2')}${fld('milestones', m, 'amount', 'number', 'am')}${fld('milestones', m, 'due_on', 'date', 'dt')}${del('milestones', m.id)}</div>`).join('')}<button class="add" data-add="milestones">${t('addMs')}</button>`
      : c.ms.length ? `<div class="mslist">${c.ms.map(card).join('')}</div>` : `<p class="sub">${t('noMs')}</p><button class="primary" data-msquick>${t('msQuick')}</button> <button class="add" data-msedit>${t('addMs')}</button>`}
    ${!msEdit ? `<button class="btn2 wide" data-paysheet="">${t('logOtherPay')}</button>` : ''}</div>
  ${cInvoices(true)}
  <div class="card"><h2>${t('history')}</h2>${pays.slice().reverse().map(x => `<div class="payrow2"><div class="pr-main"><b>${m0(x.amount)}</b><small>${fdate(x.paid_on)}${x.method ? ' · ' + esc(payM(x.method)) : ''}${x.milestone_id ? ' · ' + esc((c.ms.find(m => m.id === x.milestone_id) || {}).label || '') : ''}</small>${(+x.material_amount || +x.labor_amount) ? `<small class="pr-split"><span class="sw-mat"></span>${m0(x.material_amount)} <span class="sw-lab"></span>${m0(x.labor_amount)}</small>` : ''}${x.note ? `<small>${esc(x.note)}</small>` : ''}</div>
    <div class="pr-acts">${x.receipt_file ? `<button class="btn2 sm" data-rcptfile="${esc(x.receipt_file)}">${t('receiptBtn')}</button>` : `<button class="btn2 sm" data-rcpt="${x.id}">${t('receiptBtn')}</button>`}${del('payments', x.id)}</div></div>`).join('') || `<p class="sub">${t('none')}</p>`}</div>`;
}
function paySheet(msId) {
  const c = S.calc(cur), m = c.ms.find(x => x.id === msId) || null, due = m ? m.left : Math.max(0, c.bal), mix = estMix();
  const chip = (name, v, lab, on) => `<label class="chipr"><input type="radio" name="${name}" value="${esc(v)}"${on ? ' checked' : ''}><span>${lab}</span></label>`;
  const el = openSheet(`<form id="psf" class="psheet"><h2>${t('logPayBtn')}</h2><p class="sub">${m ? esc(m.label) + ' · ' : ''}${t('stillDue').replace('{a}', m0(due))}</p>
    <label class="ps-amtl">${t('amt')}<span class="ps-amtw"><span aria-hidden="true">$</span><input id="ps-amt" type="number" inputmode="decimal" step="any" min="0" value="${due > 0 ? Math.round(due * 100) / 100 : ''}"></span></label>
    ${due > 0 ? `<div class="chips"><button type="button" class="chipb" data-psamt="${Math.round(due * 100) / 100}">${t('payAll')} ${m0(due)}</button><button type="button" class="chipb" data-psamt="${Math.round(due / 2 * 100) / 100}">${t('half')} ${m0(due / 2)}</button></div>` : ''}
    <p class="ps-st" id="ps-st" aria-live="polite"></p>
    <fieldset><legend>${t('payMethod')}</legend><div class="chips">${PAYM.map((x, i) => chip('ps-m', x, payM(x), i === 0)).join('')}</div></fieldset>
    <fieldset><legend>${t('whereGoes')}</legend><div class="chips">${chip('ps-sp', 'est', t('spEst').replace('{p}', Math.round(mix * 100)), 1)}${chip('ps-sp', 'mat', t('spMat'))}${chip('ps-sp', 'lab', t('spLab'))}${chip('ps-sp', 'custom', t('spCustom'))}</div>
      <div class="ps-cust grid2" id="ps-cust" hidden><label>${t('mat2')}<input id="ps-mat" type="number" inputmode="decimal" step="any" min="0"></label><label>${t('lab2')}<input id="ps-lab" type="number" inputmode="decimal" step="any" min="0"></label></div>
      <p class="ps-splitp" id="ps-splitp"></p></fieldset>
    <div class="grid2"><label>${t('date')}<input id="ps-date" type="date" value="${S.today()}"></label><label>${t('note')}<input id="ps-note" type="text" placeholder="${t('optional')}"></label></div>
    <div class="qacts"><button class="btn2" type="button" data-qclose>${t('cancel')}</button><button class="primary" type="submit">${t('savePay')}</button></div></form>`, t('logPayBtn'));
  const $e = q => el.querySelector(q), amt = () => Math.max(0, +$e('#ps-amt').value || 0), spv = () => (el.querySelector('[name=ps-sp]:checked') || {}).value;
  const split = () => { const v = spv(), a = amt();
    if (v === 'mat') return [a, 0]; if (v === 'lab') return [0, a];
    if (v === 'custom') { const mt = Math.min(a, Math.max(0, +$e('#ps-mat').value || 0)); return [mt, Math.round((a - mt) * 100) / 100]; }
    const mt = Math.round(a * mix * 100) / 100; return [mt, Math.round((a - mt) * 100) / 100]; };
  const upd = () => { const a = amt(), [mt, lb] = split();
    $e('#ps-st').className = 'ps-st ' + (a <= 0 ? '' : a >= due - 0.005 ? 'ok' : 'part');
    $e('#ps-st').textContent = a <= 0 || !m ? '' : a >= due - 0.005 ? t('willBeFull') : t('willBePart').replace('{a}', m0(due - a));
    $e('#ps-cust').hidden = spv() !== 'custom';
    if (!$e('#ps-cust').hidden && document.activeElement !== $e('#ps-lab')) $e('#ps-lab').value = lb || '';
    $e('#ps-splitp').innerHTML = a > 0 ? `<span class="sw-mat"></span>${t('mat2')} <b>${m0(mt)}</b> <span class="sw-lab"></span>${t('lab2')} <b>${m0(lb)}</b>` : ''; };
  el.addEventListener('input', e => { if (e.target.id === 'ps-lab') $e('#ps-mat').value = Math.max(0, Math.round((amt() - (+e.target.value || 0)) * 100) / 100); upd(); });
  el.addEventListener('change', upd);
  el.addEventListener('click', e => { const b = e.target.closest('[data-psamt]'); if (b) { $e('#ps-amt').value = b.dataset.psamt; upd(); } });
  $e('#psf').addEventListener('submit', async e => {
    e.preventDefault(); const a = amt(); if (!a) return $e('#ps-amt').focus();
    const btn = $e('#psf .primary'); if (btn.disabled) return; btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.textContent = t('savingPay');
    const [mt, lb] = split();
    try {
      const row = await API.insert('payments', { project_id: cur.project.id, milestone_id: m ? m.id : null, amount: a, paid_on: $e('#ps-date').value || S.today(), method: (el.querySelector('[name=ps-m]:checked') || {}).value || '', material_amount: mt, labor_amount: lb, note: $e('#ps-note').value.trim() });
      cur.payments.push(row); closeSheet(); render();
      try { const file = await receiptFile(row); if (file) { Object.assign(row, await API.update('payments', row.id, { receipt_file: file })); render(); } S.toast(t('payOkRcpt')); }
      catch (er) { console.error(er); S.toast(t('payOk')); }
    } catch (er) { console.error(er); btn.disabled = false; btn.removeAttribute('aria-busy'); btn.textContent = t('savePay'); S.toast(t('error')); }
  });
  upd(); setTimeout(() => $e('#ps-amt').focus(), 60);
}
/* one-page receipt in the C Plus brand; partial payments say what is still due on the stage */
async function receiptPdf(x, b = cur) {
  const jsPDF = window.jspdf && window.jspdf.jsPDF; if (!jsPDF) return null; const K = S.pdfKit; await K.ready();
  const p = b.project, c = S.calc(b), es = S.L !== 'en', ps = b.payments.slice().sort((q, r) => String(q.paid_on).localeCompare(String(r.paid_on)));
  const i = ps.findIndex(y => y.id === x.id), upTo = ps.slice(0, i + 1).reduce((a, y) => a + (+y.amount || 0), 0), m = c.ms.find(z => z.id === x.milestone_id);
  const L = es ? { no: 'Número', date: 'Fecha', from: 'Recibido de', proj: 'Proyecto', desc: 'Concepto', amt: 'Monto', method: 'Forma de pago', stage: 'Etapa', stageLeft: 'Falta en esta etapa', contract: 'Total del contrato', paid: 'Pagado a la fecha', left: 'Saldo pendiente', total: 'MONTO RECIBIDO', thanks: 'Gracias por su pago.' }
    : { no: 'Number', date: 'Date', from: 'Received from', proj: 'Project', desc: 'Description', amt: 'Amount', method: 'Payment method', stage: 'Stage', stageLeft: 'Still due on this stage', contract: 'Contract total', paid: 'Paid to date', left: 'Balance due', total: 'AMOUNT RECEIVED', thanks: 'Thank you for your payment.' };
  const cl = v => String(v ?? '').normalize('NFC').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-');
  const d = K.doc(), PW = 612, MX = 48, no = `R-${String(p.id).slice(0, 4).toUpperCase()}-${i + 1}`; let y;
  K.header(d, { mx: MX, tagline: es ? 'CONSTRUCCIÓN Y REMODELACIÓN' : 'CONSTRUCTION & REMODELING', right: [cl(settings.legal_name || settings.company || 'C Plus LLC'), cl(settings.address), cl([settings.phone, settings.email].filter(Boolean).join(' · '))] });
  d.heading(); d.setFontSize(26); d.setTextColor(...K.C.ink); d.text(es ? 'RECIBO DE PAGO' : 'PAYMENT RECEIPT', MX, 160);
  d.setFillColor(...K.C.soft); d.roundedRect(PW - MX - 170, 132, 170, 38, 4, 4, 'F'); d.setFont('helvetica', 'bold'); d.setFontSize(7.5); d.setTextColor(...K.C.cuT); d.text(L.no.toUpperCase(), PW - MX - 158, 147);
  d.heading(); d.setFontSize(15); d.setTextColor(...K.C.ink); d.text(no, PW - MX - 158, 163);
  y = 204;
  const pair = (px, k, v) => { d.setFont('helvetica', 'bold'); d.setFontSize(8); d.setTextColor(...K.C.cuT); d.text(k.toUpperCase(), px, y); d.setFont('helvetica', 'normal'); d.setFontSize(11); d.setTextColor(23, 23, 26); d.text(d.splitTextToSize(cl(v || '-'), 240), px, y + 15); };
  pair(MX, L.from, p.client_name); pair(330, L.date, fdate(x.paid_on)); pair(450, L.method, payM(x.method || '') || '-');
  y += 52; pair(MX, L.proj, [p.title, p.address].filter(Boolean).join('\n')); if (m) pair(330, L.stage, m.label);
  y += 62; d.setFillColor(...K.C.dk); d.rect(MX, y, PW - 2 * MX, 24, 'F');
  d.setFont('helvetica', 'bold'); d.setFontSize(9); d.setTextColor(...K.C.cu); d.text(L.desc.toUpperCase(), MX + 10, y + 16); d.text(L.amt.toUpperCase(), PW - MX - 10, y + 16, { align: 'right' });
  y += 44; d.setFont('helvetica', 'normal'); d.setFontSize(11); d.setTextColor(23, 23, 26);
  const desc = d.splitTextToSize(cl([m && m.label, x.note].filter(Boolean).join(' · ') || p.title), 360); d.text(desc, MX + 10, y); d.text(money(x.amount), PW - MX - 10, y, { align: 'right' });
  y += 16 * desc.length + 14; d.setDrawColor(226, 222, 216); d.line(MX, y, PW - MX, y); y += 26;
  const rows = [[L.contract, money(c.tot)], [L.paid, money(upTo)], [L.left, money(Math.max(0, c.tot - upTo))]];
  if (m && m.left > 0.5 && x.milestone_id) rows.push([L.stageLeft, money(m.left)]);
  d.setFontSize(10); rows.forEach(([k, v]) => { d.setTextColor(110, 106, 100); d.text(k, PW - MX - 220, y); d.setTextColor(23, 23, 26); d.text(v, PW - MX - 10, y, { align: 'right' }); y += 17; });
  y += 8; K.total(d, L.total, money(x.amount), PW - MX, y - 4, 250);
  y += 70; d.setTextColor(110, 106, 100); d.setFont('helvetica', 'normal'); d.setFontSize(10); d.text(L.thanks, MX, y);
  K.footer(d, cl(`${settings.legal_name || settings.company || 'C Plus LLC'}${settings.license_no ? ' · DOPL ' + settings.license_no : ''}`), { mx: MX, lang: es ? 'es' : 'en' });
  return { doc: d, file: `recibo-${no}.pdf`, no };
}
async function receiptFile(x) {
  const r = await receiptPdf(x); if (!r) return null;
  return API.upload('docs', `${cur.project.id}/recibo-${r.no}-${Date.now().toString(36)}.pdf`, new Blob([r.doc.output('blob')], { type: 'application/pdf' }));
}

/* ---- 2. short header: title and status on one line, client name and one Contact menu ---- */
function pHeadStaff(p) {
  const tel = p.client_phone ? '+' + S.intl(p.client_phone) : '', maps = p.address ? 'https://maps.google.com/?q=' + encodeURIComponent(p.address) : '';
  const items = `${tel ? `<a href="tel:${tel}">${t('callBtn')} · ${esc(p.client_phone)}</a><a href="sms:${tel}">${t('textBtn')}</a>` : ''}${p.client_email ? `<a href="mailto:${esc(p.client_email)}">${esc(p.client_email)}</a>` : ''}${maps ? `<a href="${maps}" target="_blank" rel="noopener">${t('mapsBtn')}</a>` : ''}<button data-ctab="project" data-focus="client_name">${t('editClient')}</button>`;
  return `<div class="phead"><label class="sr" for="ptitle-top">${t('ptitle')}</label><input id="ptitle-top" class="titleinp" data-t="projects" data-id="${p.id}" data-f="title" value="${esc(p.title)}" placeholder="${t('ptitleEx')}" maxlength="200">
  <label class="stlab"><span class="sr">${t('status')}</span><select class="stsel2 st-${stOf(p)}" data-t="projects" data-id="${p.id}" data-f="status">${STATUSES.map(s => `<option value="${s}"${stOf(p) === s ? ' selected' : ''}>${t('st_' + s)}</option>`).join('')}</select></label></div>
  <div class="pclient pc2"><b>${esc(p.client_name || '·')}</b>${p.address ? `<span class="pcaddr">${esc(p.address)}</span>` : ''}${menu(`${t('contactBtn')} ▾`, items, 'r pcmenu')}</div>`;
}

/* ---- 3. expenses: the receipt photo first, typing second ---- */
function buyForm2() {
  return `<div class="card buy2"><h2>${t('logBuy')}</h2><p class="sub">${t('buyScanS')}</p>
  <button class="primary cam big" type="button" data-scan="${cur.project.id}">${camIco}${t('scanReceipt')}</button>
  <details class="fold buyman"${fo('buyman')}><summary><span>${t('buyManual')}</span></summary>${buyForm().replace(/^<div class="card">[\s\S]*?<form/, '<form').replace(/<\/div>\s*$/, '')}</details></div>`;
}

/* ---- 5. same client: link projects so the client sees them on one page ---- */
function groupRow(p) {
  const others = B.map(b => b.project).filter(q => q.id !== p.id && rvOf(q) !== 'rejected');
  if (!others.length) return '';
  const mates = p.client_group ? others.filter(q => q.client_group === p.client_group) : [], cands = others.filter(q => !mates.includes(q));
  const nm = q => esc((q.client_name ? q.client_name.replace(/\s*\(.*\)\s*$/, '') + ' · ' : '') + (q.title || t('project')));
  return `<div class="grp"><b>${t('grpT')}</b><small class="sub" style="display:block">${t('grpS')}</small>
  <select data-grp="${p.id}" aria-label="${t('grpT')}"><option value="">${mates.length ? t('grpNone') : t('grpPick')}</option>${mates.length ? `<option value="keep" selected>${esc(t('grpWith').replace('{x}', mates.map(q => q.title).join(', ')))}</option>` : ''}${cands.sort((a, b) => (b.client_name === p.client_name) - (a.client_name === p.client_name)).map(q => `<option value="${q.id}">${nm(q)}</option>`).join('')}</select></div>`;
}
app.addEventListener('change', async e => {
  const n = e.target; if (!n.dataset || !n.dataset.grp) return;
  const me2 = B.find(b => b.project.id === n.dataset.grp).project, v = n.value; if (v === 'keep') return;
  try {
    if (!v) { await API.update('projects', me2.id, { client_group: null }); me2.client_group = null; }
    else { const other = B.find(b => b.project.id === v).project, g = other.client_group || me2.client_group || (crypto.randomUUID ? crypto.randomUUID() : other.id);
      await Promise.all([API.update('projects', me2.id, { client_group: g }), API.update('projects', other.id, { client_group: g })]); me2.client_group = g; other.client_group = g; }
    S.toast(t('saved') + ' ✓'); render();
  } catch (er) { console.error(er); S.toast(t('error')); }
});

/* the buttons above, before the main click handler */
document.addEventListener('click', e => {
  const x = e.target.closest('[data-paysheet],[data-msedit],[data-invms],[data-rcpt],[data-rcptfile]'); if (!x || !cur) return;
  const d = x.dataset; e.preventDefault(); e.stopPropagation();
  if (d.paysheet !== undefined) return paySheet(d.paysheet || null);
  if ('msedit' in d) { msEdit = !msEdit; return render(); }
  if (d.invms) { const m = S.calc(cur).ms.find(z => z.id === d.invms); invMs = d.invms; invForm = true; render(); setTimeout(() => { const a = $('#iv-amt'); if (a) { a.value = Math.round(m.left * 100) / 100; const nt = $('#iv-note'); if (nt && !nt.value) nt.value = m.label || ''; a.scrollIntoView({ block: 'center' }); a.focus({ preventScroll: true }); } }, 60); return; }
  if (d.rcptfile) { const w = window.open('', '_blank'); API.signUrl('docs', d.rcptfile).then(u => { if (w) { w.opener = null; w.location = u; } else location.href = u; }).catch(() => { w && w.close(); S.toast(t('error')); }); return; }
  if (d.rcpt) { const p = cur.payments.find(y => y.id === d.rcpt); receiptPdf(p).then(r => r && r.doc.save(r.file)).catch(er => { console.error(er); S.toast(t('error')); }); }
}, true);

let instTried = false;
/* ---------- start ---------- */
(async function boot() {
  if (!API.ready) { view = 'setup'; return render(); }
  API.onAuth && API.onAuth(s => { if (!s && view !== 'login' && view !== 'boot') { view = 'login'; render(); } });
  try {
    const s = await API.session();
    if (!s) { view = 'login'; return render(); }
    // fast start: paint what this phone saved last time, then refresh from the server in the background
    const snap = API.snapshot ? await API.snapshot(s.user.id).catch(() => null) : null;
    if (snap) {
      me = snap.me; settings = snap.settings; B = snap.all; team = snap.team; templates = snap.templates; leads = []; leadUrls = {};
      if (!staff()) ctab = 'progress';
      view = 'home'; netSt = Object.assign({}, netSt, { fresh: true });
      if (isAdmin() && hview === 'projects') { hview = 'dash'; loadDash(); }
      const h0 = location.hash.slice(1); if (h0 && B.some(b => b.project.id === h0)) openProject(h0); else render();
      return freshInBackground();
    }
    await loadAll(); view = 'home'; if (isAdmin() && hview === 'projects') { hview = 'dash'; loadDash(); }
    pushRefresh().then(() => { if (view === 'home') render(); });
    const h = location.hash.slice(1); if (h && B.some(b => b.project.id === h)) return openProject(h);
    render();
  } catch (x) { if (x.noaccess) view = 'noaccess'; else { err = x.message; view = 'login'; } render(); }
})();
async function freshInBackground() {
  try {
    const id = cur && cur.project.id, tab = ctab;
    await loadAll(); ctab = tab; if (id) cur = B.find(b => b.project.id === id) || cur;
    if (view === 'project' && !cur) view = 'home';
    pushRefresh().then(() => { if (view === 'home') render(); });
  } catch (x) {
    if (x.noaccess) { view = 'noaccess'; netSt = Object.assign({}, netSt, { fresh: false }); return render(); }
  }
  netSt = Object.assign({}, netSt, { fresh: false });
  // never repaint under someone who is typing: wait until they leave the field
  const busy = () => document.activeElement && document.activeElement.closest('input, textarea, select, [contenteditable="true"], dialog[open]');
  if (!busy()) return render();
  paintNet();
  document.addEventListener('focusout', function again() { setTimeout(() => { if (busy()) return; document.removeEventListener('focusout', again); render(); }, 50); });
}
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || view !== 'home') return;
  API.forgetMe && API.forgetMe();   // check again on return: an admin may have changed my role or access
  try { await loadAll(); render(); } catch (_) {}
});

/* ---------- v17: phone polish (expense sheet, hold to confirm, bottom bar that hides, compact title) ---------- */
function holdAsk(msg, label) {
  return new Promise(res => {
    let done = false, tm = null;
    const el = openSheet(`<div class="psheet"><h2>${t('holdT')}</h2><p>${esc(msg)}</p><div class="qacts"><button type="button" class="btn2" data-qclose>${t('cancel')}</button><button type="button" class="primary holdbtn"><i aria-hidden="true"></i><span>${esc(label || t('holdB'))}</span></button></div><p class="sub holdhint" aria-live="polite"></p></div>`, t('holdT'));
    const b = el.querySelector('.holdbtn'), hint = el.querySelector('.holdhint');
    const finish = v => { if (done) return; done = true; clearTimeout(tm); closeSheet(); res(v); };
    const start = e => { if (e && e.button > 0) return; b.classList.add('holding'); tm = setTimeout(() => { try { navigator.vibrate && navigator.vibrate(30); } catch (_) {} finish(true); }, calm() ? 600 : 1100); };
    const stop = () => { if (done) return; if (b.classList.contains('holding')) { b.classList.remove('holding'); clearTimeout(tm); hint.textContent = t('holdTap'); } };
    b.addEventListener('pointerdown', start); ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => b.addEventListener(k, stop));
    b.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); start(); } });
    b.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') stop(); });
    b.addEventListener('contextmenu', e => e.preventDefault());
    el.querySelector('[data-qclose]').addEventListener('click', () => finish(false));
    new MutationObserver((_, o) => { if (!el.isConnected) { o.disconnect(); if (!done) { done = true; res(false); } } }).observe(document.body, { childList: true });
  });
}
document.addEventListener('click', e => {
  const x = e.target.closest('[data-exedit],[data-budedit],[data-feedall]'); if (!x) return;
  e.preventDefault(); e.stopPropagation();
  if (x.dataset.exedit) return exSheet(x.dataset.exedit);
  if ('budedit' in x.dataset) { budEdit = !budEdit; return render(); }
  if ('feedall' in x.dataset) { feedAll = true; return render(); }
}, true);
/* the bottom bar slides away while scrolling down and comes back on the way up; a small title shows once the big one is gone */
{
  let lastY = scrollY, tick = false;
  addEventListener('scroll', () => { if (tick) return; tick = true; requestAnimationFrame(() => {
    tick = false; const y = scrollY, dy = y - lastY;
    if (Math.abs(dy) > 6) { document.body.classList.toggle('bnav-off', dy > 0 && y > 160 && !document.querySelector('.qsheet')); lastY = y; }
    const h1 = document.querySelector('main .secthead h1'), top = document.querySelector('.top .wrap');
    if (top) { let pt = top.querySelector('.ptitle'); if (!pt) { pt = document.createElement('span'); pt.className = 'ptitle'; pt.setAttribute('aria-hidden', 'true'); top.appendChild(pt); }
      const show = !!h1 && h1.getBoundingClientRect().bottom < 56; if (show) pt.textContent = h1.textContent; pt.classList.toggle('on', show); }
  }); }, { passive: true });
}
/* ---------- v16: schedule payments (dates per stage, split what is left into dated payments) ---------- */
S.addText({ plBtn: 'Agendar', plLeftBtn: 'Agendar lo que falta', plDue: 'Vence {d}', plLate: 'Atrasado · venció {d}', plToday: 'Vence hoy',
  plT: 'Agendar pagos', plLeft: 'Falta por cobrar de esta etapa: {a}', plN: '¿En cuántos pagos?', plFirst: 'Fecha del primer pago', plEvery: 'Cada cuánto',
  plW1: 'Cada semana', plW2: 'Cada 2 semanas', plM1: 'Cada mes', plPrev: 'Así quedará', plSave: 'Guardar fechas', plSaved: 'Pagos agendados. Puedes crear la factura de cada uno.',
  plPart: '{l} · pago {i} de {n}', plOne: 'Un pago', plInvDue: 'Con la fecha de la etapa ({d})', plNeed: 'Elige la fecha del primer pago.',
  nxLate: 'Pago atrasado: {s}', nxLateS: 'Venció el {d}. Faltan {a}.', plNoLeft: 'Esta etapa ya está pagada.' },
{ plBtn: 'Schedule', plLeftBtn: 'Schedule what is left', plDue: 'Due {d}', plLate: 'Late · was due {d}', plToday: 'Due today',
  plT: 'Schedule payments', plLeft: 'Still due on this stage: {a}', plN: 'In how many payments?', plFirst: 'Date of the first payment', plEvery: 'How often',
  plW1: 'Every week', plW2: 'Every 2 weeks', plM1: 'Every month', plPrev: 'This is how it will look', plSave: 'Save dates', plSaved: 'Payments scheduled. You can create the invoice for each one.',
  plPart: '{l} · payment {i} of {n}', plOne: 'One payment', plInvDue: 'Due with the stage date ({d})', plNeed: 'Pick the date of the first payment.',
  nxLate: 'Late payment: {s}', nxLateS: 'It was due {d}. {a} still due.', plNoLeft: 'This stage is already paid.' });
function msDue(m) {
  if (!m.due_on || m.st === 'paid') return m.due_on && m.st === 'paid' ? '' : '';
  const td = S.today(), late = m.due_on < td;
  return `<p class="msc-due${late ? ' late' : ''}">${late ? t('plLate').replace('{d}', fdate(m.due_on)) : m.due_on === td ? t('plToday') : t('plDue').replace('{d}', fdate(m.due_on))}</p>`;
}
const plDays = (d, n) => { const x = new Date(d + "T12:00"); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const addMonths = (d, n) => { const x = new Date(d + 'T12:00'), day = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + n); x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return x.toISOString().slice(0, 10); };
function planRows(left, n, first, every, label) {
  const base = Math.floor(left / n * 100) / 100, rows = [];
  for (let i = 0; i < n; i++) rows.push({ amount: i === n - 1 ? Math.round((left - base * (n - 1)) * 100) / 100 : base, due_on: !first ? null : every === 'm1' ? addMonths(first, i) : plDays(first, i * (every === 'w1' ? 7 : 14)), label: n === 1 ? label : t('plPart').replace('{l}', label).replace('{i}', i + 1).replace('{n}', n) });
  return rows;
}
function planSheet(msId) {
  const m = S.calc(cur).ms.find(x => x.id === msId); if (!m) return;
  if (m.left < 0.5) return S.toast(t('plNoLeft'));
  const chip = (name, v, lab, on) => `<label class="chipr"><input type="radio" name="${name}" value="${v}"${on ? ' checked' : ''}><span>${lab}</span></label>`;
  const el = openSheet(`<form id="plf" class="psheet"><h2>${t('plT')}</h2><p class="sub">${esc(m.label || '')} · ${t('plLeft').replace('{a}', m0(m.left))}</p>
    <fieldset><legend>${t('plN')}</legend><div class="chips">${[1, 2, 3, 4, 6].map(n => chip('pl-n', n, n === 1 ? t('plOne') : n, n === 1)).join('')}</div></fieldset>
    <label>${t('plFirst')}<input id="pl-first" type="date" value="${m.due_on && m.due_on >= S.today() ? m.due_on : plDays(S.today(), 7)}" required></label>
    <fieldset id="pl-ev" hidden><legend>${t('plEvery')}</legend><div class="chips">${chip('pl-e', 'w1', t('plW1'))}${chip('pl-e', 'w2', t('plW2'), 1)}${chip('pl-e', 'm1', t('plM1'))}</div></fieldset>
    <h3 class="pl-h">${t('plPrev')}</h3><ol class="pl-prev" id="pl-prev" aria-live="polite"></ol>
    <div class="qacts"><button type="button" class="btn2" data-qclose>${t('cancel')}</button><button class="primary" type="submit">${t('plSave')}</button></div></form>`, t('plT'));
  const read = () => ({ n: +(el.querySelector('[name=pl-n]:checked') || {}).value || 1, e: (el.querySelector('[name=pl-e]:checked') || {}).value || 'w2', f: el.querySelector('#pl-first').value });
  const draw = () => { const r = read(); el.querySelector('#pl-ev').hidden = r.n === 1;
    el.querySelector('#pl-prev').innerHTML = planRows(m.left, r.n, r.f, r.e, m.label || t('schedule')).map(x => `<li><span>${x.due_on ? fdate(x.due_on) : '·'}</span><b>${m0(x.amount)}</b></li>`).join(''); };
  el.addEventListener('change', draw); el.addEventListener('input', draw); draw();
  el.querySelector('[data-qclose]').addEventListener('click', closeSheet);
  el.querySelector('#plf').addEventListener('submit', async e => {
    e.preventDefault(); const r = read(); if (!r.f) { S.toast(t('plNeed')); return el.querySelector('#pl-first').focus(); }
    const btn = el.querySelector('[type=submit]'); btn.disabled = true;
    try { await savePlan(m, planRows(m.left, r.n, r.f, r.e, m.label || t('schedule'))); closeSheet(); render(); S.toast(t('plSaved')); }
    catch (x) { btn.disabled = false; fail(x); }
  });
}
/* The part already paid stays as this stage; what is left becomes dated stages right after it. Payments apply in order, so the totals do not change. */
async function savePlan(m, rows) {
  const list = cur.milestones.slice().sort((a, b) => (a.sort || 0) - (b.sort || 0)), at = list.findIndex(x => x.id === m.id), rowM = list[at];
  const paidPart = Math.round(m.covered * 100) / 100, out = [];
  if (paidPart > 0.004) {
    Object.assign(rowM, await API.update('milestones', rowM.id, { amount: paidPart }));
    out.push(rowM);
    for (const r of rows) out.push(await API.insert('milestones', { project_id: cur.project.id, label: r.label, amount: r.amount, due_on: r.due_on, sort: 0 }));
  } else {
    const [f, ...rest] = rows;
    Object.assign(rowM, await API.update('milestones', rowM.id, { amount: f.amount, due_on: f.due_on, label: f.label }));
    out.push(rowM);
    for (const r of rest) out.push(await API.insert('milestones', { project_id: cur.project.id, label: r.label, amount: r.amount, due_on: r.due_on, sort: 0 }));
  }
  const fresh = out.filter(x => !cur.milestones.includes(x)); cur.milestones.push(...fresh);
  const order = [...list.slice(0, at), ...out, ...list.slice(at + 1)];
  for (const [i, x] of order.entries()) if (x.sort !== i) Object.assign(x, await API.update('milestones', x.id, { sort: i }));
}
document.addEventListener('click', e => {
  const x = e.target.closest('[data-plan]'); if (!x || !cur) return;
  e.preventDefault(); e.stopPropagation(); planSheet(x.dataset.plan);
}, true);
/* ---------- v15: what's next, one timeline for the work, quick starts, today card ---------- */
S.addText({
  nxT: 'Lo siguiente', nxApx: '{n} gasto(s) esperan tu aprobación', nxApxS: 'Revísalos para que el equipo siga comprando.', nxApxB: 'Revisar gastos',
  nxContract: 'Falta el contrato firmado', nxContractS: 'El cliente aceptó el estimado. Prepara y envía el contrato.', nxContractB: 'Ir a documentos',
  nxMsg: 'El cliente te escribió', nxMsgS: '{n} mensaje(s) sin leer.', nxMsgB: 'Responder',
  nxNoMs: 'Define cómo te van a pagar', nxNoMsS: 'Con 3 etapas de cobro sabes siempre qué cobrar y cuándo.', nxNoMsB: 'Crear 3 etapas',
  nxCollect: 'Cobrar: {s}', nxCollectS: 'Falta {a} de esta etapa.', nxCollectB: 'Anotar pago',
  nxCo: 'Cambio sin enviar al cliente', nxCoS: '{n} cambio(s) en borrador.', nxCoB: 'Ver cambios',
  nxClose: 'Listo para cerrar', nxCloseS: 'Todos los pasos están hechos y está cobrado.', nxCloseB: 'Marcar terminado',
  nxOk: 'Todo al día', nxOkS: 'Nada pendiente en este proyecto. Anota gastos con una foto del recibo.',
  wmUpd: 'Nota al cliente', wmLog: 'Bitácora', wmPhoto: 'Fotos', tlT: 'Lo que ha pasado', tlMore: 'Ver todo', tlNone: 'Todavía no hay nada. Empieza con la bitácora de hoy o unas fotos.',
  tlUpd: 'Nota al cliente', tlLog: 'Bitácora', tlPh: 'Fotos', tlAllPh: 'Todas las fotos', workTab: 'Avances',
  msQuick: 'Crear 3 etapas (30 / 40 / 30)', msQ1: 'Anticipo', msQ2: 'Avance de obra', msQ3: 'Entrega final', msNeedTot: 'Primero pon el precio del proyecto (estimado o monto del contrato).',
  stQuick: 'Usar pasos típicos', stTpl: 'Medidas y diseño|Compra de materiales|Preparación del área|Instalación|Acabados|Limpieza y entrega al cliente',
  stEmpty: 'Sin pasos todavía. Los pasos le muestran al cliente cómo va su obra.', matEmpty: 'Sin materiales todavía. Agrega lo que hay que comprar y márcalo al comprarlo.',
  npJob: '¿Qué trabajo es?', npPrice: 'Precio aproximado (opcional)', npPriceH: 'Con el precio creamos 3 etapas de cobro y los pasos típicos. Puedes cambiarlos después.',
  tdT: 'Hoy', tdOpen: 'Abrir proyecto', tdLog: 'Bitácora', tdPh: 'Fotos', tdMap: 'Cómo llegar', tdNext: 'Siguiente paso'
}, {
  nxT: 'Up next', nxApx: '{n} expense(s) waiting for your approval', nxApxS: 'Review them so the crew can keep buying.', nxApxB: 'Review expenses',
  nxContract: 'Signed contract missing', nxContractS: 'The client accepted the estimate. Prepare and send the contract.', nxContractB: 'Go to documents',
  nxMsg: 'The client wrote to you', nxMsgS: '{n} unread message(s).', nxMsgB: 'Reply',
  nxNoMs: 'Set how you will get paid', nxNoMsS: 'With 3 payment stages you always know what to collect and when.', nxNoMsB: 'Create 3 stages',
  nxCollect: 'Collect: {s}', nxCollectS: '{a} still due on this stage.', nxCollectB: 'Log payment',
  nxCo: 'Change not sent to the client', nxCoS: '{n} change(s) in draft.', nxCoB: 'See changes',
  nxClose: 'Ready to close', nxCloseS: 'All steps are done and it is paid.', nxCloseB: 'Mark finished',
  nxOk: 'All caught up', nxOkS: 'Nothing pending on this project. Log expenses with a photo of the receipt.',
  wmUpd: 'Note to client', wmLog: 'Daily log', wmPhoto: 'Photos', tlT: 'What has happened', tlMore: 'See all', tlNone: 'Nothing yet. Start with today\'s log or a few photos.',
  tlUpd: 'Note to client', tlLog: 'Daily log', tlPh: 'Photos', tlAllPh: 'All photos', workTab: 'Progress',
  msQuick: 'Create 3 stages (30 / 40 / 30)', msQ1: 'Deposit', msQ2: 'Progress payment', msQ3: 'Final payment', msNeedTot: 'First set the project price (estimate or contract amount).',
  stQuick: 'Use typical steps', stTpl: 'Measure and design|Buy materials|Prepare the area|Installation|Finishes|Clean up and hand over',
  stEmpty: 'No steps yet. Steps show the client how the job is going.', matEmpty: 'No materials yet. Add what needs buying and check it off when bought.',
  npJob: 'What job is it?', npPrice: 'Approximate price (optional)', npPriceH: 'With a price we create 3 payment stages and the typical steps. You can change them later.',
  tdT: 'Today', tdOpen: 'Open project', tdLog: 'Daily log', tdPh: 'Photos', tdMap: 'Directions', tdNext: 'Next step'
});
function nextAct() {
  const p = cur.project, c = S.calc(cur), A = (k, sub, btn, attr, tone) => ({ title: t(k), sub, btn: t(btn), attr, tone: tone || '' });
  /* expenses to approve already have their own card right under this one */
  if (stOf(p) === 'estimate_accepted' && !cur.documents.some(x => x.kind === 'contract' && x.status !== 'void')) return A('nxContract', t('nxContractS'), 'nxContractB', 'data-ctab="docs"', 'warn');
  const u = unseen(cur); if (u) return A('nxMsg', t('nxMsgS').replace('{n}', u), 'nxMsgB', 'data-ctab="messages"');
  if (!c.ms.length && c.tot > 0) return A('nxNoMs', t('nxNoMsS'), 'nxNoMsB', 'data-msquick');
  const nx = c.ms.find(m => m.st === 'next' || m.st === 'partial');
  if (nx && nx.left > 0.5 && nx.due_on && nx.due_on < S.today()) return { ...A('nxLate', t('nxLateS').replace('{d}', fdate(nx.due_on)).replace('{a}', money(nx.left)), 'nxCollectB', `data-paysheet="${nx.id}"`, 'warn'), title: t('nxLate').replace('{s}', esc(nx.label || t('schedule'))) };
  if (nx && nx.left > 0.5) return { ...A('nxCollect', t('nxCollectS').replace('{a}', money(nx.left)), 'nxCollectB', `data-paysheet="${nx.id}"`, 'money'), title: t('nxCollect').replace('{s}', esc(nx.label || t('schedule'))) };
  const dr = cur.change_orders.filter(x => x.status === 'draft').length; if (dr) return A('nxCo', t('nxCoS').replace('{n}', dr), 'nxCoB', 'data-ctab="changes"');
  if (cur.steps.length && c.sd === cur.steps.length && c.tot > 0 && c.bal < 0.5 && stOf(p) !== 'done') return A('nxClose', t('nxCloseS'), 'nxCloseB', 'data-ctab="project"', 'ok');
  return null;
}
function nextCard() {
  const a = nextAct();
  if (!a) return `<div class="card nxcard nx-ok"><div class="nx-txt"><small>${t('nxT')}</small><b>${t('nxOk')}</b><span>${t('nxOkS')}</span></div><button class="btn2 cam" data-scan="${cur.project.id}">${camIco}${t('scanReceipt')}</button></div>`;
  return `<div class="card nxcard nx-${a.tone}"><div class="nx-txt"><small>${t('nxT')}</small><b>${a.title}</b><span>${a.sub}</span></div><button class="primary" ${a.attr}>${a.btn}</button></div>`;
}
/* the forms, shared by their own tabs and the one Avances timeline */
function updForm() {
  return `<div class="card wform"><label>${t('newUpd')}<textarea id="nu" rows="3"></textarea></label>
  <div class="acts" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><label class="btn2 drop" style="margin:0;color:var(--ink)">${camIco}${t('addPhotos')}<input id="nuf" type="file" accept="image/*" multiple></label><span id="nuc" class="sub" style="margin:0">${pending.length ? pending.length + ' ' + t('photosSel') : ''}</span><button class="primary" data-post>${t('postUpd')}</button></div></div>`;
}
const cutTo = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); return i < 0 || j < 0 ? '' : s.slice(i, j + b.length); };
function cWork() {
  const m = wmode || (staff() ? 'upd' : 'log');
  const seg = `<div class="wseg" role="tablist">${[['upd', 'wmUpd'], ['log', 'wmLog'], ['photo', 'wmPhoto']].map(([k, l]) => `<button role="tab" data-wmode="${k}" aria-selected="${m === k}" class="${m === k ? 'on' : ''}">${t(l)}</button>`).join('')}</div>`;
  const form = m === 'upd' ? updForm() : m === 'log' ? cutTo(cLogs(), '<form class="card" id="logf">', '</form>') : cutTo(cPhotos(), '<div class="card">', '</form></div>');
  const it = [];
  cur.updates.forEach(u => it.push({ d: u.created_at, k: 'upd', h: `<p>${esc(u.body)}</p>${S.photos(u.photos)}`, del: staff() ? del('updates', u.id) : '' }));
  cur.daily_logs.forEach(l => it.push({ d: (l.log_date || '') + 'T' + String(l.created_at || '').slice(11), k: 'log', by: l.by_name, h: `${[l.weather, l.crew, l.hours ? l.hours + ' h' : ''].filter(Boolean).length ? `<small class="sub">${[l.weather, l.crew, l.hours ? l.hours + ' h' : ''].filter(Boolean).map(esc).join(' · ')}</small>` : ''}${l.work_done ? `<p>${esc(l.work_done)}</p>` : ''}${l.issues ? `<p class="iss"><b>${t('issues')}:</b> ${esc(l.issues)}</p>` : ''}${l.next_steps ? `<p><b>${t('nextSteps')}:</b> ${esc(l.next_steps)}</p>` : ''}${S.photos(l.photos)}`, del: staff() || l.by_name === myName() ? del('daily_logs', l.id) : '' }));
  const pd = {}; cur.photos.forEach(x => { const d = toLocal(x.taken_at || x.created_at); (pd[d] = pd[d] || []).push(x); });
  Object.entries(pd).forEach(([d, xs]) => it.push({ d: d + 'T23:59', k: 'ph', h: `<div class="tlph">${xs.slice(0, 8).map(x => `<button class="pcell" data-pv="${esc(x.id)}"><img src="${esc(API.photoUrl(x.path))}" alt="${esc(x.caption || '')}" loading="lazy"></button>`).join('')}${xs.length > 8 ? `<button class="btn2 sm" data-ctab="photos">+${xs.length - 8}</button>` : ''}</div>` }));
  it.sort((a, b) => String(b.d).localeCompare(String(a.d)));
  const shown = tlAll ? it : it.slice(0, 12);
  const KL = { upd: 'tlUpd', log: 'tlLog', ph: 'tlPh' };
  const tl = `<div class="card"><div class="cardhead"><h2>${t('tlT')}</h2><button class="btn2 sm" data-ctab="photos">${t('tlAllPh')}</button></div>
  ${shown.length ? `<ol class="tl">${shown.map(x => `<li class="tl-${x.k}"><div class="tl-h"><span class="tl-k">${t(KL[x.k])}</span><time>${fdate(String(x.d).slice(0, 10))}</time>${x.by ? `<small class="sub">${esc(x.by)}</small>` : ''}${x.del || ''}</div>${x.h}</li>`).join('')}</ol>` : `<p class="sub">${t('tlNone')}</p>`}
  ${!tlAll && it.length > 12 ? `<button class="btn2 wide" data-tlall>${t('tlMore')} (${it.length})</button>` : ''}</div>`;
  const c = S.calc(cur);
  const steps = `<div class="card"><h2>${t('steps')}</h2><p class="sub">${c.sd} / ${cur.steps.length} · ${c.pct}%</p><div class="bar"><i style="width:${c.pct}%"></i></div>
  ${cur.steps.length ? sorted('steps').map(s => `<div class="row r-step">${chk('steps', s, 'done', t('f_done') + ': ' + (s.title || ''))}${fld('steps', s, 'title', 'text', 'tt')}${fld('steps', s, 'due_date', 'date', 'd')}${del('steps', s.id)}</div>`).join('') : `<p class="sub">${t('stEmpty')}</p><button class="primary" data-stquick>${t('stQuick')}</button>`}
  <button class="add" data-add="steps">${t('addStep')}</button></div>`;
  return seg + form + tl + steps;
}
async function msQuick() {
  const c = S.calc(cur); if (!(c.tot > 0)) return S.toast(t('msNeedTot'));
  const a1 = Math.round(c.tot * 0.3), a2 = Math.round(c.tot * 0.4), a3 = Math.round((c.tot - a1 - a2) * 100) / 100;
  try { for (const [i, [l, a]] of [[t('msQ1'), a1], [t('msQ2'), a2], [t('msQ3'), a3]].entries()) cur.milestones.push(await API.insert('milestones', { project_id: cur.project.id, label: l, amount: a, sort: i })); render(); }
  catch (x) { fail(x); }
}
async function stQuick(b) {
  b = b || cur; const ts = t('stTpl').split('|');
  try { for (const [i, title] of ts.entries()) b.steps.push(await API.insert('steps', { project_id: b.project.id, title, sort: b.steps.length + i })); if (b === cur) render(); }
  catch (x) { fail(x); }
}
/* contractor: the one job for today, with big buttons */
function todayCard() {
  if (!B.length) return '';
  const o = OPEN(), today = S.today();
  const score = b => (o && o.b === b ? 100 : 0) + (b.steps.some(s => !s.done && s.due_date && s.due_date <= today) ? 10 : 0) + (stOf(b.project) === 'in_progress' ? 5 : 0);
  const b = B.slice().sort((x, y) => score(y) - score(x))[0], p = b.project, nx = b.steps.slice().sort((x, y) => (x.sort || 0) - (y.sort || 0)).find(s => !s.done);
  return `<section class="card today"><small class="td-k">${t('tdT')}</small><h2>${esc(p.title || t('project'))}</h2><p class="sub">${esc(p.client_name || '')}${p.address ? ' · ' + esc(p.address) : ''}</p>
  ${nx ? `<p class="td-next"><b>${t('tdNext')}:</b> ${esc(nx.title)}</p>` : ''}
  <div class="td-btns"><button class="primary" data-open="${p.id}" data-ctabgo="progress" data-wm="log">${t('tdLog')}</button><button class="primary" data-open="${p.id}" data-ctabgo="progress" data-wm="photo">${camIco}${t('tdPh')}</button>
  ${p.address ? `<a class="btn2" href="https://maps.google.com/?q=${encodeURIComponent(p.address)}" target="_blank" rel="noopener">${t('tdMap')}</a>` : ''}<button class="btn2" data-open="${p.id}" data-ctabgo="progress">${t('tdOpen')}</button></div></section>`;
}
document.addEventListener('click', e => {
  const x = e.target.closest('[data-wmode],[data-tlall],[data-msquick],[data-stquick],[data-wm]'); if (!x) return;
  if (x.dataset.wm) { wmode = x.dataset.wm; return; } /* let data-open run */
  e.stopPropagation(); e.preventDefault();
  if (x.dataset.wmode) { wmode = x.dataset.wmode; render(); return; }
  if ('tlall' in x.dataset) { tlAll = true; render(); return; }
  if ('msquick' in x.dataset) { x.disabled = true; msQuick(); return; }
  if ('stquick' in x.dataset) { x.disabled = true; stQuick(); return; }
}, true);

}

/* copy button: the label morphs into a check and "Copied", the button grows to fit, then goes back */
function copied(b) {
  if (!b || b.dataset.cp) { S.toast(t('copied')); return; }
  const w0 = b.offsetWidth, old = b.innerHTML;
  b.dataset.cp = '1'; b.style.width = w0 + 'px';
  b.innerHTML = `<svg class="ck" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg> ${t('copied')}`;
  b.classList.add('copied'); b.setAttribute('aria-live', 'polite');
  const w1 = Math.max(w0, b.scrollWidth + 4);
  requestAnimationFrame(() => { b.style.width = w1 + 'px'; });
  setTimeout(() => { b.classList.remove('copied'); b.innerHTML = old; b.style.width = w0 + 'px'; setTimeout(() => { b.style.width = ''; delete b.dataset.cp; }, 260); }, 1800);
}
