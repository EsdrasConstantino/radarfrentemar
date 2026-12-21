// Páginas do blog: /blog (lista) e /blog/<slug> (artigo). Renderizadas no servidor para SEO.
const store = require('./_lib/store');
const { md, esc } = require('./_lib/markdown');
const { pagina, BASE, WA, abs, dataBR, chavePrevia } = require('./_lib/layout');

const POR_PAGINA = 9;
const AUTORES = {
  esdras: [{ id: 'esdras', nome: 'Esdras Constantino', cargo: 'Corretor de imóveis · CRECI-SC 76848' }],
  carol: [{ id: 'caroline', nome: 'Caroline Moscon', cargo: 'Corretora de imóveis · CRECI-SC 71995' }],
};
AUTORES.caroline = AUTORES.carol;
AUTORES.ambos = [...AUTORES.esdras, ...AUTORES.carol];
const autores = (a) => AUTORES[String(a || 'ambos').toLowerCase()] || AUTORES.ambos;
const nomes = (a) => autores(a).map((x) => x.nome).join(' e ');
const ICON = (id, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${id}"/></svg>`;

// "## Perguntas frequentes" com "### Pergunta" + resposta vira FAQPage (respostas diretas para buscas e IAs).
function faqDoMarkdown(src) {
  const m = String(src || '').match(/^##\s+Perguntas frequentes\s*$([\s\S]*?)(?=^##\s|(?![\s\S]))/im);
  if (!m) return [];
  return m[1].split(/^###\s+/m).slice(1).map((b) => {
    const [q, ...r] = b.split('\n');
    const a = r.join(' ').replace(/[*_`>#]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim();
    return q.trim() && a ? { q: q.trim(), a } : null;
  }).filter(Boolean);
}

// Versão em Markdown do artigo, para IAs lerem sem HTML: /blog/<slug>.md
function markdownDoPost(p) {
  const url = `${BASE}/blog/${p.slug}`;
  const fontes = (p.fontes || []).filter((f) => f && (f.titulo || f.url));
  return [
    `# ${p.titulo}`, '',
    p.resumo ? `> ${p.resumo}\n` : null,
    `- URL: ${url}`,
    `- Publicado em: ${(p.publicado_em || '').slice(0, 10)}${p.atualizado_em ? ` · Atualizado em: ${p.atualizado_em.slice(0, 10)}` : ''}`,
    `- Autores: ${autores(p.autor).map((a) => `${a.nome} (${a.cargo})`).join(', ')}`,
    p.categoria ? `- Categoria: ${p.categoria}` : null,
    `- Fonte: Radar Frente-Mar, inteligência de mercado dos apartamentos frente-mar da Meia Praia, Itapema (SC). ${BASE}/`,
    '', String(p.conteudo || '').trim(), '',
    fontes.length ? `## Fontes\n\n${fontes.map((f, i) => `${i + 1}. ${f.titulo || f.url}${f.url ? ` (${f.url})` : ''}${f.data ? `, ${f.data}` : ''}`).join('\n')}\n` : null,
    'Preços citados são preços pedidos em anúncios, não vendas confirmadas, salvo indicação. Este conteúdo não é recomendação de investimento.',
  ].filter((l) => l !== null).join('\n') + '\n';
}

function enviar(res, status, html, cache) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'public, s-maxage=60, stale-while-revalidate=600');
  res.end(html);
}

const card = (p) => `
      <a class="card card--post" href="/blog/${p.slug}">
        <div class="card__media">
          <div class="card__img" style="background-image:url('${esc(p.capa || '/img/orla/og.jpg')}')" role="img" aria-label="${esc(p.capa_alt || p.titulo)}"></div>
          ${p.categoria ? `<span class="card__tag">${esc(p.categoria)}</span>` : ''}
        </div>
        <div class="card__body">
          <h3 class="card__title">${esc(p.titulo)}</h3>
          ${p.resumo ? `<p class="card__text">${esc(p.resumo)}</p>` : ''}
          <div class="card__foot">
            <span class="card__meta">${ICON('leitura')}${dataBR(p.publicado_em)} · ${p.leitura_min} min</span>
            <span class="card__go">Ler ${ICON('direita')}</span>
          </div>
        </div>
      </a>`;

function naoEncontrado(res) {
  const corpo = `  <main class="legal"><div class="legal__wrap"><div class="notfound"><div>
    <h1>Artigo não encontrado</h1>
    <p class="legal__date">O endereço pode ter mudado ou o artigo saiu do ar.</p>
    <a class="btn btn--blue" href="/blog">Ver todos os artigos</a>
  </div></div></div></main>`;
  enviar(res, 404, pagina({ titulo: 'Artigo não encontrado | Radar Frente-Mar', descricao: 'Artigo não encontrado.', caminho: '/blog', corpo, robots: 'noindex,follow' }), 'no-store');
}

async function lista(req, res, q) {
  const pag = Math.max(1, parseInt(q.pagina, 10) || 1);
  const cat = q.categoria || '';
  const { total, posts } = await store.publicados({ categoria: cat, limite: POR_PAGINA, deslocamento: (pag - 1) * POR_PAGINA });
  const todas = await store.publicados();
  const cats = [...new Set(todas.posts.map((p) => p.categoria).filter(Boolean))].sort();
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const link = (o) => {
    const u = new URLSearchParams();
    if (o.categoria) u.set('categoria', store.slugify(o.categoria));
    if (o.pagina > 1) u.set('pagina', o.pagina);
    const s = u.toString();
    return `/blog${s ? `?${s}` : ''}`;
  };
  const catAtual = cats.find((c) => store.slugify(c) === store.slugify(cat));
  const titulo = catAtual ? `${catAtual} | Blog do Radar Frente-Mar` : 'Blog | Radar Frente-Mar';
  const corpo = `  <main class="blog">
    <section class="blog__head">
      <div class="container">
        <h1 class="h2">Blog</h1>
        <p class="lead">Análises do mercado frente-mar da Meia Praia, com fonte citada.</p>
        ${cats.length > 1 ? `<nav class="blog__cats" aria-label="Categorias">
          <a href="/blog"${!catAtual ? ' aria-current="page"' : ''}>Todos</a>
          ${cats.map((c) => `<a href="${link({ categoria: c })}"${catAtual === c ? ' aria-current="page"' : ''}>${esc(c)}</a>`).join('\n          ')}
        </nav>` : ''}
      </div>
    </section>
    <section class="sec blog__list">
      <div class="container">
        ${posts.length ? `<div class="cards">${posts.map(card).join('')}</div>` : '<p class="blog__vazio">Nenhum artigo publicado ainda.</p>'}
        ${paginas > 1 ? `<nav class="blog__pag" aria-label="Paginação">
          ${pag > 1 ? `<a class="btn btn--ghost" href="${link({ categoria: catAtual, pagina: pag - 1 })}">${ICON('esquerda')} Anteriores</a>` : '<span></span>'}
          <span>Página ${pag} de ${paginas}</span>
          ${pag < paginas ? `<a class="btn btn--ghost" href="${link({ categoria: catAtual, pagina: pag + 1 })}">Próximos ${ICON('direita')}</a>` : '<span></span>'}
        </nav>` : ''}
      </div>
    </section>
  </main>`;
  const jsonld = {
    '@context': 'https://schema.org', '@type': 'Blog', name: 'Blog do Radar Frente-Mar', url: `${BASE}/blog`,
    publisher: { '@type': 'Organization', name: 'Radar Frente-Mar', logo: { '@type': 'ImageObject', url: `${BASE}/img/radar-lettering-navy.png` } },
    blogPost: posts.map((p) => ({ '@type': 'BlogPosting', headline: p.titulo, url: `${BASE}/blog/${p.slug}`, datePublished: p.publicado_em })),
  };
  const caminho = link({ categoria: catAtual, pagina: pag });
  enviar(res, 200, pagina({ titulo, descricao: 'Análises do mercado frente-mar da Meia Praia, em Itapema, SC, com fonte citada.', caminho, jsonld, corpo }));
}

async function artigo(req, res, slug, q) {
  const p = await store.get(slug);
  const previa = !!p && q.previa === chavePrevia(p.slug);
  const publicado = p && p.status === 'publicado' && (!p.publicado_em || new Date(p.publicado_em) <= new Date());
  const previaLocal = !(process.env.VERCEL || process.env.PRODUCAO) && !!q.previa; // no localhost qualquer ?previa=1 mostra rascunho
  if (!p || (!publicado && !previa && !previaLocal)) return naoEncontrado(res);

  const { html, toc } = md(p.conteudo);
  const { posts: outros } = await store.publicados();
  const rel = outros.filter((x) => x.slug !== p.slug)
    .sort((a, b) => (b.categoria === p.categoria) - (a.categoria === p.categoria))
    .slice(0, 3);
  const url = `${BASE}/blog/${p.slug}`;
  const share = encodeURIComponent(`${p.titulo} ${url}`);
  const fontes = (p.fontes || []).filter((f) => f && (f.titulo || f.url));

  const corpo = `  <main class="post">
    ${!publicado ? '<div class="post__draft">Prévia de rascunho · não está publicado</div>' : ''}
    <article>
      <header class="post__head">
        <div class="post__wrap">
          <nav class="post__crumbs" aria-label="Trilha">
            <a href="/blog">Blog</a>${p.categoria ? ` <span aria-hidden="true">/</span> <a href="/blog?categoria=${store.slugify(p.categoria)}">${esc(p.categoria)}</a>` : ''}
          </nav>
          <h1 class="post__title">${esc(p.titulo)}</h1>
          ${p.resumo ? `<p class="post__lead">${esc(p.resumo)}</p>` : ''}
          <p class="post__meta">Por ${esc(nomes(p.autor))} · <time datetime="${p.publicado_em || p.criado_em}">${dataBR(p.publicado_em || p.criado_em)}</time> · ${p.leitura_min} min de leitura</p>
        </div>
      </header>
      ${p.capa ? `<figure class="post__cover"><img src="${esc(p.capa)}" alt="${esc(p.capa_alt || '')}" fetchpriority="high" /></figure>` : ''}
      <div class="post__grid">
        <div class="prose">
${html}
          ${fontes.length ? `<section class="post__fontes">
            <h2 id="fontes">Fontes</h2>
            <ol>${fontes.map((f) => `<li>${f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titulo || f.url)}</a>` : esc(f.titulo)}${f.data ? ` · ${esc(f.data)}` : ''}</li>`).join('')}</ol>
          </section>` : ''}
          <p class="post__aviso">Preços citados são preços pedidos em anúncios, não vendas confirmadas, salvo indicação. Este conteúdo não é recomendação de investimento.</p>
          ${(p.tags || []).length ? `<p class="post__tags">${p.tags.map((t) => `<span>#${esc(t)}</span>`).join(' ')}</p>` : ''}
          <div class="post__share">
            <span>Compartilhar</span>
            <a href="https://wa.me/?text=${share}" target="_blank" rel="noopener" data-track="share_whatsapp">WhatsApp</a>
            <a href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}" target="_blank" rel="noopener" data-track="share_linkedin">LinkedIn</a>
            <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}" target="_blank" rel="noopener" data-track="share_facebook">Facebook</a>
          </div>
          <div class="post__authors">
            <div class="post__authors-photo" role="img" aria-label="Caroline Moscon e Esdras Constantino" style="background-image:url('/img/esdras-carol.jpg')"></div>
            <div>
              ${autores(p.autor).map((a) => `<p class="post__author"><b>${a.nome}</b> ${a.cargo}</p>`).join('')}
              <p class="post__author-note">Acompanham de perto o mercado frente-mar da Meia Praia, em Itapema - SC.</p>
            </div>
          </div>
        </div>
        <aside class="post__side">
          ${toc.length > 1 ? `<nav class="post__toc" aria-label="Neste artigo">
            <p class="post__side-title">Neste artigo</p>
            <ol>${toc.map((t) => `<li><a href="#${t.id}">${esc(t.t)}</a></li>`).join('')}</ol>
          </nav>` : ''}
          <div class="post__cta">
            <p class="post__side-title">Tem um frente-mar na Meia Praia?</p>
            <p>Estimativa indicativa com comparáveis do seu próprio edifício.</p>
            <a class="btn btn--blue btn--block" href="https://radarfrentemar.com.br/avalia" target="_blank" rel="noopener">${ICON('avalia')} Avaliar meu frente-mar</a>
            <a class="btn btn--ghost btn--block" href="${WA}?text=${encodeURIComponent(`Olá! Li o artigo "${p.titulo}" no site do Radar.`)}" target="_blank" rel="noopener" data-track="whatsapp">${ICON('wa')} Falar no WhatsApp</a>
          </div>
        </aside>
      </div>
    </article>
    ${rel.length ? `<section class="sec sec--soft">
      <div class="container">
        <div class="row-head"><h2 class="h2">Leia também</h2><a class="btn btn--ghost" href="/blog">Ver todos</a></div>
        <div class="cards">${rel.map(card).join('')}</div>
      </div>
    </section>` : ''}
  </main>`;

  const ORG = `${BASE}/#org`;
  const faq = faqDoMarkdown(p.conteudo);
  const jsonld = { '@context': 'https://schema.org', '@graph': [{
    '@type': 'BlogPosting', '@id': `${url}#artigo`,
    headline: p.titulo, description: p.seo_descricao || p.resumo || '', image: abs(p.capa),
    datePublished: p.publicado_em || p.criado_em, dateModified: p.atualizado_em || p.publicado_em,
    author: autores(p.autor).map((a) => ({ '@type': 'Person', '@id': `${BASE}/#${a.id}`, name: a.nome, jobTitle: a.cargo, url: `${BASE}/#quem-faz`, worksFor: { '@id': ORG } })),
    publisher: { '@type': 'Organization', '@id': ORG, name: 'Radar Frente-Mar', url: `${BASE}/`, logo: { '@type': 'ImageObject', url: `${BASE}/img/radar-lettering-navy.png` } },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url }, isPartOf: { '@type': 'Blog', '@id': `${BASE}/blog#blog`, name: 'Blog do Radar Frente-Mar' },
    articleSection: p.categoria || undefined, keywords: (p.tags || []).join(', ') || undefined, inLanguage: 'pt-BR',
    about: [{ '@type': 'Place', name: 'Meia Praia, Itapema, SC' }, { '@type': 'Thing', name: 'Apartamentos frente-mar' }],
    citation: fontes.filter((f) => f.url).map((f) => ({ '@type': 'CreativeWork', name: f.titulo || f.url, url: f.url })),
    encoding: { '@type': 'MediaObject', encodingFormat: 'text/markdown', contentUrl: `${url}.md` },
    wordCount: String(p.conteudo || '').split(/\s+/).filter(Boolean).length,
  }, {
    '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Radar Frente-Mar', item: `${BASE}/` },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${BASE}/blog` },
      { '@type': 'ListItem', position: 3, name: p.titulo, item: url },
    ],
  }, ...(faq.length ? [{
    '@type': 'FAQPage', '@id': `${url}#perguntas`,
    mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }] : [])] };
  const extraHead = `  <link rel="alternate" type="text/markdown" title="Versão em Markdown" href="${url}.md" />
  <meta property="article:published_time" content="${p.publicado_em || ''}" />
  <meta property="article:modified_time" content="${p.atualizado_em || ''}" />
${p.categoria ? `  <meta property="article:section" content="${esc(p.categoria)}" />\n` : ''}`;
  enviar(res, 200, pagina({
    titulo: `${p.seo_titulo || p.titulo} | Radar Frente-Mar`,
    descricao: p.seo_descricao || p.resumo || p.titulo,
    caminho: `/blog/${p.slug}`, imagem: p.capa, tipo: 'article', jsonld, corpo, extraHead,
    robots: publicado ? 'index,follow,max-image-preview:large,max-snippet:-1' : 'noindex,nofollow',
  }), publicado ? undefined : 'no-store');
}

module.exports = async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    const q = Object.fromEntries(u.searchParams);
    const slug = q.slug || (u.pathname.match(/^\/blog\/([^/]+)\/?$/) || [])[1];
    if (slug && /\.md$/.test(slug)) {
      const p = await store.get(decodeURIComponent(slug).replace(/\.md$/, ''));
      const ok = p && p.status === 'publicado' && (!p.publicado_em || new Date(p.publicado_em) <= new Date());
      res.statusCode = ok ? 200 : 404;
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
      res.setHeader('X-Robots-Tag', 'noindex');
      return res.end(ok ? markdownDoPost(p) : 'Artigo não encontrado.\n');
    }
    if (slug && slug !== 'rss.xml') return await artigo(req, res, decodeURIComponent(slug), q);
    return await lista(req, res, q);
  } catch (e) {
    console.error('[blog]', e);
    enviar(res, 500, '<h1>Erro ao carregar o blog</h1>', 'no-store');
  }
};
module.exports.markdownDoPost = markdownDoPost;
