// Titles and visible page text transcribed from the five supplied Notion screenshots.
const embedded='Embedded Skill', notebookGroups={
  [embedded]:['General','C Programming','AVR SKILL','STM32','AI To Choose','Reparing','Course To Choose'],
  Communication:['Udemy','Tracker','Daily Journal × Correction'],
  Projects:['Automatic Chess Board','EEG Signal Extraction','Gaming Keypad making','Robotic Arm','Sharpy making','Pocket-Sized OLED Signal …','Water body checking bot','Fall Detection system','New page','Esp32 Drone'],
  Resources:['General','To-Do General','Research findings','ROBU buy','INTERNSHIP TRACK']
};
const outlines=[
  [embedded,'C Programming','Study priorities',`It's not that much important, so just learn very important topic

1. Bitwise Manipulation
2. Pointers & Pointer Arithmetic
3. The volatile Keyword
4. Memory Layout of a C Program
5. Function Pointers & Callbacks
6. Type Qualifiers & Storage Classes (static, extern, const, register)
7. Structures, Padding, & Bit-Fields
8. Interrupt Service Routines (ISR) Rules in C
9. Dynamic Memory Allocation
10. Macro Tricks & Preprocessor Directives`],
  [embedded,'C Programming','Book Content Learn',''],
  [embedded,'AVR SKILL','ATmega328P 30-Day Theory Training v1.0',`Book: The AVR Microcontroller and Embedded Systems: Using Assembly and C by Muhammad Ali Mazidi, Sarmad Naimi, and Sepehr Naimi

Done — I created a 35-page, theory-first beginner course:
Download ATmega328P 30-Day Theory Training v1.0

It includes:
• An original ATmega328P architecture diagram
• CPU, registers, ALU, SREG, stack and memory maps
• Flash, SRAM and EEPROM explanations
• Pins, GPIO, clocks, reset, watchdog and interrupts
• Timers, PWM, ADC, USART, SPI and TWI/I2C
• Electrical limits and reliable minimum hardware
• A complete 30-day schedule with no programming
• Weekly questions, answer keys and a final assessment
• Clickable datasheet, forum and book links
• A paper-based temperature-logger capstone project`],
  [embedded,'AVR SKILL','Architecture summary',`The ATmega328P is an 8-bit enhanced-RISC AVR using a modified Harvard architecture:

Program Flash → instruction decoder → 32 registers/ALU
                                    → data memory and I/O registers
                                    → timers, ADC, serial buses and pins`],
  [embedded,'STM32','Course sequence',`Microcontroller Embedded C Programming: absolute beginners(Embedded C)
Embedded Systems Programming on ARM Cortex-M3/M4 Processor(ARM Cortex M4 Processor specific)
Mastering Microcontroller with Embedded Driver Development(MCU1)
Mastering Microcontroller: TIMERS, PWM, CAN, RTC,LOW POWER(MCU2)
Mastering Microcontroller: STM32-LTDC, LCD-TFT, LVGL(MCU3)
Embedded System Design using UML State Machines(State machine)
Mastering RTOS: Hands-on FreeRTOS and STM32Fx with Debugging(RTOS)
ARM Cortex M Microcontroller DMA Programming Demystified(DMA)
STM32Fx Microcontroller Custom Bootloader Development(Bootloader)
Embedded Linux Step by Step using Beaglebone Black(Linux)
Linux device driver programming using Beaglebone Black(LDD1)`],
  [embedded,'STM32','OTHER_COURSES',`Udemy - ROS 2 for Beginners (ROS Jazzy - 2026)
ROS 2 for Beginners Level 2 - TF | URDF | RViz | Gazebo
Udemy - ROS 2 for Beginners Level 3 - Advanced Concepts
Udemy - IoT Application Development with the ESP32 Using the ESP-IDF`],
  ['Projects','Robotic Arm','Gear Box Design',`Your gear set details

Sun = 12 teeth
Planet = 18 teeth
Ring = 48 teeth
Backlash 0.25 unde for everygear,”sun also ”

CAD settings visible in the screenshot
All three gears: Metric, 20° pressure angle, module 1.00, root fillet radius 0.50 mm.
Planet: backlash 0.25 mm, thickness 5.00 mm, hole 4.0 mm, pitch diameter 18.0 mm.
Sun: backlash 0.00 mm, thickness 5.00 mm, hole 5.10 mm, pitch diameter 12.0 mm.
Ring: backlash −0.25 mm.
Number of Planets: 4`]
];
function importNotebook(state){
  if(state.notionImported)return;
  for(const [area,names] of Object.entries(notebookGroups)){
    state.areas[area]=[...new Set([...(state.areas[area]||[]),...names])];
  }
  for(const [area,group,title,body] of outlines){
    state.records.push({id:id(),area,group,kind:'Reference',data:{Title:title,Content:body}});
  }
  state.notionImported=true;
}
function listGroups(area){
  const groups=db.areas[area]||[];
  const stored=db.areaOrder?.[area]||[];
  return [...stored.filter(name=>groups.includes(name)),...groups.filter(name=>!stored.includes(name))];
}
function moveGroup(area,from,to){
  const groups=listGroups(area),[item]=groups.splice(from,1);groups.splice(to,0,item);
  db.areaOrder={...db.areaOrder,[area]:groups};save();render();
}
function dragGroup(event,index){
  event.dataTransfer.setData('text/plain',String(index));
  event.dataTransfer.effectAllowed='move';
  event.currentTarget.classList.add('dragging');
}
function dropGroup(event,index){
  event.preventDefault();
  const from=Number(event.dataTransfer.getData('text/plain'));
  if(Number.isInteger(from)&&from!==index)moveGroup(view,from,index);
}
function editGroup(oldName){
  form('Rename '+({Projects:'project',Communication:'practice area',Academics:'section','Embedded Skill':'study track',Resources:'page'}[view]||'section'),field('Name',oldName),values=>{
    const name=values.Name.trim();if(!name)return false;
    if(name!==oldName){
      if(listGroups(view).includes(name))return false;
      db.areas[view]=db.areas[view].map(item=>item===oldName?name:item);
      if(db.areaOrder?.[view])db.areaOrder[view]=db.areaOrder[view].map(item=>item===oldName?name:item);
      for(const item of [...db.entries,...db.records,db.draft])if(item.area===view&&item.group===oldName)item.group=name;
      const page=db.records.find(r=>r.area===view&&r.group===name&&r.kind==='Section page');
      if(page)page.data.Title=name;
      if(group===oldName)group=name;
    }
  });
}
function removeGroup(name){
  if(name==='General')return;
  if(!confirm('Delete “'+name+'”? Its notes, tasks, and pages will move to General.'))return;
  db.areas[view]=db.areas[view].filter(item=>item!==name);
  for(const item of [...db.entries,...db.records,db.draft])if(item.area===view&&item.group===name){
    if(item.kind==='Section page')item.kind='Reference';
    item.group='General';
  }
  db.areaOrder={...db.areaOrder,[view]:listGroups(view).filter(item=>item!==name)};
  if(group===name)group='General';
  save();render();
}
function switchGroup(area,name){view=area;group=name;render();window.scrollTo(0,0)}
const sectionNouns={Academics:'section',Projects:'project',Communication:'practice area','Embedded Skill':'track',Resources:'page'};
function references(){
  const rows=db.records.filter(r=>r.area===view&&r.group===group&&r.kind==='Reference');
  return '<div class="heading"><h2>Reference pages</h2><button class="plain" onclick="addReference()">＋ Add page</button></div>'+
    rows.map(r=>'<article class="inlinePage" id="page-'+esc(r.id)+'" data-record="'+esc(r.id)+'">'+
      referenceEditor(r,'Title')+referenceBlocks(r)+'</article>').join('');
}
function referenceEditor(record){
  const title=record.data.Title||'';
  return '<div class="inlineTitle inlineText"><div class="textMeasure" aria-hidden="true">'+esc(title)+' </div>'+
    '<textarea rows="1" data-field="Title" aria-label="Page title" placeholder="Untitled page" oninput="writeReference(this)" onkeydown="if(event.key===&quot;Enter&quot;&&!event.isComposing){event.preventDefault();this.closest(&quot;.inlinePage&quot;).querySelector(&quot;.blockText textarea&quot;).focus()}">'+esc('\n'+title)+'</textarea></div>';
}
function writeReference(input){
  const record=writingRecord(input);
  record.data[input.dataset.field]=input.value;
  if(record.type==='Page')record.text=input.value||'Untitled page';
  input.previousElementSibling.textContent=input.value+' ';
  save();
}
function focusReference(id,field){
  const page=document.getElementById('page-'+id);
  page.querySelector('[data-field="'+field+'"]').focus();
}
function addReference(){
  const record={id:id(),area:view,group,kind:'Reference',data:{Title:'',Content:''}};
  db.records.push(record);
  save();
  render();
  focusReference(record.id,'Title');
}
