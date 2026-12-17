const defs={
device:['Draw device',0,{'Virtual surrogate':0,'XROS 4 Nano + TF':1,'Klypse Mecha':2,'Caliburn original':3}],
what:['Named devices',0,{'Evidence only':0,'Hypothetical':1}],
seal:['Feed seal assumption',1,{'Missing':0,'Assumed':1}],
path:['Gas circuit',1,{'Recirculated':1,'Open boundary':2,'Trapped':0}],
period:['Cycle · s',10,6,30,1],span:['Draw · s',3,1,5,1],
delivery:['Available flow · %',80,0,100,1],
threshold:['Virtual onset · Pa',80,10,300,5],
resistance:['Virtual resistance · Pa/(L/min)²',400,0,900,10],
capture:['Capture per pass · %',85,0,100,1],feedRate:['Feed limit · g/min',1,0,3,.05],
v:['Vaporization · g/min',1,0,4,.05],q:['Cooling · W',20,0,60,1],
h:['Heat reference · W',400,{'Generic':400,'IKA C-MAG HP 4':250}],
c:['Cooler · W',500,{'Generic':500,'JULABO CD-200F':220,'JULABO CD-300F':310}],
f:['Gas pump · L/min',.9,{'Generic':.6,'KNF NMP 03':.33,'KNF NMP 05':.45,'KNF NMP 09':.9,'KNF NMP 015':1.6,'KNF NMP 830':3.1}],
d:['Collector · mL',5,{'Generic':5,'Micro generic':.01,'PYREX 6383-125':125}],
pump:['Liquid pump ceiling · g/min',3,{'Generic':3,'KNF NF 5 × 1%':.7}],r:['Return cap · g/min',1.5,0,3,.05],
k:['Heat coupling · %',5,1,15,1],l:['Deposition · %/min',2,0,10,.5]}
const layouts={
 A:{S:[.94,1.645,0],V:[-.305,1.46,.04],G:[-.78,.89,.015],D:[-1.11,.966,0],E:[-.905,.47,.7],P:[-.54,.32,.7]},
 B:{S:[0,1.07,.08],V:[.77,1.09,.08],G:[.04,.52,.66],D:[-.85,1.54,0]},
 C:{S:[-.87,.34,.02],V:[.67,1.31,.02],G:[.39,.62,.57],D:[-.26,1.02,-.15],P:[-.37,.31,.58]},
 D:{S:[.02,1.07,0],V:[.27,.73,.25],G:[-.43,.27,.28],D:[-.29,1.61,-.2]}
}
const names={S:'Supply',V:'Vaporizer',G:'Gas pump',D:'Collector outlet',E:'Receiver',P:'Liquid pump'}
const extra={charge:['Initial fill · g',100,20,160,5],liquid:['Liquid bore · mm',1.2,.6,2.4,.1],gas:['Gas bore · mm',4,2,7,.25],bend:['Route bow · % of span',15,0,60,5],lift:['Liquid pump head · m',2,0,3,.1],enabled:['Liquid pump',1,{'Installed':1,'Bypassed':0}]}
Object.assign(defs,extra)
const defaults=Object.fromEntries(Object.entries(defs).map(([k,v])=>[k,v[1]]))
function setup(id='A'){return {...defaults,id,pos:JSON.parse(JSON.stringify(layouts[id]))}}
function geometry(a){
 const {S,V,G,D,E,P}=a.pos, pump=P&&a.enabled
 const off=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z]
 const routes=[]
 function route(start,end,k,type,sign=1){
 const delta=end.map((n,i)=>n-start[i]),span=Math.hypot(...delta),dir=Math.hypot(delta[0],delta[2])
 const perp=dir>1e-8?[-delta[2]/dir,0,delta[0]/dir]:[0,0,1]
 const pts=Array.from({length:21},(_,i)=>start.map((n,j)=>n+delta[j]*i/20+sign*perp[j]*Math.sin(Math.PI*i/20)*span*a.bend/100))
 const len=pts.slice(1).reduce((l,b,i)=>l+Math.hypot(...b.map((n,j)=>n-pts[i][j])),0)
 routes.push({pts,len,k,type})
 }
 const bottom=off(S,0,-.045,0),inlet=off(V,.06,0,0),top=off(S,.045,.29,0)
 const left=pump&&off(P,-.12,.11,0),right=pump&&off(P,.12,.11,0)
 if(pump&&!E){route(bottom,left,4,'feed');route(right,inlet,4,'feed')}else route(bottom,inlet,4,'feed')
 route(off(V,-.08,0,0),off(G,.10,.15,0),0,'gas',-1)
 route(off(G,0,.17,0),off(D,0,.714,0),0,'gas')
 if(a.path===1)route(off(D,0,.654,0),off(V,0,-.035,-.02),5,'gas',-1)
 route(D,E?off(E,.035,.335,0):top,2,'drain')
 if(E){if(pump){route(off(E,0,-.045,0),left,3,'return');route(right,top,3,'return')}else route(off(E,0,-.045,0),top,3,'return')}
 const length=k=>routes.reduce((n,t)=>n+(t.type===k?t.len:0),0)
 const lf=length('feed'),ld=length('drain'),lr=length('return'),lg=length('gas')
 const area=Math.PI*a.liquid**2/4
 const airR=128*1.8e-5*lg/(Math.PI*(a.gas/1000)**4*60000)
 const waterR=128*.005/(Math.PI*(a.liquid/1000)**4*6e7)
 return {routes,lf,ld,lr,lg,vol:area*(lf+lr+ld),cap:[lf*area,ld*area,lr*area],airR,waterR}
}
function fresh(a){return {A:a.charge,P:0,G:0,D:0,E:0,L:0,R:0,H:0,Q:0,t:0,asks:0,hits:0,last:false,on:false,z:[0,0,0,0,0,0],history:[a.charge],line:[0,0,0],out:0,back:0,liters:0,first:null}}
function assess(a,x,b){
 const {S,V,D,E,P}=a.pos,command=x.t%a.period<a.span,allowed=!a.device||a.what===1
 const max=a.f*a.delivery/100,H=900,rem=Math.max(0,H-x.back)
 const linear=H/(max||1)+b.airR
 const potential=max?2*rem/(linear+Math.sqrt(linear**2+4*a.resistance*rem)):0
 const flow=command?potential:0,dp=a.resistance*flow**2
 const closed=allowed&&!!a.seal
 const reason=!allowed?'External feed unverified':!a.seal?'Unsealed feed':!command?'Rest':dp<a.threshold?'Draw below onset':'Draw triggered'
 const supply=S[1]+.0016*x.A,feedHead=supply-V[1],drainHead=D[1]-(E?E[1]+.335:S[1]+.29),returnHead=E?E[1]+.0016*x.E-S[1]-.29:0
 const hydraulic=(h,len,boost)=>Math.max(0,9810*(h+boost)/(b.waterR*Math.max(.001,len)+(boost?9810*boost/a.pump:0)))
 const lift=P&&a.enabled?a.lift:0
 const feed=Math.min(a.feedRate,hydraulic(feedHead,b.lf,E?0:lift),!E&&P&&a.enabled?a.pump:Infinity)
 const drain=Math.min(3,hydraulic(drainHead,b.ld,0))
 const ret=E?Math.min(a.r,hydraulic(returnHead,b.lr,lift),a.enabled?a.pump:Infinity):drain
 return {command,flow,potential,dp,closed,reason,trigger:closed&&command&&dp>=a.threshold&&flow>0,feedHead,drainHead,returnHead,feed,drain,ret}
}
function tick(x,a,b,trace=true){
 const g=assess(a,x,b),min=Math.min
 if(g.command&&!x.last)x.asks++
 if(!x.last)x.counted=false
 if(g.trigger&&!x.counted){x.hits++;x.counted=true}
 x.on=g.trigger;x.last=g.command;x.gate=g
 const prime=(i,m)=>{const kept=min(m,Math.max(0,b.cap[i]-x.line[i]));x.line[i]+=kept;return m-kept}
 const feed=g.closed?min(x.A,g.feed/60,Math.max(0,.5-x.P)):0
 x.A-=feed;x.P+=prime(0,feed)
 const V=g.trigger?min(x.P,a.v/60,a.h*a.k/100000):0
 x.P-=V;x.G+=V
 const carried=min(x.G,g.flow*3/60)
 const C=min(carried*a.capture/100,a.q/1000,a.c*a.k/100000,Math.max(0,a.d-x.D))
 x.G-=C;x.D+=C
 const out=a.path===2?carried-C:0
 x.G-=out;x.out+=out;x.liters+=g.flow/60
 if(a.path===0)x.back=Math.min(900,x.back+g.flow/60*101325/10)
 const L=x.G*a.l/6000;x.G-=L;x.L+=L
 const F=min(x.D,g.drain/60);x.D-=F
 let R=prime(1,F),sent=0
 if(a.pos.E){x.E+=R;sent=min(x.E,g.ret/60);x.E-=sent;R=prime(2,sent)}
 x.A+=R;x.R+=R;if(R>1e-12&&x.first===null)x.first=x.t+1
 x.H+=1000*V;x.Q+=1000*C;x.z=[V,C,F,sent,feed,g.flow/60].map(n=>60*n);x.t++
 if(trace){x.history.push(x.A);if(x.history.length>601)x.history.shift()}
}
const mass=x=>x.A+x.P+x.G+x.D+x.E+x.L+x.out+x.line.reduce((m,v)=>m+v,0)
const energy=x=>x.H-x.Q-1000*(x.G+x.L+x.out)
function run(a,n=3600){let x=fresh(a),b=geometry(a);while(n--)tick(x,a,b,false);return x}
if(typeof module!=='undefined')module.exports={names,layouts,defaults,setup,geometry,fresh,tick,assess,run,mass,energy}
