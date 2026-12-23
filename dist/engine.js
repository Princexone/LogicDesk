export const groups={
 'Input controls':['Input','Push','Clock','High','Low'],
 'Output controls':['Output','Bulb','Digit','Probe'],
 'Logic gates':['Buffer','NOT','AND','NAND','OR','NOR','XOR','XNOR','Tri-State'],
 'Flip-flops':['SR','D','JK','T'],
 'Other':['MUX','Majority','AND3','OR3','XOR3','NAND3','NOR3','XNOR3']
}
export const types=Object.values(groups).flat()
export const memory=t=>groups['Flip-flops'].includes(t)
export const sink=n=>groups['Output controls'].includes(n.t)
export const pins=t=>{
 if(groups['Input controls'].includes(t))return []
 if(memory(t))return [...t,'CLK']
 if(t==='Digit')return ['8','4','2','1']
 if(t==='Tri-State')return ['Data','Enable']
 if(t==='MUX')return ['D0','D1','Select']
 if(t==='Majority'||t.endsWith('3'))return ['A','B','C']
 if(['Buffer','NOT','Output','Probe','Bulb'].includes(t))return ['In']
 return ['A','B']
}
export const count=t=>pins(t).length
const bit=v=>v===0||v===1
export function gate(t,...args){
 const [a,b,c]=args
 if(t==='High')return 1
 if(t==='Low')return 0
 if(t==='Tri-State'&&b===0)return 'Z'
 if(t==='Output'||t==='Probe')return a
 // A disabled driver on the unselected branch cannot affect the routed bit.
 if(t==='MUX'){
  const selected=c?b:a
  return bit(c)&&bit(selected)?selected:undefined
 }
 const data=args.slice(0,count(t))
 if(data.length!==count(t)||!data.every(bit))return undefined
 switch(t){
 case 'Digit':return parseInt(data.join(''),2).toString(16).toUpperCase()
 case 'Majority':return +(a+b+c>=2)
 case 'AND3':case 'AND':return +data.every(Boolean)
 case 'OR3':case 'OR':return +data.some(Boolean)
 case 'NOT':return 1-a
 case 'XOR3':case 'XOR':return data.reduce((v,x)=>v^x)
 case 'XNOR3':case 'XNOR':return 1-data.reduce((v,x)=>v^x)
 case 'NOR3':case 'NOR':return +!data.some(Boolean)
 case 'NAND3':case 'NAND':return +!data.every(Boolean)
 case 'Tri-State':case 'Buffer':case 'Bulb':return a
 }
}
// Version 1 stores one source per pin, at most four pins per part.
const projectFields=['version','title','parts']
const partFields=['id','t','name','x','y','v','src']
function exactRecord(value,fields){
 return value!==null && typeof value==='object' &&
  Object.getPrototypeOf(value)===Object.prototype &&
  Object.keys(value).length===fields.length &&
  fields.every(key=>Object.hasOwn(value,key))
}
export function parseCircuit(raw){
 // Limit UTF-16 code units before parsing, including whitespace.
 if(typeof raw!=='string'||raw.length>262144)throw Error('Invalid circuit size')
 return validate(JSON.parse(raw))
}
export function validate(p){
 if(!exactRecord(p,projectFields)||p.version!==1||typeof p.title!=='string'||p.title.length>60||!Array.isArray(p.parts)||p.parts.length>400)throw Error('Invalid project or over 400 parts')
 const ids=new Map()
 for(const n of p.parts){
 if(!exactRecord(n,partFields)||!types.includes(n.t)||!Number.isSafeInteger(n.id)||n.id<1||n.id>1e8||ids.has(n.id)||typeof n.name!=='string'||n.name.length>24||!(bit(n.v)||memory(n.t)&&n.v===null)||![n.x,n.y].every(x=>Number.isFinite(x)&&Math.abs(x)<=10000)||!Array.isArray(n.src)||n.src.length!==count(n.t))throw Error('Invalid component')
 ids.set(n.id,n)
 }
 for(const n of p.parts)for(const i of n.src)if(i!==null&&(!ids.has(i)||sink(ids.get(i))))throw Error('Invalid wire')
 return p
}
export function run(parts,inputs={}){
 const values=new Map(),active=new Set(),nodes=new Map(parts.map(n=>[n.id,n])),errors=new Map()
 function visit(id){
 if(id===null)return
 if(active.has(id)){errors.set(id,'Feedback loop — disconnect a wire');return}
 if(values.has(id))return values.get(id)
 active.add(id)
 const n=nodes.get(id)
 if(n.src.includes(null))errors.set(id,'Connect '+pins(n.t)[n.src.indexOf(null)])
 let result
 if(memory(n.t)){
  result=n.v??undefined
  if(!errors.has(id)&&nodes.get(n.src.at(-1))?.t!=='Clock')errors.set(id,'Wire CLK directly to Clock')
  if(n.v===null)errors.set(id,'Unknown Q — reset or clock valid data')
 }else if(['Input','Push','Clock'].includes(n.t))result=inputs[id]??(n.t==='Push'?0:n.v)
 else result=gate(n.t,...n.src.map(visit))
 if(result===undefined&&!errors.has(id))errors.set(id,'Check unknown or floating input')
 active.delete(id);values.set(id,result);return result
 }
 parts.forEach(n=>visit(n.id))
 return {values,errors}
}
// All Q outputs sample the same pre-edge snapshot. Null denotes an unknown bit.
export function next(t,q,a,b){
 if(!bit(a)||(['SR','JK'].includes(t)&&!bit(b)))return null
 if(t==='D')return a
 if(t==='T')return a?(bit(q)?1-q:null):q
 if(a&&b)return t==='JK'&&bit(q)?1-q:null
 return a?1:b?0:q
}
export function tick(parts,clock,inputs={}){
 if(clock?.t!=='Clock'||!parts.includes(clock)||!bit(clock.v))throw Error('Select a clock in this circuit')
 if(clock.v===0){
 const {values}=run(parts,inputs)
 for(const n of parts)if(memory(n.t)&&n.src.at(-1)===clock.id)
 n.v=next(n.t,n.v,...n.src.slice(0,-1).map(id=>values.get(id)))
 }
 clock.v^=1
}
export function table(parts){
 if(parts.some(n=>memory(n.t)||n.t==='Clock'))throw Error('Clocked circuits depend on stored state. Step the clock to inspect Q.')
 const ins=parts.filter(n=>['Input','Push'].includes(n.t)),outs=parts.filter(sink)
 if(!outs.length)throw Error('Add an output or probe first.')
 if(run(parts).errors.size)throw Error('Fix the highlighted circuit issues first.')
 if(ins.length>10)throw Error('Tables support up to 10 input switches.')
 return {cols:[...ins,...outs],rows:Array.from({length:2**ins.length},(_,i)=>{
 const bits=ins.map((_,j)=>i>>(ins.length-j-1)&1)
 const {values}=run(parts,Object.fromEntries(ins.map((n,j)=>[n.id,bits[j]])))
 return [...bits,...outs.map(n=>values.get(n.id)??'?')]
 })}
}
