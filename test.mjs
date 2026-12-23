import test from 'node:test'
import assert from 'node:assert/strict'
import {run,gate,validate,table} from './dist/engine.js'
for(const [name,bits] of Object.entries({AND:'0001',OR:'0111',XOR:'0110',XNOR:'1001',NAND:'1110',NOR:'1000',NOT:'1100',Buffer:'0011'})){
 test(name,()=>[...bits].forEach((v,i)=>assert.equal(gate(name,i>>1,i%2),+v)))
}
function build(list){return list.map(([t,...src],i)=>({id:i+1,t,name:t,v:0,x:0,y:0,src}))}
const adder=build([['Input'],['Input'],['XOR',1,2],['AND',1,2],['Output',3],['Output',4]])
test('half adder, save and reload',()=>{
 const p=validate(JSON.parse(JSON.stringify({title:'lab',parts:adder,version:1})))
 assert.deepEqual(table(p.parts).rows,[[0,0,0,0],[0,1,1,0],[1,0,1,0],[1,1,0,1]])
 assert.equal(run(p.parts).values.get(5),0)
})
test('missing signal',()=>assert.equal(run(build([['NOT',null]])).values.get(1),undefined))
test('feedback',()=>assert.ok(run(build([['Buffer',2],['NOT',1]])).errors.size))
test('invalid input data',()=>{for(const parts of [build([['bad']]),build([['NOT',3]]),[...adder,...adder],Array(401).fill(null)])assert.throws(()=>validate({version:1,title:'',parts}))})
test('maximum chain',()=>assert.equal(run(build([['Low'],...Array.from({length:399},(_,i)=>['NOT',i+1])])).values.get(400),1))
test('De Morgan',()=>table(build([['Input'],['Input'],['NOT',1],['NOT',2],['NAND',1,2],['OR',3,4],['Output',5],['Output',6]])).rows.forEach(r=>assert.equal(r[2],r[3])))
import {next,tick,types,count} from './dist/engine.js'
for(const [type,expected] of Object.entries({AND3:'00000001',OR3:'01111111',XOR3:'01101001',XNOR3:'10010110',NOR3:'10000000',NAND3:'11111110',Majority:'00010111',MUX:'00011011'})){
 test(type,()=>[...expected].forEach((v,i)=>assert.equal(gate(type,i>>2,i>>1&1,i&1),+v)))
}
test('active high tri-state',()=>{
 for(const a of [0,1]){
 assert.equal(gate('Tri-State',a,0),'Z')
 assert.equal(gate('Tri-State',a,1),a)
 }
 assert.equal(gate('Probe','Z'),'Z')
 assert.equal(gate('NOT','Z'),undefined)
})
test('all hex digits',()=>{for(let i=0;i<16;i++)assert.equal(gate('Digit',i>>3,i>>2&1,i>>1&1,i&1),'0123456789ABCDEF'[i])})
test('clocked characteristic tables',()=>{
 for(const q of [0,1]){
 for(const a of [0,1]){
 assert.equal(next('D',q,a),a)
 assert.equal(next('T',q,a),a^q)
 for(const b of [0,1]){
 assert.equal(next('SR',q,a,b),[q,0,1,null][2*a+b])
 assert.equal(next('JK',q,a,b),[q,0,1,1-q][2*a+b])
 }
 }
 }
})
test('simultaneous capture and falling edge hold',()=>{
 const p=build([['Clock'],['High'],['D',2,1],['D',3,1]])
 for(const q of [[1,0],[1,0],[1,1]]){
 tick(p,p[0]);assert.deepEqual(p.slice(2).map(n=>n.v),q)
 }
 assert.throws(()=>table(p))
})
test('feedback through Q',()=>{
 const p=build([['Clock'],['NOT',3],['D',2,1]])
 tick(p,p[0]);assert.equal(p[2].v,1)
 tick(p,p[0]);tick(p,p[0]);assert.equal(p[2].v,0)
})
test('one branch disconnected',()=>{
 const p=build([['High'],['Bulb',1],['Probe',1]])
 p[1].src[0]=null
 const r=run(p)
 assert.equal(r.values.get(2),undefined);assert.equal(r.values.get(3),1)
})
test('all component types round trip',()=>{
 const parts=types.map((t,i)=>({t,id:i+1,src:Array(count(t)).fill(null),v:0,x:0,y:0,name:t}))
 validate(JSON.parse(JSON.stringify({title:'Parts',version:1,parts})))
})
test('momentary input',()=>{
 const p=build([['Push'],['Bulb',1]])
 assert.equal(run(p,{1:1}).values.get(2),1)
 assert.equal(run(p).values.get(2),0)
})

