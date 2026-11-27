const blockTypes={
  text:'Text',h1:'Heading 1',h2:'Heading 2',h3:'Heading 3',h4:'Heading 4',
  bullet:'Bulleted list',number:'Numbered list',todo:'To-do list',quote:'Quote',code:'Code',callout:'Callout'
};
const blockMarks={text:'T',h1:'H₁',h2:'H₂',h3:'H₃',h4:'H₄',bullet:'•',number:'1.',todo:'☑',quote:'❝',code:'<>',callout:'✧'};
let activeBlock=null;
function newBlock(text='',type='text'){return {key:id(),type,text}}
function blocksOf(record){
  if(!record.blocks?.length)record.blocks=(record.data.Content||'').split('\n').map(line=>newBlock(line));
  return record.blocks;
}
function referenceBlocks(record){
  let number=0;
  return '<div class="referenceBlocks">'+blocksOf(record).map((b,index)=>{
    number=b.type==='number'?number+1:0;
    const mark=b.type==='todo'?'<input type="checkbox" aria-label="Complete to-do" '+(b.done?'checked':'')+' onchange="checkBlock(this)">':esc(({bullet:'•',number:number+'.',callout:'✧'})[b.type]||'');
    const hint=b.attachment?'Caption':index===0&&!b.text?'Write, or type / for blocks':'';
    return '<div class="refBlock kind-'+esc(b.type)+' tone-'+esc(b.color||'default')+'" data-block="'+esc(b.key)+'" oncontextmenu="if(!window.getSelection().toString()){event.preventDefault();openBlockMenu(this)}">'+
      '<button class="blockGrip" aria-label="Block actions" title="Block actions" onclick="openBlockMenu(this)">⠿</button>'+
      '<span class="blockMark">'+mark+'</span><div class="inlineText blockText"><div class="textMeasure" aria-hidden="true">'+esc(b.text)+' </div>'+
      '<textarea rows="1" spellcheck="false" data-field="Content" aria-label="'+esc(blockTypes[b.type])+' block" placeholder="'+hint+'" oninput="editBlock(this)" onkeydown="blockKey(event,this)">'+esc('\n'+b.text)+'</textarea></div>'+attachmentMarkup(b)+'</div>';
  }).join('')+'</div>';
}
function writingRecord(node){
  const pageId=node.closest('.inlinePage').dataset.record;
  return db.records.find(r=>r.id===pageId)||db.entries.find(e=>e.id===pageId);
}
function blockContext(node){
  const record=writingRecord(node);
  const blocks=blocksOf(record),index=blocks.findIndex(b=>b.key===node.closest('.refBlock').dataset.block);
  return {record,blocks,index,b:blocks[index]};
}
function persistBlocks(record){
  record.data.Content=record.blocks.map(b=>b.text).join('\n');
  save();
}
function editBlock(input){
  const {record,b}=blockContext(input);
  b.text=input.value;
  input.previousElementSibling.textContent=b.text+' ';
  persistBlocks(record);
}
function checkBlock(input){
  const {record,b}=blockContext(input);b.done=input.checked;persistBlocks(record);
}
function refreshBlocks(record,b,position=0){
  persistBlocks(record);
  const page=document.getElementById('page-'+record.id);
  page.querySelector('.referenceBlocks').outerHTML=referenceBlocks(record);
  const field=page.querySelector('[data-block="'+b.key+'"] textarea');
  field.focus();field.setSelectionRange(position,position);
}
function blockKey(event,input){
  if(event.isComposing)return;
  const {record,blocks,index,b}=blockContext(input);
  if(event.key==='/' && !input.value){event.preventDefault();openBlockMenu(input);return}
  if(event.key==='Enter'&&!event.shiftKey&&b.type!=='code'){
    event.preventDefault();
    const next=newBlock(input.value.slice(input.selectionEnd),['todo','bullet','number'].includes(b.type)?b.type:'text');
    b.text=input.value.slice(0,input.selectionStart);
    blocks.splice(index+1,0,next);refreshBlocks(record,next);
  }else if(event.key==='Backspace'&&index>0&&input.selectionStart===0&&input.selectionEnd===0){
    event.preventDefault();
    const prev=blocks[index-1],position=prev.text.length;
    if(b.attachment)return;
    prev.text+=b.text;blocks.splice(index,1);refreshBlocks(record,prev,position);
  }
}
function openBlockMenu(node){
  activeBlock=blockContext(node);
  const menu=$('blockMenu'),rect=node.closest('.refBlock').getBoundingClientRect();
  menu.innerHTML='<input id="blockSearch" type="search" placeholder="Search actions…" aria-label="Search block actions" oninput="filterBlockMenu(this.value)"><div class="blockCaption">Turn into</div>'+
    Object.entries(blockTypes).map(([key,label])=>'<button onclick="blockAction(\'type\',\''+key+'\')" aria-pressed="'+(activeBlock.b.type===key)+'"><i>'+esc(blockMarks[key])+'</i>'+label+'</button>').join('')+
    '<div class="blockCaption">Insert</div><button onclick="pickAttachment(&quot;image&quot;)">Image</button><button onclick="pickAttachment(&quot;pdf&quot;)">PDF attachment</button><p id="attachmentError" role="status"></p>'+
    '<div class="blockCaption">Actions</div>'+[['duplicate','Duplicate'],['up','Move up'],['down','Move down'],['delete','Delete']].map(([key,label])=>'<button onclick="blockAction(\''+key+'\')">'+label+'</button>').join('')+
    '<label class="blockColor">Color<select onchange="blockAction(\'color\',this.value)">'+opts(['default','lilac','sage','cream'],activeBlock.b.color||'default')+'</select></label><button onclick="blockMenu.close()">Close</button>';
  menu.showModal();
  menu.style.left=Math.max(8,Math.min(rect.left,window.innerWidth-menu.offsetWidth-8))+'px';
  menu.style.top=Math.max(8,Math.min(rect.top,window.innerHeight-menu.offsetHeight-8))+'px';
  $('blockSearch').focus();
}
function filterBlockMenu(value){
  for(const button of $('blockMenu').querySelectorAll('button'))button.hidden=!button.textContent.toLowerCase().includes(value.toLowerCase());
}
function blockAction(action,value){
  const {record,blocks,index,b}=activeBlock;
  let target=b;
  if(action==='type')b.type=value;
  if(action==='color')b.color=value;
  if(action==='duplicate'){target={...b,key:id()};blocks.splice(index+1,0,target)}
  if(action==='delete'){blocks.splice(index,1);if(!blocks.length)blocks.push(newBlock());target=blocks[Math.min(index,blocks.length-1)]}
  const movement=action==='up'?-1:action==='down'?1:0;
  if(movement&&blocks[index+movement]){blocks.splice(index,1);blocks.splice(index+movement,0,b)}
  $('blockMenu').close();activeBlock=null;
  refreshBlocks(record,target,target.text.length);
}

