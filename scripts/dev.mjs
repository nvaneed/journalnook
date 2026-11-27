import {spawn} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url);
// Create local-only settings on first run. Existing settings take precedence.
try{
  await writeFile('.dev.vars','LOGIN_ID=admin\nLOGIN_PASSWORD=password\nDATABASE_URL=\n',{flag:'wx',mode:0o600});
  console.log('Local login is admin / password. Add DATABASE_URL to .dev.vars to connect your Neon database.');
}catch(error){if(error.code!=='EEXIST')throw error}
try{
  const vars=await readFile('.dev.vars','utf8');
  if(!/^DATABASE_URL=\S+/m.test(vars))console.log('Add DATABASE_URL to .dev.vars to connect your Neon database.');
}catch{}
const start=(args)=>spawn(process.execPath,args,{stdio:'inherit'});
const build=start(['scripts/build.mjs']);
const code=await new Promise(resolve=>build.once('exit',resolve));
if(code!==0)process.exit(code??1);
const watcher=start(['scripts/build.mjs','--watch']);
const server=start([require.resolve('wrangler'),'pages','dev','build','--ip','127.0.0.1','--compatibility-date','2026-11-01','--live-reload']);
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{server.kill(signal);watcher.kill(signal)});
server.once('exit',status=>{watcher.kill();process.exitCode=status??0});
watcher.once('exit',()=>server.kill());
