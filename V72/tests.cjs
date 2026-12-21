const M=require('./engine.js')(require('./basis.json')),D=require('./basis.json'),assert=require('assert/strict')
const close=(x,y,t=1e-7)=>assert(Math.abs(x-y)<=t,[x,y,t])
let g=M.gas(0,0,0,100,true,M.base,1)
close(g.high,1000);close(g.low,-1000);close(g.q,2);close(g.tap,1000)
const drop=M.gas(g.shift,0,0,Math.log(10)*.5,false,M.base,1)
close(drop.tap,100);close(drop.high,-drop.low)
let warm=M.gas(0,0,2,60,false,M.base,1)
close(warm.high,100000*2/293.15);close(warm.q,0)
for(let id of D.cases){
 let {r,trace}=M.run({id,trace:true,seconds:600})
 for(let w of trace){
  close(w.residual,0,1e-5)
  close(w.drawn,w.air+w.wall+w.bowl+w.tank+w.transferred,1e-6)
  if(id.endsWith('B'))assert(!(w.drain>0&&w.arrival>0))
 }
 assert.equal(M.run({id,seconds:500,capture:0}).r.transferred,0)
 assert.equal(M.run({id,drive:0,seconds:600}).r.drawn,0)
 assert.equal(M.run({id,seconds:600,fault:'sensor'}).r.stopReason,'Sensor loss')
 assert.equal(M.run({id,seconds:600,fault:'block',faultAt:1}).r.transferred,0)
 assert(!r.wetRelease)
}
let y=M.run({seconds:150,capture:0,trace:true})
let ta=-Math.log(.5)/6,expected=5-ta+Math.log(10*(1-Math.exp(-30)))/2
close(y.events[0].onset,ta);close(y.r.drawn,expected)
close(M.rigid(90000,90100,10000,20,1151.6),100000/99)
close(M.rigid(90000,90000,10000,30,1145.3),100000*(303.15/293.15*10000/(100000-90000*1151.6/1145.3)-1))
let result=o=>M.run({seconds:1800,...o}).r
assert(result({receiverGas:1000}).stopReason);assert(result({receiverGas:2000}).transferred>0)
assert(result({id:'C-G'}).deficit>0);close(result({id:'C-G',local0:60}).deficit,0)
assert(result({id:'F-B',fault:'miss'}).highBowl>result({}).highBowl)
assert(result({id:'F-G',drive:8000}).minDrive<0)
assert(result({id:'D-G',leak:3000}).stopReason=='Idle leakage')
assert(result({id:'E-P',boost:0}).transferred==0)
assert(result({period:5.5,seconds:50}).unreleased>0)
assert(result({fault:'gas-loss'}).active==3)
assert(result({mixed:true}).transferred<result({}).transferred)
assert(result({capture:1}).wall<1e-7)
assert(result({id:'E-B',rigid:true,fault:'stuck'}).lowSeat!=result({id:'E-B',rigid:true}).lowSeat)
assert(M.run({id:'G-B',rigid:true,bulkHeat:10,seconds:1800}).r.peakBulk>8000)
assert.equal(M.dry('820',95),null);assert.equal(M.dry('05',-11),null)
for(let o of [{capture:2},{ID:3},{id:'F-Z'},{step:0},{receiverGas:5},{bulkHeat:50},{stroke:'none'},{arbitrary:1}])assert.throws(()=>M.run(o))
for(let h of [0,1,10,60]){
 let r=M.run({day:2,topup:h}).r
 close(r.added,h);close(r.peakErr,0,.00001)
}
console.log('PASS. Gas and draw solutions, mass by compartment, two-leg isolation, feedback, limiting cases, faults, bounds and no wet release.')

