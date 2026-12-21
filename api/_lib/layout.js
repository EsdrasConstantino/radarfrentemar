// Layout HTML das páginas do blog (mesmo topo, rodapé, fontes, GTM e cookies do site).
const { header, footer } = require('./partials');
const { esc } = require('./markdown');
const crypto = require('crypto');

// Chave de prévia por post: abre só aquele rascunho, sem expor o token do MCP.
const chavePrevia = (slug) => crypto.createHmac('sha256', process.env.MCP_TOKEN || 'local').update(`previa:${slug}`).digest('hex').slice(0, 20);

const BASE = (process.env.SITE_URL || 'https://radarfrentemar.vercel.app').replace(/\/+$/, '');
const WA = 'https://wa.me/5547992884747';

const abs = (u) => (!u ? `${BASE}/img/orla/og.jpg` : /^https?:\/\//.test(u) ? u : `${BASE}${u.startsWith('/') ? '' : '/'}${u}`);

const dataBR = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' }) : '');

function pagina({ titulo, descricao, caminho, imagem, tipo = 'website', jsonld, corpo, robots = 'index,follow', extraHead = '' }) {
  const url = `${BASE}${caminho}`;
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(titulo)}</title>
  <meta name="description" content="${esc(descricao)}" />
  <meta name="robots" content="${robots}" />
  <link rel="canonical" href="${url}" />
  <link rel="alternate" type="application/rss+xml" title="Blog do Radar Frente-Mar" href="${BASE}/blog/rss.xml" />
  <link rel="icon" type="image/png" href="/img/favicon.png" />
  <link rel="shortcut icon" href="/img/favicon.ico" />
  <link rel="apple-touch-icon" href="/img/apple-touch-icon.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/css/style.css" />
  <meta name="theme-color" content="#001a3a" />
  <meta property="og:type" content="${tipo}" />
  <meta property="og:locale" content="pt_BR" />
  <meta property="og:site_name" content="Radar Frente-Mar" />
  <meta property="og:title" content="${esc(titulo)}" />
  <meta property="og:description" content="${esc(descricao)}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:image" content="${esc(abs(imagem))}" />
  <meta name="twitter:card" content="summary_large_image" />
${extraHead}  <script src="/js/config.js"></script>
  <script src="/js/consent.js"></script>
${jsonld ? `  <script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body class="page-legal page-blog">

${header}
${corpo}

${footer}
  <script src="/js/icons.js"></script>
  <script src="/js/legal.js"></script>
</body>
</html>`;
}

module.exports = { pagina, BASE, WA, abs, dataBR, chavePrevia };
