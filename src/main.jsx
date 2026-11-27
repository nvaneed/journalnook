import React, {useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {Today,Journal,Icon} from './Journal';

import {Section} from './Sections';
import {Habits} from './Habits';

function LoadingScreen(){
  const ref=useRef(null);
  useEffect(()=>{
    if(location.protocol==='file:')return;
    ref.current.showModal();
    const timer=setTimeout(()=>{ref.current.close();document.getElementById('capture')?.focus({preventScroll:true})},3000);
    return ()=>clearTimeout(timer);
  },[]);
  return <dialog ref={ref} id="loadingScreen" aria-label="Opening Daybook" tabIndex={-1} onKeyDown={event=>event.stopPropagation()}>
    <div className="loadingCover" aria-hidden="true"><div className="loadingBook"><i/><i/><b/></div><div className="loadingName">day<span>book</span></div><div className="loadingProgress"/></div>
  </dialog>;
}
function Header(){
  return <header className="mast"><a href="#" className="wordmark" onClick={e=>{e.preventDefault();quickWrite()}}>day<span>book</span></a>
    <div className="headtools"><button className="searchkey" title="Search workspace" aria-label="Search workspace" onClick={searchBox}>⌕</button><button hidden={view==='Today'} onClick={quickWrite}>＋　Write</button></div>
    <div className="identity"><div>Personal workspace<small><span id="syncStatus" role="status">Connecting…</span></small></div><button onClick={signOut}>Sign out</button></div></header>;
}
function Dialogs(){
  return <><dialog id="modal"><form id="form"/></dialog><dialog id="pageEditor" aria-label="Page editor" onClose={render}>
    <header className="pageEditorBar"><span>Daybook / Page</span><button onClick={()=>document.getElementById('pageEditor').close()}>Done</button></header>
    <div id="pageCanvas"/></dialog><dialog id="blockMenu" aria-label="Block actions"/></>;
}
function Workspace({sectionPage}){
  if(!db)return null;
  if(view==='Today')return <Today/>;
  return <div className="folio" data-section={view}><div className="folioHead"><div><div className="homeKicker"><i/> Personal workspace</div><h1>{view}</h1></div>
    <svg className="folioMark" viewBox="0 0 90 84" aria-hidden="true" dangerouslySetInnerHTML={{__html:workspaceMarks[view]}}/></div>
    {view==='Journal'?<Journal/>:view==='Habits'?<Habits/>:<Section page={sectionPage}/>}</div>;
}
function App({sectionPage}){
  return <><LoadingScreen/><section id="cloudNotice" hidden role="status"/><Header/><div className="shell"><aside><nav aria-label="Workspace">
    {Object.entries(pages).map(([name,index])=><button key={name} className={view===name?'active':''} title={name} aria-label={name} onClick={()=>go(name)}><Icon index={index}/><span>{name}</span></button>)}
  </nav></aside><main><div id="page"><Workspace sectionPage={sectionPage}/></div></main></div><Dialogs/></>;
}

const root=createRoot(document.getElementById('root'));
// The block editor and existing dialogs expect navigation to commit before restoring focus.
window.renderDaybook=()=>{
  const sectionPage=!db||view==='Today'||view==='Journal'||view==='Habits'?null:currentSectionPage();
  flushSync(()=>root.render(<App sectionPage={sectionPage}/>));
};
render();
startJournal();
