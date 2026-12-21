// GET /blog/rss.xml → feed RSS dos artigos publicados.
const store = require('./_lib/store');
const { BASE, abs } = require('./_lib/layout');

const x = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

module.exports = async (req, res) => {
  let posts = [];
  try { posts = (await store.publicados({ limite: 30 })).posts; } catch (e) { console.error('[rss]', e); }
  const itens = posts.map((p) => `    <item>
      <title>${x(p.titulo)}</title>
      <link>${BASE}/blog/${x(p.slug)}</link>
      <guid isPermaLink="true">${BASE}/blog/${x(p.slug)}</guid>
      <pubDate>${new Date(p.publicado_em || p.criado_em).toUTCString()}</pubDate>
      ${p.categoria ? `<category>${x(p.categoria)}</category>` : ''}
      <description>${x(p.resumo || '')}</description>
      ${p.capa ? `<enclosure url="${x(abs(p.capa))}" type="image/jpeg" length="0" />` : ''}
    </item>`).join('\n');
  res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
  res.end(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Blog do Radar Frente-Mar</title>
    <link>${BASE}/blog</link>
    <description>Análises do mercado frente-mar da Meia Praia, em Itapema, SC, com fonte citada.</description>
    <language>pt-BR</language>
${itens}
  </channel>
</rss>
`);
};
