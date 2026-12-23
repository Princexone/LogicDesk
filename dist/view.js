// All viewport distances are CSS pixels. SVG rasterizes at display resolution.
export function pair(a,b){
 return {u:(a.u+b.u)/2,v:(a.v+b.v)/2,d:Math.max(1,Math.hypot(a.u-b.u,a.v-b.v))}
}
export function camera(view,start,end,factor){
 const scale=Math.max(.001,Math.min(4,view.scale*factor))
 return {scale,x:view.x+start.u/view.scale-end.u/scale,
               y:view.y+start.v/view.scale-end.v/scale}
}
