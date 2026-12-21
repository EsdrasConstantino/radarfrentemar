// Consentimento de cookies (LGPD + Google Consent Mode v2), Google Tag Manager e eventos do dataLayer.
// Carregar no <head>, logo depois de config.js.
(() => {
  const CFG = window.RADAR_CONFIG || {};
  const KEY = 'radar_consent';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  /* 1. Padrão: tudo negado até a pessoa escolher (exceto o estritamente necessário) */
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500,
  });
  gtag('set', 'ads_data_redaction', true);
  gtag('set', 'url_passthrough', true);

  const ler = () => {
    try {
      const c = JSON.parse(localStorage.getItem(KEY));
      return c && c.v === CFG.consentVersion ? c : null;
    } catch { return null; }
  };

  const aplicar = (c) => {
    const s = (b) => (b ? 'granted' : 'denied');
    gtag('consent', 'update', {
      analytics_storage: s(c.analise),
      ad_storage: s(c.marketing),
      ad_user_data: s(c.marketing),
      ad_personalization: s(c.marketing),
    });
    window.dataLayer.push({ event: 'consent_update', consent_analytics: !!c.analise, consent_marketing: !!c.marketing });
  };

  const salvo = ler();
  if (salvo) aplicar(salvo);

  /* 2. Google Tag Manager (só carrega com um ID real) */
  if (/^GTM-[A-Z0-9]+$/.test(CFG.gtmId || '') && CFG.gtmId !== 'GTM-XXXXXXX') {
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtm.js?id=${CFG.gtmId}`;
    document.head.appendChild(s);
  }

  /* 3. Eventos */
  const track = (event, params = {}) => window.dataLayer.push({ event, ...params });
  window.radarTrack = track;

  const tipoPagina = () => {
    const p = location.pathname.replace(/\/+$/, '') || '/';
    if (p === '/') return 'home';
    if (p.startsWith('/projetos/')) return 'projeto';
    if (/^\/(privacidade|termos|cookies)/.test(p)) return 'legal';
    return 'outra';
  };
  track('page_view', {
    page_type: tipoPagina(),
    page_path: location.pathname,
    page_location: location.href,
    page_title: document.title,
    page_referrer: document.referrer || undefined,
  });

  // Ferramentas (links que levam às ferramentas do Radar)
  const FERRAMENTAS = [
    { re: /radarfrentemar\.com\.br\/avalia/, nome: 'Radar Avalia' },
    { re: /sepia-match\.vercel\.app\/dr-imobiliaria/, nome: 'Lar Perfeito' },
    { re: /sepia-match\.vercel\.app\/diagnostico-do-imovel-certo/, nome: 'Diagnóstico do Imóvel Certo' },
  ];
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href], button[data-track]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    const f = FERRAMENTAS.find((x) => x.re.test(href));
    const sec = a.closest('[data-loc], section[id], header, footer, dialog[id], main[id]');
    const local = a.dataset.loc || sec?.dataset.loc || sec?.id || sec?.tagName.toLowerCase() || 'pagina';
    if (f) { track('ferramenta_click', { tool_name: f.nome, link_url: a.href, click_location: local, click_text: a.textContent.trim().slice(0, 80) }); return; }
    const canal = a.dataset.track;
    if (canal) track('contact_click', { contact_channel: canal, click_location: local });
  }, true);

  /* 4. Banner e preferências */
  const LINK = '<a href="/cookies">Política de Cookies</a>';
  const montar = () => {
    if (document.getElementById('cookie-banner')) return;
    const el = document.createElement('div');
    el.id = 'cookie-banner';
    el.className = 'cookie';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Preferências de cookies');
    el.innerHTML = `
      <div class="cookie__main">
        <p class="cookie__text">Usamos cookies necessários para o site funcionar e, com a sua permissão, cookies de análise e de marketing para medir visitas e anúncios. Veja a ${LINK}.</p>
        <div class="cookie__prefs" hidden>
          <label class="cookie__opt"><input type="checkbox" checked disabled /> <span><b>Necessários</b> Mantêm o site funcionando e guardam esta escolha.</span></label>
          <label class="cookie__opt"><input type="checkbox" name="analise" /> <span><b>Análise</b> Contam visitas e cliques de forma agregada (Google Analytics).</span></label>
          <label class="cookie__opt"><input type="checkbox" name="marketing" /> <span><b>Marketing</b> Medem e personalizam anúncios (Google Ads, YouTube, Meta).</span></label>
        </div>
      </div>
      <div class="cookie__btns">
        <button type="button" class="cookie__btn cookie__btn--ghost" data-c="prefs">Personalizar</button>
        <button type="button" class="cookie__btn cookie__btn--ghost" data-c="recusar">Recusar</button>
        <button type="button" class="cookie__btn" data-c="aceitar">Aceitar todos</button>
      </div>`;
    document.body.appendChild(el);
    const atual = ler();
    if (atual) {
      el.querySelector('[name=analise]').checked = !!atual.analise;
      el.querySelector('[name=marketing]').checked = !!atual.marketing;
    }
    const fechar = (c) => {
      const dado = { v: CFG.consentVersion, analise: !!c.analise, marketing: !!c.marketing, em: new Date().toISOString() };
      localStorage.setItem(KEY, JSON.stringify(dado));
      aplicar(dado);
      el.remove();
    };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-c]');
      if (!b) return;
      const prefs = el.querySelector('.cookie__prefs');
      if (b.dataset.c === 'aceitar') fechar({ analise: true, marketing: true });
      if (b.dataset.c === 'recusar') fechar({ analise: false, marketing: false });
      if (b.dataset.c === 'prefs') {
        if (prefs.hidden) { prefs.hidden = false; b.textContent = 'Salvar escolhas'; }
        else fechar({ analise: el.querySelector('[name=analise]').checked, marketing: el.querySelector('[name=marketing]').checked });
      }
    });
  };
  window.radarCookies = () => { montar(); document.querySelector('#cookie-banner [data-c=prefs]')?.click(); };

  document.addEventListener('DOMContentLoaded', () => {
    if (!ler()) montar();
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-cookie-prefs]')) { e.preventDefault(); window.radarCookies(); }
    });
  });
})();
