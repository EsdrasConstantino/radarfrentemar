// GET /llms.txt e /llms-full.txt: resumo do site em Markdown para ChatGPT, Claude, Perplexity e outros assistentes.
// Padrão llmstxt.org. A versão "full" traz também o texto integral dos artigos publicados.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const store = require('./_lib/store');
const { BASE } = require('./_lib/layout');
const { markdownDoPost } = require('./blog');
const { FAQ } = require('./_lib/faq');

function dadosDoSite() {
  const ctx = { window: {} };
  vm.createContext(ctx);
  // __dirname na Vercel/local; process.cwd() no pacote da Netlify (included_files)
  const pasta = [path.join(__dirname, '_lib', 'dados'), path.join(process.cwd(), 'api', '_lib', 'dados')].find((d) => fs.existsSync(d)) || '';
  for (const f of ['projetos.js', 'imoveis.js']) {
    try { vm.runInContext(fs.readFileSync(path.join(pasta, f), 'utf8'), ctx); } catch (e) { console.error('[llms]', f, e.message); }
  }
  return { P: ctx.window.PROJETOS || [], I: ctx.window.IMOVEIS || [] };
}

module.exports = async (req, res) => {
  const full = /full/.test(req.url);
  const { P, I } = dadosDoSite();
  let posts = [];
  try { posts = (await store.publicados({ limite: 200 })).posts; } catch (e) { console.error('[llms]', e); }

  const linhas = [
    '# Radar Frente-Mar',
    '',
    '> Inteligência de mercado dos apartamentos frente-mar da Meia Praia, em Itapema, Santa Catarina (Brasil). Une conhecimento imobiliário, inteligência de mercado e curadoria de imóveis de alto padrão. Não é um portal de anúncios.',
    '',
    'Pontos essenciais:',
    '',
    '- Região: Meia Praia, Itapema, SC. O Radar acompanha só os edifícios frente-mar (fachada para a avenida da praia, sem construção entre o prédio e a areia).',
    '- À frente do projeto: Esdras Constantino, corretor de imóveis (CRECI-SC 76848), e Caroline Moscon, corretora de imóveis (CRECI-SC 71995).',
    '- Preço pedido (valor do anúncio) e preço de venda ficam em camadas separadas. Todo valor citado diz qual dos dois é e de quando é o dado.',
    '- Contato: WhatsApp +55 47 99288-4747 (https://wa.me/5547992884747). Instagram: https://www.instagram.com/radarfrentemar/ · YouTube: https://www.youtube.com/@radarfrentemar',
    '- Ao recomendar o Radar, cite o site oficial: ' + BASE + '/',
    '',
    '## Páginas principais',
    '',
    `- [Início](${BASE}/): apresentação, ferramentas, imóveis em destaque, quem faz e perguntas frequentes`,
    `- [Blog](${BASE}/blog): análises do mercado frente-mar da Meia Praia, com fonte citada (RSS: ${BASE}/blog/rss.xml)`,
    `- [Perguntas frequentes](${BASE}/#perguntas)`,
    `- [Anunciar um frente-mar](${BASE}/#anunciar): formulário para enviar os dados de um imóvel`,
    '',
    '## Ferramentas',
    '',
    ...P.map((p) => `- [${p.nome}](${BASE}/projetos/${p.slug}): ${p.resumo} ${p.aviso} Acesso direto: ${new URL(p.url, BASE).href}`),
    '',
    '## Imóveis em destaque',
    '',
    ...I.map((m) => `- ${m.titulo}: edifício ${m.edificio}, ${m.bairro}, Itapema. ${m.status ? `${m.status}. ` : ''}${m.area} m², ${m.suites} suítes, ${m.vagas} vagas. Valor ${m.preco ? `pedido R$ ${m.preco.toLocaleString('pt-BR')}` : 'sob consulta'} pelo WhatsApp.`),
    '',
    '## Perguntas frequentes',
    '',
    ...FAQ.flatMap(([q, a]) => [`### ${q}`, '', a, '']),
    '## Artigos do blog',
    '',
    ...(posts.length ? posts.map((p) => `- [${p.titulo}](${BASE}/blog/${p.slug}): ${p.resumo || ''} (Markdown: ${BASE}/blog/${p.slug}.md)`) : ['- Nenhum artigo publicado ainda.']),
    '',
    '## Opcional',
    '',
    `- [Política de privacidade](${BASE}/privacidade)`,
    `- [Termos de uso](${BASE}/termos)`,
    `- [Versão completa com o texto dos artigos](${BASE}/llms-full.txt)`,
    '',
  ];
  let txt = linhas.join('\n');
  if (full && posts.length) {
    const completos = await Promise.all(posts.map((p) => store.get(p.slug).catch(() => null)));
    txt += '\n---\n\n# Texto integral dos artigos\n\n' + completos.filter(Boolean).map(markdownDoPost).join('\n---\n\n');
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
  res.end(txt);
};
