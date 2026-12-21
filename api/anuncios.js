// POST /api/anuncios: recebe o formulário "Enviar os dados do meu imóvel" e guarda no banco (tabela leads).
const leads = require('./_lib/leads');

async function corpo(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  let raw = '';
  for await (const c of req) { raw += c; if (raw.length > 1e5) throw new Error('grande'); }
  return JSON.parse(raw || '{}');
}

module.exports = async (req, res) => {
  const json = (s, b) => { res.statusCode = s; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(b)); };
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return json(405, { ok: false, erro: 'Método não permitido' }); }
  let d;
  try { d = await corpo(req); } catch { return json(400, { ok: false, erro: 'Dados inválidos' }); }
  const { erro, lead } = leads.limpa(d);
  if (erro === 'spam') return json(201, { ok: true, protocolo: 'RFM-000000' });
  if (erro) return json(422, { ok: false, erro });
  try {
    const protocolo = await leads.salvar(lead);
    console.log('[radar] novo lead', protocolo, lead.edificio || '');
    return json(201, { ok: true, protocolo });
  } catch (e) {
    console.error('[radar] falha ao salvar lead', e);
    return json(500, { ok: false, erro: 'Falha ao salvar' });
  }
};
