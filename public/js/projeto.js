// Página individual de projeto: /projetos/<slug>
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const P = window.PROJETOS;
  const slug = location.pathname.replace(/\/+$/, '').split('/').pop();
  const p = P.find((x) => x.slug === slug);
  if (!p) { location.replace('/#projetos'); return; }

  document.title = p.marca === 'Radar Frente-Mar' ? `${p.nome} | Radar Frente-Mar` : `${p.nome} · ${p.marca} | Radar Frente-Mar`;

  const canon = document.getElementById('canonical');
  if (canon) canon.href = `https://radarfrentemar.com.br/projetos/${p.slug}`;
  const meta = (sel, v) => { const m = document.querySelector(sel); if (m) m.setAttribute('content', v); };
  meta('meta[name=description]', `${p.nome}: ${p.resumo}`);
  meta('meta[property="og:title"]', document.title);
  meta('meta[property="og:description"]', p.resumo);
  meta('meta[property="og:url"]', `https://radarfrentemar.com.br/projetos/${p.slug}`);

  const campos = {
    ...p,
    numeroLabel: `Projeto ${p.numero}`,
    chip: `${p.nome} · ${p.local}`,
    destaqueK: p.destaque.k,
    destaqueV: p.destaque.v,
  };
  $$('[data-p]').forEach((el) => { el.textContent = campos[el.dataset.p] ?? ''; });
  $$('[data-p-href]').forEach((el) => { el.href = campos[el.dataset.pHref]; if (el.getAttribute('href').startsWith('/')) el.removeAttribute('target'); });
  $('#p-icone').innerHTML = ICON(p.icone, 'ic--lg');
  $('#p-media').style.backgroundImage = `url('${p.img}')`;

  $('#p-outros').innerHTML = P.filter((x) => x !== p).map((x) => `
    <a class="pcard" href="/projetos/${x.slug}">
      ${ICON(x.icone, 'ic--lg')}
      <h3>${x.nome}</h3>
      <p>${x.chamada}</p>
      <span class="pcard__go">${x.acao} ${ICON('direita')}</span>
    </a>`).join('');

  // marca o projeto atual no menu
  $$('#nav a').forEach((a) => { if (a.getAttribute('href') === `/projetos/${slug}`) a.style.color = 'var(--champ)'; });

  /* Comportamentos compartilhados */
  document.addEventListener('click', (e) => { if (e.target.closest('.noop')) e.preventDefault(); });
  $('#burger').addEventListener('click', () => { const aberto = document.body.classList.toggle('menu-open'); document.getElementById('burger').setAttribute('aria-expanded', aberto); document.getElementById('burger').setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu'); });
  $$('#nav a').forEach((a) => a.addEventListener('click', () => document.body.classList.remove('menu-open')));

  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
  }), { threshold: 0.12 });
  $$('.reveal').forEach((el) => io.observe(el));
})();
