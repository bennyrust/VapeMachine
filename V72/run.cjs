const fs=require('fs'),D=require('./basis.json'),M=require('./engine.js')(D),assert=require('assert/strict')
const fmt=v=>typeof v=='number'?Number(v.toPrecision(12)):v
function csv(name,data){
 const keys=[...new Set(data.flatMap(z=>Object.keys(z)))]
 const t=a=>a.map(v=>v==null?'':String(fmt(v)).includes(',')?JSON.stringify(fmt(v)):fmt(v)).join(',')
 fs.writeFileSync(name+'.csv',[t(keys),...data.map(z=>t(keys.map(k=>z[k])))].join('\n')+'\n')
}
const probes={
 reference:{},'transport limited':{mixed:true},'no capture':{capture:0},'perfect fraction':{capture:1},
 'narrow return':{ID:2.1},'narrow feed':{feedID:2.1},'smaller passage loss':{extra:.5,crack:500},
 'high suction':{drive:8000},'low drive':{drive:1000},'weak return':{boost:1500},
 'receiver gas 1 mL':{receiverGas:1000},'receiver gas 0.5 mL':{receiverGas:500},'storage stiffness':{rigid:true,bagSlope:10},
 'stiff weak coupling':{rigid:true,bagSlope:10,isolation:0},'stiff strong coupling':{rigid:true,bagSlope:10,isolation:1},
 'pulse heat':{thermal:2},'warm split':{bulkHeat:10},'warm rigid':{bulkHeat:10,rigid:true},
 'zero buffer drive':{fillBoost:0,lift:0},'5 unit shot':{stroke:'mcp'},'25 unit shot':{stroke:'lee'},'double buffer':{local0:60},
 'lower seat head':{level:10},'lower leakage bound':{leak:3000},'high entry threshold':{entry:600},
 'sparse':{period:450},'long pulse':{duration:10},'crowded':{duration:5,period:5.5,seconds:90},
 'dry sensor failure':{fault:'sensor'},'gas loss':{fault:'gas-loss'},'loading':{fault:'load'},'isolation fault':{rigid:true,fault:'stuck'},
 'blocked':{fault:'block'},'missed batch':{fault:'miss'},'slow transfer':{limit:.025},'slow feed through':{fillBoost:600,feedID:2.1},
 'add receiver gas 2 mL':{receiverGas:2000},'bag pressure retention':{bagSlope:10},'stiff no loss':{rigid:true,capture:1},
 'fast sequence':{period:30},'slow sequence':{period:300},'trigger high':{onset:1050},'high residual':{release:25}
}
probes['longer line and crack']=probes['smaller passage loss'];delete probes['smaller passage loss']
let rows=[],check=[],history=[],traces=[],conv=[],dry=[],threshold=[],e=[]
function result(id,c){
 let z=M.run({...c,id}),r=z.r
 assert(r.peakErr<.0001&&r.peakGasErr<1e-7&&r.wetRelease===false)
 assert(Math.abs(r.swallowed-r.transferred-r.bowl-r.tank)<1e-5)
 assert(Math.abs(r.drawn-r.swallowed-r.air-r.wall)<.0001)
 assert(Math.abs(r.drawn+r.deficit-r.attemptVolume)<1e-5)
 return z
}
for(let id of D.cases){
 for(let [probe,p] of Object.entries(probes)){
  if(p.bagSlope&&!p.rigid&&!'CD'.includes(id[0])||probe=='stiff no loss'&&'CD'.includes(id[0]))continue
  if(id[0]!='G'&&p.bulkHeat)continue
  if(id[2]!='B'&&(p.receiverGas||p.fault=='miss'))continue
  if(id[0]!='C'&&p.stroke||id[0]!='C'&&p.local0)continue
  if(!'EG'.includes(id[0])&&(p.isolation!==undefined||p.fault=='stuck'||probe=='slow feed through'))continue
  if(id[2]=='G'&&p.boost!==undefined||'DF'.includes(id[0])&&p.fillBoost!==undefined)continue
  if(id[0]=='D'&&p.level!==undefined)continue
  let z=result(id,p)
  rows.push({probe,...z.r})
 }
 for(let step of [.1,.05,.025,.0125]){
   const {r}=result(id,{step,rest:40*step,seconds:1800})
   conv.push({step,...r})
 }
 let ex=result(id,{seconds:900,trace:true})
 e.push(...ex.events.map(p=>({id,...p})))
 traces.push(...ex.trace.filter((p,i)=>i%4==0).map(p=>({id,...p})))
 for(let gap of [30,60,150,300])for(let lim of [.025,.05,.1,.25,1]){
   let rr=result(id,{period:gap,limit:lim,seconds:3600}).r
   threshold.push({period:gap,limit:lim,...rr})
 }
}
csv('experiments',rows);csv('resolution',conv);csv('events',e);csv('traces',traces);csv('burden',threshold)
fs.writeFileSync('probes.json',JSON.stringify({base:M.base,probes},null,2))
fs.writeFileSync('daily.json',JSON.stringify(rows.filter(r=>r.probe=='reference')))
for(let [key,a] of Object.entries(D.curves))for(let [kPa,Q,grid] of a){
 assert(Math.abs(M.dry(key,kPa)[0]-Q)<1e-12)
 dry.push({key,kPa,Q,halfGrid:grid,boundary:kPa<0?'discharge at reference':'inlet at reference',combined_load_credit:'NONE'})
}
csv('dry-only',dry)
console.log(rows.length,'day or fault screens,',threshold.length,'hour screens,',conv.length,'refinement cases. Endurance running.')
for(let id of D.cases){
 let z=result(id,{day:90})
 for(let h of z.checkpoints)check.push({id,...h})
 history.push(z.r)
 console.log(id,z.r.seconds,z.r.fresh.toFixed(3),z.r.peakErr)
}
csv('endurance',check);csv('end-state',history)
console.log('Done. No acceptance records.')

