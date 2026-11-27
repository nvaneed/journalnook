// Cloudflare Pages advanced-mode Worker. DATABASE_URL points at a Neon Postgres database.
import {Pool} from '@neondatabase/serverless';

const days = 90;
const maxFile = 12 * 1024 * 1024;
const cookieName = '__Host-daybook';
const json = (body, status = 200, headers = {}) => Response.json(body, {
  status, headers: {'Cache-Control':'no-store', ...headers}
});
const cookie = (token, age) => `${cookieName}=${token}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}`;
const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,'0')).join('');
const hash = async value => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
const schema = [
  'CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires BIGINT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS attempts (ip TEXT PRIMARY KEY, count INTEGER NOT NULL, until BIGINT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS journal (revision BIGINT PRIMARY KEY, data BYTEA NOT NULL)',
  'CREATE TABLE IF NOT EXISTS files (key TEXT PRIMARY KEY, mime TEXT NOT NULL, data BYTEA NOT NULL)'
];
let schemaReady;
async function prepare(db){
  if(schemaReady)return;
  await transaction(db,async client=>{
    await client.query('SELECT pg_advisory_xact_lock(724000)');
    for(const sql of schema)await client.query(sql);
  });
  schemaReady=true;
}
async function transaction(db,work){
  const client=await db.connect();
  try{
    await client.query('BEGIN');
    const result=await work(client);
    await client.query('COMMIT');
    return result;
  }catch(error){
    await client.query('ROLLBACK').catch(()=>{});
    throw error;
  }finally{client.release()}
}
async function handle(req,env,db){
  const url=new URL(req.url),path=url.pathname;
  if(path==='/login'||path==='/login.html'||path==='/ui/login.js')return env.ASSETS.fetch(req);
  if(req.method!=='GET'&&req.method!=='HEAD'&&req.headers.get('Origin')!==url.origin)return json({error:'Invalid request origin'},403);
  if(!path.startsWith('/api/')&&path!=='/'&&path!=='/index.html')return env.ASSETS.fetch(req);
  const loginId=env.LOGIN_ID||'admin',loginPassword=env.LOGIN_PASSWORD||'password',now=Math.floor(Date.now()/1000);
  await prepare(db);
  if(path==='/api/login'&&req.method==='POST'){
    const ip=await hash(req.headers.get('CF-Connecting-IP')||'local');
    const attempt=await db.query('INSERT INTO attempts (ip,count,until) VALUES ($1,1,$2) ON CONFLICT (ip) DO UPDATE SET count=CASE WHEN attempts.until<=$3 THEN 1 ELSE attempts.count+1 END, until=CASE WHEN attempts.until<=$3 THEN EXCLUDED.until ELSE attempts.until END RETURNING count',[ip,now+300,now]);
    if(Number(attempt.rows[0].count)>15)return json({error:'Too many attempts. Try again in five minutes.'},429);
    const body=await req.json().catch(()=>null);
    const supplied=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([body?.id,body?.password])));
    const expected=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([loginId,loginPassword])));
    let diff=0;
    for(let i=0;i<32;i++)diff|=new Uint8Array(supplied)[i]^new Uint8Array(expected)[i];
    if(diff)return json({error:'Incorrect login ID or password.'},401);
    const token=hex(crypto.getRandomValues(new Uint8Array(32))),digest=await hash(token);
    await transaction(db,async client=>{
      await client.query('DELETE FROM sessions WHERE expires<=$1',[now]);
      await client.query('DELETE FROM attempts WHERE ip=$1 OR until<=$2',[ip,now]);
      await client.query('INSERT INTO sessions (token,expires) VALUES ($1,$2)',[digest,now+days*86400]);
    });
    return json({ok:true},200,{'Set-Cookie':cookie(token,days*86400)});
  }
  const token=(req.headers.get('Cookie')||'').match(/(?:^|;\s*)__Host-daybook=([a-f0-9]{64})(?:;|$)/)?.[1];
  const digest=token&&await hash(token);
  if(!digest||!(await db.query('SELECT 1 FROM sessions WHERE token=$1 AND expires>$2',[digest,now])).rows.length){
    return path.startsWith('/api/')?json({error:'Sign in again to continue.'},401):Response.redirect(url.origin+'/login.html',302);
  }
  if(path==='/api/logout'&&req.method==='POST'){
    await db.query('DELETE FROM sessions WHERE token=$1',[digest]);
    return json({ok:true},200,{'Set-Cookie':cookie('',0)});
  }
  if(path==='/api/journal'){
    if(req.method==='GET'){
      const {rows}=await db.query('SELECT revision,data FROM journal ORDER BY revision DESC LIMIT 1');
      const data=rows.length?new TextDecoder().decode(rows[0].data):'null';
      return new Response(data,{headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Revision':String(rows[0]?.revision||0)}});
    }
    if(req.method==='PUT'){
      const previous=Number(req.headers.get('If-Match'));
      if(!req.headers.has('If-Match')||!Number.isSafeInteger(previous)||previous<0)return json({error:'Missing revision'},400);
      const bytes=new Uint8Array(await req.arrayBuffer());
      const state=JSON.parse(new TextDecoder().decode(bytes));
      if(!state||!Array.isArray(state.entries)||!Array.isArray(state.records)||!Array.isArray(state.habits)||!state.areas)return json({error:'Invalid journal'},400);
      const next=previous+1;
      const result=await transaction(db,async client=>{
        await client.query('SELECT pg_advisory_xact_lock(724001)');
        const latest=Number((await client.query('SELECT COALESCE(MAX(revision),0) AS revision FROM journal')).rows[0].revision);
        if(latest!==previous)return null;
        await client.query('INSERT INTO journal (revision,data) VALUES ($1,$2)',[next,bytes]);
        await client.query('DELETE FROM journal WHERE revision<$1',[next]);
        return next;
      });
      if(result===null)return json({error:'Journal changed on another device.'},409);
      return json({revision:result});
    }
  }
  const key=path.match(/^\/api\/files\/([a-f0-9-]{36})$/i)?.[1];
  if(key){
    if(req.method==='PUT'){
      const bytes=new Uint8Array(await req.arrayBuffer());
      if(bytes.byteLength>maxFile)return json({error:'Choose a file under 12 MB.'},413);
      await db.query('INSERT INTO files (key,mime,data) VALUES ($1,$2,$3) ON CONFLICT (key) DO UPDATE SET mime=EXCLUDED.mime,data=EXCLUDED.data',[key,req.headers.get('Content-Type')||'application/octet-stream',bytes]);
      return json({ok:true});
    }
    if(req.method==='GET'){
      const {rows}=await db.query('SELECT mime,data FROM files WHERE key=$1',[key]);
      if(!rows.length)return json({error:'Attachment missing'},404);
      return new Response(rows[0].data,{headers:{'Content-Type':rows[0].mime,'Content-Disposition':'attachment','X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox; default-src 'none'",'Cache-Control':'no-store'}});
    }
  }
  if(path.startsWith('/api/'))return json({error:'Unknown request'},404);
  const asset=await env.ASSETS.fetch(req);
  const response=new Response(asset.body,asset);
  response.headers.set('Cache-Control','private, no-store');
  return response;
}
export default {async fetch(request,env){
  if(!env.DATABASE_URL){
    const url=new URL(request.url);
    if(url.pathname==='/login'||url.pathname==='/login.html'||url.pathname==='/ui/login.js')return env.ASSETS.fetch(request);
    if(url.pathname.startsWith('/api/'))return json({error:'Set the DATABASE_URL secret in Cloudflare, then redeploy.'},503);
    return Response.redirect(url.origin+'/login.html',302);
  }
  const db=new Pool({connectionString:env.DATABASE_URL,max:4});
  try{return await handle(request,env,db)}
  catch(error){console.error(error.message);return json({error:'Daybook could not complete this request. Check the database and retry.'},500)}
  finally{await db.end().catch(()=>{})}
}};
