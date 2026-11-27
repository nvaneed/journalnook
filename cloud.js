let revision=0,dirty=false,writing=null,saveTimer,conflict=false;
function notice(message,actions=[]){
  const box=$('cloudNotice');box.replaceChildren(document.createTextNode(message));
  for(const [label,fn] of actions){
    const button=document.createElement('button');button.textContent=label;button.onclick=fn;box.append(button);
  }
  box.hidden=!message;
}
async function cloudRequest(path,options={}){
  const response=await fetch(path,{cache:'no-store',...options});
  if(!response.ok){
    const body=await response.json().catch(()=>({}));
    const error=Error(body.error||'Connection failed. Try again.');
    error.status=response.status;throw error;
  }
  return response;
}
function save(){
  dirty=true;$('syncStatus').textContent='Saving…';
  clearTimeout(saveTimer);saveTimer=setTimeout(flushJournal,400);
}
function downloadJson(object,name){
  const url=URL.createObjectURL(new Blob([JSON.stringify(object)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function flushJournal(){
  if(writing||conflict||!dirty)return writing;
  writing=(async()=>{
    try{
      while(dirty){
        dirty=false;
        const response=await cloudRequest('/api/journal',{method:'PUT',headers:{'Content-Type':'application/json','If-Match':String(revision)},body:JSON.stringify(db)});
        revision=(await response.json()).revision;
      }
      $('syncStatus').textContent='Saved to cloud';notice('');
    }catch(error){
      dirty=true;conflict=error.status===409;
      $('syncStatus').textContent='Unsaved changes';
      if(conflict){
        notice('Another device saved a newer version. Download your edits before opening it.',[
          ['Download my edits',()=>downloadJson(db,'daybook-unsaved.json')],
          ['Open cloud version',()=>{if(confirm('Discard unsaved changes on this device and load the cloud copy?')){dirty=false;location.reload()}}]
        ]);
      }else{
        const actions=[['Retry save',flushJournal],['Download my edits',()=>downloadJson(db,'daybook-unsaved.json')]];
        if(error.status===401)actions.unshift(['Sign in in a new tab',()=>window.open('/login.html','_blank','noopener')]);
        notice(error.message,actions);
      }
    }finally{writing=null}
  })();
  return writing;
}
window.addEventListener('beforeunload',event=>{if(dirty||writing){event.preventDefault();event.returnValue=''}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&dirty)flushJournal()});
window.addEventListener('online',()=>{if(dirty)flushJournal()});
async function signOut(){
  await flushJournal();
  if(dirty||writing)return;
  try{await cloudRequest('/api/logout',{method:'POST'});location.replace('/login.html')}
  catch(error){notice(error.message,[['Retry sign out',signOut]])}
}
function normalize(state){state.draft??={};return state}
function showJournal(state,initialize){
  db=normalize(state);
  const before=JSON.stringify(db);
  importNotebook(db);upgradeSectionPages(db);organizeAcademics(db);
  document.body.classList.remove('cloudStarting');notice('');render();
  $('syncStatus').textContent='Saved to cloud';
  if(initialize||JSON.stringify(db)!==before)save();
}
async function startJournal(){
  try{
    if(location.protocol==='file:'){
      notice('You opened the downloaded copy of Daybook. To sign in and see your journal, open your Cloudflare Pages address (your-project.pages.dev). If you haven’t deployed Daybook yet, upload the Daybook ZIP and configure its database and login secrets.',
        [['Export old browser journal',exportLegacy]]);
      return;
    }
    const response=await cloudRequest('/api/journal');
    const state=await response.json();revision=Number(response.headers.get('X-Revision'));
    if(state){showJournal(state,false);return}
    notice('Set up your personal journal.',[['Start Daybook',()=>showJournal(starterJournal,true)],['Import old journal',chooseImport]]);
  }catch(error){
    if(error.status===401){location.replace('/login.html');return}
    notice(error.message,[['Retry',startJournal],['Export old browser journal',exportLegacy]]);
  }
}
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()});

// One-time transfer from the previous browser-only version.
async function exportLegacy(){
  try{
    const raw=localStorage.getItem('daybook-v1');
    if(!raw)throw Error('No old journal was found at this address. Open the original Daybook address in the browser you used for writing.');
    const state=JSON.parse(raw),files={};
    const blocks=[...state.entries,...state.records].flatMap(item=>item.blocks||[]);
    const keys=new Set(blocks.filter(b=>b.attachment).map(b=>b.attachment.key));
    if(keys.size){
      const database=await new Promise((resolve,reject)=>{
        const request=indexedDB.open('daybook-attachments');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
      });
      try{
        for(const key of keys){
          const file=await new Promise((resolve,reject)=>{
            const req=database.transaction('files').objectStore('files').get(key);
            req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
          });
          if(!file)throw Error('An attachment is missing from the old browser journal.');
          files[key]=await new Promise((resolve,reject)=>{
            const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file);
          });
        }
      }finally{database.close()}
    }
    downloadJson({format:'daybook-transfer-v1',state,files},'daybook-transfer.json');
  }catch(error){notice(error.message,[['Retry export',exportLegacy]])}
}
function chooseImport(){
  const picker=document.createElement('input');picker.type='file';picker.accept='.json';
  picker.onchange=async()=>{
    if(!picker.files.length)return;
    try{
      const transfer=JSON.parse(await picker.files[0].text());
      if(transfer.format!=='daybook-transfer-v1'||!Array.isArray(transfer.state?.entries)||!Array.isArray(transfer.state?.records)||!Array.isArray(transfer.state?.habits)||!transfer.state.areas)throw Error('Choose a Daybook transfer file.');
      notice('Importing your journal…');
      const blocks=[...transfer.state.entries,...transfer.state.records].flatMap(item=>item.blocks||[]);
      const keys=new Map();
      for(const block of blocks){
        if(!block.attachment)continue;
        const old=block.attachment.key;
        if(!keys.has(old)){
          const data=transfer.files?.[old];
          if(typeof data!=='string'||!data.startsWith('data:'))throw Error('Missing attachment in transfer file.');
          const file=await (await fetch(data)).blob(),key=id();
          await storeAttachment(key,file);keys.set(old,key);
        }
        block.attachment.key=keys.get(old);
      }
      showJournal(transfer.state,true);await flushJournal();
    }catch(error){notice(error.message,[['Choose import file',chooseImport],['Back',startJournal]])}
  };
  picker.click();
}

async function refreshFromCloud(){
  if(!db||dirty||writing||document.querySelector('dialog[open]'))return;
  const startedAt=revision;
  try{
    const response=await cloudRequest('/api/journal');
    const next=Number(response.headers.get('X-Revision'));
    if(next<=startedAt)return;
    const latest=await response.json();
    if(revision!==startedAt||dirty||writing||document.querySelector('dialog[open]'))return;
    revision=next;db=normalize(latest);
    if(db.areas[view]&&!listGroups(view).includes(group))group='General';
    render();
  }catch(error){
    if(error.status===401&&!dirty&&!writing)location.replace('/login.html');
  }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshFromCloud()});
