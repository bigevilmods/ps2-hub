const vm=require('node:vm'),assert=require('node:assert/strict')
const code=require('node:fs').readFileSync('ui/intro.js','utf8')
for(const mode of ['full','escape','click','reduced']){
 let removed=false,frame,draws=0
 const events={}
 const listen=(event,handler)=>{events[event]=handler}
 const context=new Proxy({},{get:(_,key)=>key.startsWith('create')?()=>({addColorStop(){}}):(...values)=>{
   for(const n of values)if(typeof n==='number')assert.ok(Number.isFinite(n))
   draws++
 }})
 const mark={style:{}}
 const intro={style:{},remove(){removed=true},addEventListener:listen,querySelector(s){
 return s==='canvas'?{getContext:()=>context}:s==='button'?{focus(){}}:mark
 }}
 const document={getElementById:()=>intro,body:{classList:{add(){},remove(){}}},documentElement:{lang:'pt'},addEventListener:listen}
 vm.runInNewContext(code,{document,matchMedia:()=>({matches:mode==='reduced',addEventListener:listen}),
 window:{addEventListener:listen},requestAnimationFrame:f=>{frame=f},cancelAnimationFrame(){},AbortController,
 setTimeout(){},clearTimeout(){},devicePixelRatio:1,innerWidth:1366,innerHeight:768})
 if(mode==='full'){
 for(const ms of [0,800,1400,2300,3300,3800,4200])frame(ms)
 assert.equal(mark.style.opacity,1)
 assert.ok(draws>1000)
 }else if(mode==='escape')events.keydown({key:'Escape',preventDefault(){},stopPropagation(){}})
 else if(mode==='click')events.click()
 else assert.equal(frame,undefined)
 assert.ok(removed)
 console.log(mode,'OK')
}
