const $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),key='daybook-v1',date=(offset=0)=>{let d=new Date();d.setDate(d.getDate()+offset);return d.toLocaleDateString('sv-SE')},today=date(),pages={Today:0,Journal:1,Habits:2,Academics:3,'Embedded Skill':6,Communication:4,Projects:5,Resources:1},paths=['M12 3v2m0 14v2M3 12h2m14 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0','M4 4q5-2 8 1 4-3 8-1v15q-5-2-8 1-3-3-8-1z M12 5v15','M3 16l4 3 5-8m0 6 3 2 6-10','M2 9l10-5 10 5-10 5z M6 12v5q6 4 12 0v-5','M4 3.5h11a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-4.5 3v-3H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2z M20 8.5a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-.5v3l-4.5-3h-4a2 2 0 0 1-2-2','M2.5 7.5 12 3l9.5 4.5L12 12z M2.5 12 12 16.5l9.5-4.5 M2.5 16.5 12 21l9.5-4.5','M7 5.5h10q1.5 0 1.5 1.5v10q0 1.5-1.5 1.5H7q-1.5 0-1.5-1.5V7q0-1.5 1.5-1.5z M9 9h6v6H9z M8 2v3.5M12 2v3.5M16 2v3.5M8 18.5V22M12 18.5V22M16 18.5V22M2 8h3.5M2 12h3.5M2 16h3.5M18.5 8H22M18.5 12H22M18.5 16H22'],icon=i=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paths[i]||paths[1])+'"/></svg>',areas={Academics:['General'],Communication:['General','Speaking practice','Writing'],Projects:['General','Automatic Chess Board']},id=()=>crypto.randomUUID(),fmt=d=>new Date(d+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}),times=['10:42','10:15','09:38','09:10','08:45'],sample=['Solve five sampling problems','The sensor readings are more consistent with the board on a flat surface. Try the same setup with all the pieces in place.','Record a two-minute introduction','Review the timetable for next week','A quiet start today. Taking a few minutes to write before opening my notes.'],entries=sample.map((text,i)=>({id:id(),text,date:today,time:times[i],type:[0,2,3].includes(i)?'Task':'Note',area:['Academics','Projects','Communication','Academics',''][i],group:['Digital Signal Processing','Automatic Chess Board','Speaking practice','General',''][i],priority:['High','','Medium','Low',''][i],deadline:i===0?today:i===2?date(1):'',done:i===3}));entries.push({...entries[0],id:id(),text:'Order Hall effect sensors',date:date(-2),deadline:date(-1),area:'Projects',group:'Automatic Chess Board'});
const starterJournal={entries,habits:['Gym','Study','Speaking practice'].map((name,i)=>({id:id(),name,status:'Active',schedule:[{from:date(-6),days:[0,1,2,3,4,5,6],active:true}],checks:i===1?[today]:[]})),records:[],areas,draft:{}};let db,view='Today',group='General',filter='All entries';const opts=(list,current)=>list.map(v=>'<option '+(v===current?'selected':'')+'>'+esc(v)+'</option>').join(''),blank={text:'',type:'Note',area:'',group:'General',priority:'Medium',deadline:''};
function go(v){view=v;group='General';filter='All entries';render();window.scrollTo(0,0);if(v==='Today')$('capture').focus({preventScroll:true})}
function scheduled(h,d){let rule=h.schedule.filter(x=>x.from<=d).at(-1);return rule?.active&&rule.days.includes(new Date(d+'T12:00').getDay())}
function formatTime(value){
  return String(value??'').replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b(?!:\d|\s*[ap]m\b)/gi,
    (_,hour,minute)=>`${Number(hour)%12||12}:${minute} ${Number(hour)<12?'AM':'PM'}`);
}
function toggleEntry(i){let e=db.entries.find(e=>e.id===i);e.done=!e.done;save();render()}
function draft(k,v){db.draft??={};db.draft[k]=v;if(k==='area')db.draft.group='General';save()}
function addEntry(){let d={...blank,...db.draft};if(!d.text.trim())return $('capture').focus({preventScroll:true});db.entries.unshift({...d,id:id(),date:today,time:new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}),done:false,deadline:d.type==='Task'?d.deadline:''});db.draft={};save();render();$('capture').focus({preventScroll:true})}
function habitCheck(i,d){if(d!==date()){render();return}let h=db.habits.find(x=>x.id===i);h.checks=h.checks.includes(d)?h.checks.filter(x=>x!==d):[...h.checks,d];save();render()}
function render(){window.renderDaybook()}
function field(name,value='',values=null,type='text'){return '<label class="field">'+esc(name)+(values?'<select name="'+name+'">'+opts(values,value)+'</select>':type==='textarea'?'<textarea required name="'+name+'">'+esc(value)+'</textarea>':'<input '+(type==='text'?'required':'')+' type="'+type+'" name="'+name+'" value="'+esc(value)+'">')+'</label>'}
function form(title,html,submit){$('form').innerHTML='<h2>'+esc(title)+'</h2>'+html+'<div class="toolbar"><button type="button" onclick="modal.close()">Cancel</button><button class="mint">Save</button></div>';$('form').onsubmit=ev=>{ev.preventDefault();if(submit(Object.fromEntries(new FormData($('form'))))===false)return;save();$('modal').close();render()};if(!$('modal').open)$('modal').showModal()}
function openWritingPage(entry){
  if($('modal').open)$('modal').close();
  $('pageCanvas').innerHTML='<article class="inlinePage" id="page-'+entry.id+'" data-record="'+entry.id+'">'+referenceEditor(entry)+referenceBlocks(entry)+'</article>';
  $('pageEditor').showModal();
  focusReference(entry.id,'Title');
}
function createWritingPage(){
  const capture=view==='Today'?db.draft:{};
  const title=capture.text?.split('\n')[0]||'';
  const content=capture.text?.split('\n').slice(1).join('\n')||'';
  const entry={id:id(),type:'Page',date:date(),time:new Date().toTimeString().slice(0,5),
    text:title||'Untitled page',area:capture.area??(db.areas[view]?view:''),group:capture.group??group,
    data:{Title:title,Content:content}};
  db.entries.unshift(entry);
  if(view==='Today')db.draft={};
  save();
  openWritingPage(entry);
}
function expandNote(entryId){
  const entry=db.entries.find(item=>item.id===entryId);
  const formData=new FormData($('form'));
  const [area,destination]=formData.get('Also show in').split(' → ');
  const [title,...body]=formData.get('Text').split('\n');
  Object.assign(entry,{type:'Page',text:title||'Untitled page',data:{Title:title,Content:body.join('\n')},
    area:destination?area:'',group:destination||'General',deadline:'',done:false});
  save();
  openWritingPage(entry);
}
function editEntry(i,type){if(!i&&type==='Page')return createWritingPage();let e=db.entries.find(e=>e.id===i)||{...blank,id:id(),date:today,time:new Date().toTimeString().slice(0,5),area:view,group,type,done:false};if(e.type==='Page')return openWritingPage(e);let destinations=['Journal only',...Object.keys(db.areas).flatMap(a=>listGroups(a).map(g=>a+' → '+g))];form(i?'Edit entry':'Add '+type.toLowerCase(),field('Text',e.text,null,'textarea')+field('Type',e.type,['Note','Task'])+field('Also show in',e.area?e.area+' → '+e.group:'Journal only',destinations)+field('Priority',e.priority,['High','Medium','Low'])+field('Deadline',e.deadline,null,'date')+(i&&e.type==='Note'?'<button type="button" onclick="expandNote(\''+e.id+'\')">Turn into page</button>':''),v=>{let [a,g]=v['Also show in'].split(' → ');Object.assign(e,{text:v.Text,type:v.Type,area:g?a:'',group:g||'General',priority:v.Priority,deadline:v.Type==='Task'?v.Deadline:'',done:v.Type==='Task'&&e.done});if(!i)db.entries.unshift(e)})}
function habitForm(i){let h=db.habits.find(h=>h.id===i)||{name:'',status:'Active',schedule:[],checks:[],id:id()};form('Habit',field('Name',h.name)+field('Status',h.status,['Active','Paused','Archived'])+'<p>Scheduled days</p>'+['Su','Mo','Tu','We','Th','Fr','Sa'].map((v,j)=>'<label><input name="d'+j+'" type="checkbox" '+((h.schedule.at(-1)?.days||[0,1,2,3,4,5,6]).includes(j)?'checked':'')+'>'+v+' </label>').join(''),v=>{const today=date();h.name=v.Name;h.status=v.Status;h.schedule=h.schedule.filter(r=>r.from!==today);h.schedule.push({from:today,active:h.status==='Active',days:[0,1,2,3,4,5,6].filter(j=>v['d'+j])});if(!i)db.habits.push(h)})}
const schemas={'Embedded Skill':{},Resources:{},Academics:{Timetable:['Subject','Day','Time'], 'Pending papers':['Paper','Difficulty','Exam date','Preparation status','Next action']},Communication:{Courses:['Course','Progress'],'Speaking principles':['Principle'],'Practice log':['Date','Original wording','Correction','What to try next','Linked habit']},Projects:{Milestones:['Milestone','Progress'],Components:['Component','Needed','On hand','Cost','Order status','Waiting task']}};
function upgradeSectionPages(state){
  for(const record of state.records){
    if(record.kind!=='Area page'&&record.kind!=='Project page')continue;
    if(record.kind==='Area page')record.group='General';
    record.kind='Section page';
    record.data.Title=record.group;
  }
}
function organizeAcademics(state){
  if(state.academicSectionsMigrated)return;
  state.areas.Academics=[...new Set(['General','Pending papers',...(state.areas.Academics||[])])];
  for(const item of [...state.entries,...state.records,state.draft]){
    if(item?.area!=='Academics'||item.kind==='Section page')continue;
    const destination=item.kind==='Pending papers'||item.group==='Pending papers'?'Pending papers':state.areas.Academics.includes(item.group)?item.group:'General';
    if(item.group && item.group!=='General' && item.group!==destination)
      item.originalSubject??=item.group;
    item.group=destination;
  }
  state.academicSectionsMigrated=true;
}
function addSectionEntry(type){
  if(type==='Page')return createWritingPage();
  const area=view,section=group;
  const task=type==='Task';
  const details=task?field('Priority','Medium',['High','Medium','Low'])+field('Deadline','',null,'date'):'';
  form(task?'New task':'New note',field(task?'Task':'Note','',null,'textarea')+details,values=>{
    const text=values[type];
    if(!text.trim())return false;
    db.entries.unshift({id:id(),type,text,area,group:section,date:date(),time:new Date().toTimeString().slice(0,5),
      done:false,priority:task?values.Priority:'',deadline:task?values.Deadline:''});
  });
  $('form').querySelector('textarea').focus();
}
function currentSectionPage(){
  const records=db.records.filter(r=>r.area===view&&r.group===group);
  let page=records.find(r=>r.kind==='Section page');
  if(!page){
    page={id:id(),area:view,group,kind:'Section page',data:{Title:group,Content:''}};
    db.records.push(page);
    save();
  }
  return page;
}
function newGroup(){
  form('Add '+sectionNouns[view],field('Name'),values=>{
    const name=values.Name.trim();
    if(!name)return false;
    if(!listGroups(view).includes(name))db.areas[view].push(name);
    group=name;
  });
}
function recordForm(k,i){let r=db.records.find(r=>r.id===i)||{id:id(),data:{},area:view,group,kind:k};form(k,schemas[view][k].map(c=>field(c,c==='Time'?formatTime(r.data[c]):r.data[c]??(c==='Date'?today:''),c==='Linked habit'?['None',...db.habits.filter(h=>h.status==='Active').map(h=>h.name)]:c==='Waiting task'?['None',...db.entries.filter(e=>e.area===view&&e.group===group&&e.type==='Task').map(e=>e.text)]:null,/date/i.test(c)?'date':['Cost','Needed','On hand'].includes(c)?'number':'text')).join(''),v=>{r.data=v;if(!i)db.records.push(r);let h=db.habits.find(h=>h.name===v['Linked habit']);if(h&&v.Date===date()&&!h.checks.includes(v.Date))h.checks.push(v.Date)})}
function searchBox(){let f=$('form');f.onsubmit=e=>e.preventDefault();f.innerHTML='<div class="heading"><h2>Search workspace</h2><button type="button" onclick="modal.close()">Close</button></div><label class="field"><input id="query" placeholder="Search entries, habits, and records"></label><div id="results"></div>';$('modal').showModal();let matches=()=>{let q=$('query').value.toLowerCase();$('results').innerHTML=db.entries.filter(e=>[e.text,e.data?.Content,e.area,e.group,e.date].join(' ').toLowerCase().includes(q)).map(e=>'<div class="due"><button type="button" onclick="editEntry(\''+e.id+'\')">'+esc(e.text)+'</button></div>').join('')+db.habits.filter(h=>h.name.toLowerCase().includes(q)).map(h=>'<button type="button" onclick="habitForm(\''+h.id+'\')">'+esc(h.name)+'</button>').join('')+db.records.filter(r=>Object.values(r.data).join(' ').toLowerCase().includes(q)).map(r=>'<button type="button" onclick="openRecord(\''+r.id+'\')">'+esc(Object.values(r.data)[0]||'Untitled page')+'</button>').join('') +Object.entries(db.areas).flatMap(([a,gs])=>gs.flatMap((g,j)=>g.toLowerCase().includes(q)&&q?['<button type="button" onclick="modal.close();switchGroup(\''+a+'\',db.areas[\''+a+'\']['+j+'])">'+esc(a+' › '+g)+'</button>']:[])).join('')||'No matches'};$('query').oninput=matches;matches();$('query').focus()}
function openRecord(i){let r=db.records.find(x=>x.id===i);view=r.area;group=r.group||'General';render();if(r.kind==='Reference')return openWritingPage(r);if(r.kind==='Section page'){$('modal').close();focusReference(i,'Content')}else recordForm(r.kind,i)}
document.addEventListener('keydown',e=>{if(db&&(e.ctrlKey||e.metaKey)&&e.key==='k'&&!$('pageEditor').open){e.preventDefault();if(!$('modal').open)searchBox()}});

function setProjectPriority(value){db.projectPriorities={...db.projectPriorities,[group]:value};save()}
