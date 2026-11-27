import {build,context} from 'esbuild';
import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {watch} from 'node:fs';

const watching=process.argv.includes('--watch');
const assets=['_routes.json','fonts','style.css','studio.css','dashboard.css','blocks.js','notebook.js','app.js','dashboard.js','cloud.js'];
const templates=['index.html','login.html'];
async function copyAsset(file){
  if(templates.includes(file)){
    const source=await readFile(file,'utf8');
    await writeFile('build/'+file,source.replace('./build/ui/','./ui/'));
  }else{
    await cp(file,'build/'+file,{recursive:true});
  }
}
await mkdir('build/ui',{recursive:true});
const uiOptions={
  entryPoints:{daybook:'src/main.jsx',login:'src/login.jsx'},
  bundle:true,minify:!watching,format:'iife',target:'es2020',outdir:'build/ui',
  define:{'process.env.NODE_ENV':JSON.stringify(watching?'development':'production')}
};
const workerOptions={
  entryPoints:['_worker.js'],bundle:true,format:'esm',target:'es2022',outfile:'build/_worker.js',
  define:{'process.env.NODE_ENV':JSON.stringify(watching?'development':'production')}
};
await Promise.all([...templates,...assets].map(copyAsset));
if(watching){
  const uiCompiler=await context(uiOptions);
  const workerCompiler=await context(workerOptions);
  await Promise.all([uiCompiler.watch(),workerCompiler.watch()]);
  const report=error=>console.error(error.message);
  watch('.',(_event,file)=>{
    if(templates.includes(file)||assets.includes(file))copyAsset(file).catch(report);
  });
  watch('fonts',()=>copyAsset('fonts').catch(report));
}else{
  await Promise.all([build(uiOptions),build(workerOptions)]);
}