// Preserve native text editing while supporting the familiar system shortcuts.
document.addEventListener('keydown',event=>{
  const modifier=event.ctrlKey||event.metaKey;
  if(!modifier)return;
  const key=event.key.toLowerCase();
  if(key==='z'||(key==='y'&&event.ctrlKey)){
    event.preventDefault();
    if(key==='z'&&event.shiftKey)document.execCommand('redo');
    else if(key==='z')document.execCommand('undo');
    else document.execCommand('redo');
    return;
  }
  if(key==='c'&&window.getSelection()?.toString()){
    event.preventDefault();
    navigator.clipboard?.writeText(window.getSelection().toString());
  }
});

async function storeAttachment(key,file){
  if(file.size>12*1024*1024)throw Error('Choose a file under 12 MB.');
  await cloudRequest('/api/files/'+encodeURIComponent(key),{method:'PUT',body:file});
}
function attachmentMarkup(block){
  if(!block.attachment)return '';
  const {key,name,kind}=block.attachment;
  return '<daybook-attachment data-key="'+esc(key)+'" data-kind="'+esc(kind)+'" data-name="'+esc(name)+'"></daybook-attachment>';
}
customElements.define('daybook-attachment',class extends HTMLElement {
  async connectedCallback(){
    try{
      const response=await cloudRequest('/api/files/'+encodeURIComponent(this.dataset.key));
      const file=await response.blob();
      if(!this.isConnected)return;
      if(!file)throw Error();
      this.url=URL.createObjectURL(file);
      const link=document.createElement('a');
      link.href=this.url;
      link.download=this.dataset.name;
      link.textContent=this.dataset.name;
      if(this.dataset.kind==='image'){
        const image=document.createElement('img');
        image.src=this.url;
        image.alt=this.dataset.name;
        this.append(image);
      }
      this.append(link);
    }catch{this.textContent='Attachment unavailable: '+this.dataset.name}
  }
  disconnectedCallback(){if(this.url)URL.revokeObjectURL(this.url)}
});
function pickAttachment(kind){
  const context=activeBlock;
  const picker=document.createElement('input');
  picker.type='file';
  picker.accept=kind==='pdf'?'application/pdf,.pdf':'image/*';
  picker.onchange=async()=>{
    const file=picker.files[0];
    if(!file)return;
    const valid=kind==='pdf'?(file.type==='application/pdf'||(!file.type&&/\.pdf$/i.test(file.name))):file.type.startsWith('image/');
    if(!valid){$('attachmentError').textContent='Choose '+(kind==='pdf'?'a PDF.':'an image.');return}
    try{
      const key=id();
      await storeAttachment(key,file);
      const {record,blocks,b}=context;
      const target=b.text||b.attachment?newBlock():b;
      if(target!==b)blocks.splice(blocks.indexOf(b)+1,0,target);
      target.attachment={key,name:file.name,kind};
      $('blockMenu').close();
      activeBlock=null;
      refreshBlocks(record,target);
    }catch(error){if($('attachmentError'))$('attachmentError').textContent=error.message}
  };
  picker.click();
}
