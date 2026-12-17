const {names,setup,geometry,assess,fresh,run,mass,energy}=require('./model'),fs=require('fs'),assert=require('assert')
let rows=[],err=0,heat=0
function test(a,key,value,t=3600){
 const b=geometry(a),g=assess(a,fresh(a),b),x=run(a,t)
 err=Math.max(err,Math.abs(mass(x)-a.charge));heat=Math.max(heat,Math.abs(energy(x)))
 assert(err<1e-7&&heat<1e-6&&Math.min(...x.line,x.A,x.P,x.G,x.D,x.E,x.L,x.out)>-1e-9)
 const r={layout:a.id,property:key,value,seconds:t,made_g:x.H/1000,returned_g:x.R,first_s:x.first??'',supply_g:x.A,lines_g:x.line.reduce((s,n)=>s+n,0),pod_g:x.P,airborne_g:x.G,collector_g:x.D,receiver_g:x.E,deposited_g:x.L,exit_g:x.out,feed_m:b.lf,drain_m:b.ld,return_m:b.lr,gas_m:b.lg,initialFeedHead_m:g.feedHead,drainHead_m:g.drainHead,feed_g_min:g.feed,drain_g_min:g.drain,return_g_min:g.ret,initial_Pa:g.dp,gas_L:x.liters,triggers:x.hits,heatRemoved_J:x.Q}
 rows.push(r);return r
}
for(let id of 'ABCD'){
 const a=setup(id)
 test(a,'base',0);test(a,'long',0,28800)
 for(let k in a.pos)for(let i of [0,1,2])for(let delta of [-.2,.2]){
 let v=setup(id);v.pos[k][i]=Math.max(i===1?('DE'.includes(k)?.21:.15):-1.8,a.pos[k][i]+delta)
 test(v,k+'XYZ'[i],v.pos[k][i])}
 for(let [k,vs] of Object.entries({charge:[20,160],liquid:[.6,2.4],gas:[2,7],bend:[0,60],lift:[0,1,3],enabled:[0],path:[0,2],capture:[0,50,100],v:[0,2],q:[0,5],pump:[.7],f:[.45,1.6],seal:[0],device:[1],delivery:[0],feedRate:[0],threshold:[120]})){
 if(!a.pos.P&&['lift','enabled','pump'].includes(k))continue
 for(let n of vs){let r=test({...a,[k]:n},k,n)
 if(['seal','device','delivery','feedRate'].includes(k)||k==='v'&&!n)assert(!r.made_g)
 if(['q','capture'].includes(k)&&!n)assert(!r.returned_g)}
 }}
fs.writeFileSync('results.csv',[Object.keys(rows[0]),...rows.map(Object.values)].map(r=>r.join(',')).join('\n'))
console.log(rows.length,err,heat)
