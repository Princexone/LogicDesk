import {pair,camera} from './view.js'
import {groups,pins,sink,memory,tick,count,run,parseCircuit} from './engine.js'
import {decorate,shape} from './art.js'
const $=id=>document.getElementById(id)
function add(parent,tag,text,attrs={}){
 const el=document.createElement(tag);el.textContent=text;Object.assign(el,attrs);parent.append(el);return el
}
const btn=(p,text,onclick)=>add(p,'button',text,{onclick})
const modal=$('modal'),body=$('content'),canvas=$('canvas'),info=$('info')
function show(title){$('heading').textContent=title;body.replaceChildren();if(!modal.open)modal.showModal()}
function stored(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function write(key,d){try{localStorage.setItem(key,JSON.stringify(d));return true}catch{return false}}
const themes={
 Dark:['000000','121212','fafafa','454545','dbdbdb','ffffff','96fbc4','adadad','ff8585','222222'],
 Light:['fafafa','ffffff','141414','bbbbbb','f0f0f0','222222','006550','505050','aa1414','ffffff']}
const roles=['bg','panel','ink','edge','canvas','accent','on','off','error','gate']
const fonts=['inter','dm-mono','space-grotesk','manrope','lato','ibm-plex-sans','montserrat','nunito','caveat','Georgia','Verdana','Courier New']
const style=add(document.head,'style',fonts.slice(1,9).map(f=>'@font-face{font-family:"'+f+'";src:url(fonts/'+f+'.ttf)}').join(''))
const defaults={colors:themes.Dark,font:'inter',size:16,paused:matchMedia('(prefers-reduced-motion: reduce)').matches}
function check(o){return o&&Array.isArray(o.colors)&&o.colors.length===10&&o.colors.every(v=>typeof v==='string'&&/^[a-f0-9]{6}$/i.test(v))&&fonts.includes(o.font)&&Number.isInteger(o.size)&&o.size>=14&&o.size<=24&&typeof o.paused==='boolean'}
let pref=stored('appearance',defaults)
if(!check(pref))pref=defaults
// Migrate the former Paper preset. Keep font, sizing and motion preferences.
pref={...pref,colors:pref.colors[4]==='f0f0f0'?themes.Light:themes.Dark}
decorate($('art'))
const title=document.querySelector('#center h1')
const letters=Array.from(title.textContent)
title.setAttribute('aria-label',title.textContent)
title.replaceChildren()
letters.forEach((letter,i)=>{
 const char=add(title,'span',letter)
 char.setAttribute('aria-hidden','true')
 char.style.setProperty('--delay',i*105+'ms')
})
function apply(){
 const s=document.documentElement.style
 roles.forEach((r,i)=>s.setProperty('--'+r,'#'+pref.colors[i]))
 document.body.classList.toggle('light',pref.colors===themes.Light)
 const grayBoard=pref.colors===themes.Dark
 s.setProperty('--grid',grayBoard?'#cecece':'#e1e1e1')
 
 for(const [r,c] of Object.entries({canvas:'#dbdbdb',ink:'#151515',panel:'#ffffff',gate:'#fafafa',accent:'#16499c',on:'#00714b',off:'#333b45',error:'#a42323',bg:'#fff'})){
  if(grayBoard)canvas.style.setProperty('--'+r,c)
  else canvas.style.removeProperty('--'+r)
 }
 s.setProperty('--font','"'+(pref.font)+'"');s.fontSize=pref.size+'px'
 const stop=pref.paused||document.hidden||$('landing').hidden
 document.body.classList.toggle('paused',pref.paused||document.hidden)
 document.querySelector('.traces')[stop?'pauseAnimations':'unpauseAnimations']()
 $('motion').innerHTML='<svg viewBox="0 0 24 24">'+(pref.paused?'<path d="M6 4L20 12L6 20Z"/>':'<path d="M8 5V19M16 5V19"/>')+'</svg>'+(pref.paused?'Play motion':'Pause motion')
}
function appearance(change){pref={...pref,...change};apply();if(!write('appearance',pref))alert('Settings could not be saved on this device.')}
apply();document.onvisibilitychange=apply
$('motion').onclick=()=>appearance({paused:!pref.paused})
$('full').onclick=async()=>{try{await(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}catch{alert('Fullscreen is unavailable here.')}}
function settings(){
 show('Appearance')
 btn(body,'Reset defaults',()=>{appearance(defaults);settings()})
 btn(body,pref.paused?'Enable motion':'Disable motion',()=>{appearance({paused:!pref.paused});settings()})
 add(body,'h3','Workspace themes')
 for(const [name,colors] of Object.entries(themes)){
 const b=btn(body,name+' mode',()=>{appearance({colors});settings()})
 b.setAttribute('aria-pressed',String(pref.colors===colors))
 b.style.background='#'+colors[0];b.style.color='#'+colors[2]
 }
 add(body,'h3','Interface font')
 for(const font of fonts){
 const b=btn(body,font,()=>{appearance({font});settings()});b.style.fontFamily='"'+font+'"';b.classList.toggle('active',pref.font===font)
 }
 const l=add(body,'label','Text size · '+pref.size+' px')
 add(l,'input','',{type:'range',min:14,max:24,value:pref.size,oninput:e=>{appearance({size:+e.target.value});l.firstChild.data='Text size · '+pref.size+' px'}})
 add(body,'h3','About')
 add(body,'a','MADE BY PRINCE KUMAR',{href:'https://github.com/Princexone',target:'_blank',rel:'noopener noreferrer'})
}
$('settings').onclick=settings
function resetBoard(){
 if(!project.parts.length)return
 change(()=>{
  project.parts=[]
  selected=drag=wiring=null
  held={}
 })
 $('status').textContent='Board cleared. Use Undo to restore the circuit.'
}
const blank=()=>({version:1,title:'Untitled circuit',parts:[]})
let project=blank(),selected=null,pending=null,undo=[],redo=[],clip,scale=1,x=0,y=0,drag
try{
 const raw=localStorage.getItem('circuit')
 if(raw!==null){
  try{project=parseCircuit(raw)}
  catch{
   localStorage.setItem('circuit.recovery',raw)
   alert('Saved circuit unreadable. A recovery copy was kept in this browser.')
  }
 }
}catch{alert('Local storage unavailable. Changes may be lost on reload.')}
const find=id=>project.parts.find(n=>n.id===id)
let storageWarning=false
function autosave(){
 const ok=write('circuit',project)
 if(!ok&&!storageWarning)alert('Local storage unavailable. Changes may be lost on reload.')
 storageWarning=!ok
}
function mark(){chosen=null;undo.push(structuredClone(project));if(undo.length>80)undo.shift();redo=[]}
function change(fn){mark();fn();pending=null;autosave();draw()}
function historyMove(from,to){
 if(!from.length||drag||wiring)return
 const wasEmpty=!project.parts.length
 chosen=null;to.push(project);project=from.pop();selected=pending=null;autosave()
 if(wasEmpty&&project.parts.length)fit()
 else draw()
}
function part(t,px,py,name){
 let id=1;while(find(id))id++
 return {id,t,x:px,y:py,src:Array(count(t)).fill(null),name:name||t+' '+id,v:0}
}
function create(t,copy){
 if(project.parts.length>=400)return alert('400 component limit')
 let px=x+canvas.clientWidth/scale/2-55,py=y+canvas.clientHeight/scale/2-30
 const col=count(t)===0?-1:sink({t})?1:0
 px+=col*Math.max(160,Math.min(260,canvas.clientWidth/scale*.29))
 py-=count(t)===0?48:0
 while(project.parts.some(n=>Math.abs(n.x-px)<130&&Math.abs(n.y-py)<80)){
 py+=95;if(py>y+canvas.clientHeight/scale-70){py=y+35;px+=160}
 }
 if(Math.abs(px)>9800||Math.abs(py)>9800)return alert('Return closer to the origin.')
 change(()=>{const n=part(t,Math.round(px),Math.round(py));if(copy)n.v=copy.v;selected=n.id;project.parts.push(n)})
 if(px<x+10||px>x+canvas.clientWidth/scale-120||py<y+20||py>y+canvas.clientHeight/scale-100)fit()
}
function remove(){
 if(!find(selected))return
 change(()=>{project.parts=project.parts.filter(n=>n.id!==selected);project.parts.forEach(n=>n.src=n.src.map(i=>i===selected?null:i));selected=null})
}
function fit(){
 const nodes=project.parts
 if(!canvas.clientWidth||!canvas.clientHeight)return
 if(!nodes.length){x=y=0;scale=1}
 else{
 const left=Math.min(...nodes.map(n=>n.x)),top=Math.min(...nodes.map(n=>n.y))
 const w=Math.max(...nodes.map(n=>n.x))-left+110,h=Math.max(...nodes.map(n=>n.y))-top+60
 scale=Math.min(1.35,canvas.clientWidth/(w+100),canvas.clientHeight/(h+140))
 x=left+w/2-canvas.clientWidth/scale/2;y=top+h/2-canvas.clientHeight/scale/2+12/scale
 }
 draw()
}
function zoom(k){
 const at={u:canvas.clientWidth/2,v:canvas.clientHeight/2}
 setView(camera({x,y,scale},at,at,k))
}
function connect(n,j,id){
 if(n.src[j]===id)return draw()
 if(id===n.id&&!memory(n.t))return alert('A gate cannot feed itself.')
 if(n.src[j]!=null&&id!=null&&n.src[j]!==id&&!confirm('Replace this connection?'))return draw()
 change(()=>{n.src[j]=id;selected=n.id})
}
const pin=(n,j)=>n.src.length>2?6+j*48/(n.src.length-1):n.src.length===2?16+j*28:30
let chosen=null,held={}
const labels={Input:'Input',Push:'Push button',High:'High constant',Low:'Low constant',Bulb:'Light bulb',Digit:'4-bit digit',MUX:'2:1 MUX'}
const hints={Clock:'Tap to alternate low and high. Flip-flops sample on 0 to 1.',Push:'Hold the button on the board for 1. Release for 0.',Digit:'Hex display. Pins from top to bottom have weights 8, 4, 2, 1.',MUX:'Select 0 passes D0. Select 1 passes D1.',Majority:'1 when two or more inputs are high.','Tri-State':'Enable 1 passes data. Enable 0 disconnects the output (Z).',SR:'00 holds, 10 sets, 01 resets, 11 makes Q unknown.',JK:'00 holds, 10 sets, 01 resets, 11 toggles.',D:'Q copies D.',T:'T = 1 toggles Q. T = 0 holds.'}
function symbol(t){
 if(groups['Logic gates'].includes(t)&&t!=='Tri-State'||t.endsWith('3'))return '<g transform="translate(17 0)">'+shape(t.replace('3',''))+'</g>'
 if(t==='Bulb')return '<circle cx="55" cy="29" r="22"/><path d="M45 55h20M49 59h12"/>'
 if(t==='Tri-State')return '<path d="M22 3L90 30L22 57Z"/>'
 return '<rect x="22" y="2" width="66" height="56" rx="6"/>'
}
function disconnect(n,j){
 change(()=>{n.src[j]=null;selected=n.id})
 $('status').textContent='Wire disconnected. Undo restores it.'
}
// Wire gestures use circuit coordinates, independent of the SVG nodes replaced on redraw.
let wiring=null
function point(e){
 const r=canvas.getBoundingClientRect()
 return {x:x+(e.clientX-r.left)/scale,y:y+(e.clientY-r.top)/scale}
}
function nearest(e,kind){
 const pos=point(e)
 let best=null,limit=Math.max(12,(e.pointerType==='touch'?26:e.pointerType==='pen'?20:18)/scale)
 for(const n of project.parts){
  const consider=(p,px,py)=>{
   const distance=Math.hypot(pos.x-px,pos.y-py)
   if(distance<limit){best={n,p,x:px,y:py};limit=distance}
  }
  if(kind!=='in'&&!sink(n))consider('out',n.x+110,n.y+30)
  if(kind!=='out')n.src.forEach((_,j)=>consider(j,n.x,n.y+pin(n,j)))
 }
 return best
}
function preview(e,from){
 const target=nearest(e,from.p==='out'?'in':'out')
 const to=target||point(e)
 const g=$('ghost')
 g.innerHTML='<path d="M'+from.x+' '+from.y+' L'+to.x+' '+to.y+'" stroke="#1453b0" stroke-width="3" fill="none"/><circle cx="'+to.x+'" cy="'+to.y+'" r="'+(target?11:5)+'" stroke="#1453b0" stroke-width="3" fill="none"/>'
}
function joinPins(a,b){
 const [out,input]=a.p==='out'?[a,b]:[b,a]
 pending=null
 connect(input.n,input.p,out.n.id)
 draw()
}
function draw(){
 dirtyNode=null
 $('reset').disabled=!project.parts.length
 $('undo').disabled=!undo.length
 $('redo').disabled=!redo.length
 const parts=project.parts,{values,errors}=run(parts,held),value=n=>values.get(n.id)??'?'
 const colour=n=>'var(--'+(value(n)==='?'?'error':value(n)==='Z'?'accent':value(n)===0||value(n)==='0'?'off':'on')+')'
 const updateStatus=()=>$('status').textContent=pending?(pending.p==='out'?'Select a left input pin · Esc cancels':'Select a right output pin · Esc cancels'):!parts.length?'Add an Input and an Output to begin.':errors.size?errors.size+' circuit issue(s) · '+find([...errors.keys()][0]).name+' — '+[...errors.values()][0]:'Ready · '+parts.length+' components'
 updateStatus()
 let wires='',nodes=''
 for(const n of parts){
 n.src.forEach((id,j)=>{
 if(!id)return
 const a=find(id)
 const key=n.id+','+j,path=wirePath(a,n,j)
 wires+=`<g class="wire"><path data-wire="${key}" d="${path}" stroke="transparent" stroke-width="15" vector-effect="non-scaling-stroke" fill="none"/><path pointer-events="none" d="${path}" stroke="${key===chosen?'var(--accent)':colour(a)}" stroke-width="${key===chosen?5:2.5}" fill="none"/></g>`
 })
 const c=colour(n)
 const dot=(px,py,j)=>`<g data-pin="${j}" style="cursor:crosshair"><circle cx="${px}" cy="${py}" r="6" fill="var(--panel)" stroke="var(--accent)" stroke-width="2"/><circle cx="${px}" cy="${py}" r="13" fill="transparent"/></g>`
 nodes+=`<g data-node="${n.id}" transform="translate(${n.x} ${n.y})" style="cursor:move" fill="var(--ink)" text-anchor="middle">
 <rect x="-11" y="-20" width="132" height="92" rx="8" fill="transparent" stroke="${[selected,pending?.n.id].includes(n.id)?'var(--accent)':errors.has(n.id)?'var(--error)':'none'}" stroke-dasharray="${errors.has(n.id)?'4 3':'none'}"/>
 <text data-label x="55" y="-5" font-size="13"></text>
 <g stroke="${c}" stroke-width="2" fill="var(--gate)">
 ${n.src.map((_,j)=>'<path d="M0 '+pin(n,j)+'h42"/>').join('')}
 ${sink(n)?'':'<path d="M67 30H110"/>'}
 ${symbol(n.t)}
 </g><text x="${n.t==='Tri-State'?42:54}" y="36" font-size="17" font-weight="bold" fill="${c}">${value(n)}</text>
 ${(memory(n.t)||['MUX','Digit','Tri-State'].includes(n.t))?pins(n.t).map((label,j)=>'<text x="31" y="'+(pin(n,j)+4)+'" font-size="10">'+({Enable:'EN',Data:'D',Select:'S',CLK:'↑'}[label]||label)+'</text>').join(''):''}
 ${n.src.map((_,j)=>dot(0,pin(n,j),j)).join('')}${sink(n)?'':dot(110,30,'out')}</g>`
 }
 canvas.innerHTML=`<defs><pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M0 0H25V25H0Z" stroke="var(--grid)" stroke-width="1" fill="none"/></pattern></defs>
 <g id="world" transform="scale(${scale}) translate(${-x} ${-y})"><rect x="${x}" y="${y}" width="${canvas.clientWidth/scale}" height="${canvas.clientHeight/scale}" fill="url(#grid)"/>${wires+nodes}<g id="ghost" pointer-events="none"/></g>`
 // Only simulator geometry goes through the SVG template. Labels stay text.
 canvas.querySelectorAll('[data-node] > text[data-label]').forEach((el,i)=>{
  el.textContent=parts[i].name.slice(0,15)
 })
 info.replaceChildren()
 const select=add(info,'select','',{'ariaLabel':'Select component',onchange:e=>{chosen=pending=null;selected=+e.target.value;draw()}})
 add(select,'option','Components',{value:0})
 for(const n of parts)add(select,'option',n.name+' · '+value(n),{value:n.id,selected:selected===n.id})
 const n=find(selected)
 if(n){
 if(chosen){
 const j=Number(chosen.split(',')[1])
 add(info,'p',find(n.src[j]).name+' → '+n.name+' · '+pins(n.t)[j])
 btn(info,'Disconnect wire',()=>disconnect(n,j)).className='disconnect'
 return
 }
 add(info,'h3',n.t+' · '+value(n))
 add(info,'input','',{value:n.name,maxLength:24,ariaLabel:'Label',onchange:e=>{
  // Keep the next click target mounted when a label loses focus.
  const name=e.target.value=e.target.value.trim()||n.t+' '+n.id
  if(name===n.name)return
  mark()
  n.name=name
  autosave()
  $('undo').disabled=false
  $('redo').disabled=true
  canvas.querySelector('[data-node="'+n.id+'"] [data-label]').textContent=name.slice(0,15)
  select.selectedOptions[0].textContent=name+' · '+value(n)
  info.querySelectorAll('select:not(:first-child)').forEach((pinSelect,i)=>{
   const option=pinSelect.querySelector('option[value="'+n.id+'"]')
   if(option)option.textContent=(i+1)+' · '+name+' #'+n.id
  })
  const issue=info.querySelector('[data-issue="'+n.id+'"]')
  if(issue)issue.textContent=name+' · '+errors.get(n.id)
  updateStatus()
 }})
 if(hints[n.t])add(info,'p',hints[n.t])
 if(n.t==='Clock')btn(info,'Step clock',()=>change(()=>tick(parts,n,held)))
 if(memory(n.t)){
 add(info,'p','Connect Clock to CLK. Rising edge, Q output only.')
 btn(info,'Reset Q to 0',()=>change(()=>n.v=0))
 }
 if(n.t==='Input')btn(info,'Toggle '+n.v,()=>change(()=>n.v^=1))
 n.src.forEach((id,j)=>{
 add(info,'small',pins(n.t)[j])
 const s=add(info,'select','',{ariaLabel:'Pin '+(j+1),onchange:e=>connect(n,j,+e.target.value||null)})
 add(s,'option','Pin '+(j+1)+' · Unwired',{value:0})
 for(const a of parts)if((a!==n||memory(n.t))&&!sink(a))add(s,'option',(j+1)+' · '+a.name+' #'+a.id,{value:a.id,selected:id===a.id})
 if(id!==null&&!chosen)btn(info,'Disconnect '+pins(n.t)[j],()=>disconnect(n,j))
 })
 if(errors.has(n.id))add(info,'p',errors.get(n.id))
 else if(n.src.length)add(info,'p',pins(n.t).map((k,i)=>k+' = '+value(find(n.src[i]))).join(', ')+' → '+value(n))
 btn(info,'Duplicate',()=>create(n.t,n));btn(info,'Delete',remove)
 }else add(info,'p','Select a component to edit it. Connect right pins to left pins. Select a line to disconnect it.')
 for(const [id,msg] of errors)btn(info,find(id).name+' · '+msg,()=>{chosen=pending=null;selected=id;draw()}).dataset.issue=id
}
// Coalesce motion. A camera change only updates the SVG transform and grid.
// A move changes one symbol and its incident wires, never the inspector.
let frame=0,ghostEvent=null,dirtyNode=null,space=false,pinch=null
const contacts=new Map()
function schedule(){
 if(frame)return
 frame=requestAnimationFrame(()=>{
  frame=0
  const world=$('world')
  if(!world||$('editor').hidden)return
  world.setAttribute('transform','scale('+scale+') translate('+(-x)+' '+(-y)+')')
  const grid=world.firstElementChild
  for(const [key,val] of Object.entries({x,y,width:canvas.clientWidth/scale,height:canvas.clientHeight/scale}))
   grid.setAttribute(key,val)
  if(dirtyNode){
   const n=dirtyNode
   dirtyNode=null
   canvas.querySelector('[data-node="'+n.id+'"]')?.setAttribute('transform','translate('+n.x+' '+n.y+')')
   const nodes=new Map(project.parts.map(m=>[m.id,m]))
   for(const hit of canvas.querySelectorAll('[data-wire]')){
    const [id,j]=hit.dataset.wire.split(',').map(Number),dest=nodes.get(id),src=nodes.get(dest.src[j])
    if(src!==n&&dest!==n)continue
    const path=wirePath(src,dest,j)
    hit.setAttribute('d',path)
    hit.nextElementSibling.setAttribute('d',path)
   }
  }
  if(ghostEvent&&pending)preview(ghostEvent,pending)
  ghostEvent=null
 })
}
function wirePath(src,dest,j){
 const sx=src.x+110,sy=src.y+30,dy=dest.y+pin(dest,j),d=Math.max(45,(dest.x-sx)/2)
 return 'M'+sx+' '+sy+' C'+(sx+d)+' '+sy+' '+(dest.x-d)+' '+dy+' '+dest.x+' '+dy
}
function localPoint(e){
 const r=canvas.getBoundingClientRect()
 return {u:e.clientX-r.left,v:e.clientY-r.top}
}
function setView(view){({x,y,scale}=view);schedule()}
function interrupt(){
 if(drag?.n&&drag.moved)autosave()
 drag=wiring=pending=ghostEvent=null
 held={}
 draw()
}
function startPair(){
 const [a,b]=contacts.values()
 pinch={view:{x,y,scale},start:pair(a,b)}
}
canvas.onpointerdown=e=>{
 if(e.button!==0&&e.button!==1)return
 if(contacts.size&&!(e.pointerType==='touch'&&contacts.values().next().value.touch))return
 if(contacts.size>=2)return
 canvas.focus({preventScroll:true})
 if(e.isTrusted)canvas.setPointerCapture(e.pointerId)
 contacts.set(e.pointerId,{...localPoint(e),touch:e.pointerType==='touch'})
 if(contacts.size===2){interrupt();startPair();return}
 if(compact.matches&&$('work').dataset.panel){panel('');return}
 const px=e.clientX,py=e.clientY
 if(e.button===1||space){
  pending=null;drag={a:x,b:y,px,py};draw();return
 }
 const n=find(+e.target.closest('[data-node]')?.dataset.node)
 const p=e.target.closest('[data-pin]'),w=e.target.dataset.wire
 chosen=null
 const near=nearest(e)
 const overBody=n&&Math.abs(point(e).x-n.x-55)<34
 const from=n&&!p&&(overBody||near?.n!==n)?null:near
 if(w&&(!from||e.pointerType==='mouse')){
  chosen=w;selected=+w.split(',')[0];pending=null;draw()
  info.scrollTop=info.scrollLeft=0
  if(compact.matches)drag={wire:true}
  return
 }
 if(from){
  const previous=pending
  const same=previous&&previous.n===from.n&&previous.p===from.p
  wiring={from,same,previous,px,py}
  pending=from;selected=from.n.id
  draw();return
 }
 if(n?.t==='Push')held[n.id]=1
 selected=n?.id;pending=null
 drag={n,a:n?.x??x,b:n?.y??y,px,py}
 draw()
}
canvas.onpointermove=e=>{
 if(!contacts.has(e.pointerId)){
  if(!contacts.size&&pending&&e.pointerType!=='touch'){ghostEvent=e;schedule()}
  return
 }
 const pos=localPoint(e)
 Object.assign(contacts.get(e.pointerId),pos)
 if(pinch){
  if(contacts.size===2){
   const now=pair(...contacts.values())
   setView(camera(pinch.view,pinch.start,now,now.d/pinch.start.d))
  }
  return
 }
 if(wiring){ghostEvent=e;schedule();return}
 if(!drag||drag.wire)return
 const {n,a,b,px,py}=drag,dx=e.clientX-px,dy=e.clientY-py
 if(!drag.moved&&Math.hypot(dx,dy)<(e.pointerType==='touch'?7:4))return
 if(n&&!drag.moved)mark()
 drag.moved=true
 if(n){
  n.x=Math.min(10000,Math.max(-10000,Math.round(a+dx/scale)))
  n.y=Math.min(10000,Math.max(-10000,Math.round(b+dy/scale)))
  dirtyNode=n
 }else{x=a-dx/scale;y=b-dy/scale}
 schedule()
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 if(!contacts.delete(e.pointerId))return
 if(pinch){if(!contacts.size)pinch=null;return}
 if(e.type!=='pointerup'){interrupt();return}
 if(wiring){
  const {from,same,previous,px,py}=wiring
  wiring=ghostEvent=null
  const moved=Math.hypot(e.clientX-px,e.clientY-py)>(e.pointerType==='touch'?9:5)
  const target=nearest(e,from.p==='out'?'in':'out')
  if(moved){
   if(target)joinPins(from,target)
   else{pending=null;draw()}
   return
  }
  if(previous&&(previous.p==='out')!==(from.p==='out')){joinPins(previous,from);return}
  if(same)pending=null
  draw();return
 }
 if(!drag)return
 if(drag.wire){drag=null;panel('info');return}
 const {n,moved}=drag;drag=null
 if(n?.t==='Push'){held={};draw()}
 if(n&&moved){autosave();draw()}
 else if(n?.t==='Clock')change(()=>tick(project.parts,n,held))
 else if(n?.t==='Input')change(()=>n.v^=1)
}
canvas.addEventListener('wheel',e=>{
 e.preventDefault()
 if(contacts.size||!e.deltaY)return
 const at=localPoint(e),dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1)
 setView(camera({x,y,scale},at,at,Math.exp(-Math.max(-.28,Math.min(.28,dy*.002)))))
},{passive:false})
function releaseSpace(){space=false;canvas.classList.remove('pan')}
window.addEventListener('keyup',e=>{if(e.code==='Space')releaseSpace()})
window.addEventListener('blur',()=>{
 releaseSpace()
 if(contacts.size){contacts.clear();pinch=null;interrupt()}
})
let size=null
function measure(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 if(size){
  x+=(size.w-w)/(2*scale);y+=(size.h-h)/(2*scale)
  if(contacts.size===2)startPair()
 }
 size={w,h};schedule()
}
new ResizeObserver(measure).observe($('board'))
function replace(p){
 if(project.parts.length&&!confirm('Replace this circuit? You can undo this before reloading.'))return
 change(()=>{project=p;selected=null});modal.close();fit()
}
const compact=matchMedia('(max-width: 1100px), (pointer:coarse) and (max-width:1366px)')
const phone=matchMedia('(max-width: 680px), (max-height: 500px) and (max-width: 1100px)')
function panel(name){
 $('work').dataset.panel=name
 $('properties').setAttribute('aria-expanded',String(name==='info'))
 $('paletteToggle').setAttribute('aria-expanded',String(name==='parts'))
}
for(const [id,name] of [['properties','info'],['paletteToggle','parts']])
 $(id).onclick=()=>panel($('work').dataset.panel===name?'':name)
function layout(){
 panel('')
 if(phone.matches)for(const section of $('parts').querySelectorAll('details'))section.open=true
}
phone.addEventListener('change',layout)
compact.addEventListener('change',layout)
$('tools').onclick=()=>{
 show('Circuit tools')
 btn(body,'New circuit',()=>replace(blank()))
 btn(body,'Reset board',()=>{modal.close();resetBoard()}).disabled=!project.parts.length
 btn(body,'Settings',settings)
}
function enter(edit){
 panel('');releaseSpace();size=null
 if(!edit){
  contacts.clear()
  pinch=chosen=selected=null
  interrupt()
 }

 $('historyTools').hidden=!edit
 $('landing').hidden=edit;$('editor').hidden=!edit
 apply();if(edit){measure();fit();canvas.focus({preventScroll:true})}
}
$('start').onclick=()=>enter(true);$('home').onclick=()=>enter(false)
const back=()=>historyMove(undo,redo),forward=()=>historyMove(redo,undo)
$('reset').onclick=resetBoard
$('undo').onclick=back
$('redo').onclick=forward
btn($('bar'),'New',()=>replace(blank()))
// The toolbar and three-input palette share pin geometry, independent of the board.
function gateIcon(type){
 const base=type.replace(/3$/,'')
 const ys=count(type)===3?[12,30,48]:count(type)===2?[16,44]:[30]
 const inputs=ys.map(y=>{
  const end=base.includes('OR')?33-10*((y-30)/28)**2:27
  return 'M0 '+y+'H'+end
 }).join('')
 const out=['NOT','NAND','NOR','XNOR'].includes(base)?94:84
 return `<svg aria-hidden="true" viewBox="0 -3 110 68"><path d="${inputs}M${out} 30H110"/>${symbol(type)}</svg>`
}
const strip=add($('bar'),'div','',{className:'timing'})
strip.setAttribute('aria-hidden','true')
const gateTypes=groups['Logic gates'].filter(t=>t!=='Tri-State')
const sequence=[]
for(let i=0;i<6;i++){
 const bag=[...gateTypes]
 while(bag.length){
  let index=Math.floor(Math.random()*bag.length)
  if(bag[index]===sequence.at(-1))index=(index+1)%bag.length
  sequence.push(bag.splice(index,1)[0])
 }
}
const row=sequence.map(gateIcon).join('')
strip.innerHTML='<div class="timing-track">'+row+row+'</div>'
btn($('zoom'),'−',()=>zoom(.8));btn($('zoom'),'Fit',fit);btn($('zoom'),'+',()=>zoom(1.25))
const palette={'Input & Output':['Input','Output'],...groups}
for(const [title,list] of Object.entries(palette)){
 const section=add($('parts'),'details','',{open:true})
 add(section,'summary',title)
 const group=add(section,'div','')
 for(const t of list){
 if(list!==palette['Input & Output'] && palette['Input & Output'].includes(t))continue
 const label=labels[t]||(memory(t)?t+' flip-flop':t.endsWith('3')?t.slice(0,-1)+' 3':t)
 const b=btn(group,label,()=>{create(t);panel('');canvas.focus({preventScroll:true})})
 b.title=hints[t]||label
 if(gateTypes.includes(t)||t.endsWith('3')){b.insertAdjacentHTML('afterbegin',gateIcon(t));continue}
 if(t==='Input'||t==='Output'){
  const end=t==='Input'?'<path d="M85 30H104"/><circle cx="105" cy="30" r="4"/>':'<path d="M6 30H25"/><circle cx="5" cy="30" r="4"/>'
  b.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 -3 110 68"><rect x="25" y="4" width="60" height="52" rx="8"/>'+end+'<text x="55" y="39" text-anchor="middle" font-size="26" fill="currentColor" stroke="none">'+(t==='Input'?'1':'0')+'</text></svg>')
  continue
 }
 const icon={Input:'0/1',Push:'●',Clock:'⌁',High:'1',Low:'0',Digit:'F',Bulb:'×',Output:'Y',Probe:'?',Majority:'≥2',MUX:'MUX'}
 const text=icon[t]|| (memory(t)?t:'')
 b.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 -3 110 68"><path d="M0 30H30M75 30H110"/>'+symbol(t)+'<text x="55" y="39" text-anchor="middle" font-size="26" fill="currentColor" stroke="none">'+text+'</text></svg>')
 }
}
document.onkeydown=e=>{
 if($('editor').hidden||modal.open||['INPUT','SELECT'].includes(e.target.tagName))return
 if(e.code==='Space'&&!e.ctrlKey&&!e.metaKey&&e.target.tagName!=='BUTTON'){
  e.preventDefault();space=true;canvas.classList.add('pan');return
 }
 if(e.key==='Escape')panel('')
 if(drag||pinch)return
 if(wiring&&e.key!=='Escape')return
 if(e.key==='Escape'){chosen=wiring=null;pending=selected=null;draw()}
 if(e.key==='Delete'){if(chosen)disconnect(find(selected),+chosen.split(',')[1]);else remove()}
 if(e.metaKey||e.ctrlKey){
 const fn={z:e.shiftKey?forward:back,y:forward,c:()=>clip=structuredClone(find(selected)),v:()=>clip&&create(clip.t,clip)}[e.key.toLowerCase()]
 if(fn){e.preventDefault();fn()}
 }
}
layout()
const filter=add($('parts'),'input','',{placeholder:'Search parts',ariaLabel:'Search parts',type:'search'})
$('parts').prepend(filter)
filter.oninput=()=>{for(const section of $('parts').querySelectorAll('details')){
 const term=filter.value.trim().toLowerCase()
 for(const b of section.querySelectorAll('button'))b.hidden=!(b.textContent+' '+(b.title||'')+' '+section.querySelector('summary').textContent).toLowerCase().includes(term)
 section.hidden=!section.querySelector('button:not([hidden])')
 if(term)section.open=true
 }}
$('landing').onpointermove=e=>{
 if(!pref.paused&&e.pointerType==='mouse')$('art').style.transform='translate('+((e.clientX/innerWidth-.5)*7)+'px,'+((e.clientY/innerHeight-.5)*7)+'px)'
}