// Independent pin-order expectations for the component inspector and wiring.
import {pins} from './dist/engine.js'
const layouts={
 Input:'',Push:'',Clock:'',High:'',Low:'',
 Output:'In',Bulb:'In',Digit:'8 4 2 1',Probe:'In',Buffer:'In',NOT:'In',
 AND:'A B',OR:'A B',XOR:'A B',NAND:'A B',NOR:'A B',XNOR:'A B',
 'Tri-State':'Data Enable',SR:'S R CLK',D:'D CLK',JK:'J K CLK',T:'T CLK',
 MUX:'D0 D1 Select',Majority:'A B C',AND3:'A B C',OR3:'A B C',XOR3:'A B C',
 NAND3:'A B C',NOR3:'A B C',XNOR3:'A B C'
}
for(const [t,labels] of Object.entries(layouts))test(t+' pin order and missing pins',()=>{
 assert.ok(types.includes(t))
 const expected=labels?labels.split(' '):[]
 assert.deepEqual(pins(t),expected)
 const n=build([[t,...expected.map(()=>null)]])[0]
 const errors=run([n]).errors
 assert.equal(errors.get(1),expected.length?'Connect '+expected[0]:undefined)
})
const invalid={
 'old version':p=>p.version=0,'bad title':p=>p.title=null,'title overflow':p=>p.title='x'.repeat(61),
 'missing parts':p=>delete p.parts,'empty entry':p=>p.parts[0]=null,
 'fractional id':(p,n)=>n.id=1.2,'zero id':(p,n)=>n.id=0,'large id':(p,n)=>n.id=100000001,
 'label overflow':(p,n)=>n.name='x'.repeat(25),'nonbinary':(p,n)=>n.v=2,
 'null input':(p,n)=>n.v=null,'infinite x':(p,n)=>n.x=Infinity,'outside y':(p,n)=>n.y=-10001,
 'extra pin':(p,n)=>n.src=[null],'missing pin':p=>p.parts[1].src=[],
 'output as driver':p=>p.parts[1].src=[2]
}
for(const [label,modify] of Object.entries(invalid))test('reject '+label,()=>{
 const p={title:'test',version:1,parts:build([['Input'],['Output',1]])}
 modify(p,p.parts[0]);assert.throws(()=>validate(p))
})
for(const [t,src,want] of [
 ['D',[2],1],['T',[2],1],['JK',[2,2],1],['SR',[2,2],null]
]){
 for(const mode of ['rise','fall','other clock'])test(t+' '+mode,()=>{
 const p=build([['Clock'],['High'],[t,...src,1],['Clock']])
 if(mode==='fall')p[0].v=1
 tick(p,p[mode==='other clock'?3:0])
 assert.equal(p[2].v,mode==='rise'?want:0)
 })
}
test('reject fake clock without mutation',()=>{
 const p=build([['Input'],['High'],['D',2,1]])
 assert.throws(()=>tick(p,p[0]));assert.equal(p[2].v,0)
})
test('unwired D samples unknown',()=>{
 const p=build([['Clock'],['D',null,1]])
 tick(p,p[0]);assert.equal(p[1].v,null)
})
test('SR recovers after invalid state',()=>{
 const p=build([['Clock'],['High'],['Input'],['SR',2,3,1]])
 p[2].v=1;tick(p,p[0]);assert.equal(p[3].v,null)
 p[2].v=0;tick(p,p[0]);tick(p,p[0]);assert.equal(p[3].v,1)
})
test('disabled line reaches probe',()=>assert.equal(run(build([['High'],['Low'],['Tri-State',1,2],['Probe',3]])).values.get(4),'Z'))
test('floating bulb reports issue',()=>assert.ok(run(build([['Low'],['Tri-State',1,1],['Bulb',2]])).errors.has(3)))
test('independent branch survives loop',()=>assert.equal(run(build([['NOT',1],['High'],['Output',2]])).values.get(3),1))
test('reverse node order',()=>assert.equal(run([...adder].reverse(),{1:1,2:1}).values.get(6),1))
test('fan out to both NAND pins',()=>assert.deepEqual(table(build([['Input'],['NAND',1,1],['Probe',2]])).rows,[[0,1],[1,0]]))
test('no output',()=>assert.throws(()=>table(build([['High']]))))
test('too many switches',()=>assert.throws(()=>table(build([...Array(11).fill(['Input']),['Output',1]]))))
test('constant only circuit',()=>assert.deepEqual(table(build([['High'],['Output',1]])).rows,[[1]]))
test('clock pin requires clock',()=>assert.match(run(build([['Low'],['D',1,1]])).errors.get(2),/Clock/))

