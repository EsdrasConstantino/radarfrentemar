// Ícones próprios do Radar Frente-Mar.
// Estilo: grade 24, traço fino (1.25) arredondado, sem preenchimento, cor herdada (currentColor).
// Motivos da orla (onda, prédio, horizonte) no lugar de ícones genéricos.
// WhatsApp e YouTube são marcas: ficam com o desenho oficial.
(() => {
  const S = {
    // marcas
    wa: '<path fill="currentColor" stroke="none" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z"/>',
    yt: '<rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="m10 9 5 3-5 3z" fill="currentColor"/>',
    ig: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".6" fill="currentColor" stroke="none"/>',

    // projetos
    avalia: '<path d="M4 9h16M4 6.5v5M20 6.5v5"/><circle cx="13" cy="9" r="1.8"/><path d="M3 17c1.5 0 1.5-1.4 3-1.4s1.5 1.4 3 1.4 1.5-1.4 3-1.4 1.5 1.4 3 1.4 1.5-1.4 3-1.4 1.5 1.4 3 1.4"/>',
    lar: '<path d="M3.5 11 12 4l8.5 7M5.5 9.5V20h13V9.5"/><path d="M12 17.2s-2.6-1.5-2.6-3.3a1.3 1.3 0 0 1 2.6-.5 1.3 1.3 0 0 1 2.6.5c0 1.8-2.6 3.3-2.6 3.3Z"/>',
    diag: '<path d="M4 20V4.5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v4M4 20h6.5M7 7.5h3M7 11h3M7 14.5h2"/><circle cx="15.5" cy="14.5" r="3.5"/><path d="m18 17 2.5 2.5"/>',

    // fatos dos projetos
    mar: '<path d="M8 16.5V4a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 .5.5v12.5M10.5 7h3M10.5 10h3M10.5 13h3"/><path d="M3 20c1.5 0 1.5-1.3 3-1.3s1.5 1.3 3 1.3 1.5-1.3 3-1.3 1.5 1.3 3 1.3 1.5-1.3 3-1.3 1.5 1.3 3 1.3"/>',
    ref: '<path d="M3.5 20h17M6.5 16.5v-3M10.5 16.5v-7M14.5 16.5v-5M18.5 16.5V5.5"/>',
    tempo: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    sigilo: '<rect x="5" y="10.5" width="14" height="9.5" rx="1.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.2v2.3"/>',
    contato: '<path d="M4 5.5h16v10h-9.5L6.5 19v-3.5H4z"/><path d="m9 10.6 2 2 4-4"/>',
    lista: '<path d="M9.5 7h10M9.5 12h10M9.5 17h10"/><circle cx="5.5" cy="7" r="1"/><circle cx="5.5" cy="12" r="1"/><circle cx="5.5" cy="17" r="1"/>',
    filtro: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    match: '<path d="M12 21s6.5-5.8 6.5-11.2a6.5 6.5 0 0 0-13 0C5.5 15.2 12 21 12 21Z"/><path d="M12 12.6s-2.2-1.3-2.2-2.8a1.1 1.1 0 0 1 2.2-.6 1.1 1.1 0 0 1 2.2.6c0 1.5-2.2 2.8-2.2 2.8Z"/>',

    // pessoas e formulário
    voz: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v3.5M9 20.5h6"/>',
    pin: '<path d="M12 21s6.5-5.8 6.5-11.2a6.5 6.5 0 0 0-13 0C5.5 15.2 12 21 12 21Z"/><circle cx="12" cy="9.8" r="2.3"/>',
    pessoa: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
    celular: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 17.5h2"/>',
    predio: '<rect x="6" y="3.5" width="12" height="17" rx=".5"/><path d="M9.5 7.5h1.5M13 7.5h1.5M9.5 11h1.5M13 11h1.5M9.5 14.5h1.5M13 14.5h1.5M10.5 20.5v-2.5h3v2.5"/>',
    valor: '<rect x="3" y="6.5" width="18" height="11" rx="1.5"/><circle cx="12" cy="12" r="2.5"/><path d="M6.5 12h.01M17.5 12h.01"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',

    // imóveis e blog
    area: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M8 16 16 8M11 8h5v5"/>',
    suite: '<path d="M3 18.5V7M3 14h18v4.5M21 14v-2.5a3 3 0 0 0-3-3h-6.5V14"/><circle cx="7.2" cy="11" r="1.8"/>',
    vaga: '<path d="M5 16.5V12l1.8-4.6a1.5 1.5 0 0 1 1.4-.9h7.6a1.5 1.5 0 0 1 1.4.9L19 12v4.5"/><path d="M4 16.5h16M5.5 12h13M7 19v-2.5M17 19v-2.5"/><path d="M7.8 14.2h.01M16.2 14.2h.01"/>',
    leitura: '<path d="M12 6.5c-1.8-1.4-4.5-2-8-2v13c3.5 0 6.2.6 8 2 1.8-1.4 4.5-2 8-2v-13c-3.5 0-6.2.6-8 2ZM12 6.5v13"/>',

    // setas
    externo: '<path d="M7 17 17 7M9 7h8v8"/>',
    direita: '<path d="M4 12h16M14 6l6 6-6 6"/>',
    esquerda: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
    fechar: '<path d="M6 6l12 12M18 6 6 18"/>',
    cima: '<path d="M12 20V4M6 10l6-6 6 6"/>',
  };

  const sprite = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  sprite.setAttribute('width', '0');
  sprite.setAttribute('height', '0');
  sprite.setAttribute('aria-hidden', 'true');
  sprite.style.position = 'absolute';
  sprite.innerHTML = Object.entries(S).map(([id, d]) => `<symbol id="i-${id}" viewBox="0 0 24 24">${d}</symbol>`).join('');
  document.body.prepend(sprite);

  window.ICON = (id, cls = '') => `<svg class="ic${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${id}"/></svg>`;
})();
