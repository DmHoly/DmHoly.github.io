(() => {
const $ = s => document.querySelector(s), view = $('#view'), nav = $('#nav'), pal = $('#palette'), q = $('#q'), res = $('#results');
const esc = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const fmt = d => d ? new Date(d).toLocaleDateString('fr-FR', {day: 'numeric', month: 'long', year: 'numeric'}) : '';
const words = s => s.trim().split(/\s+/).filter(Boolean).length;
let notes = [], sel = 0;

function inline(s) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => (codes.push(c), `\u0000${codes.length - 1}\u0000`));
  s = esc(s)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img alt="$1" src="$2" style="max-width:100%;border-radius:10px">')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => /^(https?:|#|mailto:|\/|\.)/.test(u) ? `<a href="${u}"${/^http/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>` : t)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[i])}</code>`);
}
function md(src) {
  const L = src.replace(/\r/g, '').split('\n'), out = [], toc = []; let i = 0;
  while (i < L.length) {
    const l = L[i]; let m;
    if (/^```/.test(l)) { const b = []; i++; while (i < L.length && !/^```/.test(L[i])) b.push(L[i++]); i++; out.push(`<div class="codebox"><button class="copy" type="button">Copier</button><pre><code>${esc(b.join('\n'))}</code></pre></div>`); continue; }
    if ((m = l.match(/^(#{1,4})\s+(.*)/))) { const n = Math.max(m[1].length, 2), id = slug(m[2]); if (n === 2) toc.push([id, m[2]]); out.push(`<h${n} id="${id}">${inline(m[2])}</h${n}>`); i++; continue; }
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
      out.push(`<div class="tw"><table><thead><tr>${h.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${b.join('')}</tbody></table></div>`); continue;
    }
    if (!l.trim()) { i++; continue; }
    const b = []; while (i < L.length && L[i].trim() && !/^(```|#{1,4}\s|>|\s*([-*]|\d+\.)\s)/.test(L[i])) b.push(L[i++]);
    out.push(`<p>${inline(b.join(' '))}</p>`);
  }
  return {html: out.join('\n'), toc};
}

const groups = list => [...list.reduce((m, n) => m.set(n.category, [...(m.get(n.category) || []), n]), new Map())].sort((a, b) => a[0].localeCompare(b[0], 'fr'));
const chip = n => `<span class="chip ${n.draft ? 'plan' : 'ok'}">${n.draft ? 'Plan' : 'Rédigée'}</span>`;

function renderNav(active) {
  nav.innerHTML = groups(notes).map(([c, ns]) => `<div class="grp">${esc(c)}</div>` + ns.map(n =>
    `<a href="#/${n.id}" class="${n.draft ? 'plan' : ''}" ${n.id === active ? 'aria-current="page"' : ''}>${esc(n.title)}${n.draft ? '<i class="pip" title="Plan"></i>' : ''}</a>`).join('')).join('');
}
function home() {
  const done = notes.filter(n => !n.draft).length; let k = 0;
  view.innerHTML = `<section class="hero"><div class="label">Notes techniques</div><h1>Ce que je veux retrouver.</h1>
    <p>Simulation, données, méthode : des notes courtes, écrites quand j'ai besoin de garder quelque chose.</p>
    <button class="hero-find" type="button" data-search><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span>Rechercher dans les notes…</span><kbd>Ctrl K</kbd></button>
    <div class="stats"><span><b>${notes.length}</b> notes</span><span><b>${done}</b> rédigée${done > 1 ? 's' : ''}</span><span><b>${notes.length - done}</b> en plan</span></div></section>` +
    groups(notes).map(([c, ns]) => `<section class="sec"><h2>${esc(c)}</h2><ul class="rows">${ns.map(n =>
      `<li><a class="row" href="#/${n.id}"><span class="n">${String(++k).padStart(2, '0')}</span><span class="t">${esc(n.title)}</span>${chip(n)}</a></li>`).join('')}</ul></section>`).join('');
}
function page(n) {
  const i = notes.indexOf(n), p = notes[i - 1], x = notes[i + 1], {html, toc} = md(n.body);
  const mins = Math.max(1, Math.round(words(n.body) / 200));
  view.innerHTML = `<div class="note"><article>
    <div class="crumbs"><a href="#/">Wiki</a> / ${esc(n.category)}</div><h1>${esc(n.title)}</h1>
    <div class="meta">${chip(n)}<span>${fmt(n.date)}</span><span>${mins} min de lecture</span></div>
    ${n.draft ? '<div class="todo">Cette note n\'est pas encore rédigée : voici seulement son plan.</div>' : ''}
    <div class="prose">${html}</div>
    <div class="pager">${p ? `<a href="#/${p.id}"><small>← Précédente</small>${esc(p.title)}</a>` : ''}${x ? `<a href="#/${x.id}"><small>Suivante →</small>${esc(x.title)}</a>` : ''}</div></article>
    ${toc.length > 1 ? `<aside class="toc" aria-label="Sur cette page"><b>Sur cette page</b>${toc.map(([id, t]) => `<a href="#/${n.id}" data-id="${id}">${esc(t)}</a>`).join('')}</aside>` : '<span></span>'}</div>`;
  view.querySelectorAll('.toc a').forEach(a => a.onclick = e => { e.preventDefault(); document.getElementById(a.dataset.id)?.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); });
  view.querySelectorAll('.copy').forEach(b => b.onclick = () => navigator.clipboard.writeText(b.nextElementSibling.textContent).then(() => { b.textContent = 'Copié'; setTimeout(() => b.textContent = 'Copier', 1400); }));
}
function route() {
  const id = decodeURIComponent(location.hash.replace(/^#\//, '')), n = notes.find(n => n.id === id);
  document.body.classList.remove('open'); renderNav(n && n.id);
  if (n) { page(n); document.title = `${n.title} · Wiki`; $('#crumb').textContent = n.category; }
  else if (!id) { home(); document.title = 'Wiki · Mehdi'; $('#crumb').textContent = 'Wiki'; }
  else view.innerHTML = '<div class="label">404</div><h1 style="font-size:2.4rem;margin:10px 0">Note introuvable</h1><p><a href="#/">Retour à l\'accueil</a></p>';
  scrollTo(0, 0); spy();
}

/* search */
function hl(s, t) { return t ? esc(s).replace(new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'), '<mark>$1</mark>') : esc(s); }
function search() {
  const t = q.value.trim().toLowerCase();
  const list = (t ? notes.filter(n => (n.title + ' ' + n.category + ' ' + n.body).toLowerCase().includes(t)).sort((a, b) => b.title.toLowerCase().includes(t) - a.title.toLowerCase().includes(t)) : notes).slice(0, 12);
  sel = 0;
  res.innerHTML = list.length ? list.map((n, i) => `<li role="option" aria-selected="${i === 0}"><a href="#/${n.id}"><span>${hl(n.title, t)}</span><small>${esc(n.category)} · ${n.draft ? 'plan' : 'rédigée'}</small></a></li>`).join('') : '<li class="none">Aucun résultat.</li>';
}
const openSearch = () => { document.body.classList.remove('open'); q.value = ''; search(); pal.showModal(); q.focus(); };
const move = d => { const li = [...res.querySelectorAll('li[role=option]')]; if (!li.length) return; li[sel].setAttribute('aria-selected', 'false'); sel = (sel + d + li.length) % li.length; li[sel].setAttribute('aria-selected', 'true'); li[sel].scrollIntoView({block: 'nearest'}); };
q.oninput = search;
q.onkeydown = e => { if (e.key === 'ArrowDown') { e.preventDefault(); move(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); } else if (e.key === 'Enter') { e.preventDefault(); res.querySelector('li[aria-selected=true] a')?.click(); } };
res.onclick = e => { if (e.target.closest('a')) pal.close(); };
pal.onclick = e => { if (e.target === pal) pal.close(); };

/* reading progress + toc spy */
function spy() {
  const h = [...view.querySelectorAll('.prose h2')], links = [...view.querySelectorAll('.toc a')];
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  $('#progress').style.width = (view.querySelector('.note') && max > 0 ? Math.min(100, y / max * 100) : 0) + '%';
  let cur = null; h.forEach(e => { if (e.getBoundingClientRect().top < 140) cur = e.id; });
  links.forEach(a => a.classList.toggle('on', a.dataset.id === cur));
}
addEventListener('scroll', spy, {passive: true});

$('#mode').onclick = () => { const m = document.documentElement.dataset.mode === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.mode = m; localStorage.setItem('mode', m); };
$('#menu').onclick = () => document.body.classList.add('open');
$('#scrim').onclick = () => document.body.classList.remove('open');
$('#open-search').onclick = $('#open-search2').onclick = openSearch;
view.addEventListener('click', e => { if (e.target.closest('[data-search]')) openSearch(); });
addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); pal.open ? pal.close() : openSearch(); }
  else if (e.key === 'Escape') document.body.classList.remove('open');
});
addEventListener('hashchange', route);
fetch('notes.json').then(r => r.json()).then(d => { notes = d.sort((a, b) => a.category.localeCompare(b.category, 'fr') || a.title.localeCompare(b.title, 'fr')); route(); })
  .catch(() => { view.innerHTML = '<p>Impossible de charger les notes.</p>'; });
})();
