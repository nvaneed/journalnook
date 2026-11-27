import React from 'react';
function HabitCard({habit:h,days}){
  const planned=days.filter(day=>scheduled(h,day));
  return <article className="habitCard"><div className="habitCardHead"><h3>{h.name}</h3><button className="habitEdit" aria-label={'Edit '+h.name} onClick={()=>habitForm(h.id)}>Edit</button></div>
    <p className="habitTally">{h.status!=='Active'&&h.status+' · '}{planned.length?planned.filter(day=>h.checks.includes(day)).length+' of '+planned.length+' scheduled days':'No scheduled days'}</p>
    <div className="habitWeek">{days.map(day=>{
      const marked=h.checks.includes(day),available=marked||scheduled(h,day),current=day===days[6];
      return <label key={day} className={'habitDay'+(current?' current':'')+(available?'':' off')} title={fmt(day)+(available?'':' · Unscheduled')}>
        <small>{new Date(day+'T12:00').toLocaleDateString('en-US',{weekday:'short'})}</small>
        {available&&<input type="checkbox" aria-label={h.name+' '+day} checked={marked} disabled={!current} onChange={()=>habitCheck(h.id,day)}/>}
        <span className="dayDisc">{day.slice(-2)}{marked&&<b aria-hidden="true">✓</b>}</span></label>;
    })}</div></article>;
}
function CompletionChart({days}){
  const values=days.map(day=>{
    const planned=db.habits.filter(h=>scheduled(h,day));
    return planned.length?Math.round(100*planned.filter(h=>h.checks.includes(day)).length/planned.length):null;
  });
  const x=i=>100*i/(days.length-1)+'%';
  return <div className="trendPlot"><svg aria-hidden="true" focusable="false">{values.map((value,i)=>i>0&&value!==null&&values[i-1]!==null&&
    <line key={days[i]} x1={x(i-1)} y1={100-values[i-1]+'%'} x2={x(i)} y2={100-value+'%'}/>)}</svg>
    {days.map((day,i)=><div className="trendDay" key={day} style={{left:x(i)}} role="img" aria-label={fmt(day)+', '+(values[i]===null?'no scheduled habits':values[i]+'% complete')}>
      {values[i]!==null&&<span className="trendPoint" style={{bottom:values[i]+'%'}}><b>{values[i]}%</b></span>}<small>{fmt(day)}{values[i]===null&&' · —'}</small></div>)}</div>;
}
export function Habits(){
  const days=Array.from({length:7},(_,i)=>date(i-6));
  return <div className="habitBoard"><div className="heading habitBoardHead"><div><h2>Weekly check-ins</h2><p>{fmt(days[0])} — {fmt(days[6])}</p></div>
    <button onClick={()=>habitForm()}>＋ Add habit</button></div><div className="habitCards">{db.habits.map(h=><HabitCard key={h.id} habit={h} days={days}/>)}</div>
    <section className="habitTrend"><h2>Scheduled-day completion</h2><CompletionChart days={days}/></section></div>;
}
