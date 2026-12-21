// GET /sitemap.xml → páginas fixas + artigos publicados.
const store = require('./_lib/store');
const { BASE } = require('./_lib/layout');

const FIXAS = [
  ['/', '1.0'], ['/blog', '0.9'],
  ['/projetos/radar-avalia', '0.8'], ['/projetos/lar-perfeito', '0.8'], ['/projetos/diagnostico-imovel-certo', '0.8'],
  ['/privacidade', '0.3'], ['/termos', '0.3'], ['/cookies', '0.3'],
];
const x = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

module.exports = async (req, res) => {
  let posts = [];
  try { posts = (await store.publicados()).posts; } catch (e) { console.error('[sitemap]', e); }
  const hoje = new Date().toISOString().slice(0, 10);
  const urls = [
    ...FIXAS.map(([p, pr]) => `  <url><loc>${BASE}${p}</loc><lastmod>${hoje}</lastmod><priority>${pr}</priority></url>`),
    ...posts.map((p) => `  <url><loc>${BASE}/blog/${x(p.slug)}</loc><lastmod>${(p.atualizado_em || p.publicado_em || '').slice(0, 10)}</lastmod><priority>0.7</priority></url>`),
  ];
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
  res.end(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
};
