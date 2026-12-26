// Servidor MCP do blog do Radar Frente-Mar (Streamable HTTP, sem estado, sem dependências).
// Endereço: https://<site>/api/mcp  (ou /mcp/<token>)
// Autenticação: variável MCP_TOKEN. Aceita "Authorization: Bearer <token>", ?key=<token> ou /mcp/<token>.
const store = require('./_lib/store');
const gsc = require('./_lib/search-console');
const leads = require('./_lib/leads');
const { GUIA, CATEGORIAS, IMAGENS } = require('./_lib/guia');
const { BASE, chavePrevia } = require('./_lib/layout');

const SERVER = { name: 'radar-frente-mar-blog', title: 'Blog do Radar Frente-Mar', version: '1.0.0' };
const VERSOES = ['2025-06-18', '2025-03-26', '2024-11-05'];

/* ---------- ferramentas ---------- */
const fonteSchema = { type: 'object', properties: { titulo: { type: 'string' }, url: { type: 'string' }, data: { type: 'string', description: 'Data ou período do dado, ex.: "nov/2026"' } } };
const camposPost = {
  titulo: { type: 'string', description: 'Título do artigo (até ~65 caracteres).' },
  slug: { type: 'string', description: 'Opcional. Gerado do título se vazio. Sem acentos, com hífens.' },
  resumo: { type: 'string', description: '1 ou 2 frases (até ~160 caracteres). Aparece no card e no Google.' },
  categoria: { type: 'string', description: `Uma de: ${CATEGORIAS.join(', ')}.` },
  conteudo: { type: 'string', description: 'Corpo em Markdown, sem repetir o título. Use ## para seções.' },
  capa: { type: 'string', description: 'URL da imagem de capa (veja listar_imagens) ou URL pública com direito de uso.' },
  capa_alt: { type: 'string', description: 'Descrição da imagem de capa (acessibilidade).' },
  autor: { type: 'string', enum: ['ambos', 'esdras', 'caroline', 'carol'], description: 'Padrão: ambos.' },
  tags: { type: 'array', items: { type: 'string' } },
  fontes: { type: 'array', items: fonteSchema, description: 'Fontes de todos os números citados.' },
  seo_titulo: { type: 'string', description: 'Opcional. Título para o Google, se diferente.' },
  seo_descricao: { type: 'string', description: 'Opcional. Descrição para o Google (até ~155 caracteres).' },
  status: { type: 'string', enum: ['rascunho', 'publicado'], description: 'Padrão: rascunho.' },
  publicado_em: { type: 'string', description: 'Opcional. Data ISO 8601. No futuro, agenda a publicação.' },
};

