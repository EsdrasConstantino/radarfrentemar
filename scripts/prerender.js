// Gera o HTML estático do conteúdo que o site monta com JavaScript,
// para que Google, ChatGPT, Claude e Perplexity leiam tudo sem executar JS.
//   - home: projetos e imóveis em destaque já escritos no index.html
//   - /projetos/<slug>: uma página .html pronta por projeto, com título, meta e dados estruturados
// Rode `npm run prerender` sempre que mudar public/js/projetos.js ou public/js/imoveis.js.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PUB = path.join(__dirname, '..', 'public');
const BASE = 'https://radarfrentemar.com.br';
const ORG = `${BASE}/#org`;

const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['js/projetos.js', 'js/imoveis.js']) vm.runInContext(fs.readFileSync(path.join(PUB, f), 'utf8'), ctx);
const P = ctx.window.PROJETOS;
const IMOVEIS = ctx.window.IMOVEIS || [];

const ICON = (id, cls = '') => `<svg class="ic${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const WA = (t) => `https://wa.me/5547992884747?text=${encodeURIComponent(t)}`;
const brl = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const entre = (html, nome, conteudo) => {
  const re = new RegExp(`(<!--pre:${nome}-->)[\\s\\S]*?(<!--/pre:${nome}-->)`);
  if (!re.test(html)) throw new Error(`marcador pre:${nome} não encontrado`);
  return html.replace(re, `$1${conteudo}$2`);
};


/* ---------- Perguntas frequentes (texto visível + FAQPage) ----------
   Só fatos que já estão no site. Para mudar, edite aqui e rode `npm run prerender`. */
const FAQ = [
  ['O que é o Radar Frente-Mar?',
    'O Radar Frente-Mar é uma plataforma de inteligência de mercado dos apartamentos frente-mar da Meia Praia, em Itapema, Santa Catarina. Nasce da união entre conhecimento imobiliário, inteligência de mercado e curadoria de imóveis de alto padrão. Não é um portal de anúncios.'],
  ['Quem está à frente do Radar Frente-Mar?',
    'Os corretores de imóveis Esdras Constantino (CRECI-SC 76848) e Caroline Moscon (CRECI-SC 71995). Eles acompanham de perto a evolução do mercado frente-mar da Meia Praia e oferecem uma assessoria personalizada, fundamentada em conhecimento, precisão e discrição.'],
  ['Quanto vale o meu apartamento frente-mar na Meia Praia?',
    'O Radar Avalia faz uma estimativa indicativa do valor do seu apartamento a partir de comparáveis do seu próprio edifício. É uma estimativa: não substitui laudo, PTAM ou avaliação técnica formal. Para pedir, use o formulário em radarfrentemar.com.br/#avaliar.'],
  ['Preço pedido é o mesmo que preço de venda?',
    'Não. O preço pedido é o valor do anúncio, o que o proprietário ou a incorporadora pede. Ele não informa por quanto a unidade será vendida. No Radar, preço pedido e preço de venda ficam em camadas separadas, e todo valor citado diz qual dos dois é e de quando é o dado.'],
  ['Qual a diferença entre frente-mar, quadra-mar e vista-mar?',
    'Frente-mar é o prédio cuja fachada dá para a avenida da praia, sem outra construção entre ele e a areia. Quadra-mar fica na primeira quadra, mas atrás de outro prédio. Vista-mar descreve o que se vê de uma unidade, não onde o prédio está. O Radar acompanha só os edifícios frente-mar da Meia Praia.'],
  ['Quais ferramentas o Radar oferece?',
    'Três: o Radar Avalia, que estima o valor de um frente-mar com comparáveis do próprio edifício; o Lar Perfeito, da DR Imobiliária, com oito afirmações que viram um índice da sua satisfação com a casa atual; e o Diagnóstico do Imóvel Certo, da Sépia Match, com dez perguntas que mostram os imóveis de Itapema e Porto Belo mais próximos das suas respostas.'],
  ['Quais imóveis estão em destaque no Radar?',
    `${IMOVEIS.map((m) => `${m.titulo} (${m.status ? `${m.status.toLowerCase()}, ` : ''}${m.area} m², ${m.suites} suítes, ${m.vagas} vagas)`).join('; ')}, todos na Meia Praia. Os valores são informados sob consulta pelo WhatsApp (47) 99288-4747.`],
  ['Como anunciar meu apartamento frente-mar com o Radar?',
    'Envie os dados do imóvel pelo formulário da seção Anuncie, no site, ou fale com o Radar pelo WhatsApp (47) 99288-4747. O primeiro passo é a avaliação indicativa, feita com comparáveis do seu edifício.'],
];