// Build actual netlists, validate their saved form and check all binary stimuli.
function board(){
 const parts=[]
 function add(t,...src){
  const id=parts.length+1
  parts.push({id,t,name:t+' '+id,v:0,x:Math.floor((id-1)/6)*180,y:((id-1)%6)*110,src})
  return id
 }
 function load(){
  return validate(JSON.parse(JSON.stringify({version:1,title:'Circuit',parts}))).parts
 }
 return {add,load}
}
function circuit(name,width,wire,expected){
 test('wired '+name,()=>{
  const {add,load}=board()
  const inputs=Array.from({length:width},()=>add('Input'))
  const outputs=wire(add,...inputs)
  const parts=load()
  for(let i=0;i<2**width;i++){
   const bits=inputs.map((_,j)=>i>>(width-j-1)&1)
   inputs.forEach((id,j)=>parts[id-1].v=bits[j])
   const {values,errors}=run(parts)
   assert.deepEqual([...errors],[],name+' '+bits)
   assert.deepEqual(outputs.map(id=>values.get(id)),expected(...bits),name+' '+bits)
  }
 })
}
const truth={
 Buffer:'01',NOT:'10',AND:'0001',OR:'0111',XOR:'0110',NAND:'1110',NOR:'1000',XNOR:'1001',
 AND3:'00000001',OR3:'01111111',XOR3:'01101001',XNOR3:'10010110',NAND3:'11111110',
 NOR3:'10000000',Majority:'00010111',MUX:'00011011','Tri-State':'Z0Z1'
}
for(const [t,rows] of Object.entries(truth)){
 circuit(t,Math.log2(rows.length),(g,...ins)=>{
  const id=g(t,...ins)
  return [g('Output',id),g('Probe',id)]
 },(...bits)=>{
  const v=rows[parseInt(bits.join(''),2)]
  return Array(2).fill(v==='Z'?v:+v)
 })
}
circuit('hex display',4,(g,...bits)=>[g('Digit',...bits)],(a,b,c,d)=>['0123456789ABCDEF'[8*a+4*b+2*c+d]])
circuit('half subtractor',2,(g,a,b)=>[g('Output',g('XOR',a,b)),g('Bulb',g('AND',g('NOT',a),b))],(a,b)=>[+(a!==b),+(a<b)])
circuit('full subtractor',3,(g,a,b,c)=>{
 const d=g('XOR',a,b)
 return [g('Output',g('XOR',d,c)),g('Output',g('OR',g('AND',g('NOT',a),b),g('AND',g('NOT',d),c)))]
},(a,b,c)=>[(a-b-c)&1,+(a<b+c)])
circuit('full adder',3,(g,a,b,c)=>[g('Output',g('XOR3',a,b,c)),g('Bulb',g('Majority',a,b,c))],(a,b,c)=>[(a+b+c)%2,+(a+b+c>1)])
circuit('4-bit ripple carry with input carry',9,(g,...ins)=>{
 let carry=ins[8]
 const sums=[]
 for(let j=3;j>=0;j--){
  const a=ins[j],b=ins[4+j],p=g('XOR',a,b)
  sums.unshift(g('XOR',p,carry))
  carry=g('OR',g('AND',a,b),g('AND',p,carry))
 }
 return [g('Digit',...sums),g('Bulb',carry)]
},(a,b,c,d,e,f,h,i,k)=>{
 const total=8*(a+e)+4*(b+f)+2*(c+h)+d+i+k
 return [(total%16).toString(16).toUpperCase(),+(total>15)]
})
for(const t of ['NAND','NOR'])circuit(t+' universal gates',2,(g,a,b)=>{
 const invert=x=>g(t,x,x)
 const pair=[invert(g(t,a,b)),g(t,invert(a),invert(b))]
 if(t==='NOR')pair.reverse()
 return [invert(a),...pair].map(id=>g('Output',id))
},(a,b)=>[1-a,a*b,+(a+b>0)])
circuit('2 to 4 decoder',2,(g,a,b)=>{
 const x=g('NOT',a),y=g('NOT',b)
 return [[x,y],[x,b],[a,y],[a,b]].map(p=>g('Bulb',g('AND',...p)))
},(a,b)=>[0,1,2,3].map(i=>+(i===2*a+b)))
circuit('4 to 1 multiplexer',6,(g,a,b,c,d,s,t)=>[g('Output',g('MUX',g('MUX',a,b,t),g('MUX',c,d,t),s))],(a,b,c,d,s,t)=>[[a,b,c,d][2*s+t]])
for(const select of [0,1])circuit('MUX ignores disabled branch '+select,1,(g,a)=>{
 const z=g('Tri-State',a,g('Low'))
 return [g('Output',g('MUX',select?z:a,select?a:z,g(select?'High':'Low')))]
},a=>[a])
for(const [type,sequence] of Object.entries({D:'0101',T:'0110',JK:'0101',SR:'0101'})){
 test('wired '+type+' capture and hold',()=>{
  const {add:g,load}=board(),clk=g('Clock'),a=g('Input')
  const data=[a]
  if(type==='SR'||type==='JK')data.push(g('NOT',a))
  const q=g(type,...data,clk),out=g('Output',q),p=load()
  for(let i=0;i<4;i++){
   p[a-1].v=i%2
   tick(p,p[clk-1])
   assert.equal(run(p).values.get(out),+sequence[i])
   p[a-1].v^=1
   tick(p,p[clk-1])
   assert.equal(run(p).values.get(out),+sequence[i])
  }
 })
}
test('synchronous 4-bit counter including wrap',()=>{
 const {add:g,load}=board(),clk=g('Clock'),a=g('T',g('High'),clk),b=g('T',a,clk)
 const c=g('T',g('AND',a,b),clk),d=g('T',g('AND3',a,b,c),clk)
 const out=g('Digit',d,c,b,a),p=load()
 for(let i=1;i<=32;i++){
  tick(p,p[0]);tick(p,p[0])
  assert.equal(run(p).values.get(out),'0123456789ABCDEF'[i%16])
 }
})
test('push through inverter drives bulb',()=>{
 const p=build([['Push'],['NOT',1],['Bulb',2]])
 for(const state of [0,1,0])assert.equal(run(p,{1:state}).values.get(3),1-state)
})
test('MUX selected floating branch remains unknown',()=>{
 const p=build([['High'],['Low'],['Tri-State',1,2],['MUX',1,3,1],['Output',4]])
 const r=run(p)
 assert.equal(r.values.get(5),undefined)
 assert.ok(r.errors.has(4))
})
test('MUX floating selector stays unknown',()=>{
 const p=build([['High'],['Low'],['Tri-State',1,2],['MUX',1,2,3],['Output',4]])
 assert.equal(run(p).values.get(5),undefined)
})

