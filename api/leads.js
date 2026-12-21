// GET /leads?key=<MCP_TOKEN>: lista os pedidos recebidos pelo formulário. Página privada (noindex).
const leads = require('./_lib/leads');
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

module.exports = async (req, res) => {
  const u = new URL(req.url, 'http://x');
  const token = process.env.MCP_TOKEN;
  const chave = u.searchParams.get('key') || (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', 'no-store');
  if ((token || (process.env.VERCEL || process.env.PRODUCAO)) && chave !== token) { res.statusCode = 401; return res.end('Não autorizado'); }
  const lista = await leads.listar({ limite: 300 });
  if (u.searchParams.get('formato') === 'json') { res.setHeader('Content-Type', 'application/json; charset=utf-8'); return res.end(JSON.stringify(lista)); }
  const wa = (n) => `https://wa.me/55${String(n).replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')}`;
  const linhas = lista.map((l) => `<tr><td>${esc(new Date(l.criado_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }))}</td><td>${esc(l.protocolo)}</td><td>${esc(l.nome)}</td><td><a href="${wa(l.whatsapp)}" target="_blank" rel="noopener">${esc(l.whatsapp)}</a></td><td>${esc(l.edificio)}</td><td>${esc(l.valor)}</td><td>${esc([l.utm?.utm_source, l.utm?.utm_campaign].filter(Boolean).join(' / ') || l.origem)}</td><td>${Object.entries(l.extras || {}).map(([k, v]) => `<b>${esc(k.replace(/_/g, ' '))}:</b> ${esc(v)}`).join('<br>')}</td><td>${esc(l.status)}</td></tr>`).join('');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Leads | Radar Frente-Mar</title>
<style>body{font:14px/1.5 Inter,system-ui,sans-serif;margin:32px;color:#001a3a}h1{font-weight:300;letter-spacing:.12em;text-transform:uppercase}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:10px 12px;border-bottom:1px solid #e6dcc8;vertical-align:top}th{font-size:11px;letter-spacing:.15em;text-transform:uppercase;color:#6b7280}a{color:#001a3a}</style></head>
<body><h1>Leads do site</h1><p>${lista.length} pedido(s), do mais recente para o mais antigo.</p>
<table><thead><tr><th>Recebido</th><th>Protocolo</th><th>Nome</th><th>WhatsApp</th><th>Edifício</th><th>Valor pretendido</th><th>Origem</th><th>Outras informações</th><th>Status</th></tr></thead><tbody>${linhas || '<tr><td colspan="9">Nenhum pedido ainda.</td></tr>'}</tbody></table></body></html>`);
};
