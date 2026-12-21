// Servidor simples do Radar Frente-Mar (sem dependências)
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
process.env.SITE_URL = process.env.SITE_URL || `http://localhost:${PORT}`;

// Mesmas funções que rodam na Vercel (pasta api/)
const rotas = {
  blog: require('./api/blog'),
  posts: require('./api/posts'),
  rss: require('./api/rss'),
  sitemap: require('./api/sitemap'),
  mcp: require('./api/mcp'),
  llms: require('./api/llms'),
  anuncios: require('./api/anuncios'),
  leads: require('./api/leads'),
};
const PUBLIC = path.join(__dirname, 'public');
const DATA = path.join(__dirname, 'data');
const ANUNCIOS = path.join(DATA, 'anuncios.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function readAnuncios() {
  try { return JSON.parse(fs.readFileSync(ANUNCIOS, 'utf8')); } catch { return []; }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  // Formulário de anúncio e lista de leads (mesmos handlers da Vercel)
  if (url.pathname === '/api/anuncios') return rotas.anuncios(req, res);
  if (url.pathname === '/leads') return rotas.leads(req, res);

  // Blog, MCP, sitemap e RSS (mesmos handlers da Vercel)
  if (url.pathname === '/blog/rss.xml') return rotas.rss(req, res);
  if (url.pathname === '/blog' || /^\/blog\/[^/]+\/?$/.test(url.pathname)) return rotas.blog(req, res);
  if (url.pathname === '/api/posts') return rotas.posts(req, res);
  if (url.pathname === '/sitemap.xml') return rotas.sitemap(req, res);
  if (url.pathname === '/llms.txt' || url.pathname === '/llms-full.txt') { req.url = url.pathname === '/llms-full.txt' ? '/api/llms?full=1' : '/api/llms'; return rotas.llms(req, res); }
  if (url.pathname === '/api/mcp' || /^\/mcp(\/[^/]+)?\/?$/.test(url.pathname)) return rotas.mcp(req, res);

  // Páginas individuais dos projetos
  if (/^\/projetos\/[a-z0-9-]+\/?$/.test(url.pathname)) {
    const pronta = path.join(PUBLIC, `${url.pathname.replace(/\/+$/, '')}.html`); // gerada por npm run prerender
    return send(res, 200, fs.readFileSync(fs.existsSync(pronta) ? pronta : path.join(PUBLIC, 'projeto.html')), MIME['.html']);
  }

  // Arquivos estáticos
  let file = path.normalize(path.join(PUBLIC, decodeURIComponent(url.pathname)));
  if (!file.startsWith(PUBLIC)) return send(res, 403, 'Proibido', 'text/plain');
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file) && fs.existsSync(`${file}.html`)) file = `${file}.html`; // URLs limpas: /privacidade
  if (!fs.existsSync(file)) return send(res, 404, fs.readFileSync(path.join(PUBLIC, '404.html')), MIME['.html']);
  send(res, 200, fs.readFileSync(file), MIME[path.extname(file)] || 'application/octet-stream');
});

server.listen(PORT, () => console.log(`Radar Frente-Mar rodando em http://localhost:${PORT}`));