import {parseCircuit} from './dist/engine.js'
const saved=()=>({version:1,title:'Lab',parts:build([['Input'],['Output',1]])})
for(const field of ['extra','constructor','prototype','__proto__']){
 for(const target of ['project','part'])test('strict '+target+' fields: '+field,()=>{
  const p=saved()
  Object.defineProperty(target==='project'?p:p.parts[0],field,{value:0,enumerable:true})
  assert.throws(()=>parseCircuit(JSON.stringify(p)),/Invalid/)
 })
}
test('limit before parsing',()=>assert.throws(()=>parseCircuit(' '.repeat(262145)),/size/))
test('valid literal label round trip',()=>{
 const p=saved()
 p.parts[0].name='A < B & "C"'
 assert.deepEqual(parseCircuit(JSON.stringify(p)),p)
})
test('maximum four-pin board reloads',()=>{
 const parts=build([['High'],...Array.from({length:399},()=>['Digit',1,1,1,1])])
 const p=parseCircuit(JSON.stringify({...saved(),parts}))
 assert.equal(run(p.parts).values.get(400),'F')
})
test('400-node ring returns an issue',()=>{
 const parts=build(Array.from({length:400},(_,i)=>['NOT',(i+1)%400+1]))
 const r=run(parseCircuit(JSON.stringify({...saved(),parts})).parts)
 assert.equal(r.values.size,400)
 assert.ok([...r.errors.values()].some(v=>v.includes('Feedback loop')))
})

