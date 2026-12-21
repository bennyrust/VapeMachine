'use strict'
// V72 • Closed carrier circuit and liquid-equivalent ledger. No device command path.
// G / P / B = direct, assisted direct, isolated receiver. Cold reference unless stated.
function model72(DB){
 const P0=100000,T0=293.15,HOUR=3600,eps=1e-8
 const base={id:'F-B',day:1,seconds:0,period:150,duration:5,step:.05,rest:2,overnight:60,
   drive:3000,Rpump:500,Rseat:500,Rfilter:500,loading:1,Vgas:100,onset:500,release:100,
   rate:1,cut:8,capture:.85,mixed:false,settle:20,thermal:0,bulkHeat:0,rigid:false,gasPocket:10000,
   bagSlope:0,bulk0:90000,level:50,feedID:4,fillBoost:1000,stroke:'knf',lift:13000,
   isolation:.25,local0:30,leak:4000,entry:0,capacity:30,ID:4,boost:4000,limit:1,crack:0,
   batch:10,receiverGas:0,reset:2,extra:0,preload:0,trackPrime:true,trace:false,
   fault:'none',faultAt:4,stop:true,topup:0}
 function liquid(T){
  if(!(T>=20-1e-8&&T<=40+1e-8))throw Error('Outside reference data')
  let j=Math.min(3,Math.max(0,Math.floor((T-20)/5))),a=DB.prop[j],b=DB.prop[j+1],w=(T-a[0])/5
  return {rho:a[1]+w*(b[1]-a[1]),mu:a[2]+w*(b[2]-a[2])}
 }
 function K(mu,L,d){return 128e0*mu*L/(Math.PI*d**4)} // mPa s, m, mm, Pa per µL/s
 function H(rho,z){return .00980665*rho*z}
 function charge(L,d){return Math.PI*d*d*L*250}
 function rigid(v0,v,gas,T,rho){const pocket=gas+v0-v*DB.prop[0][1]/rho
  if(!(pocket>0))throw Error('No positive headspace')
  return P0*((1+(T-20)/T0)*gas/pocket-1)
 }
 function dry(key,kPa){let a=DB.curves[key];if(!a||kPa<a[0][0]||kPa>a.at(-1)[0])return null
  let j=Math.max(1,a.findIndex(r=>r[0]>=kPa)),[x,y]=a[j-1],[b,c,u]=a[j]
  return [y+(c-y)*(kPa-x)/(b-x),u]}
 // Standard mL of gas shifted from low to high. Exact frozen-coefficient relaxation.
 function gas(x,wet,T,dt,running,c,factor){
  const scale=P0*(1+T/T0),A=scale/c.Vgas,B=scale/(c.Vgas-wet/1000)
  const R=c.Rseat+c.Rfilter*factor*(1+c.loading*wet/c.capacity),C=A+B
  const eq=(running?c.drive*R/(R+c.Rpump):0),tau=1/(C*(1/R+(running?1/c.Rpump:0)))
  const dp0=A*(c.Vgas+x)-B*(c.Vgas-x)
  const dp=eq+(dp0-eq)*Math.exp(-dt/tau)
  const shift=(dp-(A-B)*c.Vgas)/C
  const high=A*(c.Vgas+shift)-P0, low=B*(c.Vgas-shift)-P0
  const q=dp/R, tap=q*c.Rseat
  return {shift,high,low,q,tap,tap0:dp0*c.Rseat/R,target:eq*c.Rseat/R,airway:high-tap,dp,tau}
 }
 function run(opts={}){
  for(let k of Object.keys(opts))if(!(k in base))throw Error('Unknown input '+k)
  let c={...base,...opts}
  if(!DB.cases.includes(c.id)||!DB.shots[c.stroke])throw Error('Unknown case')
  for(let [k,v] of Object.entries(base))if(typeof v==='number'&&(!Number.isFinite(c[k])||c[k]<0))throw Error(k)
  if(![2.1,4].includes(c.ID)||![2.1,4].includes(c.feedID)||c.capture>1||c.isolation>1||c.onset<=c.release||c.period<=c.duration||c.day>90||!Number.isInteger(c.day)||!c.day||c.bulkHeat>20||c.thermal>20||c.duration<=0||c.rate<=0||c.Vgas*1000<=c.capacity||c.seconds>28800||c.batch<=0||c.gasPocket<=0||c.step<=0||c.rest<=0||c.overnight<=0||c.receiverGas>0&&c.receiverGas<=c.batch||!['none','block','sensor','zero','stuck','load','miss','gas-loss'].includes(c.fault))throw Error('Invalid challenge')
  for(let k of ['Rseat','Rfilter','Rpump','settle','capacity','local0','bulk0'])if(c[k]<=0)throw Error(k)
  const [a,m]=c.id.split('-'),l=DB.legs[a],bag='CD'.includes(a),split='EG'.includes(a),local=a!='F'&&a!='D',batch=m=='B'
  let bulk=c.bulk0,localVol=local?c.local0:0,bowl=0,air=0,wall=0,spill=0,tank=0,
    prime=c.trackPrime?charge((batch?l.L1+l.L2:l.L)+c.extra,c.ID):0
  const prime0=prime,initial=bulk+localVol+prime0
  let phase='fill',resetAt=0,mode=false,age=0,x=0,heat=0,Tbulk=20,activeFault=false,
    last=-1,attempt=0,started=false,tripped=false,t=0,delivered=0,gross=0,replenished=0,feedDebt=0,
    add=0,remainingShot=0,missedOnce=false,completed=0,first=-1,unreleased=false
  const trace=[],checkpoints=[],events=[]
  let stats={id:c.id,scheduled:0,active:0,missed:0,restarts:0,cutoffs:0,unreleased:0,lowestPeak:Infinity,peakGas:0,minGas:0,peakFlow:0,preTap:0,
    lowSeat:Infinity,idleSeat:-Infinity,peakSeat:-Infinity,minDrive:Infinity,minOut:Infinity,peakBulk:-Infinity,minBulk:Infinity,stallS:0,
    minFillWindow:Infinity,highBowl:0,highReceiver:0,events:0,emptyS:0,peakT:20,swallowed:0,maxShot:0,blockedOut:0,attemptVolume:0,minFeed:Infinity,firstIssue:'',firstTime:null,
    stopReason:'',peakErr:0,peakGasErr:0,firstDelivery:null,firstFresh:null,maxGap:0,wetRelease:false}
  let r=stats,peak=0,lastEvent=0,activeSecs=0,cycle=null,now=0
  function issue(msg,stop=false){
   if(!r.firstIssue){r.firstIssue=msg;r.firstTime=now}
   if(stop&&c.stop&&!tripped){tripped=true;r.stopReason=msg}
  }
  function close(){
   if(!cycle)return
   r.lowestPeak=Math.min(r.lowestPeak,peak)
   if(!started){r.missed++;issue('No onset')}
   if(mode){r.unreleased++;issue('No release')}
   cycle.peakTap=peak;cycle.activated=started;cycle.drawn=gross-cycle.drawn;cycle.returned=delivered-cycle.returned;cycle.finalBowl=bowl;cycle.finalTank=tank
   if(c.trace)events.push(cycle)
   cycle=null
  }
  function inventory(){
   const residual=initial+add-bulk-localVol-wall-air-bowl-tank-spill-prime0
   r.peakErr=Math.max(r.peakErr,Math.abs(residual))
   const fresh=delivered-prime0
   return {stock:bulk,local:localVol,air,wall,bowl,tank,leak:spill,drawn:gross,transferred:delivered,primeLeft:prime,fresh:Math.max(0,fresh),added:add,feed:replenished,residual}
  }
  // Microscale time for gas and switches. Slow steps occur only during quiet holds.
  function advance(end,on,night){
   while(!tripped&&t<end-1e-8){
    let busy=on||mode||age>0||Math.abs(x+bowl/2000)>.0015||phase!='fill'||remainingShot>eps||bowl>.0001||air>.005||local&&localVol<c.local0-.0001&&split
    let dt=Math.min(end-t,on||mode||Math.abs(x+bowl/2000)>.0015||remainingShot>eps&&!night||phase!='fill'&&!night?c.step:busy?Math.min(c.rest,night?5:.5):night?c.overnight:c.rest)
    if(phase=='reset'&&resetAt>t)dt=Math.min(dt,resetAt-t)
    now=t+dt
    const fl=activeFault?c.fault:'none'
    if(fl=='sensor'){now=t;issue('Sensor loss',true);if(tripped)break}
    // Thermal offsets are bounded imposed boundary conditions, with 30 s and 120 s time constants.
    heat+=((mode?c.thermal:0)-heat)*(-Math.expm1(-dt/30))
    Tbulk+=((20+(a=='G'&&!night?c.bulkHeat:0))-Tbulk)*(-Math.expm1(-dt/120))
    let g=gas(x,bowl,heat,dt,on&&fl!='gas-loss',c,fl=='load'?20:1)
    x=g.shift
    r.peakGasErr=Math.max(r.peakGasErr,Math.abs(((g.high+P0)*c.Vgas+(g.low+P0)*(c.Vgas-bowl/1000))/(P0*(1+heat/T0))-2*c.Vgas))
    const f=liquid(Tbulk),cold=DB.prop[0],k0=K(cold[2],1,c.ID)
    let gasB=bag?c.bagSlope*(bulk-c.bulk0):c.rigid?rigid(c.bulk0,bulk,c.gasPocket,Tbulk,f.rho):0
    let dh=bag?0:(bulk*cold[1]/f.rho-c.bulk0)/(a=='F'?4000:1000)
    let bh=gasB+H(f.rho,dh),coup=fl=='stuck'?1:c.isolation
    let seat0=a=='D'?gasB+H(cold[1],l.feed):a=='F'?bh+H(cold[1],c.level):
       H(cold[1],c.level+(localVol-c.local0)/10)+(split?coup*bh:0)
    let seat=seat0-g.airway+c.preload
    r.peakBulk=Math.max(r.peakBulk,gasB);r.minBulk=Math.min(r.minBulk,gasB)
    r.peakT=Math.max(r.peakT,20+heat,Tbulk)
    r.peakGas=Math.max(r.peakGas,g.high,g.low);r.minGas=Math.min(r.minGas,g.high,g.low)
    r.peakFlow=Math.max(r.peakFlow,g.q);peak=Math.max(peak,g.tap)
    r.peakSeat=Math.max(r.peakSeat,seat)
    // Locate crossings analytically on the frozen gas trajectory to avoid quantized dose bias.
    let begin=0,finish=dt,closing=false
    if(g.tap0<=c.release){mode=false;age=0;unreleased=false}
    if(!mode&&!unreleased&&Math.max(g.tap,g.tap0)>=c.onset){
     if(g.tap0<c.onset)begin=Math.max(0,Math.min(dt,-g.tau*Math.log((c.onset-g.target)/(g.tap0-g.target))))
     mode=true
     if(!started){started=true;r.active++;if(cycle)cycle.onset=t+begin-cycle.start;r.maxGap=Math.max(r.maxGap,t+begin-lastEvent);lastEvent=t+begin}
     else r.restarts++
    }
    if(mode&&g.tap<=c.release&&g.tap0>c.release){
     finish=Math.min(dt,-g.tau*Math.log((c.release-g.target)/(g.tap0-g.target)));closing=true
    }
    let draw=0,feed=0,del=0,toTank=0
    if(mode){
     const km=K(cold[2],1,c.feedID)
     let wish=Math.min(Math.max(0,finish-begin),Math.max(0,c.cut-age))
     draw=Math.min(c.rate,Math.max(0,(seat-c.entry)/km))*wish
     draw=Math.min(draw,local?localVol:bulk)
     if(draw+eps<c.rate*wish){r.emptyS+=wish-draw/c.rate;issue('Feed deficit')}
     if(local)localVol-=draw;else bulk-=draw
     r.lowSeat=Math.min(r.lowSeat,seat);r.minFeed=Math.min(r.minFeed,seat-c.entry-c.rate*km)
     r.attemptVolume+=wish*c.rate;gross+=draw;activeSecs+=wish;age+=wish;feedDebt+=c.rate*wish-draw
     if(age>=c.cut){mode=false;unreleased=true;r.cutoffs++;issue('Cutoff')}
     if(closing){mode=false;age=0;unreleased=false}
    }else{
     r.idleSeat=Math.max(r.idleSeat,seat)
     if(seat>c.leak){issue('Idle leakage',true);let loss=Math.min(bulk,local?localVol:bulk,(seat-c.leak)*dt/K(cold[2],1,c.feedID));spill+=loss;if(local)localVol-=loss;else bulk-=loss}
    }
    if(!mode&&local&&!tripped&&draw===0){
     if(a=='C'){
      let v=DB.shots[c.stroke]
      if(remainingShot<=eps&&c.local0-localVol>=v-eps&&bulk>=v)remainingShot=v
      let head=c.lift+gasB+H(cold[1],l.feed)-seat0
      if(remainingShot>eps)feed=Math.min(remainingShot,bulk,dt*5,Math.max(0,head)*dt/K(cold[2],1,c.feedID))
      if(feed>0)r.maxShot=Math.max(r.maxShot,feed);remainingShot=Math.max(0,remainingShot-feed)
     }else{
      let avail=c.fillBoost+bh-seat0
      feed=Math.min(bulk,Math.max(0,c.local0-localVol),dt*2,dt*Math.max(0,avail)/K(f.mu,1,c.feedID)*f.rho/cold[1])
     }
     bulk-=feed;localVol+=feed;replenished+=feed
    }
    // Exact airborne survival and constant source within this step.
    const passes=Math.max(0,g.q)/(2*c.Vgas)
    const sink=c.mixed?1/c.settle+passes:1/c.settle
    const u=dt*sink,stay=Math.exp(-u),next=air*stay+draw*(-Math.expm1(-u))/u
    let removed=Math.max(0,air+draw-next),caught=removed*(fl=='zero'?0:c.capture)*(c.mixed?passes/sink:1)
    r.swallowed+=caught;air=next;wall+=removed-caught;bowl+=caught
    r.highBowl=Math.max(r.highBowl,bowl)
    if(bowl>c.capacity+eps)issue('Collector capacity',true)
    if(bulk<=eps)issue('Storage depleted',true)
    const cap=c.limit*dt
    let margin,outMargin=null,open=true
    const Rgas=c.receiverGas===0?0:P0*tank/(c.receiverGas-tank)
    if(!batch){
     margin=g.low-gasB+H(cold[1],l.fall)+(m=='P'?c.boost:0)-c.crack
     if(fl!='block'&&!tripped)del=Math.min(bowl,cap,Math.max(0,margin)*dt/(k0*(l.L+c.extra)))
     bowl-=del
    }else{
     margin=g.low-Rgas+H(cold[1],l.z1)-c.crack
     outMargin=Rgas-gasB+H(cold[1],l.z2+65*tank/c.batch)+c.boost-c.crack
     if(phase=='reset'&&t>=resetAt-eps)phase='fill'
     open=phase=='fill'
     if(open){
      if(!tripped)toTank=Math.min(bowl,Math.max(0,c.batch-tank),cap,Math.max(0,margin)*dt/(k0*l.L1))
      tank+=toTank;bowl-=toTank
      if(tank>=c.batch-eps){
       phase='empty'
       if(fl=='miss'&&!missedOnce){phase='reset';resetAt=now+c.period;missedOnce=true}
      }
     }else if(phase=='empty'){
      r.minOut=Math.min(r.minOut,outMargin);if(outMargin<=0)r.blockedOut+=dt
      if(fl!='block'&&!tripped)del=Math.min(tank,cap,Math.max(0,outMargin)*dt/(k0*(l.L2+c.extra)))
      tank-=del
      if(tank<=eps){phase='reset';resetAt=now+c.reset;r.events++}
     }
    }
    if(open&&margin>0)r.minFillWindow=Math.min(r.minFillWindow,margin);if(open&&bowl>eps&&margin<=0)r.stallS+=dt
    r.minDrive=Math.min(r.minDrive,margin);r.highReceiver=Math.max(r.highReceiver,tank)
    bulk+=del;delivered+=del;prime=Math.max(0,prime-del)
    if(del>eps&&r.firstDelivery===null)r.firstDelivery=now
    if(prime<=eps&&delivered>prime0+eps&&r.firstFresh===null)r.firstFresh=now
    const inv=inventory()
    if(c.trace&&(!night||t%3600<dt))trace.push({s:now,on:+on,draw:+(draw>0),q:g.q,tap:g.tap,pHigh:g.high,pDrain:g.low,seat,pTank:gasB,pReceiver:Rgas,margin,outMargin,bulkC:Tbulk,gasC:20+heat,phase:batch?phase:'direct',dose:draw,drain:toTank,arrival:del,...inv})
    t=now
    if(!Number.isFinite(bulk+heat+x+seat+air+delivered)||r.peakErr>.0001||Math.min(bulk,wall,bowl,air,tank,localVol)<-1e-7)throw Error('Invalid state')
   }
  }
  for(let day=1;day<=c.day&&!tripped;day++){
   let start=(day-1)*86400,end=start+(c.seconds||28800)
   lastEvent=start
   if(day>1&&c.topup>0){let adj=Math.min(c.topup,Math.max(0,c.bulk0-bulk));bulk+=adj;add+=adj}
   for(let i=0;start+i*c.period<end-eps&&!tripped;i++){
    let t0=start+i*c.period;r.scheduled++;attempt++
    if(attempt>=c.faultAt)activeFault=true
    let p=gas(x,bowl,heat,0,false,c,1)
    r.preTap=Math.max(r.preTap,Math.abs(p.tap))
    started=false;peak=0;cycle={start:t0,preTap:p.tap,preBulk:bulk,preLocal:localVol,preBowl:bowl,preTank:tank,drawn:gross,returned:delivered}
    advance(Math.min(end,t0+c.duration),true,false)
    advance(Math.min(end,t0+c.period),false,false)
    close()
   }
   r.maxGap=Math.max(r.maxGap,t-Math.max(lastEvent,start))
   if([1,7,30,90,c.day].includes(day)||tripped)checkpoints.push({day,s:t,stop:r.stopReason,active:r.active,deficit:feedDebt,...inventory()})
   if(day<c.day&&!tripped){advance(day*86400,false,true);if(tripped)checkpoints.push({day:day+0.5,s:t,stop:r.stopReason,active:r.active,deficit:feedDebt,...inventory()})}
  }
  Object.assign(r,inventory(),{seconds:t,activeSecs,deficit:feedDebt,prime0,phase,reason:r.firstIssue||'No threshold crossed',sentinel:tripped})
  for(let k in r)if(typeof r[k]=='number'&&!Number.isFinite(r[k]))r[k]=null
  return {r,checkpoints,trace,events}
 }
 return {base,run,liquid,gas,dry,K,H,charge,rigid}
}
if(typeof module!='undefined')module.exports=model72