const faqHTML = FAQ.map(([q, a], i) => `
        <details class="faq__item"${i === 0 ? ' open' : ''}>
          <summary><h3>${esc(q)}</h3>${ICON('direita')}</summary>
          <p>${esc(a)}</p>
        </details>`).join('') + '\n      ';

/* ---------- Dados estruturados da home ---------- */
const PESSOAS = [
  { id: `${BASE}/#esdras`, name: 'Esdras Constantino', jobTitle: 'Corretor de imóveis', creci: '76848',
    description: 'Corretor especialista em frente-mar e designer de interiores, com atuação orientada por dados e inteligência artificial.' },
  { id: `${BASE}/#caroline`, name: 'Caroline Moscon', jobTitle: 'Corretora de imóveis', creci: '71995',
    description: 'Atuação no mercado imobiliário frente-mar, com foco em curadoria de propriedades alto padrão e atendimento personalizado.' },
];
const homeLD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': ['RealEstateAgent', 'Organization'], '@id': ORG, name: 'Radar Frente-Mar', alternateName: 'Radar Frente Mar',
      url: `${BASE}/`, logo: { '@type': 'ImageObject', url: `${BASE}/img/radar-lettering-navy.png` }, image: `${BASE}/img/orla/og.jpg`,
      description: 'Inteligência de mercado dos apartamentos frente-mar da Meia Praia, em Itapema, SC. Une conhecimento imobiliário, inteligência de mercado e curadoria de imóveis de alto padrão.',
      slogan: 'Um olhar especializado sobre espaços que emolduram o infinito.',
      telephone: '+55 47 99288-4747',
      address: { '@type': 'PostalAddress', addressLocality: 'Itapema', addressRegion: 'SC', addressCountry: 'BR' },
      areaServed: [
        { '@type': 'Place', name: 'Meia Praia, Itapema, SC', containedInPlace: { '@type': 'City', name: 'Itapema', containedInPlace: { '@type': 'State', name: 'Santa Catarina' } } },
      ],
      knowsAbout: ['Apartamentos frente-mar', 'Meia Praia', 'Itapema', 'Mercado imobiliário de alto padrão', 'Avaliação indicativa de imóveis', 'Preço pedido e preço de venda'],
      contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', telephone: '+55 47 99288-4747', url: 'https://wa.me/5547992884747', availableLanguage: ['pt-BR'] },
      sameAs: ['https://www.instagram.com/radarfrentemar/', 'https://www.youtube.com/@radarfrentemar'],
      founder: PESSOAS.map((x) => ({ '@id': x.id })),
      employee: PESSOAS.map((x) => ({ '@id': x.id })),
      makesOffer: P.map((p) => ({ '@type': 'Offer', itemOffered: { '@id': `${BASE}/projetos/${p.slug}#servico` } })),
    },
    ...PESSOAS.map((x) => ({
      '@type': 'Person', '@id': x.id, name: x.name, jobTitle: x.jobTitle, description: x.description,
      image: `${BASE}/img/esdras-carol.jpg`, worksFor: { '@id': ORG },
      hasCredential: { '@type': 'EducationalOccupationalCredential', credentialCategory: 'Registro profissional', name: `CRECI-SC ${x.creci}`, recognizedBy: { '@type': 'Organization', name: 'CRECI-SC' } },
      knowsAbout: ['Apartamentos frente-mar', 'Meia Praia, Itapema'],
    })),
    { '@type': 'WebSite', '@id': `${BASE}/#website`, url: `${BASE}/`, name: 'Radar Frente-Mar', inLanguage: 'pt-BR', publisher: { '@id': ORG } },
    {
      '@type': 'WebPage', '@id': `${BASE}/#home`, url: `${BASE}/`, name: 'Radar Frente-Mar | Inteligência de mercado da frente-mar da Meia Praia, Itapema SC',
      inLanguage: 'pt-BR', isPartOf: { '@id': `${BASE}/#website` }, about: { '@id': ORG },
      primaryImageOfPage: { '@type': 'ImageObject', url: `${BASE}/img/orla/hero-dia.jpg` },
      speakable: { '@type': 'SpeakableSpecification', cssSelector: ['.hero__title', '.hero__sub', '#perguntas'] },
    },
    {
      '@type': 'ItemList', '@id': `${BASE}/#projetos`, name: 'Ferramentas do Radar Frente-Mar',
      itemListElement: P.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.nome, url: `${BASE}/projetos/${p.slug}` })),
    },
    {
      '@type': 'ItemList', '@id': `${BASE}/#destaques`, name: 'Imóveis em destaque na Meia Praia',
      itemListElement: IMOVEIS.map((m, i) => ({
        '@type': 'ListItem', position: i + 1,
        item: {
          '@type': 'Apartment', name: m.titulo, description: `${m.titulo}, edifício ${m.edificio}, ${m.bairro}, Itapema. ${m.status || ''}`.trim(),
          image: `${BASE}${m.img}`, numberOfBedrooms: m.suites,
          floorSize: { '@type': 'QuantitativeValue', value: String(m.area), unitCode: 'MTK' },
          address: { '@type': 'PostalAddress', addressLocality: 'Itapema', addressRegion: 'SC', addressCountry: 'BR', streetAddress: m.bairro },
        },
      })),
    },
    {
      '@type': 'FAQPage', '@id': `${BASE}/#perguntas`,
      mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
  ],
};

