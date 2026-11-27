import React, {useReducer, useState} from 'react';

export function Icon({index}) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[index] || paths[1]}/></svg>;
}

export function Entry({entry: e}) {
  return <div className={'entry '+(e.done?'done':'')}>
    <span className="time">{formatTime(e.time)}</span>
    {e.type==='Task'
      ? <input aria-label="Complete task" type="checkbox" checked={e.done} onChange={()=>toggleEntry(e.id)}/>
      : <span className="noteicon"><Icon index={1}/></span>}
    <div><p>{e.type==='Page'?<button className="pageLink" onClick={()=>editEntry(e.id)}>{e.text}</button>:e.text}</p>
      <span className="meta">{e.type==='Task'&&<><span className={e.priority==='High'?'red':'gold'}>⚑ {e.priority}</span>　</>}
        {e.area?e.area+' › '+e.group:'Journal only'}{e.deadline&&'　· '+fmt(e.deadline)}</span>
    </div><button className="plain edit" aria-label="Edit entry" onClick={()=>editEntry(e.id)}>···</button>
  </div>;
}

function Options({values}) {
  return values.map(value=><option key={value}>{value}</option>);
}

function QuickCapture() {
  const [,update]=useReducer(n=>n+1,0);
  const fields={...blank,...db.draft};
  function change(key,value){draft(key,value);update()}
  return <div className="composer">
    <div className="capturetitle"><span>✎</span> Quick capture</div>
    <textarea id="capture" aria-label="What’s on your mind?" placeholder="What’s on your mind?" value={fields.text} onChange={e=>change('text',e.target.value)}/>
    <div className="toolbar"><div className="seg">
      {['Note','Task'].map((type,i)=><button key={type} className={type===fields.type?'on':''} onClick={()=>change('type',type)}>{i?'☑':'▤'}　{type}</button>)}
      <button onClick={createWritingPage}>▤　Page</button>
    </div><button className="mint" onClick={addEntry}>＋　Add entry</button></div>
    <div className="line dest">↗　Also show in <select aria-label="Destination" value={fields.area} onChange={e=>change('area',e.target.value)}>
      <option value="">Journal only</option><Options values={Object.keys(db.areas)}/>
    </select>{fields.area&&<select aria-label="Group" value={fields.group} onChange={e=>change('group',e.target.value)}><Options values={listGroups(fields.area)}/></select>}
    {fields.type==='Task'&&<><select aria-label="Priority" value={fields.priority} onChange={e=>change('priority',e.target.value)}><Options values={['High','Medium','Low']}/></select>
      <input aria-label="Deadline" type="date" value={fields.deadline} onChange={e=>change('deadline',e.target.value)}/></>}</div>
  </div>;
}

function Agenda() {
  const day=date(), habits=db.habits.filter(h=>scheduled(h,day));
  const deadlines=db.entries.filter(e=>e.type==='Task'&&e.deadline&&!e.done).sort((a,b)=>a.deadline.localeCompare(b.deadline));
  const due=e=><button key={e.id} className="agendaRow" onClick={()=>editEntry(e.id)}><i className={'dueDot '+(e.deadline<day?'late':'')}/><span>
    <strong>{e.text}</strong><small>{e.deadline===day?'Due today':(e.deadline<day?'Overdue · ':'')+fmt(e.deadline)}</small></span></button>;
  return <section className="right"><section><div className="box"><h3>Deadlines</h3>{deadlines.slice(0,3).map(due)}
    {deadlines.length>3&&<details className="more"><summary>{deadlines.length-3} more</summary>{deadlines.slice(3).map(due)}</details>}
    {!deadlines.length&&<p className="quiet">No upcoming deadlines</p>}</div>
    <div className="box"><div className="habitHead"><h3>Today’s habits</h3><small>{habits.filter(h=>h.checks.includes(day)).length} / {habits.length}</small></div>
    {habits.map(h=><label key={h.id} className="habit"><input type="checkbox" aria-label={h.name+' '+day} checked={h.checks.includes(day)} onChange={()=>habitCheck(h.id,day)}/>{h.name}</label>)}</div></section></section>;
}

export function Today() {
  const [filter,setFilter]=useState('All');
  const now=new Date(),entries=db.entries.filter(e=>e.date===today&&(filter==='All'||filter===e.type));
  return <div className="home"><div className="homeHeading"><div><div className="homeKicker"><i/> Daily journal <span>/</span> {now.getFullYear()}</div>
    <h1>{now.toLocaleDateString('en-US',{weekday:'long'})}, <em>{now.toLocaleDateString('en-US',{month:'long',day:'numeric'})}</em></h1></div>
    <div className="homePrint" aria-hidden="true">{Array.from({length:8},(_,i)=><i key={i}/>)}</div></div>
    <div className="dashboard"><section className="center"><QuickCapture/><div className="heading streamhead"><h2>Today’s entries</h2><div className="streamtabs">
      {['All','Note','Task','Page'].map(type=><button key={type} aria-pressed={filter===type} onClick={()=>setFilter(type)}>{type==='All'?type:type+'s'}</button>)}
    </div></div><div className="stream">{entries.map(e=><Entry key={e.id} entry={e}/>)}{!entries.length&&<p className="empty">No {filter==='All'?'entries':filter.toLowerCase()+'s'} today.</p>}</div></section><Agenda/></div></div>;
}

export function Journal() {
  const [selection,setSelection]=useState('All entries');
  const entries=db.entries.filter(e=>selection!=='Open tasks'||(e.type==='Task'&&!e.done));
  const dates=[...new Set(entries.map(e=>e.date))].sort().reverse();
  return <><div className="journalFilter"><select aria-label="Filter journal entries" value={selection} onChange={e=>setSelection(e.target.value)}><Options values={['All entries','Open tasks']}/></select> <button onClick={createWritingPage}>＋ Add page</button></div>
    {dates.map(day=><section className="journalDay" key={day}><h2>{fmt(day)} <em>{day.slice(0,4)}</em></h2>{entries.filter(e=>e.date===day).map(e=><Entry key={e.id} entry={e}/>)}</section>)}
    {!dates.length&&<p className="quiet">No entries in this view.</p>}</>;
}
