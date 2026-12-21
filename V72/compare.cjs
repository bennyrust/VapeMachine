const fs=require('fs'), assert=require('node:assert/strict')
const data=require('./basis.json'), create=require('./engine.js'),ref=require('./daily.json')
const scenes=require('./scenes.json'), lengths={}, rows=[],daily=[]
const save=(s,t)=>fs.writeFileSync(s,t)
const near=(a,b,eps=.000001)=>assert(Math.abs(a-b)<eps,[a,b])
const check=(a,b)=>near(Math.hypot(...a.map((n,i)=>n-b[i])),0)
for(let id of data.cases){
 const [a,m]=id.split('-'),s=scenes[id],src=data.legs[a],ps=s.segments
 assert(s.id===id&&ps.length===({G:1,P:2,B:3})[m])
 assert(s.check.detached.length===0&&s.check.hits.length===0&&s.check.coverage.every(x=>Math.abs(x)<.999))
 near((s.D[1]-s.S[1])*1000,src.fall)
 check(ps[0].from,s.D);check(ps.at(-1).to,s.S)
 if(m==='B'){
  near((s.D[1]-ps[0].to[1])*1000,src.z1)
  near((ps[1].from[1]-s.S[1])*1000,src.z2)
  near((ps[0].to[1]-ps[1].from[1])*1000,121)
  near(ps[0].to[0],s.receiver[0]);near(ps[0].to[2],s.receiver[2])
  near(ps[1].from[1],s.receiver[1]);near(Math.hypot(...s.receiver.map((n,i)=>n-ps[1].from[i])),a==='C'||a==='D'?.04:.071)
  assert(ps[0].rise<1e-6)
 }else assert(!s.receiver)
 if(m!=='G'){
  const d=a==='D'?1:-1
  check(ps.at(-2).to,s.pump.map((n,i)=>i===0?n-d*.045:n))
  check(ps.at(-1).from,s.pump.map((n,i)=>i===0?n+d*.045:n))
 }else {assert(!s.pump);if('CDF'.includes(a))assert(ps[0].rise<.00001)}
 let db=structuredClone(data);Object.assign(db.legs[a],s.lengths)
 const model=create(db),orig=create(data).run({id}).r,saved=ref.find(r=>r.id===id)
 assert.equal(saved.probe,'reference');for(let k of Object.keys(orig))assert(orig[k]===saved[k],k)
 const r=model.run({id}).r
 assert(!r.wetRelease&&r.peakErr<.0001&&r.peakGasErr<1e-8)
 near(r.drawn,r.air+r.wall+r.bowl+r.tank+r.transferred)
 near(r.prime0/1000,Math.PI*4*Object.values(s.lengths).reduce((a,b)=>a+b,0))
 for(let ID of [2.1,4]){
  const z=model.run({id,ID,seconds:900,trace:true});assert(z.r.peakErr<1e-5)
  assert(z.trace.every(x=>!(x.drain>0&&x.arrival>0)))
  assert.equal(model.run({id,ID,seconds:900,capture:0}).r.transferred,0)
  assert.equal(model.run({id,ID,seconds:900,drive:0}).r.drawn,0)
  assert.equal(model.run({id,ID,seconds:900,fault:'block',faultAt:1}).r.transferred,0)
 }
 daily.push(r);lengths[id]=s.lengths
 rows.push([id,src.fall,m==='B'?src.L1+src.L2:src.L,s.lengths.L||s.lengths.L1+s.lengths.L2,s.lengths.L1||'',s.lengths.L2||'',ps.reduce((v,p)=>v+p.rise,0)*1000,orig.prime0/1000,r.prime0/1000,orig.transferred,r.transferred,r.deficit,r.firstIssue||'none',r.fresh,'NO'])
}
save('lengths.json',JSON.stringify(lengths,null,2))
save('drawn-day.json',JSON.stringify(daily))
save('routes.csv','case,net_fall_mm,study_m,drawn_m,drawn_first_m,drawn_second_m,rising_sections_mm,study_prime_mL,drawn_prime_mL,study_moved_uL,drawn_moved_uL,drawn_deficit_uL,drawn_first_exception,after_prime_uL,qualified\n'+rows.map(r=>r.join(',')).join('\n')+'\n')
console.log('15 connected layouts checked. All study reference rows reproduced. 15 routed day runs, two return bores and 90 fault/limit runs passed. No physical qualification.')