/* ---------- Home ---------- */
const projetosHTML = P.map((p, k) => `
      <section class="sec proj${k % 2 ? ' proj--rev' : ''}" id="p-${p.slug}">
        <div class="container proj__grid">
          <div class="proj__copy reveal">
            ${ICON(p.icone, 'ic--lg')}
            <h2 class="h2 split">${esc(p.chamada)}</h2>
            <p class="lead">${esc(p.resumo)}</p>
            <ul class="rows">${p.fatos.map(([i, f]) => `<li>${ICON(i)}<span>${esc(f)}</span></li>`).join('')}</ul>
            <div class="proj__btns">
              <a class="btn btn--blue" href="${p.url}"${p.url.startsWith('/') ? '' : ' target="_blank" rel="noopener"'}>${esc(p.botao)} ${ICON('externo')}</a>
              <a class="proj__more" href="/projetos/${p.slug}">Como funciona ${ICON('direita')}</a>
            </div>
          </div>
          <a class="proj__media reveal" href="/projetos/${p.slug}" aria-label="${esc(p.nome)}">
            <div class="proj__img" data-parallax style="background-image:url('${p.img}')"></div>
          </a>
        </div>
      </section>`).join('') + '\n    ';

const imoveisHTML = IMOVEIS.slice(0, 6).map((m) => `
      <a class="card reveal" href="${WA(`Olá! Quero saber mais sobre: ${m.titulo} (${m.edificio}, ${m.bairro}).`)}" target="_blank" rel="noopener" data-track="whatsapp" aria-label="${esc(m.titulo)}: falar pelo WhatsApp">
        <div class="card__media">
          <div class="card__img" role="img" aria-label="${esc(`${m.titulo}, ${m.bairro}`)}" style="background-image:url('${m.img}')"></div>
          ${m.status ? `<span class="card__tag">${esc(m.status)}</span>` : ''}
        </div>
        <div class="card__body">
          <h3 class="card__title">${esc(m.titulo)}</h3>
          <p class="card__place">${ICON('pin')}${esc(m.edificio)} · ${esc(m.bairro)}</p>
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
      </a>`).join('') + '\n      ';

let home = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
home = entre(home, 'projetos', projetosHTML);
home = entre(home, 'destaques', imoveisHTML);
home = entre(home, 'faq', faqHTML);
home = entre(home, 'ld', `\n  ${ld(homeLD)}\n  `);
fs.writeFileSync(path.join(PUB, 'index.html'), home);
console.log('index.html: projetos, destaques, perguntas e dados estruturados escritos');

// As funções da Vercel (llms.txt) não leem public/: copia os dados para api/_lib.
const LIB = path.join(__dirname, '..', 'api', '_lib');
fs.mkdirSync(path.join(LIB, 'dados'), { recursive: true });
for (const f of ['projetos.js', 'imoveis.js']) fs.copyFileSync(path.join(PUB, 'js', f), path.join(LIB, 'dados', f));
fs.writeFileSync(path.join(LIB, 'faq.js'), `// Gerado por scripts/prerender.js a partir das perguntas da home. Não edite aqui.\nmodule.exports = { FAQ: ${JSON.stringify(FAQ, null, 2)} };\n`);
console.log('api/_lib/dados e api/_lib/faq.js atualizados');