import {pair,camera} from './dist/view.js'
test('pinch midpoint independent of finger order',()=>{
 const a={u:1,v:2},b={u:4,v:6}
 assert.deepEqual(pair(a,b),{u:2.5,v:4,d:5})
 assert.deepEqual(pair(a,b),pair(b,a))
})
test('two finger translation at non-unit zoom',()=>{
 assert.deepEqual(camera({x:7,y:4,scale:2},{u:50,v:70},{u:80,v:50},1),{x:-8,y:14,scale:2})
})
for(const factor of [0.00001,0.5,1.5,8])test('zoom keeps focal point at factor '+factor,()=>{
 const initial={x:-30,y:25,scale:1.25},a={u:200,v:325},b={u:125,v:250}
 const next=camera(initial,a,b,factor)
 assert.ok(next.scale>=.001&&next.scale<=4)
 assert.ok(Math.abs(next.x+b.u/next.scale-initial.x-a.u/initial.scale)<1e-7)
 assert.ok(Math.abs(next.y+b.v/next.scale-initial.y-a.v/initial.scale)<1e-7)
})

test('mixed logic networks agree with a separate bitwise model in either storage order',()=>{
 let seed=173
 const pick=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)%n
 const ops={
  NOT:a=>1-a,Buffer:a=>a,AND:(a,b)=>a&b,OR:(a,b)=>a|b,XOR:(a,b)=>a^b,
  NAND:(a,b)=>1-(a&b),NOR:(a,b)=>1-(a|b),XNOR:(a,b)=>+(a===b),
  AND3:(a,b,c)=>a&b&c,OR3:(a,b,c)=>a|b|c,XOR3:(a,b,c)=>(a+b+c)%2,
  NAND3:(a,b,c)=>1-(a&b&c),NOR3:(a,b,c)=>1-(a|b|c),XNOR3:(a,b,c)=>1-(a+b+c)%2,
  MUX:(a,b,c)=>[a,b][c],Majority:(a,b,c)=>(a&b)|(a&c)|(b&c)
 }
 const types=Object.keys(ops)
 for(let trial=0;trial<500;trial++){
  const list=[['Low'],['High']],expected=[0,1]
  while(list.length<100){
   const t=types[pick(types.length)],op=ops[t]
   const src=Array.from({length:op.length},()=>1+pick(list.length))
   expected.push(op(...src.map(id=>expected[id-1])))
   list.push([t,...src])
  }
  const parts=build(list)
  for(const order of [parts,[...parts].reverse()]){
   const {values,errors}=run(order)
   assert.equal(errors.size,0)
   assert.deepEqual(parts.map(n=>values.get(n.id)),expected)
  }
 }
})
