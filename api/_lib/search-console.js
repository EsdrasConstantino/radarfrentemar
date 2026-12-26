// Search Console: OAuth de leitura, propriedade fixa e armazenamento criptografado.
// Nenhum token é enviado ao navegador ou retornado pelas ferramentas MCP.
const crypto = require('node:crypto');
const { neon } = require('@neondatabase/serverless');
const BASE = 'https://radarfrentemar.com.br';
const PROPERTY = BASE + '/';
const ROOT = '/api/search-console/oauth';
const REDIRECT = BASE + ROOT + '/callback';
const SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';
const COOKIE = '__Host-radar_gsc_state';
const env = (name) => process.env[name] || '';
const b64 = (v) => Buffer.from(v).toString('base64url');
const random = () => b64(crypto.randomBytes(32));
const hash = (v) => crypto.createHash('sha256').update(v).digest();
const same = (a,b) => crypto.timingSafeEqual(hash(String(a)), hash(String(b)));
function settings() {
  const id=env('GOOGLE_SEARCH_CONSOLE_CLIENT_ID'), secret=env('GOOGLE_SEARCH_CONSOLE_CLIENT_SECRET');
  if (!id || !secret || !env('DATABASE_URL') || !env('MCP_TOKEN')) throw new Error('Configuração de SEO incompleta na Netlify.');
  return {id,secret};
}
function key(purpose) { return crypto.createHmac('sha256',settings().secret).update('radar-gsc:'+purpose).digest(); }
function seal(value,purpose) {
  const iv=crypto.randomBytes(12), c=crypto.createCipheriv('aes-256-gcm',key(purpose),iv);
  const data=Buffer.concat([c.update(value,'utf8'),c.final()]);
  return [iv,c.getAuthTag(),data].map(b64).join('.');
}
function unseal(value,purpose) {
  const [iv,tag,data]=String(value).split('.').map(s=>Buffer.from(s,'base64url'));
  const d=crypto.createDecipheriv('aes-256-gcm',key(purpose),iv);d.setAuthTag(tag);
  return Buffer.concat([d.update(data),d.final()]).toString('utf8');
}
function sql(){return neon(env('DATABASE_URL'));}
async function table(){
  await sql().query('CREATE TABLE IF NOT EXISTS radar_gsc_oauth (property text PRIMARY KEY, encrypted_refresh_token text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())');
}
async function saveToken(token){
  await table();
  await sql().query('INSERT INTO radar_gsc_oauth(property,encrypted_refresh_token) VALUES($1,$2) ON CONFLICT(property) DO UPDATE SET encrypted_refresh_token=excluded.encrypted_refresh_token,updated_at=now()', [PROPERTY,seal(token,'refresh')]);
}
async function tokenRequest(params){
  const {id,secret}=settings();
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...params,client_id:id,client_secret:secret}),signal:AbortSignal.timeout(15000)});
  const j=await r.json();
  if(!r.ok || !j.access_token) throw new Error(r.status===400?'Autorização Google inválida ou expirada. Conecte novamente.':'Falha na autenticação com Google.');
  return j;
}
async function accessToken(){
  settings(); await table();
  const rows=await sql().query('SELECT encrypted_refresh_token FROM radar_gsc_oauth WHERE property=$1',[PROPERTY]);
  if(!rows.length) throw new Error('Search Console ainda não autorizado. Abra '+BASE+ROOT+'/start.');
  let token;
  try{token=unseal(rows[0].encrypted_refresh_token,'refresh');}catch{throw new Error('Credencial alterada; autorize novamente.');}
  return (await tokenRequest({grant_type:'refresh_token',refresh_token:token})).access_token;
}
async function google(path,token,body){
  const r=await fetch((path.startsWith('/webmasters/')?'https://www.googleapis.com':'https://searchconsole.googleapis.com')+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw new Error('Search Console: HTTP '+r.status+'. Verifique a autorização e o acesso à propriedade.');
  return r.json();
}
const sitePath='/webmasters/v3/sites/'+encodeURIComponent(PROPERTY);
async function status(){return {propriedade:PROPERTY,...await google(sitePath,await accessToken())};}
async function analytics(a={}){
  const date=(s)=>typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
  if(!date(a.inicio)||!date(a.fim)||a.inicio>a.fim)throw new Error('Informe inicio e fim em AAAA-MM-DD.');
  const dimensions=a.dimensoes||['query'];
  if(!Array.isArray(dimensions)||dimensions.length>4||new Set(dimensions).size!==dimensions.length||dimensions.some(d=>!['query','page','date','device','country'].includes(d)))throw new Error('Dimensões inválidas.');
  const rowLimit=Number.isInteger(a.limite)?Math.min(250,Math.max(1,a.limite)):50;
  return {propriedade:PROPERTY,inicio:a.inicio,fim:a.fim,dimensoes:dimensions,...await google(sitePath+'/searchAnalytics/query',await accessToken(),{startDate:a.inicio,endDate:a.fim,dimensions,rowLimit,type:'web',dataState:'final'})};
}
async function inspect(a={}){
  let url; try{url=new URL(a.url);}catch{throw new Error('URL inválida.');}
  if(url.origin!==BASE||url.username||url.password||url.hash)throw new Error('Informe URL da propriedade do Radar.');
  return google('/v1/urlInspection/index:inspect',await accessToken(),{inspectionUrl:url.href,siteUrl:PROPERTY,languageCode:'pt-BR'});
}
async function sitemaps(){return google(sitePath+'/sitemaps',await accessToken());}
function response(res,code,body){
  res.statusCode=code;res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Radar SEO</title><main><h1>Radar SEO</h1>'+body+'</main></html>');
}
function cookie(res,v){res.setHeader('Set-Cookie',COOKIE+'='+v+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+(v?600:0));}
// Acesso de configuração de uso único, separado do token permanente do MCP.
async function setupAuthorized(candidate) {
  if (same(candidate,env('MCP_TOKEN'))) return true;
  // SHA-256 de código aleatório de 80 bits; válido por 20 minutos e consumido atomicamente.
  candidate = String(candidate).trim().toUpperCase().replace(/-/g,'');
  const digest = '6319a4fb2ea461dcbec2ddd833cf068f770f635f25f7cf90aa663a0bac5b121a', expiry = 1798288430244;
  if (!digest || !/^[A-HJ-NP-Z2-9]{16}$/.test(candidate) || Number(expiry)<Date.now() || !Number.isFinite(Number(expiry)) || !same(hash(candidate).toString('hex'),digest)) return false;
  const db=sql();
  await db.query('CREATE TABLE IF NOT EXISTS radar_gsc_setup_used (digest text PRIMARY KEY, used_at timestamptz NOT NULL DEFAULT now())');
  const rows=await db.query('INSERT INTO radar_gsc_setup_used(digest) VALUES($1) ON CONFLICT DO NOTHING RETURNING digest',[digest]);
  return rows.length===1;
}
async function handler(req,res){
  res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Security-Policy',"default-src 'none'; form-action 'self' https://accounts.google.com; frame-ancestors 'none'; base-uri 'none'");
  const u=new URL(req.url,BASE);
  try{
    settings();
    if(u.pathname===ROOT+'/start' && req.method==='GET'){
      // Formulários POST precisam preservar a origem do mesmo domínio.
      res.setHeader('Referrer-Policy','same-origin');
      return response(res,200,'<p>Conectar a propriedade do Radar ao Google Search Console, somente leitura.</p><form action="'+ROOT+'/start" method="post"><label>Código temporário ou token privado do MCP do Radar <input type="password" name="token" required autocomplete="off"></label><button>Autorizar no Google</button></form>');
    }
    if(u.pathname===ROOT+'/start' && req.method==='POST'){
      const origin=req.headers.origin;
      const originOK=origin===BASE || ((!origin || origin==='null') && req.headers['sec-fetch-site']==='same-origin');
      if(!originOK) return response(res,403,'<p>Origem do formulário inválida. Atualize a página do Radar SEO e tente novamente.</p>');
      if(typeof req.body!=='string' || req.body.length>4096 || !(await setupAuthorized(new URLSearchParams(req.body).get('token')||''))) return response(res,403,'<p>Código inválido, expirado ou já utilizado.</p>');
      const state=random(), verifier=random();
      cookie(res,seal(JSON.stringify({state,verifier,expiry:Date.now()+600000}),'state'));
      const q=new URLSearchParams({client_id:settings().id,redirect_uri:REDIRECT,response_type:'code',scope:SCOPE,access_type:'offline',prompt:'consent',state,code_challenge:b64(hash(verifier)),code_challenge_method:'S256'});
      res.statusCode=303;res.setHeader('Location','https://accounts.google.com/o/oauth2/v2/auth?'+q);return res.end();
    }
    if(u.pathname===ROOT+'/callback' && req.method==='GET'){
      const cv=String(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
      cookie(res,'');
      let saved;try{saved=JSON.parse(unseal(cv,'state'));}catch{return response(res,400,'<p>Sessão inválida. Inicie a autorização novamente.</p>');}
      if(saved.expiry<Date.now() || !same(saved.state,u.searchParams.get('state')||'') || !u.searchParams.get('code') || u.searchParams.has('error'))return response(res,400,'<p>Autorização cancelada, inválida ou expirada.</p>');
      const t=await tokenRequest({grant_type:'authorization_code',code:u.searchParams.get('code'),redirect_uri:REDIRECT,code_verifier:saved.verifier});
      const scopes=String(t.scope||'').split(' ');
      if(!scopes.includes(SCOPE) || !t.refresh_token)throw new Error('Escopo ou token de renovação ausente.');
      await google(sitePath,t.access_token);
      await saveToken(t.refresh_token);
      return response(res,200,'<p>Google Search Console conectado à propriedade do Radar com acesso de leitura.</p>');
    }
    return response(res,404,'<p>Página não encontrada.</p>');
  }catch{return response(res,503,'<p>Não foi possível concluir a conexão. Confira as credenciais, a propriedade e o consentimento Google.</p>');}
}
module.exports={handler,status,analytics,inspect,sitemaps};
