export function shape(t){
 let base=t.replace(/^N(?=AND|OR)/,'').replace('XNOR','XOR')
 let bubble=['NOT','NAND','NOR','XNOR'].includes(t)
 let d=base==='AND'?'M10 2H39A28 28 0 0 1 39 58H10Z':base==='NOT'||base==='Buffer'?'M10 2L67 30L10 58Z':'M6 2Q46 0 67 30Q46 60 6 58Q26 30 6 2Z'
 return '<path d="'+d+'"/>'+(base==='XOR'?'<path fill="none" d="M0 2Q20 30 0 58"/>':'')+(bubble?'<circle cx="72" cy="30" r="5"/>':'')
}
const paths=[
'M-10 90H10L26 74H577L600 51V-10',
'M-10 116H22L38 100H570L592 122L637 77V-10',
'M-10 391H85L131 345H271',
'M-10 417H97L143 371H246',
'M-10 497H113L151 459H246L284 497H329',
'M-10 521H123L159 485H234L274 525H417',
'M-10 752H104L163 693H466L524 751V910',
'M-10 775H114L169 720H449L497 768V910',
'M665 910V753L708 710H724L806 792H1450',
'M691 910V765L712 744L786 818H1450',
'M1450 503H1320L1278 545H1184',
'M1450 477H1308L1266 519H1160',
'M1450 339H1302L1254 387H1194',
'M1450 314H1290L1243 361H1169',
'M1450 147H1340L1291 196H1052L990 134H851L810 93V-10',
'M1450 121H1328L1278 171H1064L1002 108H864L837 81V-10',
'M681 -10V129L721 169H809L853 213H940',
'M599 910V831L650 780V696L601 647H480'
]
const svg=(cls,box,body)=>'<svg class="'+cls+'" viewBox="'+box+'">'+body+'</svg>'
function note(truth){
 const paper=Array.from({length:65},(_,i)=>i*4+','+(191-Math.random()*5)).join(' ')
 return svg(truth?'note truth':'note formula','-10 -25 280 230',`
 <defs><pattern id="grid${truth}" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#efede3"/><path d="M14 0H0V14" fill="none" stroke="#bcbebc" stroke-width=".7"/></pattern></defs>
 <polygon fill="url(#grid${truth})" points="0,0 256,0 ${paper.split(' ').reverse().join(' ')}"/>
 <path d="M78 -14l4 5-5 5 4 6-3 4 3 4-2 7h101l-3-5 4-6-3-6 3-5-3-4 3-5Z" fill="#bcb6a6" opacity=".8"/>
 <g fill="#1f2330" font-size="24" text-anchor="middle">${truth?`
 <text x="128" y="42">XOR gate</text><path d="M44 78Q118 76 208 79M96 53L94 174M151 52L153 174" stroke="#242938" stroke-width="1.5" fill="none"/>
 ${['ABY','000','011','101','110'].map((r,i)=>[...r].map((v,j)=>'<text x="'+(67+j*57)+'" y="'+(72+i*24)+'">'+v+'</text>').join('')).join('')}`:`
 <text x="128" y="45" font-size="26">De Morgan's Law</text>
 <path d="M42 51Q128 48 218 52M43 87L98 86M150 86H166M195 86H209M41 137L98 136M152 136H167M195 136H211" fill="none" stroke="#262633" stroke-width="1.6"/>
 <text x="49" y="111" font-size="27">A</text><text x="71" y="111" font-size="27">·</text><text x="93" y="111" font-size="27">B</text><text x="126" y="111" font-size="27">=</text><text x="158" y="111" font-size="27">A</text><text x="181" y="111" font-size="27">+</text><text x="203" y="111" font-size="27">B</text><text x="49" y="161" font-size="27">A</text><text x="71" y="161" font-size="27">+</text><text x="93" y="161" font-size="27">B</text><text x="126" y="161" font-size="27">=</text><text x="158" y="161" font-size="27">A</text><text x="181" y="161" font-size="27">·</text><text x="203" y="161" font-size="27">B</text>`}</g>`)
}
function sketch(t){
 return svg('sketch '+t,'-70 -55 225 145',`<g stroke="#eee" fill="none" stroke-width="1.7" stroke-linecap="round"><path d="M-37 16H${t==='AND'?10:14}M-37 44H${t==='AND'?10:14}M67 30H116"/>${shape(t)}
 <path d="M84 -30 Q101 -8 68 7l5 -9 M68 7l11 1"/></g>
 <g fill="#eee" font-size="19"><text x="-56" y="21">A</text><text x="-56" y="50">B</text><text x="124" y="36">Y</text><text x="4" y="-27">${t} gate</text></g>`)
}
export function decorate(el){
 el.innerHTML='<svg class="traces" viewBox="0 0 1440 900" preserveAspectRatio="none">'+paths.map((d,i)=>{
 const last=d.match(/H(\d+)$/);const x=last?.[1]??-20,y=d.match(/-?\d+/g).at(-2)
 return `<path d="${d}" stroke="#fff" opacity=".24" fill="none" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="4" stroke="#aaa" fill="black"/><g><animateMotion path="${d}" rotate="auto" dur="${24+i%6*4}s" begin="-${i*7+4}s" repeatCount="indefinite"/>${i%2?'<circle r="3" fill="white"/>':'<g transform="scale(.32) translate(-38 -30)" stroke="#ddd" fill="black" stroke-width="3">'+shape(['NOT','AND','XOR','OR'][i/2%4])+'</g>'}</g>`
 }).join('')+'</svg>'+note(true)+note(false)+sketch('AND')+sketch('XOR')
}