/* ---------- Páginas de projeto ---------- */
const tpl = fs.readFileSync(path.join(PUB, 'projeto.html'), 'utf8');
fs.mkdirSync(path.join(PUB, 'projetos'), { recursive: true });

for (const p of P) {
  const titulo = p.marca === 'Radar Frente-Mar' ? `${p.nome} | Radar Frente-Mar` : `${p.nome} · ${p.marca} | Radar Frente-Mar`;
  const url = `${BASE}/projetos/${p.slug}`;
  const descricao = `${p.nome}: ${p.resumo}`;
  const campos = { ...p, numeroLabel: `Projeto ${p.numero}`, chip: `${p.nome} · ${p.local}`, destaqueK: p.destaque.k, destaqueV: p.destaque.v };
  const outros = P.filter((x) => x !== p).map((x) => `
    <a class="pcard" href="/projetos/${x.slug}">
      ${ICON(x.icone, 'ic--lg')}
      <h3>${esc(x.nome)}</h3>
      <p>${esc(x.chamada)}</p>
      <span class="pcard__go">${esc(x.acao)} ${ICON('direita')}</span>
    </a>`).join('');

  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage', '@id': `${url}#page`, url, name: titulo, description: descricao, inLanguage: 'pt-BR',
        isPartOf: { '@id': `${BASE}/#website` }, about: { '@id': `${url}#servico` },
        primaryImageOfPage: { '@type': 'ImageObject', url: `${BASE}${p.img}` },
        breadcrumb: { '@id': `${url}#breadcrumb` },
      },
      {
        '@type': 'Service', '@id': `${url}#servico`, name: p.nome, description: p.resumo,
        serviceType: p.destaque.k, areaServed: p.local, url: new URL(p.url, BASE).href,
        provider: p.marca === 'Radar Frente-Mar' ? { '@id': ORG } : { '@type': 'Organization', name: p.marca },
        isRelatedTo: { '@id': ORG },
        disclaimer: p.aviso,
        additionalProperty: p.fatos.map(([, f]) => ({ '@type': 'PropertyValue', name: 'Característica', value: f })),
      },
      {
        '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Radar Frente-Mar', item: `${BASE}/` },
          { '@type': 'ListItem', position: 2, name: 'Projetos', item: `${BASE}/#projetos` },
          { '@type': 'ListItem', position: 3, name: p.nome, item: url },
        ],
      },
    ],
  };

  let h = tpl
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(titulo)}</title>`)
    .replace(/<meta name="description" content="[^"]*"/, `<meta name="description" content="${esc(descricao)}"`)
    .replace(/<link rel="canonical" href="" id="canonical" \/>/, `<link rel="canonical" href="${url}" id="canonical" />`)
    .replace(/(<meta property="og:title" content=")[^"]*"/, `$1${esc(titulo)}"`)
    .replace(/(<meta property="og:description" content=")[^"]*"/, `$1${esc(p.resumo)}"`)
    .replace(/(<meta property="og:url" content=")[^"]*"/, `$1${url}"`)
    .replace('</head>', `  ${ld(jsonld)}\n</head>`)
    .replace(/(<(\w+)([^>]*?) data-p="(\w+)"([^>]*)>)(<\/\2>)/g, (m, abre, tag, a, k, b, fecha) => `${abre}${esc(campos[k] ?? '')}${fecha}`)
    .replace(/data-p-href="(\w+)"/g, (m, k) => `href="${esc(campos[k])}" data-p-href="${k}"`)
    .replace(/(href="\/[^"]*" data-p-href="url") target="_blank" rel="noopener"/g, '$1')
    .replace('<div id="p-icone"></div>', `<div id="p-icone">${ICON(p.icone, 'ic--lg')}</div>`)
    .replace('<div class="phero__media reveal" id="p-media">', `<div class="phero__media reveal" id="p-media" role="img" aria-label="${esc(p.nome)}" style="background-image:url('${p.img}')">`)
    .replace('<div class="pindex" id="p-outros"></div>', `<div class="pindex" id="p-outros">${outros}</div>`);
  fs.writeFileSync(path.join(PUB, 'projetos', `${p.slug}.html`), h);
  console.log(`projetos/${p.slug}.html`);
}
