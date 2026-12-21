// GET /api/posts?limite=3 → últimos artigos publicados (usado pela home).
const store = require('./_lib/store');

module.exports = async (req, res) => {
  try {
    const q = Object.fromEntries(new URL(req.url, 'http://x').searchParams);
    const limite = Math.min(24, Math.max(1, parseInt(q.limite, 10) || 3));
    const { total, posts } = await store.publicados({ limite, categoria: q.categoria });
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=600');
    res.end(JSON.stringify({
      total,
      posts: posts.map(({ slug, titulo, resumo, categoria, capa, capa_alt, publicado_em, leitura_min }) => ({ slug, titulo, resumo, categoria, capa, capa_alt, publicado_em, leitura_min, url: `/blog/${slug}` })),
    }));
  } catch (e) {
    console.error('[posts]', e);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ total: 0, posts: [], erro: 'Falha ao carregar os posts' }));
  }
};
