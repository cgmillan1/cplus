{
const S = CPLUS, t = S.t, esc = S.esc, money = S.money, fdate = S.fdate, $ = q => document.querySelector(q), app = $('#app');
const tok = new URLSearchParams(location.search).get('p') || '';
let sib = null, hub = false, curTok = tok;
const hashTok = () => decodeURIComponent(location.hash.slice(1) || '');
if (hashTok()) curTok = hashTok();
let visits = 0; try { visits = +(localStorage.getItem('cplus-visits') || 0) + 1; localStorage.setItem('cplus-visits', visits); } catch (_) {}
let b = null, contact = {}, state = 'loading', tab = 'overview', mf = 'all', sending = false;
let myName = ''; try { myName = localStorage.getItem('cplus-name') || ''; } catch (_) {}
S.setLang(S.L);
const keepName = v => { myName = v; try { localStorage.setItem('cplus-name', v); } catch (_) {} };

function shell(inner) { return S.header() + inner; }
function message(txt, retry) { return shell(`<div class="center"><div class="box">${S.MARK('l')}<p class="sub" style="font-size:18px;margin-top:16px">${esc(txt)}</p>${retry ? `<button class="primary" data-reload>${t('retry')}</button>` : ''}</div></div>`); }

function page() {
  const p = b.project, c = S.calc(b), C = 2 * Math.PI * 80, pend = b.change_orders.filter(x => x.status === 'pending').length;
  const secs = { overview, estimate, pays, changes, materials, steps, updates, messages, docs };
  return shell(`${switcher()}<section class="hero"><div class="wrap"><div><div class="who">${esc(p.client_name)}</div><h1>${esc(p.title)}</h1>
  <div class="meta"><span>${esc(p.address)}</span>${p.start_date ? `<span>${t('start')}: ${fdate(p.start_date)}</span>` : ''}${p.end_date ? `<span>${t('end')}: ${fdate(p.end_date)}</span>` : ''}</div><span class="chip">${t('st_' + p.status)}</span></div>
  <div class="ring" role="img" aria-label="${c.pct}% ${t('done')}"><svg viewBox="0 0 190 190"><defs><linearGradient id="rg"><stop offset="0" stop-color="#b86e14"/><stop offset="1" stop-color="#f5b259"/></linearGradient></defs><circle cx="95" cy="95" r="80" fill="none" stroke="#2a2a2e" stroke-width="14"/><circle cx="95" cy="95" r="80" fill="none" stroke="url(#rg)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - c.pct / 100)}"/></svg><div><b>${c.pct}%</b><small>${t('done')}</small></div></div></div></section>
  ${groupNav(secs, pend)}
  <main tabindex="-1"><div class="wrap">${secs[tab](c)}</div></main><footer><div>© ${esc(contact.company || 'C Plus LLC')}</div><button data-reload>${t('refresh')}</button></footer>`);
}
/* 8 sections grouped into 4 or 5 so the phone shows them without scrolling sideways */
S.addText({ cDue: 'Fecha: {d}', nxT: 'Lo siguiente', cnxCo: 'Tienes un cambio por aprobar', cnxCoB: 'Revisar y aprobar', cnxPay: 'Próximo pago: {s}', cnxPayS: 'Falta {a} de esta etapa.', cnxPayB: 'Ver pagos', cnxStep: 'Lo que sigue en tu obra', cnxStepB: 'Ver avances' },
  { cDue: 'Date: {d}', nxT: 'Up next', cnxCo: 'You have a change to approve', cnxCoB: 'Review and approve', cnxPay: 'Next payment: {s}', cnxPayS: '{a} still due on this stage.', cnxPayB: 'See payments', cnxStep: 'What comes next on your job', cnxStepB: 'See progress' });
S.addText({ cg_overview: 'Resumen', cg_money: 'Dinero', cg_work: 'Obra', cg_docs: 'Documentos', cg_messages: 'Mensajes' }, { cg_overview: 'Overview', cg_money: 'Money', cg_work: 'Work', cg_docs: 'Documents', cg_messages: 'Messages' });
const CGROUPS = [['cg_overview', ['overview']], ['cg_money', ['estimate', 'pays', 'changes']], ['cg_work', ['updates', 'steps', 'materials']], ['cg_docs', ['docs']], ['cg_messages', ['messages']]];
const lastIn = {};
function groupNav(secs, pend) {
  const gs = CGROUPS.map(([g, ks]) => [g, ks.filter(k => secs[k])]).filter(([, ks]) => ks.length);
  const cg = gs.find(([, ks]) => ks.includes(tab)) || gs[0]; lastIn[cg[0]] = tab;
  const bd = k => k === 'changes' && pend ? `<span class="badge">${pend}</span>` : '';
  return `<nav class="tabs ctabs"><div class="wrap">${gs.map(([g, ks]) => `<button data-tab="${lastIn[g] && ks.includes(lastIn[g]) ? lastIn[g] : ks[0]}" class="${cg[0] === g ? 'on' : ''}"${cg[0] === g ? ' aria-current="page"' : ''}>${t(g)}${ks.map(bd).join('')}</button>`).join('')}</div></nav>
  ${cg[1].length > 1 ? `<nav class="subbar" aria-label="${t(cg[0])}"><div class="wrap">${cg[1].map(k => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}"${tab === k ? ' aria-current="true"' : ''}>${t(k)}${bd(k)}</button>`).join('')}</div></nav>` : ''}`;
}
function instCard() { return visits >= 2 && S.installCardOk && S.installCardOk('client') ? `<div class="card instc"><img src="icon-180.png" alt="" width="44" height="44"><div><b>${t('inT')}</b><small class="sub">${t('inSClient')}</small></div><button class="btn2" data-inshow>${t('inHow')}</button><button class="ico x" data-inhide aria-label="${S.L === 'en' ? 'Close' : 'Cerrar'}">✕</button></div>` : ''; }
function overview(c) {
  const nx = b.steps.find(s => !s.done), u = b.updates[0], pend = b.change_orders.filter(x => x.status === 'pending');
  const due = c.ms.find(m => (m.st === 'next' || m.st === 'partial') && m.left > 0.5);
  const nxc = pend.length ? [t('cnxCo'), pend.map(x => esc(x.title) + ' · ' + money(x.amount)).join('<br>'), t('cnxCoB'), 'changes', 'warn']
    : due ? [t('cnxPay').replace('{s}', esc(due.label || t('schedule'))), t('cnxPayS').replace('{a}', money(due.left)) + (due.due_on ? ' ' + t('cDue').replace('{d}', fdate(due.due_on)) + '.' : ''), t('cnxPayB'), 'pays', 'money']
    : nx ? [t('cnxStep'), esc(nx.title) + (nx.due_date ? ' · ' + fdate(nx.due_date) : ''), t('cnxStepB'), 'updates', ''] : null;
  return `${nxc ? `<div class="card nxcard nx-${nxc[4]}"><div class="nx-txt"><small>${t('nxT')}</small><b>${nxc[0]}</b><span>${nxc[1]}</span></div><button class="primary" data-tab="${nxc[3]}">${nxc[2]}</button></div>` : ''}${instCard()}
  ${b.project.details ? `<div class="card"><h2>${t('aboutProject')}</h2><p style="white-space:pre-wrap;margin:6px 0 0">${esc(b.project.details)}</p></div>` : ''}
  <div class="kpis"><div class="kpi"><small>${t('total')}</small><b>${money(c.tot)}</b></div><div class="kpi pos"><small>${t('paidSoFar')}</small><b>${money(c.paid)}</b></div><div class="kpi"><small>${t('remaining')}</small><b>${money(c.bal)}</b></div><div class="kpi"><small>${t('materials')}</small><b>${c.mb} / ${b.materials.length}</b></div></div>
  <div class="cols"><div class="card"><h2>${t('next')}</h2>${nx ? `<p class="sub">${esc(nx.title)}${nx.due_date ? ' · ' + fdate(nx.due_date) : ''}</p>` : `<p class="sub">${t('st_done')}</p>`}<div class="bar"><i style="width:${c.pct}%"></i></div><small class="sub">${c.sd} / ${b.steps.length} ${t('steps').toLowerCase()}</small></div>
  <div class="card"><h2>${t('updates')}</h2>${u ? `<div class="upd"><small>${fdate(u.created_at)}</small><p>${esc(u.body)}</p></div>${S.photos((u.photos || []).slice(0, 4))}` : `<p class="sub">${t('none')}</p>`}</div></div>${contactCard()}`;
}
function contactCard(onHub) { const k = contact; return `<div class="card"><h2>${t('contact')}</h2><div class="contact">${k.name ? `<b>${esc(k.name)}</b>` : ''}${k.phone ? `<a href="tel:${esc(k.phone)}">${esc(k.phone)}</a>` : ''}${k.email ? `<a href="mailto:${esc(k.email)}">${esc(k.email)}</a>` : ''}${onHub ? '' : `<button class="btn2" data-tab="messages">${t('messages')}</button>`}</div></div>`; }
function estimate(c) {
  const grp = (k, lab, st) => { const rows = b.items.filter(i => (i.kind === 'lab') === (k === 'lab'));
    return `<h3 style="font-size:20px;margin:18px 0 6px">${lab}</h3><div class="scroll"><table class="stack"><thead><tr><th>${t('desc')}</th><th class="n">${t('qty')}</th><th class="n">${t('price')}</th><th class="n">${t('amount')}</th></tr></thead><tbody>${rows.map(i => `<tr><td>${esc(i.description)}</td><td class="n">${esc(i.qty)}</td><td class="n">${money(i.price)}</td><td class="n">${money(c.lt(i))}</td></tr>`).join('') || `<tr><td>${t('none')}</td></tr>`}</tbody></table></div>`; };
  return `<div class="kpis"><div class="kpi"><small>${t('materials')}</small><b>${money(c.subM)}</b></div><div class="kpi"><small>${t('labor')}</small><b>${money(c.subL)}</b></div><div class="kpi"><small>${t('total')}</small><b>${money(c.tot)}</b></div></div>
  <div class="card"><div class="secthead" style="margin:0"><h2 style="margin-inline-end:auto">${t('estimate')}</h2><button class="btn2" data-doc="estimate">${t('dlEstimate')}</button></div><p class="sub">${t('estSub')}</p>${grp('mat', t('materials'))}${grp('lab', t('labor'))}
  ${c.coOk.length ? `<h3 style="font-size:20px;margin:18px 0 6px">${t('changes')}</h3><table><tbody>${c.coOk.map(x => `<tr><td>${esc(x.title)} (${x.kind === 'lab' ? t('labor') : t('materials')})</td><td class="n">${money(x.amount)}</td></tr>`).join('')}</tbody></table>` : ''}
  <table style="margin-top:14px"><tfoot><tr><td>${t('materials')}</td><td class="n">${money(c.subM)}</td></tr><tr><td>${t('labor')}</td><td class="n">${money(c.subL)}</td></tr><tr><td>${t('taxMat')} (${esc(b.project.tax_rate)}%)</td><td class="n">${money(c.tax)}</td></tr><tr class="tot"><td>${t('total')}</td><td class="n">${money(c.tot)}</td></tr></tfoot></table></div>`;
}
function pays(c) {
  const pc = c.tot ? Math.min(100, c.paid / c.tot * 100) : 0;
  return `<div class="card"><h2>${t('pays')}</h2><p class="sub">${t('paySub')}</p>
  <div class="kpis" style="margin:0"><div class="kpi pos"><small>${t('paidSoFar')}</small><b>${money(c.paid)}</b></div><div class="kpi"><small>${t('remaining')}</small><b>${money(c.bal)}</b></div><div class="kpi"><small>${t('total')}</small><b>${money(c.tot)}</b></div></div>
  <div class="bar" style="height:16px;margin-top:16px"><i style="width:${pc}%;background:var(--ok)"></i></div><p class="sub">${Math.round(pc)}% ${t('paidPct')}</p></div>
  ${c.ms.length ? `<div class="card"><h2>${t('schedule')}</h2>${c.ms.map(m => `<div class="ms"><span class="dot ${m.st === 'paid' ? 'y' : m.st === 'partial' ? 'h' : ''}">✓</span><div><b>${esc(m.label)}</b><small>${m.st === 'partial' ? money(m.covered) + ' ' + t('coveredOf') + ' ' + money(m.amount) : ''}${m.due_on && m.st !== 'paid' ? `${m.st === 'partial' ? ' · ' : ''}<span class="${m.due_on < S.today() ? 'neg' : ''}">${t('cDue').replace('{d}', fdate(m.due_on))}</span>` : ''}</small><span class="pill ${m.st}" style="margin-top:4px">${t('ms_' + m.st)}</span></div><span class="n">${money(m.amount)}</span></div>`).join('')}</div>` : ''}
  <div class="card"><h2>${t('history')}</h2>${b.payments.length ? `<table><thead><tr><th>${t('date')}</th><th>${t('note')}</th><th class="n">${t('amt')}</th></tr></thead><tbody>${b.payments.map(x => `<tr><td style="white-space:nowrap">${fdate(x.paid_on)}</td><td>${esc([((c.ms.find(m => m.id === x.milestone_id) || {}).label), x.note].filter(Boolean).join(' · '))}</td><td class="n">${money(x.amount)}</td></tr>`).join('')}</tbody><tfoot><tr class="tot"><td colspan="2">${t('paidSoFar')}</td><td class="n">${money(c.paid)}</td></tr><tr><td colspan="2"><b>${t('remaining')}</b></td><td class="n"><b>${money(c.bal)}</b></td></tr></tfoot></table>` : `<p class="sub">${t('none')}</p>`}</div>`;
}
function changes() {
  return `<div class="card"><h2>${t('changes')}</h2><p class="sub">${t('changesSub')}</p>${b.change_orders.map(x => `<div class="co"><div class="top2"><b>${esc(x.title)}</b><b class="amt">${money(x.amount)}</b></div>
  <small class="sub">${x.kind === 'lab' ? t('labor') : t('materials')} · ${fdate(x.created_at)}</small>${x.details ? `<p style="margin:6px 0 0">${esc(x.details)}</p>` : ''}
  <div class="acts">${x.status === 'pending' ? `<input data-namefor="${x.id}" value="${esc(myName)}" placeholder="${t('yourName')}" aria-label="${t('yourName')}"><button class="primary" data-decide="${x.id}" data-ok="1">${t('approve')}</button><button class="no" data-decide="${x.id}" data-ok="0">${t('decline')}</button>` : `<span class="pill ${x.status}">${t('co_' + x.status)}</span>${x.decided_by ? `<small class="sub" style="margin:0">${t('by')} ${esc(x.decided_by)} · ${fdate(x.decided_at)}</small>` : ''}`}</div></div>`).join('') || `<p class="sub">${t('none')}</p>`}</div>`;
}
function materials(c) {
  const list = b.materials.filter(m => mf === 'all' || (mf === 'b') === !!m.purchased);
  return `<div class="card"><h2>${t('materials')}</h2><p class="sub">${t('matSub')}</p><div class="bar"><i style="width:${b.materials.length ? c.mb / b.materials.length * 100 : 0}%"></i></div><p class="sub">${c.mb} / ${b.materials.length} ${t('purchased').toLowerCase()}</p>
  <div class="filters">${[['all', 'all'], ['p', 'pending'], ['b', 'purchased']].map(([k, l]) => `<button data-mf="${k}" class="${mf === k ? 'on' : ''}">${t(l)}</button>`).join('')}</div>
  ${list.map(m => `<div class="mat"><span class="dot ${m.purchased ? 'y' : ''}">✓</span><div><b>${esc(m.name)}</b><small>${esc(m.qty)} ${esc(m.unit)}</small></div><small class="n" style="color:${m.purchased ? 'var(--ok)' : 'var(--mute)'};font-weight:600">${m.purchased ? t('purchased') + (m.purchased_on ? ' · ' + fdate(m.purchased_on) : '') : t('pending')}</small></div>`).join('') || `<p class="sub">${t('none')}</p>`}</div>`;
}
function steps() {
  const d = b.steps.filter(s => s.done), n = b.steps.filter(s => !s.done);
  const li = (s, i) => `<li><span class="dot ${s.done ? 'y' : ''}">${s.done ? '✓' : i}</span><b>${esc(s.title)}</b><small>${fdate(s.due_date)}</small></li>`;
  return `<div class="cols"><div class="card"><h2>${t('taken')}</h2><p class="sub">${d.length}</p><ol class="tl">${d.map(li).join('') || `<p class="sub">${t('none')}</p>`}</ol></div>
  <div class="card"><h2>${t('next')}</h2><p class="sub">${n.length}</p><ol class="tl todo">${n.map((s, i) => li(s, i + 1)).join('') || `<p class="sub">${t('none')}</p>`}</ol></div></div>`;
}
function docs() { return S.docPathHtml(b, { client: true, act: x => x.doc && x.state === 'done' && x.doc.file ? `<a class="btn2 dp-btn" href="${esc(API.docUrl(x.doc.file))}" target="_blank" rel="noopener">${t('dlSigned')}</a>` : '' }) + (b.documents.length ? `<div class="card"><h2>${t('docs')}</h2><p class="sub">${t('docsClient')}</p>${b.documents.map(x => `<div class="co"><div class="top2"><b>${t('doc_' + x.kind)}${x.file ? ' ✓' : ''}</b><b class="amt">${money(x.total)}</b></div><small class="sub">${fdate(x.created_at)} · ${t('ds_' + x.status)}${x.signed_by ? ' · ' + esc(x.signed_by) : ''}</small><div class="acts">${x.file ? `<a class="primary" style="text-decoration:none;display:inline-flex;align-items:center" href="${esc(API.docUrl(x.file))}" target="_blank" rel="noopener">${t('dlSigned')}</a>` : ''}${x.snapshot && x.snapshot.items ? `<button class="btn2" data-dl="${x.id}">${x.file ? t('dlOriginal') : t('download')}</button>` : ''}</div></div>`).join('')}</div>` : ''); }
function updates() { const ph = b.photos || []; return (ph.length ? `<div class="card"><h2>${t('photosTab')}</h2>${['before', 'progress', 'after'].map(k => { const xs = ph.filter(x => x.kind === k || (k === 'progress' && x.kind === 'issue')); return xs.length ? `<h3 style="margin-top:14px">${t('pk_' + k)}</h3>${S.photos(xs.filter(x => x.media !== 'video').map(x => x.path))}${xs.filter(x => x.media === 'video').map(x => `<video class="cvid" controls playsinline preload="metadata" src="${esc(API.photoUrl(x.path))}#t=0.1"></video>`).join('')}` : ''; }).join('')}</div>` : '') + `<div class="card"><h2>${t('updates')}</h2><p class="sub">${t('updSub')}</p>${b.updates.map(u => `<div class="upd" style="margin-bottom:22px"><small>${fdate(u.created_at)}</small>${u.body ? `<p>${esc(u.body)}</p>` : ''}${S.photos(u.photos)}</div>`).join('') || `<p class="sub">${t('none')}</p>`}</div>`; }
function messages() {
  const who = contact.name || 'C Plus';
  return `<div class="card"><h2>${t('messages')}</h2><p class="sub">${t('msgSub')}</p><div class="chat" id="chat">${b.comments.map(m => `<div class="bub ${m.author === 'client' ? 'me' : ''}"><small>${esc(m.author === 'client' ? (m.name || t('you')) : (m.name || who))} · ${fdate(m.created_at)}</small><p>${esc(m.body)}</p></div>`).join('')}</div>
  <form class="sendrow" id="msgf"><input id="mn" value="${esc(myName)}" placeholder="${t('yourName')}" aria-label="${t('yourName')}" style="flex:1 1 100%"><textarea id="mb" rows="2" placeholder="${t('writeMsg')}" aria-label="${t('writeMsg')}"></textarea><button class="primary" type="submit"${sending ? ' disabled' : ''}>${t('send')}</button></form></div>`;
}

/* one page for every project of the same client */
S.addText({ hubAll: 'Todos mis proyectos', hubHello: 'Hola, {n}', hubT: 'Sus proyectos con C Plus', hubCount: '{n} proyectos', hubTotal: 'Total de los proyectos', hubNeeds: 'Necesita su respuesta', hubProjects: 'Proyectos', hubAction: 'Requiere respuesta', hubNextPay: 'Próximo pago', hubPaidAll: 'Pagado', hubOpen: 'Ver proyecto' },
  { hubAll: 'All my projects', hubHello: 'Hi, {n}', hubT: 'Your projects with C Plus', hubCount: '{n} projects', hubTotal: 'Total for all projects', hubNeeds: 'Needs your answer', hubProjects: 'Projects', hubAction: 'Needs answer', hubNextPay: 'Next payment', hubPaidAll: 'Paid', hubOpen: 'View project' });
const lastName = n => (n || '').replace(/\s*\(.*\)\s*$/, '').replace(/^familia\s+/i, '').trim().split(/\s+/)[0] || '';
const asB = v => ({ project: v.project, items: v.items, materials: v.materials, steps: v.steps, updates: v.updates, photos: v.photos || [], payments: v.payments, milestones: v.milestones, change_orders: v.change_orders, comments: v.comments, documents: v.documents || [] });
function sibCalc(x) {
  const d = x.d, c = S.calc(asB(d)), pend = d.change_orders.filter(y => y.status === 'pending').length, nx = c.ms.find(m => m.st === 'next' || m.st === 'partial');
  return { x, d, c, pend, nextPay: nx ? { label: nx.label, amount: nx.left } : null, next: d.steps.find(s => !s.done) };
}
function switcher() {
  if (!sib || sib.length < 2) return '';
  return `<nav class="psw" aria-label="${t('hubAll')}"><div class="wrap"><button class="psw-all" data-hub>‹ ${t('hubAll')}</button>${sib.map(x => `<button data-goto="${esc(x.tok)}" class="${x.tok === curTok ? 'on' : ''}"${x.tok === curTok ? ' aria-current="page"' : ''}>${esc(x.d.project.title)}</button>`).join('')}</div></nav>`;
}
function hubPage() {
  const L = sib.map(sibCalc), sum = k => L.reduce((a, y) => a + (y.c[k] || 0), 0), p0 = sib[0].d.project;
  const addr = [...new Set(sib.map(x => x.d.project.address).filter(Boolean))], todo = L.filter(y => y.pend);
  const tot = sum('tot'), paid = sum('paid'), pct = tot ? Math.round(paid / tot * 100) : 0;
  return shell(`<section class="hero hub-hero"><div class="wrap"><div><div class="who">${t('hubHello').replace('{n}', esc(lastName(p0.client_name)))}</div><h1>${t('hubT')}</h1>
  <div class="meta">${addr.map(a => `<span>${esc(a)}</span>`).join('')}<span>${t('hubCount').replace('{n}', sib.length)}</span></div></div></div></section>
  <main tabindex="-1"><div class="wrap">${instCard()}
  <div class="hubsum card"><div class="hs-top"><div><small>${t('hubTotal')}</small><b>${money(tot)}</b></div><div><small>${t('paidSoFar')}</small><b class="pos">${money(paid)}</b></div><div><small>${t('remaining')}</small><b>${money(tot - paid)}</b></div></div>
  <div class="bar" role="img" aria-label="${pct}% ${t('paidSoFar').toLowerCase()}"><i style="width:${pct}%"></i></div></div>
  ${todo.length ? `<div class="card hubtodo"><h2>${t('hubNeeds')}</h2>${todo.map(y => `<button class="todo-row" data-goto="${esc(y.x.tok)}" data-gotab="changes"><span><b>${t('co_pending')}</b><small>${esc(y.d.project.title)}</small></span><span aria-hidden="true">›</span></button>`).join('')}</div>` : ''}
  <h2 class="hub-h">${t('hubProjects')}</h2>
  <div class="hubgrid">${L.map(y => `<button class="pjcard" data-goto="${esc(y.x.tok)}">
    <span class="pj-top"><span class="chip">${t('st_' + y.d.project.status)}</span>${y.pend ? `<span class="pj-dot">${t('hubAction')}</span>` : ''}</span>
    <h3>${esc(y.d.project.title)}</h3><span class="pj-amt">${money(y.c.tot)}</span>
    <span class="bar"><i style="width:${y.c.pct}%"></i></span><small class="sub">${y.c.pct}% ${t('done')} · ${y.c.sd} / ${y.d.steps.length} ${t('steps').toLowerCase()}</small>
    <span class="pj-rows">${y.nextPay ? `<span><small>${t('hubNextPay')}</small><b>${money(y.nextPay.amount)}</b><em>${esc(y.nextPay.label)}</em></span>` : `<span><small>${t('hubNextPay')}</small><b class="pos">${t('hubPaidAll')}</b></span>`}${y.next ? `<span><small>${t('next')}</small><b class="pj-step">${esc(y.next.title)}</b></span>` : ''}</span>
    <span class="pj-go">${t('hubOpen')} ›</span></button>`).join('')}</div>
  ${contactCard(true)}</div></main><footer><div>© ${esc(contact.company || 'C Plus LLC')}</div><button data-reload>${t('refresh')}</button></footer>`);
}
addEventListener('popstate', () => { const h = hashTok(); if (!sib || sib.length < 2) return; if (!h) { hub = true; render(); } else if (h !== curTok || hub) { hub = false; curTok = h; render(); load(); } });

function render() {
  document.title = 'C Plus · ' + (hub && sib ? t('hubT') : b ? b.project.title : (S.L === 'es' ? 'Mi Proyecto' : 'My Project'));
  const y = scrollY;
  app.innerHTML = state === 'ok' ? (hub && sib && sib.length > 1 ? hubPage() : page()) : state === 'nolink' ? message(t('noLink')) : state === 'missing' ? message(t('notFound')) : state === 'error' ? message(t('error'), true) : shell(S.skeleton(3));
  scrollTo(0, y); const ch = $('#chat'); if (ch) ch.scrollTop = ch.scrollHeight;
}
async function load() {
  if (!tok) { state = 'nolink'; return render(); }
  if (!API.ready) { state = 'error'; return render(); }
  try {
    const [d, sb] = await Promise.all([API.clientProject(curTok), sib ? Promise.resolve(null) : (API.clientSiblings ? API.clientSiblings(tok).catch(() => null) : null)]);
    if (sb) { sib = sb; if (sib.length > 1 && !hashTok()) hub = true; }
    if (!d) { if (curTok !== tok) { curTok = tok; history.replaceState(null, '', location.pathname + location.search); return load(); } state = 'missing'; return render(); }
    if (sib && sib.length > 1) { const i = sib.findIndex(x => x.tok === curTok); if (i >= 0) sib[i] = { tok: curTok, d }; }
    contact = d.contact || {}; b = { project: d.project, items: d.items, materials: d.materials, steps: d.steps, updates: d.updates, photos: d.photos || [], payments: d.payments, milestones: d.milestones, change_orders: d.change_orders, comments: d.comments, documents: d.documents || [] };
    state = 'ok';
  } catch (e) { console.error(e); if (state !== 'ok') state = 'error'; }
  render();
}

app.addEventListener('click', async e => {
  const x = e.target.closest('button'); if (!x || (x.type === 'submit' && x.form)) return; const d = x.dataset;
  if (d.lang) { S.setLang(d.lang); render(); }
  else if (d.tab) { S.vt(() => { tab = d.tab; render(); }); $('.tabs')?.scrollIntoView({ block: 'start' }); }
  else if (d.mf) { mf = d.mf; render(); }
  else if (d.goto) { const to = d.goto, y = sib && sib.find(z => z.tok === to); curTok = to; S.vt(() => { hub = false; tab = d.gotab || 'overview'; if (y) b = asB(y.d); history.pushState(null, '', '#' + encodeURIComponent(to)); render(); scrollTo(0, 0); }); load(); }
  else if ('hub' in d) { S.vt(() => { hub = true; history.pushState(null, '', location.pathname + location.search); render(); scrollTo(0, 0); }); }
  else if ('inshow' in d) S.installSheet('client', true);
  else if ('inhide' in d) { S.installCardHide('client'); render(); }
  else if ('reload' in d) { state = b ? 'ok' : 'loading'; render(); load(); }
  else if ('print' in d) S.printEstimate(b, contact);
  else if (d.doc === 'estimate') { try { await S.docs.download('estimate', S.docs.snapshot(b, contact, S.L)); } catch (er) { console.error(er); S.toast(t('error')); } }
  else if (d.dl) { const x = b.documents.find(y => y.id === d.dl); try { await S.docs.download(x.kind, x.snapshot); } catch (er) { console.error(er); S.toast(t('error')); } }
  else if (d.photo) S.lightbox(d.photo);
  else if (d.decide) {
    const inp = document.querySelector(`[data-namefor="${d.decide}"]`), who = inp.value.trim();
    if (!who) { S.toast(t('nameNeeded')); return inp.focus(); }
    keepName(who); x.disabled = true;
    try { await API.clientDecide(curTok, d.decide, d.ok === '1', who); await load(); S.toast(d.ok === '1' ? t('co_approved') : t('co_declined')); }
    catch (er) { console.error(er); x.disabled = false; S.toast(t('error')); }
  }
});
app.addEventListener('submit', async e => {
  e.preventDefault(); if (e.target.id !== 'msgf') return;
  const who = $('#mn').value.trim(), msg = $('#mb').value.trim();
  if (!who) { S.toast(t('nameNeeded')); return $('#mn').focus(); }
  if (!msg) return $('#mb').focus();
  if (sending) return; keepName(who); sending = true; render();
  let failed = false;
  try { await API.clientComment(curTok, who, msg); await load(); } catch (er) { console.error(er); failed = true; S.toast(/too many/i.test(er.message || '') ? t('tooMany') : t('error')); }
  sending = false; render(); if (failed && $('#mb')) $('#mb').value = msg;
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && state === 'ok' && !document.activeElement?.matches('input,textarea')) load(); });

render(); load(); if (tok) S.splash();
}
