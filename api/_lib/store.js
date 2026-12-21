// Armazenamento dos posts do blog.
// Produção (Vercel): Postgres (Neon) via DATABASE_URL.
// Local sem DATABASE_URL: arquivo data/posts.json.
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', '..', 'data', 'posts.json');
const DB_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';

const CAMPOS = ['slug', 'titulo', 'resumo', 'categoria', 'conteudo', 'capa', 'capa_alt', 'autor', 'tags', 'fontes',
  'status', 'publicado_em', 'atualizado_em', 'criado_em', 'seo_titulo', 'seo_descricao', 'leitura_min'];

/* ---------- utilidades ---------- */
const slugify = (s) => String(s || '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');

const leitura = (md) => Math.max(1, Math.round(String(md || '').split(/\s+/).filter(Boolean).length / 200));

function normaliza(p) {
  if (!p) return null;
  const o = {};
  CAMPOS.forEach((k) => { o[k] = p[k] ?? null; });
  o.tags = Array.isArray(o.tags) ? o.tags : (typeof o.tags === 'string' ? safeJson(o.tags, []) : []);
  o.fontes = Array.isArray(o.fontes) ? o.fontes : (typeof o.fontes === 'string' ? safeJson(o.fontes, []) : []);
  ['publicado_em', 'atualizado_em', 'criado_em'].forEach((k) => { if (o[k] instanceof Date) o[k] = o[k].toISOString(); });
  o.leitura_min = Number(o.leitura_min) || leitura(o.conteudo);
  return o;
}
function safeJson(s, d) { try { return JSON.parse(s); } catch { return d; } }

/* ---------- backend: arquivo ---------- */
const arquivo = {
  async all() {
    try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return []; }
  },
  async save(list) {
    if ((process.env.VERCEL || process.env.PRODUCAO)) throw new Error('Banco não configurado: defina DATABASE_URL no painel da hospedagem.');
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(list, null, 2));
  },
  async get(slug) { return (await this.all()).find((p) => p.slug === slug) || null; },
  async list() { return this.all(); },
  async upsert(p) {
    const list = await this.all();
    const i = list.findIndex((x) => x.slug === p.slug);
    if (i >= 0) list[i] = p; else list.push(p);
    await this.save(list);
    return p;
  },
  async remove(slug) {
    const list = await this.all();
    const n = list.filter((x) => x.slug !== slug);
    await this.save(n);
    return n.length !== list.length;
  },
  async rename(oldSlug, p) {
    const list = (await this.all()).filter((x) => x.slug !== oldSlug);
    list.push(p);
    await this.save(list);
    return p;
  },
};

/* ---------- backend: Postgres (Neon) ---------- */
let _sql;
const sql = () => {
  if (!_sql) {
    const { neon } = require('@neondatabase/serverless');
    _sql = neon(DB_URL);
  }
  return _sql;
};
let _pronto = false;
async function garanteTabela() {
  if (_pronto) return;
  await sql().query(`create table if not exists posts (
    slug text primary key,
    titulo text not null,
    resumo text,
    categoria text,
    conteudo text,
    capa text,
    capa_alt text,
    autor text,
    tags jsonb default '[]'::jsonb,
    fontes jsonb default '[]'::jsonb,
    status text not null default 'rascunho',
    publicado_em timestamptz,
    atualizado_em timestamptz default now(),
    criado_em timestamptz default now(),
    seo_titulo text,
    seo_descricao text,
    leitura_min int
  )`);
  await sql().query('create index if not exists posts_status_data on posts (status, publicado_em desc)');
  _pronto = true;
}
const banco = {
  async get(slug) {
    await garanteTabela();
    const r = await sql().query('select * from posts where slug = $1', [slug]);
    return r[0] || null;
  },
  async list() {
    await garanteTabela();
    return sql().query('select * from posts order by coalesce(publicado_em, criado_em) desc');
  },
  async upsert(p) {
    await garanteTabela();
    const cols = CAMPOS;
    const vals = cols.map((k) => (k === 'tags' || k === 'fontes' ? JSON.stringify(p[k] || []) : p[k]));
    const ph = cols.map((_, i) => `$${i + 1}`).join(', ');
    const upd = cols.filter((c) => c !== 'slug' && c !== 'criado_em').map((c) => `${c} = excluded.${c}`).join(', ');
    const r = await sql().query(`insert into posts (${cols.join(', ')}) values (${ph}) on conflict (slug) do update set ${upd} returning *`, vals);
    return r[0];
  },
  async remove(slug) {
    await garanteTabela();
    const r = await sql().query('delete from posts where slug = $1 returning slug', [slug]);
    return r.length > 0;
  },
  async rename(oldSlug, p) {
    await this.remove(oldSlug);
    return this.upsert(p);
  },
};

const B = DB_URL ? banco : arquivo;

/* ---------- API pública ---------- */
const store = {
  backend: DB_URL ? 'postgres' : 'arquivo',
  slugify,
  async get(slug) { return normaliza(await B.get(slug)); },
  async list({ status, categoria, limite, deslocamento = 0 } = {}) {
    let l = (await B.list()).map(normaliza);
    if (status) l = l.filter((p) => p.status === status);
    if (categoria) l = l.filter((p) => slugify(p.categoria) === slugify(categoria));
    l.sort((a, b) => new Date(b.publicado_em || b.criado_em) - new Date(a.publicado_em || a.criado_em));
    const total = l.length;
    if (limite) l = l.slice(deslocamento, deslocamento + limite);
    return { total, posts: l };
  },
  // Publicados e com data já alcançada (permite agendar posts com publicado_em no futuro).
  async publicados({ categoria, limite, deslocamento = 0 } = {}) {
    const agora = Date.now();
    let { posts } = await store.list({ status: 'publicado', categoria });
    posts = posts.filter((p) => !p.publicado_em || new Date(p.publicado_em).getTime() <= agora);
    const total = posts.length;
    if (limite) posts = posts.slice(deslocamento, deslocamento + limite);
    return { total, posts };
  },
  async salvar(dados, { criar = false, slugOriginal } = {}) {
    const agora = new Date().toISOString();
    const atual = slugOriginal ? await store.get(slugOriginal) : null;
    if (!criar && !atual) throw new Error(`Post "${slugOriginal}" não encontrado.`);
    const slug = slugify(dados.slug || (atual && atual.slug) || dados.titulo);
    if (!slug) throw new Error('Informe um título ou slug válido.');
    if ((criar || slug !== (atual && atual.slug)) && await store.get(slug)) throw new Error(`Já existe um post com o slug "${slug}".`);
    const p = normaliza({ ...(atual || {}), ...limpa(dados), slug });
    p.criado_em = (atual && atual.criado_em) || agora;
    p.atualizado_em = agora;
    p.status = p.status === 'publicado' ? 'publicado' : 'rascunho';
    if (p.status === 'publicado' && !p.publicado_em) p.publicado_em = agora;
    if (!p.titulo) throw new Error('O título é obrigatório.');
    p.leitura_min = leitura(p.conteudo);
    if (atual && slug !== atual.slug) return normaliza(await B.rename(atual.slug, p));
    return normaliza(await B.upsert(p));
  },
  async excluir(slug) { return B.remove(slug); },
};
function limpa(d) {
  const o = {};
  Object.entries(d || {}).forEach(([k, v]) => { if (v !== undefined && CAMPOS.includes(k)) o[k] = v; });
  return o;
}

module.exports = store;
