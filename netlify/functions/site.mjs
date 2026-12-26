// Netlify: roda as mesmas funções da pasta api/ (formato Node req/res) dentro de uma Function.
import blog from '../../api/blog.js';
import posts from '../../api/posts.js';
import rss from '../../api/rss.js';
import sitemap from '../../api/sitemap.js';
import mcp from '../../api/mcp.js';
import gsc from '../../api/_lib/search-console.js';
import llms from '../../api/llms.js';
import anuncios from '../../api/anuncios.js';
import leads from '../../api/leads.js';
import "@neondatabase/serverless"; // garante o driver do banco no pacote

process.env.PRODUCAO = '1';

function rota(p) {
  if (p === '/api/search-console/oauth/start' || p === '/api/search-console/oauth/callback') return gsc.handler;
  if (p === '/api/anuncios') return anuncios;
  if (p === '/leads' || p === '/api/leads') return leads;
  if (p === '/blog/rss.xml' || p === '/api/rss') return rss;
  if (p === '/blog' || /^\/blog\/[^/]+\/?$/.test(p) || p === '/api/blog') return blog;
  if (p === '/api/posts') return posts;
  if (p === '/sitemap.xml' || p === '/api/sitemap') return sitemap;
  if (p === '/llms.txt' || p === '/llms-full.txt' || p === '/api/llms') return llms;
  if (p === '/api/mcp' || /^\/mcp(\/[^/]+)?\/?$/.test(p)) return mcp;
  return null;
}

export default async (request) => {
  const u = new URL(request.url);
  const fn = rota(u.pathname);
  if (!fn) return new Response('Não encontrado', { status: 404 });

  let url = u.pathname + u.search;
  if (u.pathname === '/llms-full.txt') url = '/api/llms?full=1';
  const headers = Object.fromEntries([...request.headers].map(([k, v]) => [k.toLowerCase(), v]));
  const body = ['GET', 'HEAD', 'OPTIONS'].includes(request.method) ? undefined : await request.text();
  const req = { method: request.method, url, headers, body, on() {}, destroy() {} };

  return await new Promise((resolve) => {
    const out = new Headers();
    const partes = [];
    const res = {
      statusCode: 200,
      headersSent: false,
      setHeader(k, v) { out.set(k, Array.isArray(v) ? v.join(', ') : String(v)); },
      getHeader(k) { return out.get(k); },
      removeHeader(k) { out.delete(k); },
      writeHead(s, h) { this.statusCode = s; if (h) for (const [k, v] of Object.entries(h)) this.setHeader(k, v); return this; },
      write(c) { if (c != null) partes.push(typeof c === 'string' ? Buffer.from(c) : Buffer.from(c)); return true; },
      end(c) {
        if (c != null) this.write(c);
        this.headersSent = true;
        const semCorpo = [204, 304].includes(this.statusCode) || request.method === 'HEAD';
        resolve(new Response(semCorpo ? null : Buffer.concat(partes), { status: this.statusCode, headers: out }));
      },
    };
    Promise.resolve(fn(req, res)).catch((e) => {
      console.error('[netlify]', e);
      if (!res.headersSent) { res.statusCode = 500; res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.end('Erro interno'); }
    });
  });
};

export const config = {
  path: ['/api/*', '/blog', '/blog/*', '/leads', '/llms.txt', '/llms-full.txt', '/sitemap.xml', '/mcp', '/mcp/*'],
};
