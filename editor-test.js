// Exercise the browser editor in a separate, in-memory test frame.
const runEditorChecks=async(frame,check,wait)=>{
 const d=frame.contentDocument
 if(!Object.hasOwn(frame.contentWindow.localStorage,"getItem"))throw Error("Missing isolated storage")
 const get=s=>d.querySelector(s),all=s=>[...d.querySelectorAll(s)]
 const click=s=>get(s).click()
 const choose=(i,id)=>{
  const el=all('#info select')[i]
  el.value=String(id);el.dispatchEvent(new Event('change'))
 }
 const add=name=>all('#parts button').find(b=>b.lastChild.textContent.trim()===name).click()
 const value=id=>get('[data-node="'+id+'"] > text:not([data-label])')?.textContent
 frame.width=1300;frame.height=810;await wait()
 const nodes=()=>all('[data-node]').length
 const gates=all('#parts button')
 for(const b of gates){
  b.click()
  check('insert '+b.lastChild.textContent.trim(),nodes()===1)
  click('#reset')
 }
 add('Input');add('Input');add('AND');choose(1,1);choose(2,2);add('Output');choose(1,3)
 const toggle=id=>{
  choose(0,id)
  all('#info button').find(b=>b.textContent.startsWith('Toggle ')).click()
 }
 for(const [a,b,want] of [[0,0,0],[0,1,0],[1,1,1],[1,0,0]]){
  if(+value(1)!==a)toggle(1)
  if(+value(2)!==b)toggle(2)
  check('AND '+a+b,value(4)===String(want))
 }
 choose(0,1)
 const label=get('#info input'),action=all('#info button').find(b=>b.textContent==='Toggle 1')
 label.value='First';label.dispatchEvent(new Event('change'))
 check('rename keeps next action clickable',action.isConnected)
 check('rename applied',get('[data-label]').textContent==='First')
 const send=(target,type,x,y)=>target.dispatchEvent(new PointerEvent('pointer'+type,{bubbles:true,pointerId:12,pointerType:'mouse',clientX:x,clientY:y}))
 const tap=target=>{
  const r=target.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
  send(target,'down',x,y);send(get('#canvas'),'up',x,y)
 }
 tap(get('[data-wire]'))
 check('wire selection',!!get('.disconnect'))
 check('wire selection cannot delete destination by mistake',!all('#info button').some(b=>b.textContent==='Delete'))
 click('.disconnect')
 check('disconnect',all('[data-wire]').length===2&&value(4)==='?')
 click('#undo');check('restore connection',all('[data-wire]').length===3)
 click('#redo');check('redo disconnect',all('[data-wire]').length===2)
 click('#undo')
 tap(get('[data-node="1"] [data-pin="out"]'))
 check('begin wire',get('#status').textContent.includes('Esc'))
 click('#home');click('#start')
 check('home cancels unfinished wire',!get('#status').textContent.includes('Esc'))
 const source=get('[data-node="1"] [data-pin="out"]')
 const pos=source.getBoundingClientRect(),rect=get('#canvas').getBoundingClientRect()
 send(source,'down',pos.left+pos.width/2,pos.top+pos.height/2)
 send(get('#canvas'),'up',rect.left+20,rect.top+20)
 check('empty drop cancels',!get('#status').textContent.includes('Esc')&&all('[data-wire]').length===3)
 click('#reset')
 check('reset',!nodes()&&!all('[data-wire]').length)
 click('#undo');check('undo reset',nodes()===4&&all('[data-wire]').length===3)
 click('#reset')
 add('High constant');add('Clock');add('D flip-flop')
 choose(1,1);choose(2,2);choose(0,2)
 all('#info button').find(b=>b.textContent==='Step clock').click()
 check('D captures high',value(3)==='1')
 click('#reset')
 add('Input');add('Output')
 const start=get('[data-node="1"] [data-pin="out"]').getBoundingClientRect()
 const end=get('[data-node="2"] [data-pin="0"]').getBoundingClientRect()
 send(get('[data-node="1"] [data-pin="out"]'),'down',start.left+start.width/2,start.top+start.height/2)
 send(get('#canvas'),'up',end.left+end.width/2,end.top+end.height/2)
 check('drag to connect',value(2)==='0'&&all('[data-wire]').length===1)
 click('#reset')
 click('#settings')
 check('credit',get('#content a').href==='https://github.com/Princexone')
 check('two themes',all('#content button[aria-pressed]').length===2)
 get('dialog').close()
}
