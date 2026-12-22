(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const WA = (t) => `https://wa.me/5547992884747?text=${encodeURIComponent(t)}`;
  const brl = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

  /* Botões sem ação (WhatsApp, redes, links de exemplo) */
  document.addEventListener('click', (e) => { if (e.target.closest('.noop')) e.preventDefault(); });

  /* Header */
  const header = $('.header');
  const onScroll = () => header.classList.toggle('is-solid', window.scrollY > 60);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  $('#burger').addEventListener('click', () => { const aberto = document.body.classList.toggle('menu-open'); document.getElementById('burger').setAttribute('aria-expanded', aberto); document.getElementById('burger').setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu'); });
  $$('#nav a').forEach((a) => a.addEventListener('click', () => document.body.classList.remove('menu-open')));

  /* Projetos: uma seção por projeto */
  const P = window.PROJETOS || [];
  const lista = $('#projetos-lista');
  if (lista) {
    lista.innerHTML = P.map((p, k) => `
      <section class="sec proj${k % 2 ? ' proj--rev' : ''}" id="p-${p.slug}">
        <div class="container proj__grid">
          <div class="proj__copy reveal">
            ${ICON(p.icone, 'ic--lg')}
            <h2 class="h2 split">${p.chamada}</h2>
            <p class="lead">${p.resumo}</p>
            <ul class="rows">${p.fatos.map(([i, f]) => `<li>${ICON(i)}<span>${f}</span></li>`).join('')}</ul>
            <div class="proj__btns">
              <a class="btn btn--blue" href="${p.url}"${p.url.startsWith('/') ? '' : ' target="_blank" rel="noopener"'}>${p.botao} ${ICON('externo')}</a>
              <a class="proj__more" href="/projetos/${p.slug}">Como funciona ${ICON('direita')}</a>
            </div>
          </div>
          <a class="proj__media reveal" href="/projetos/${p.slug}" aria-label="${p.nome}">
            <div class="proj__img" data-parallax style="background-image:url('${p.img}')"></div>
          </a>
        </div>
      </section>`).join('');
  }

  /* Imóveis destaque (dados de demonstração) */
  const dest = $('#destaques-lista');
  if (dest && window.IMOVEIS) {
    dest.innerHTML = window.IMOVEIS.slice(0, 6).map((m) => `
      <a class="card reveal" href="${WA(`Olá! Quero saber mais sobre: ${m.titulo} (${m.edificio}, ${m.bairro}).`)}" target="_blank" rel="noopener" data-track="whatsapp" aria-label="${m.titulo}: falar pelo WhatsApp">
        <div class="card__media">
          <div class="card__img" style="background-image:url('${m.img}')"></div>
          ${m.status ? `<span class="card__tag">${m.status}</span>` : ''}
        </div>
        <div class="card__body">
          <h3 class="card__title">${m.titulo}</h3>
          <p class="card__place">${ICON('pin')}${m.edificio} · ${m.bairro}</p>
          <ul class="card__specs">
            <li>${ICON('area')}${m.area} m²</li>
            <li>${ICON('suite')}${m.suites} suítes</li>
            <li>${ICON('vaga')}${m.vagas} vagas</li>
          </ul>
          <div class="card__foot">
            <span class="card__price">${m.preco ? brl(m.preco) : 'Sob consulta'}</span>
            <span class="card__go">Falar sobre este imóvel ${ICON('direita')}</span>
          </div>
        </div>
      </a>`).join('');
  }

  /* Blog: últimos artigos publicados (via MCP / API). Sem artigos, a seção some. */
  const blog = $('#blog-lista');
  if (blog) {
    const dataBR = (d) => (d ? new Date(d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
    const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    fetch('/api/posts?limite=3').then((r) => r.json()).then(({ posts = [] }) => {
      if (!posts.length) { $('#blog').hidden = true; return; }
      blog.innerHTML = posts.map((b) => `
      <a class="card card--post reveal is-in" href="${b.url}">
        <div class="card__media">
          <div class="card__img" style="background-image:url('${esc(b.capa || '/img/orla/og.jpg')}')" role="img" aria-label="${esc(b.capa_alt || b.titulo)}"></div>
          ${b.categoria ? `<span class="card__tag">${esc(b.categoria)}</span>` : ''}
        </div>
        <div class="card__body">
          <h3 class="card__title">${esc(b.titulo)}</h3>
          ${b.resumo ? `<p class="card__text">${esc(b.resumo)}</p>` : ''}
          <div class="card__foot">
            <span class="card__meta">${ICON('leitura')}${dataBR(b.publicado_em)} · ${b.leitura_min} min</span>
            <span class="card__go">Ler ${ICON('direita')}</span>
          </div>
        </div>
      </a>`).join('');
    }).catch(() => { $('#blog').hidden = true; });
  }

  /* Títulos entram palavra por palavra */
  $$('.split').forEach((el) => {
    let i = 0;
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((t) => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.append(' '); return; }
          const w = document.createElement('span'); w.className = 'w';
          const inner = document.createElement('span'); inner.textContent = t;
          inner.style.transitionDelay = `${(i++) * 60}ms`;
          w.append(inner); frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(el);
  });

  /* Reveal */
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
  }), { threshold: 0.15 });
  $$('.reveal, .split').forEach((el) => io.observe(el));

  /* Parallax leve nas imagens */
  const par = $$('[data-parallax], .band__img');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (par.length && !calm) {
    let ticking = false;
    const run = () => {
      const vh = window.innerHeight;
      par.forEach((el) => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const k = (r.top + r.height / 2 - vh / 2) / vh;
        el.style.transform = `translate3d(0, ${(k * -8).toFixed(2)}%, 0)`;
      });
      ticking = false;
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
    run();
  }

  /* Formulário "Coloque seu imóvel no radar" */
  const valor = $('#valor');
  valor.addEventListener('input', () => { const d = valor.value.replace(/\D/g, ''); valor.value = d ? brl(+d) : ''; });

  /* Formulário em pop-up */
  const modal = $('#form-modal');
  const abrir = $('#abrir-form');
  if (modal && abrir) {
    // Limpeza ao fechar feita aqui também: nem todo navegador dispara o evento "close" do pop-up.
    const aoFechar = () => {
      modal.classList.remove('is-open');
      document.body.classList.remove('modal-open');
      if (location.hash === '#avaliar') history.replaceState(null, '', location.pathname + location.search);
    };
    const fechar = () => { modal.classList.remove('is-open'); setTimeout(() => { if (modal.open) modal.close(); aoFechar(); }, 300); };
    const abrirModal = () => {
      if (modal.open) return;
      modal.dispatchEvent(new Event('radar:abrir'));
      modal.showModal();
      window.radarTrack?.('form_open', { form_name: 'anunciar_imovel' });
      document.body.classList.add('modal-open');
      requestAnimationFrame(() => modal.classList.add('is-open'));
      if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => modal.querySelector('.step:not([hidden]) input, .step:not([hidden]) select')?.focus());
    };
    abrir.addEventListener('click', abrirModal);
    // "Avaliar meu frente-mar" e o endereço /#avaliar abrem o mesmo formulário.
    document.addEventListener('click', (e) => {
      if (!e.target.closest('a[href="/#avaliar"]')) return;
      e.preventDefault();
      abrirModal();
    });
    const abrirPeloEndereco = () => { if (location.hash === '#avaliar') abrirModal(); };
    window.addEventListener('hashchange', abrirPeloEndereco);
    setTimeout(abrirPeloEndereco);
    modal.addEventListener('close', aoFechar);
    modal.addEventListener('cancel', (e) => { e.preventDefault(); fechar(); });
    $('.modal__close', modal).addEventListener('click', fechar);
    modal.addEventListener('click', (e) => { if (e.target === modal) fechar(); });
  }

  const form = $('#form-anuncio');
  const msg = $('#form-msg');
  const waBtn = $('#form-wa');
  // Origem da visita (campanhas): guardada na sessão para acompanhar o lead.
  const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'];
  try {
    const q = new URLSearchParams(location.search);
    if (UTM.some((k) => q.get(k))) sessionStorage.setItem('radar_utm', JSON.stringify(Object.fromEntries(UTM.filter((k) => q.get(k)).map((k) => [k, q.get(k)]))));
  } catch {}
  const utm = () => { try { return JSON.parse(sessionStorage.getItem('radar_utm')) || {}; } catch { return {}; } };
  // Formulário em etapas
  const etapas = [...form.querySelectorAll('.step')];
  const voltar = $('#wiz-voltar');
  let etapa = 0;
  const irPara = (i) => {
    etapa = i;
    etapas.forEach((el, k) => { el.hidden = k !== i; });
    voltar.hidden = i === 0;
    $('#wiz-count').textContent = `Etapa ${i + 1} de ${etapas.length}`;
    $('#wiz-bar').style.width = `${((i + 1) / etapas.length) * 100}%`;
    $('#wiz-avancar').textContent = i === etapas.length - 1 ? 'Enviar dados' : 'Continuar';
    form.classList.toggle('is-last', i === etapas.length - 1);
    msg.textContent = '';
    msg.className = 'form__msg';
  };
  // Com mouse, o cursor já vai para o primeiro campo. No celular, só volta ao topo da etapa, sem abrir o teclado sozinho.
  const toque = matchMedia('(pointer: coarse)').matches;
  const focar = () => {
    form.closest('.modal__panel')?.scrollTo({ top: 0 });
    if (!toque) etapas[etapa].querySelector('input, select').focus({ preventScroll: true });
  };
  voltar.addEventListener('click', () => { irPara(etapa - 1); focar(); });
  const etapaValida = () => {
    const ruins = [...etapas[etapa].querySelectorAll('input, select')].filter((el) => {
      const bad = (el.required && !el.value.trim()) || !el.checkValidity();
      el.closest('.f').classList.toggle('is-error', bad);
      return bad;
    });
    if (!ruins.length) return true;
    msg.textContent = 'Confira os campos destacados.';
    msg.className = 'form__msg is-error';
    if (!toque) ruins[0].focus();
    ruins[0].closest('.f').scrollIntoView({ block: 'center', behavior: 'smooth' });
    return false;
  };
  // Campos numéricos: só aceitam dígitos (a área aceita uma vírgula com até 2 casas).
  form.querySelectorAll('[data-num]').forEach((el) => {
    const [min, max] = el.dataset.num.split('-').map(Number);
    el.addEventListener('input', () => {
      let v = el.value.replace(/\./g, ',');
      if ('decimal' in el.dataset) {
        const [int, ...dec] = v.replace(/[^\d,]/g, '').split(',');
        v = dec.length ? `${int},${dec.join('').slice(0, 2)}` : int;
      } else v = v.replace(/\D/g, '');
      if (v !== el.value) el.value = v;
      const n = Number(v.replace(',', '.'));
      el.setCustomValidity(v && (Number.isNaN(n) || n < min || n > max) ? `Use um número entre ${min} e ${max}.` : '');
    });
  });
  // WhatsApp: só números, no formato (47) 99999-9999. Com +, aceita número de outro país.
  const wa = form.elements.whatsapp;
  wa.addEventListener('input', () => {
    if (wa.value.trim().startsWith('+')) { wa.value = '+' + wa.value.replace(/\D/g, '').slice(0, 15); return; }
    const d = wa.value.replace(/\D/g, '').slice(0, 11);
    wa.value = d.length <= 2 ? d : `(${d.slice(0, 2)}) ${d.length <= 6 ? d.slice(2) : `${d.slice(2, d.length - 4)}-${d.slice(-4)}`}`;
  });
  // Enter vai para o próximo campo da etapa; no último, avança.
  form.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
    const campos = [...etapas[etapa].querySelectorAll('input, select')];
    const prox = campos[campos.indexOf(e.target) + 1];
    if (prox) { e.preventDefault(); prox.focus(); }
  });
  // Celular: o pop-up acompanha a área visível quando o teclado sobe, e o campo em foco fica à vista.
  // Rola o pop-up até o campo, descontando a barra fixa dos botões.
  const mostrar = (campo, suave) => {
    const painel = form.closest('.modal__panel');
    if (!painel || !campo) return;
    painel.style.scrollPaddingBottom = `${$('.wiz__nav', form).offsetHeight + 12}px`;
    campo.closest('.f').scrollIntoView({ block: 'nearest', behavior: suave ? 'smooth' : 'auto' });
  };
  const vv = window.visualViewport;
  if (vv) {
    const raiz = document.documentElement.style;
    const ajusta = () => {
      raiz.setProperty('--vvh', `${Math.min(vv.height, window.innerHeight)}px`);
      raiz.setProperty('--vvt', `${vv.offsetTop}px`);
      document.body.classList.toggle('teclado', window.innerHeight - vv.height > 120);
      const ativo = document.activeElement;
      if (toque && form.contains(ativo) && ativo.matches('input, select')) mostrar(ativo);
    };
    vv.addEventListener('resize', ajusta);
    vv.addEventListener('scroll', ajusta);
    ajusta();
  }
  form.addEventListener('focusin', (e) => {
    if (!toque || !e.target.matches('input, select')) return;
    setTimeout(() => mostrar(e.target, true), 300);
  });
  // Agradecimento: personalizado com o nome, o edifício e o WhatsApp informados.
  const painel = form.closest('.modal__panel');
  const obrigado = $('#obrigado');
  function agradecer(d) {
    const nome = String(d.nome || '').trim().split(/\s+/)[0];
    $('#obrigado-nome').textContent = nome ? `, ${nome}` : '';
    $('#obrigado-imovel').textContent = d.edificio ? `do seu imóvel no ${d.edificio}` : 'do seu imóvel';
    $('#obrigado-whats').textContent = d.whatsapp || 'informado';
    const texto = ['Olá! Acabei de enviar os dados do meu imóvel pelo site do Radar.', d.edificio && `Edifício: ${d.edificio}`, d.nome && `Nome: ${d.nome}`].filter(Boolean).join('\n');
    waBtn.href = `https://wa.me/5547992884747?text=${encodeURIComponent(texto)}`;
    painel.classList.add('is-done');
    obrigado.hidden = false;
    painel.scrollTo({ top: 0 });
    obrigado.focus({ preventScroll: true });
  }
  $('#obrigado-voltar').addEventListener('click', () => $('.modal__close', painel).click());
  // Depois de um envio, abrir de novo começa um formulário novo.
  $('#form-modal')?.addEventListener('radar:abrir', () => {
    if (!painel.classList.contains('is-done')) return;
    painel.classList.remove('is-done');
    obrigado.hidden = true;
    irPara(0);
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.className = 'form__msg';
    if (!etapaValida()) return;
    msg.textContent = '';
    if (etapa < etapas.length - 1) { irPara(etapa + 1); focar(); return; }
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const dados = Object.fromEntries(new FormData(form));
      const r = await fetch('/api/anuncios', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...dados, ...utm(), origem: 'formulario_anunciar', pagina: location.href }) });
      const j = await r.json();
      if (!r.ok) { if (r.status === 422 && j.erro) { msg.textContent = j.erro; msg.classList.add('is-error'); return; } throw new Error(j.erro); }
      window.radarTrack?.('generate_lead', { form_name: 'anunciar_imovel', lead_id: j.protocolo, has_building: !!dados.edificio, has_price: !!dados.valor });
      form.reset();
      agradecer(dados);
    } catch {
      window.radarTrack?.('form_error', { form_name: 'anunciar_imovel' });
      msg.textContent = 'O envio falhou. Tente novamente em alguns minutos.';
      msg.classList.add('is-error');
    } finally { btn.disabled = false; }
  });
})();