const TOOLS = [
  { name: 'seo_status', description: 'Verifica a conexão autorizada do Google Search Console do Radar.', inputSchema: {type:'object',properties:{}}, annotations:{readOnlyHint:true} },
  { name: 'seo_desempenho', description: 'Consulta dados finais de busca orgânica do Radar por período, consulta, página ou dispositivo.', inputSchema: {type:'object',properties:{inicio:{type:'string'},fim:{type:'string'},dimensoes:{type:'array',items:{type:'string',enum:['query','page','date','device','country']}},limite:{type:'integer',minimum:1,maximum:250}},required:['inicio','fim']}, annotations:{readOnlyHint:true} },
  { name: 'seo_inspecionar_url', description: 'Consulta status no índice do Google; não solicita indexação.', inputSchema:{type:'object',properties:{url:{type:'string'}},required:['url']},annotations:{readOnlyHint:true} },
  { name: 'seo_sitemaps', description: 'Consulta os sitemaps do Radar no Google.', inputSchema:{type:'object',properties:{}},annotations:{readOnlyHint:true} },
  {
    name: 'guia_editorial',
    title: 'Guia editorial',
    description: 'Tom de voz, regras, estrutura e campos para escrever artigos do blog do Radar Frente-Mar. Leia antes de criar ou editar um post.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'listar_posts',
    title: 'Listar posts',
    description: 'Lista os artigos do blog (título, slug, status, categoria, datas). Use para não repetir pauta.',
    inputSchema: { type: 'object', properties: {
      status: { type: 'string', enum: ['todos', 'publicado', 'rascunho'], description: 'Padrão: todos.' },
      categoria: { type: 'string' },
      limite: { type: 'integer', minimum: 1, maximum: 100 },
    } },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'ler_post',
    title: 'Ler post',
    description: 'Retorna um artigo completo pelo slug, inclusive o conteúdo em Markdown.',
    inputSchema: { type: 'object', properties: { slug: { type: 'string' } }, required: ['slug'] },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'criar_post',
    title: 'Criar post',
    description: 'Cria um artigo. Por padrão fica como rascunho; retorna o link de prévia. Siga o guia_editorial.',
    inputSchema: { type: 'object', properties: camposPost, required: ['titulo', 'conteudo', 'resumo', 'categoria'] },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
  {
    name: 'atualizar_post',
    title: 'Atualizar post',
    description: 'Altera campos de um artigo existente (só os campos enviados). Para mudar a URL, envie novo_slug.',
    inputSchema: { type: 'object', properties: { slug: { type: 'string', description: 'Slug atual do post.' }, novo_slug: { type: 'string' }, ...Object.fromEntries(Object.entries(camposPost).filter(([k]) => k !== 'slug')) }, required: ['slug'] },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'publicar_post',
    title: 'Publicar post',
    description: 'Publica um rascunho agora, ou agenda se publicado_em for uma data futura.',
    inputSchema: { type: 'object', properties: { slug: { type: 'string' }, publicado_em: { type: 'string', description: 'Opcional. ISO 8601.' } }, required: ['slug'] },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
  },
  {
    name: 'despublicar_post',
    title: 'Despublicar post',
    description: 'Tira um artigo do ar e volta para rascunho (não apaga).',
    inputSchema: { type: 'object', properties: { slug: { type: 'string' } }, required: ['slug'] },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
  },
  {
    name: 'excluir_post',
    title: 'Excluir post',
    description: 'Apaga um artigo de vez. Não tem como desfazer. Exige confirmar: true.',
    inputSchema: { type: 'object', properties: { slug: { type: 'string' }, confirmar: { type: 'boolean' } }, required: ['slug', 'confirmar'] },
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true },
  },
  {
    name: 'listar_leads',
    title: 'Listar leads do site',
    description: 'Pedidos recebidos pelo formulário "Enviar os dados do meu imóvel" (nome, WhatsApp, edifício, valor pretendido, origem da campanha e "extras": respostas de campos personalizados do formulário), do mais recente ao mais antigo. Dados pessoais: use só para o atendimento.',
    inputSchema: { type: 'object', properties: { status: { type: 'string', enum: ['novo', 'em_contato', 'avaliado', 'descartado'] }, limite: { type: 'integer', minimum: 1, maximum: 500 } } },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'marcar_lead',
    title: 'Mudar status do lead',
    description: 'Atualiza o andamento de um lead pelo protocolo (ex.: RFM-ABC123).',
    inputSchema: { type: 'object', properties: { protocolo: { type: 'string' }, status: { type: 'string', enum: ['novo', 'em_contato', 'avaliado', 'descartado'] } }, required: ['protocolo', 'status'] },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'listar_imagens',
    title: 'Listar imagens',
    description: 'Fotos do acervo do site que podem ser usadas como capa ou no corpo dos artigos.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

const resumoPost = (p) => ({
  slug: p.slug, titulo: p.titulo, status: p.status, categoria: p.categoria,
  publicado_em: p.publicado_em, atualizado_em: p.atualizado_em, leitura_min: p.leitura_min,
  url: `${BASE}/blog/${p.slug}`,
});
const previa = (p) => (p.status === 'publicado' && (!p.publicado_em || new Date(p.publicado_em) <= new Date())
  ? `${BASE}/blog/${p.slug}`
  : `${BASE}/blog/${p.slug}?previa=${chavePrevia(p.slug)}`);

const avisos = (a) => {
  const w = [];
  if (a.titulo && a.titulo.length > 70) w.push('Título com mais de 70 caracteres.');
  if (a.resumo && a.resumo.length > 180) w.push('Resumo com mais de 180 caracteres.');
  if (a.categoria && !CATEGORIAS.includes(a.categoria)) w.push(`Categoria fora da lista (${CATEGORIAS.join(', ')}).`);
  if (a.conteudo && !/^##\s/m.test(a.conteudo)) w.push('Conteúdo sem seções "##".');
  if (a.conteudo && /\d/.test(a.conteudo) && !(a.fontes || []).length) w.push('O texto tem números, mas nenhuma fonte foi informada.');
  if (a.conteudo && !/^##\s+Perguntas frequentes/im.test(a.conteudo)) w.push('Sem a seção "## Perguntas frequentes" (com "### Pergunta?"): ela vira FAQPage e ajuda Google e IAs a citar o artigo.');
  if (a.conteudo && !/(Meia Praia|Itapema)/i.test(a.conteudo.split('\n').slice(0, 6).join(' '))) w.push('O começo do texto não cita Meia Praia ou Itapema: a primeira frase deve responder com o local por extenso.');
  if (a.conteudo && /(oportunidade única|localização privilegiada|tirar o fôlego|estilo de vida)/i.test(a.conteudo)) w.push('Há expressões proibidas pelo guia editorial.');
  return w;
};

async function chamar(nome, a = {}) {
  switch (nome) {
    case 'seo_status': return { dados: await gsc.status() };
    case 'seo_desempenho': return { dados: await gsc.analytics(a) };
    case 'seo_inspecionar_url': return { dados: await gsc.inspect(a) };
    case 'seo_sitemaps': return { dados: await gsc.sitemaps() };
    case 'guia_editorial':
      return { texto: `${GUIA}\nBackend atual: ${store.backend}. Site: ${BASE}` };
    case 'listar_leads':
      return { dados: await leads.listar({ status: a.status, limite: a.limite || 50 }) };
    case 'marcar_lead':
      return { dados: await leads.marcar(String(a.protocolo || '').trim().toUpperCase(), a.status) };
    case 'listar_imagens':
      return { dados: IMAGENS.map((i) => ({ ...i, url_absoluta: `${BASE}${i.url}` })) };
    case 'listar_posts': {
      const status = a.status && a.status !== 'todos' ? a.status : undefined;
      const { total, posts } = await store.list({ status, categoria: a.categoria, limite: a.limite || 50 });
      return { dados: { total, posts: posts.map(resumoPost) } };
    }
    case 'ler_post': {
      const p = await store.get(store.slugify(a.slug));
      if (!p) throw new Error(`Post "${a.slug}" não encontrado.`);
      return { dados: { ...p, url: `${BASE}/blog/${p.slug}`, previa: previa(p) } };
    }
    case 'criar_post': {
      const p = await store.salvar({ ...a, status: a.status || 'rascunho' }, { criar: true });
      return { dados: { ok: true, ...resumoPost(p), previa: previa(p), avisos: avisos(a) } };
    }
    case 'atualizar_post': {
      const { slug, novo_slug, ...resto } = a;
      const p = await store.salvar({ ...resto, ...(novo_slug ? { slug: novo_slug } : {}) }, { slugOriginal: store.slugify(slug) });
      return { dados: { ok: true, ...resumoPost(p), previa: previa(p), avisos: avisos({ ...p, ...resto }) } };
    }
    case 'publicar_post': {
      const p = await store.salvar({ status: 'publicado', publicado_em: a.publicado_em || new Date().toISOString() }, { slugOriginal: store.slugify(a.slug) });
      const agendado = new Date(p.publicado_em) > new Date();
      return { dados: { ok: true, ...resumoPost(p), agendado, mensagem: agendado ? `Agendado para ${p.publicado_em}.` : 'Publicado. Pode levar até 1 minuto para aparecer em todas as páginas.' } };
    }
    case 'despublicar_post': {
      const p = await store.salvar({ status: 'rascunho' }, { slugOriginal: store.slugify(a.slug) });
      return { dados: { ok: true, ...resumoPost(p) } };
    }
    case 'excluir_post': {
      if (a.confirmar !== true) throw new Error('Para excluir, envie confirmar: true. A exclusão não pode ser desfeita.');
      const ok = await store.excluir(store.slugify(a.slug));
      if (!ok) throw new Error(`Post "${a.slug}" não encontrado.`);
      return { dados: { ok: true, excluido: a.slug } };
    }
    default:
      throw Object.assign(new Error(`Ferramenta desconhecida: ${nome}`), { codigo: -32602 });
  }
}

/* ---------- JSON-RPC ---------- */
async function responder(msg) {
  const { id, method, params = {} } = msg || {};
  const ok = (result) => ({ jsonrpc: '2.0', id, result });
  const erro = (code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
  if (!msg || msg.jsonrpc !== '2.0' || typeof method !== 'string') return erro(-32600, 'Requisição inválida');
  const notificacao = id === undefined || id === null;
  try {
    switch (method) {
      case 'initialize': {
        const v = VERSOES.includes(params.protocolVersion) ? params.protocolVersion : VERSOES[0];
        return ok({
          protocolVersion: v,
          capabilities: { tools: { listChanged: false } },
          serverInfo: SERVER,
          instructions: 'Blog do Radar Frente-Mar. Antes de escrever, chame guia_editorial e listar_posts. Crie como rascunho e publique só quando pedido. Nunca invente números: cite fontes em "fontes".',
        });
      }
      case 'ping': return notificacao ? null : ok({});
      case 'tools/list': return ok({ tools: TOOLS });
      case 'tools/call': {
        try {
          const r = await chamar(params.name, params.arguments || {});
          const text = r.texto ?? JSON.stringify(r.dados, null, 2);
          return ok({ content: [{ type: 'text', text }], ...(r.dados && !Array.isArray(r.dados) ? { structuredContent: r.dados } : {}), isError: false });
        } catch (e) {
          if (e.codigo) return erro(e.codigo, e.message);
          return ok({ content: [{ type: 'text', text: `Erro: ${e.message}` }], isError: true });
        }
      }
      case 'resources/list': return ok({ resources: [] });
      case 'prompts/list': return ok({ prompts: [] });
      default:
        if (notificacao) return null; // notifications/initialized, notifications/cancelled etc.
        return erro(-32601, `Método não suportado: ${method}`);
    }
  } catch (e) {
    console.error('[mcp]', e);
    return erro(-32603, e.message);
  }
}

/* ---------- HTTP ---------- */
function lerCorpo(req) {
  if (req.body !== undefined && req.body !== null && req.body !== '') {
    return Promise.resolve(typeof req.body === 'string' ? req.body : JSON.stringify(req.body));
  }
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 2e6) req.destroy(); });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
}

function autorizado(req) {
  const token = process.env.MCP_TOKEN;
  if (!token) return !(process.env.VERCEL || process.env.PRODUCAO); // localmente, sem token, libera
  const u = new URL(req.url, 'http://x');
  const bearer = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const chave = u.searchParams.get('key') || (u.pathname.match(/\/mcp\/([^/?]+)/) || [])[1];
  return bearer === token || chave === token;
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID');
  res.setHeader('Cache-Control', 'no-store');
  const json = (status, body) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };

  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  if (!autorizado(req)) {
    res.setHeader('WWW-Authenticate', 'Bearer realm="radar-blog"');
    return json(401, { jsonrpc: '2.0', id: null, error: { code: -32001, message: 'Não autorizado: token do MCP ausente ou inválido.' } });
  }
  if (req.method === 'GET' || req.method === 'DELETE') { res.setHeader('Allow', 'POST'); return json(405, { jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Use POST.' } }); }
  if (req.method !== 'POST') return json(405, { error: 'Método não permitido' });

  let msg;
  try { msg = JSON.parse(await lerCorpo(req)); } catch { return json(400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON inválido' } }); }

  if (Array.isArray(msg)) {
    const r = (await Promise.all(msg.map(responder))).filter(Boolean);
    if (!r.length) { res.statusCode = 202; return res.end(); }
    return json(200, r);
  }
  const r = await responder(msg);
  if (!r) { res.statusCode = 202; return res.end(); }
  return json(200, r);
};
