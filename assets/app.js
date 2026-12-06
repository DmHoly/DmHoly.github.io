(() => {
const $ = s => document.querySelector(s), view = $('#view'), nav = $('#nav'), q = $('#q');
const esc = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
let notes = [];

function inline(s) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => (codes.push(c), `\u0000${codes.length - 1}\u0000`));
  s = esc(s)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img alt="$1" src="$2" style="max-width:100%">')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => /^(https?:|#|mailto:|\/|\.)/.test(u) ? `<a href="${u}"${/^http/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>` : t)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[i])}</code>`);
}
function md(src) {
  const L = src.replace(/\r/g, '').split('\n'), out = []; let i = 0;
  while (i < L.length) {
    const l = L[i];
    if (/^```/.test(l)) { const b = []; i++; while (i < L.length && !/^```/.test(L[i])) b.push(L[i++]); i++; out.push(`<pre><code>${esc(b.join('\n'))}</code></pre>`); continue; }
    let m;
    if ((m = l.match(/^(#{1,4})\s+(.*)/))) { const n = Math.max(m[1].length, 2); out.push(`<h${n} id="${slug(m[2])}">${inline(m[2])}</h${n}>`); i++; continue; }
    if (/^---+$/.test(l)) { out.push('<hr>'); i++; continue; }
    if (/^>/.test(l)) { const b = []; while (i < L.length && /^>/.test(L[i])) b.push(L[i++].replace(/^>\s?/, '')); out.push(`<blockquote>${inline(b.join(' '))}</blockquote>`); continue; }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      const ord = /^\s*\d+\./.test(l), b = [];
      while (i < L.length && /^\s*([-*]|\d+\.)\s+/.test(L[i])) b.push(`<li>${inline(L[i++].replace(/^\s*([-*]|\d+\.)\s+/, ''))}</li>`);
      out.push(`<${ord ? 'ol' : 'ul'}>${b.join('')}</${ord ? 'ol' : 'ul'}>`); continue;
    }
    if (/^\|.*\|$/.test(l) && /^\|[\s:|-]+\|$/.test(L[i + 1] || '')) {
      const row = r => r.slice(1, -1).split('|').map(c => c.trim()), h = row(l); i += 2; const b = [];
      while (i < L.length && /^\|.*\|$/.test(L[i])) b.push(`<tr>${row(L[i++]).map(c => `<td>${inline(c)}</td>`).join('')}</tr>`);
      out.push(`<table><thead><tr>${h.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${b.join('')}</tbody></table>`); continue;
    }
    if (!l.trim()) { i++; continue; }
    const b = []; while (i < L.length && L[i].trim() && !/^(```|#{1,4}\s|>|\s*([-*]|\d+\.)\s)/.test(L[i])) b.push(L[i++]);
    out.push(`<p>${inline(b.join(' '))}</p>`);
  }
  return out.join('\n');
}

const groups = list => [...list.reduce((m, n) => m.set(n.category, [...(m.get(n.category) || []), n]), new Map())].sort((a, b) => a[0].localeCompare(b[0], 'fr'));
const fmt = d => d ? new Date(d).toLocaleDateString('fr-FR', {day: 'numeric', month: 'long', year: 'numeric'}) : '';

function renderNav(active) {
  const t = q.value.trim().toLowerCase();
  const list = t ? notes.filter(n => (n.title + n.category + n.body).toLowerCase().includes(t)) : notes;
  nav.innerHTML = groups(list).map(([c, ns]) => `<div class="grp">${esc(c)}</div>` + ns.map(n =>
    `<a href="#/${n.id}" class="${n.draft ? 'draft' : ''}" ${n.id === active ? 'aria-current="page"' : ''}>${esc(n.title)}${n.draft ? '<i class="dot" title="À écrire"></i>' : ''}</a>`).join('')).join('')
    || '<p class="empty" style="padding:12px">Aucun résultat.</p>';
}
function home() {
  const done = notes.filter(n => !n.draft).length;
  view.innerHTML = `<section class="hero"><div class="eyebrow">Notes techniques</div><h1>Wiki</h1>
    <p>Des notes écrites quand j'ai besoin de garder quelque chose : simulation, données, méthode. ${done} rédigée${done > 1 ? 's' : ''}, ${notes.length - done} en plan.</p></section>` +
    groups(notes).map(([c, ns]) => `<section class="cat"><h2>${esc(c)}</h2><div class="cards">${ns.map(n =>
      `<a class="card ${n.draft ? 'draft' : ''}" href="#/${n.id}"><b>${esc(n.title)}</b><span>${n.draft ? 'À écrire' : fmt(n.date)}</span></a>`).join('')}</div></section>`).join('');
}
function page(n) {
  const i = notes.indexOf(n), p = notes[i - 1], x = notes[i + 1];
  view.innerHTML = `<article><div class="eyebrow">${esc(n.category)}</div><h1>${esc(n.title)}</h1>
    <div class="meta"><span>${fmt(n.date)}</span>${n.draft ? '<span class="badge">À écrire</span>' : ''}</div>
    <div class="prose">${md(n.body)}</div></article>
    <div class="pager">${p ? `<a href="#/${p.id}"><small>← Précédente</small>${esc(p.title)}</a>` : '<span></span>'}${x ? `<a href="#/${x.id}"><small>Suivante →</small>${esc(x.title)}</a>` : ''}</div>`;
}
function route() {
  const id = location.hash.replace(/^#\//, ''), n = notes.find(n => n.id === id);
  document.body.classList.remove('open');
  renderNav(n && n.id);
  if (n) { page(n); document.title = `${n.title} · Wiki`; $('#crumb').textContent = n.category; }
  else if (!id) { home(); document.title = 'Wiki · Mehdi'; $('#crumb').textContent = 'Wiki'; }
  else { view.innerHTML = '<h1>Note introuvable</h1><p><a href="#/">Retour à l\'accueil</a></p>'; }
  scrollTo(0, 0);
}

$('#mode').onclick = () => { const m = document.documentElement.dataset.mode === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.mode = m; localStorage.setItem('mode', m); };
$('#menu').onclick = () => document.body.classList.add('open');
$('#scrim').onclick = () => document.body.classList.remove('open');
q.oninput = () => renderNav((notes.find(n => '#/' + n.id === location.hash) || {}).id);
addEventListener('keydown', e => { if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); document.body.classList.add('open'); q.focus(); } else if (e.key === 'Escape') { q.blur(); document.body.classList.remove('open'); } });
addEventListener('hashchange', route);
fetch('notes.json').then(r => r.json()).then(d => { notes = d.sort((a, b) => a.category.localeCompare(b.category, 'fr') || a.title.localeCompare(b.title, 'fr')); route(); })
  .catch(() => { view.innerHTML = '<p class="empty">Impossible de charger les notes.</p>'; });
})();
