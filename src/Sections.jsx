import React from 'react';
import {Entry,Icon} from './Journal';

const titles={Projects:'Project list',Academics:'Sections',Communication:'Practice areas','Embedded Skill':'Study tracks',Resources:'Pages'};
function Directory(){
  const groups=listGroups(view),noun=sectionNouns[view];
  return <section className="directory" aria-label={view+' directory'}><div className="directoryTop"><span>{titles[view]}</span>
    <button title={'Add '+noun} aria-label={'Add '+noun} onClick={newGroup}>＋</button></div>
    <div className="directoryList">{groups.map((name,index)=><div className="directoryItem" key={name} draggable onDragStart={e=>dragGroup(e,index)}
      onDragEnd={e=>e.currentTarget.classList.remove('dragging')} onDragOver={e=>e.preventDefault()} onDrop={e=>dropGroup(e,index)}>
      <button className="groupSelect" aria-current={name===group?'page':false} onClick={()=>switchGroup(view,name)}><Icon index={view==='Projects'?5:1}/><span>{name}</span></button>
      {name!=='General'&&<span className="groupActions"><button title={'Edit '+name} aria-label={'Edit '+name} onClick={()=>editGroup(name)}>✎</button>
        <button aria-label={'Delete '+name} onClick={()=>removeGroup(name)}>×</button></span>}</div>)}</div>
    <select className="directoryPicker" aria-label={'Select '+noun} value={group} onChange={e=>switchGroup(view,e.target.value)}>{groups.map(name=><option key={name}>{name}</option>)}</select></section>;
}
export function Section({page}){
  const entries=db.entries.filter(e=>e.area===view&&e.group===group);
  const records=db.records.filter(r=>r.area===view&&r.group===group&&r!==page);
  return <div className="areaLayout"><Directory/><section className="areaDetail"><h2 className="detailTitle">{group}</h2>
    <article key={page.id} className="inlinePage workspaceCanvas" id={'page-'+page.id} data-record={page.id}
      onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.querySelector('.refBlock:last-child textarea')?.focus()}}>
      <div className="sectionJournalActions" role="group" aria-label="Add to this journal">{['Task','Note','Page'].map(type=><button key={type} onClick={()=>addSectionEntry(type)}>＋ {type}</button>)}</div>
      <div dangerouslySetInnerHTML={{__html:referenceBlocks(page)}}/>
      {Object.entries({Task:'To-do',Note:'Notes',Page:'Pages'}).map(([type,title])=>{
        const items=entries.filter(e=>e.type===type);
        return items.length>0&&<section className="pageCaptures" key={type}><h3>{title}</h3>{items.map(e=><Entry key={e.id} entry={e}/>)}</section>;
      })}
    </article>{records.length>0&&<details className="projectSaved"><summary>Existing items</summary>{records.map(r=><button key={r.id} className="plain" onClick={()=>openRecord(r.id)}>{Object.values(r.data)[0]||r.kind}</button>)}</details>}</section></div>;
}
