// Pedidos do formulário "Enviar os dados do meu imóvel".
// Produção: tabela "leads" no Postgres (Neon). Local sem DATABASE_URL: data/leads.json.
const fs = require('fs');
const path = require('path');

const DB_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
const FILE = path.join(__dirname, '..', '..', 'data', 'leads.json');
const corta = (v, n) => String(v ?? '').trim().slice(0, n);

let _sql; let _pronto = false;
const sql = () => { if (!_sql) _sql = require('@neondatabase/serverless').neon(DB_URL); return _sql; };
async function tabela() {
  if (_pronto) return;
  await sql().query(`create table if not exists leads (
    id bigserial primary key,
    protocolo text unique not null,
    nome text not null,
    whatsapp text not null,
    edificio text,
    valor text,
    origem text,
    pagina text,
    utm jsonb default '{}'::jsonb,
    status text not null default 'novo',
    criado_em timestamptz default now()
  )`);
  await sql().query(`alter table leads add column if not exists extras jsonb default '{}'::jsonb`);
  _pronto = true;
}

const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'];
const FIXOS = new Set(['nome', 'whatsapp', 'edificio', 'valor', 'origem', 'pagina', 'empresa', 'protocolo', 'status', 'criado_em', 'id', ...UTM]);

// Valida e limpa o que veio do navegador. Retorna { erro } ou { lead }.
function limpa(d = {}) {
  if (d.empresa) return { erro: 'spam' }; // campo-isca invisível
  const nome = corta(d.nome, 120);
  const whatsapp = corta(d.whatsapp, 40);
  if (!nome || !whatsapp) return { erro: 'Nome e WhatsApp são obrigatórios' };
  if (whatsapp.replace(/\D/g, '').length < 10) return { erro: 'WhatsApp inválido: inclua o DDD.' };
  const utm = {};
  for (const k of UTM) if (d[k]) utm[k] = corta(d[k], 200);
  // Campos personalizados: qualquer outro campo do formulário vai para "extras", sem mudar o banco.
  const extras = {};
  for (const [k, v] of Object.entries(d)) {
    if (FIXOS.has(k) || typeof v === 'object' || v === '' || v == null) continue;
    const chave = String(k).toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 40);
    if (chave && Object.keys(extras).length < 30) extras[chave] = corta(v, 1000);
  }
  return { lead: { nome, whatsapp, edificio: corta(d.edificio, 160), valor: corta(d.valor, 40), origem: corta(d.origem, 60) || 'formulario', pagina: corta(d.pagina, 300), utm, extras } };
}

async function salvar(l) {
  const protocolo = `RFM-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  if (DB_URL) {
    await tabela();
    await sql().query('insert into leads (protocolo, nome, whatsapp, edificio, valor, origem, pagina, utm, extras) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
      [protocolo, l.nome, l.whatsapp, l.edificio, l.valor, l.origem, l.pagina, JSON.stringify(l.utm), JSON.stringify(l.extras || {})]);
  } else {
    if ((process.env.VERCEL || process.env.PRODUCAO)) throw new Error('DATABASE_URL não configurada');
    let lista = []; try { lista = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
    lista.push({ protocolo, ...l, status: 'novo', criado_em: new Date().toISOString() });
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(lista, null, 2));
  }
  return protocolo;
}

async function listar({ limite = 100, status } = {}) {
  limite = Math.min(Math.max(Number(limite) || 100, 1), 500);
  if (DB_URL) {
    await tabela();
    const rows = status
      ? await sql().query('select * from leads where status = $1 order by criado_em desc limit $2', [status, limite])
      : await sql().query('select * from leads order by criado_em desc limit $1', [limite]);
    return rows.map((r) => ({ ...r, criado_em: r.criado_em instanceof Date ? r.criado_em.toISOString() : r.criado_em }));
  }
  let lista = []; try { lista = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
  return lista.filter((x) => !status || x.status === status).reverse().slice(0, limite);
}

async function marcar(protocolo, status) {
  if (!DB_URL) throw new Error('Disponível só com banco.');
  await tabela();
  const r = await sql().query('update leads set status = $2 where protocolo = $1 returning protocolo, status', [protocolo, status]);
  if (!r.length) throw new Error(`Lead ${protocolo} não encontrado.`);
  return r[0];
}

module.exports = { limpa, salvar, listar, marcar };
