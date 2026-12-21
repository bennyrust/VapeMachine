(function app(){
 const $=k=>document.getElementById(k),baseModel=model72(DATA)
 const mapped=Object.fromEntries(DATA.cases.map(id=>{const db=structuredClone(DATA);Object.assign(db.legs[id[0]],LENGTHS[id]);return [id,model72(db)]}))
 const M={base:baseModel.base,run:({routed=true,...o})=>(routed?mapped[o.id]:baseModel).run(o)}
 const three=$('three'),send=msg=>three.contentWindow?.postMessage(msg,'*')
 let frameReady=false,lastSent=-1,display3d=true
 const initial=new URLSearchParams(location.search)
 const modeName=()=>state.routed===false?'Study lengths':'3D lengths'
 let A="F",B="B",state={},run,sec=0,anim=false,last=0,speed=10,zoom=false,matrix=DRAWN,compare={}
 const labs={C:"Metered",D:"Raised bag",E:"Split tank",F:"Shared tank",G:"Thermal study"},ways={G:"Gravity",P:"Pump",B:"Batch"}
 const cases={'Reference':{},'Stiff storage':{rigid:true,bagSlope:10},'Transport limited':{mixed:true},'Pressure rise · receiver':{receiverGas:1000},'High gas load':{fault:"load"},'No capture':{capture:0},'Blocked return':{fault:"block"},'Missed transfer':{fault:"miss"},'Sensor loss':{fault:"sensor"},'Crowded draws':{period:5.5},'G · warm, rigid':{bulkHeat:10,rigid:true}}
 for(let k of Object.keys(cases))$('preset').add(new Option(k,k))
 function group(key,choices,selected,cb){
  $(key).innerHTML=''
  for(let k in choices){let b=document.createElement('button');b.textContent=choices[k];b.dataset.value=k;b.className=k===selected?'on':'';b.setAttribute('aria-pressed',k===selected);b.onclick=()=>{cb(k);choice()};$(key).append(b)}
 }
 function choice(){
  group('arch',{C:"C",D:"D",E:"E",F:"F",G:"G"},A,k=>A=k)
  group('meth',ways,B,k=>B=k);redraw()
 }
 function redraw(){
  let c={...M.base,...state}
  let items=[['period','Spacing · s',5.5,450,.5],['drive','Gas drive · Pa',0,8000,100],['capture','Capture fraction',0,1,.05],['limit','Transfer cap · µL/s',.025,2,.025],['ID','Return bore · mm',[2.1,4]],['feedID','Feed bore · mm',[2.1,4]]]
  if(B!=='G')items.push(['boost','Return lift · Pa',0,6000,100])
  if(B==='B')items.push(['receiverGas','Receiver pocket · mL',[0,500,1000,2000,10000]])
  if(A==='C')items.push(['stroke','Meter floor',['knf','lee','mcp']])
  if('EG'.includes(A))items.push(['isolation','Pressure coupling',0,1,.05])
  if(A==='G')items.push(['bulkHeat','Bulk offset · K',0,20,1])
  $('tuning').innerHTML=items.map(([k,l,a,b,s])=>Array.isArray(a)?`<label for="${k}">${l}</label><select id="${k}">${a.map(v=>`<option value="${v}" ${v===c[k]?'selected':''}>${k=='receiverGas'?v?v/1000:'Fixed pressure':k=='stroke'?({knf:'KNF · 30 µL',lee:'Lee · 25 µL',mcp:'MCP · 5 µL'})[v]:v}</option>`).join('')}</select>`:`<label for="${k}">${l}<output id="${k}val">${c[k]}</output></label><input style="width:100%" id="${k}" type="range" min="${a}" max="${b}" step="${s}" value="${c[k]}">`).join('')
  for(let [k] of items){
   $(k).oninput=()=>{if($(k+'val'))$(k+'val').value=$(k).value}
   $(k).onchange=()=>{state[k]=k=='stroke'?$(k).value:+$(k).value;refresh()}
  }
  refresh()
 }
 function refresh(){
  stop();let id=A+'-'+B
  run=M.run({...state,id,seconds:900,trace:true})
  $('title').textContent=id+'   /   '+labs[A]+' · '+ways[B]
  if(!zoom)$('zoom').textContent='First 15 s';sec=Math.min(run.r.seconds,3);$('time').max=run.r.seconds
  $('status').textContent=`15 min replay · ${run.r.scheduled} requests reached. Changes recalculate from the initial state.`
  let v=run.r
  $('mode').value=state.routed===false?'study':'drawn'
  const leg=DATA.legs[A],paper=B==='B'?leg.L1+leg.L2:leg.L,actual=Object.values(LENGTHS[id]).reduce((a,b)=>a+b,0)
  const inv=l=>(Math.PI*(state.ID||4)**2*l/4).toFixed(2)
  $('routeData').textContent='3D '+actual.toFixed(3)+' m · '+inv(actual)+' mL    /    Study '+paper.toFixed(3)+' m · '+inv(paper)+' mL'
  $('tube').textContent=modeName()+' · filled line'
  sendCase()
  try{let url=new URL(location.href);url.searchParams.set('case',id);if(state.routed===false)url.searchParams.set('length','study');else url.searchParams.delete('length');history.replaceState(null,'',url)}catch{}
  $('link3').href='index3d.html?case='+id
  $('inventoryLegend').textContent=B==='B'?'Collector + receiver · µL':'Collector · µL'
  $('summary').textContent='Replay total   /   '+(v.stopReason?'Stopped · '+v.stopReason:v.firstIssue?'First exception · '+v.firstIssue:'No stop or feed fault in this replay')+`   /   ${v.active} starts · ${v.transferred.toFixed(2)} µL to storage · ${v.fresh.toFixed(2)} µL after prime. `+(v.minDrive<0?'Inlet pressure margin fell below zero. ':'')+(v.swallowed<.0001?'No collected liquid. ':'')+(v.maxGap>300?'A gap exceeds five minutes. ':'')+(A=='G'?state.bulkHeat?'Imposed bulk temperature only.':'G is cold. ':'')+(state.receiverGas&&B!='B'?'Receiver is bypassed. ':'')+(state.fault=='miss'&&B!='B'?'No batch event here.':'')
  $('params').textContent='Active inputs · '+Object.entries({...M.base,...state,id,seconds:900,trace:true}).map(([k,v])=>k+' '+v).join('  /  ')
  $('caption').textContent=JSON.stringify(compare||{})!==JSON.stringify(state)?'Previous calculation. Apply settings to update all 15 cases.':modeName()+' · '+compareName+'. Select any row to replay the first 15 minutes.'
  paint();renderTable()
 }
 function renderTable(){
  $('matrix').innerHTML=matrix.map(s=>`<tr class="${s.id==A+'-'+B?'pick':''}"><td><button data-case="${s.id}">${s.id}</button></td><td>${s.active} / ${s.scheduled}</td><td>${s.deficit.toFixed(2)}</td><td>${s.highBowl.toFixed(2)}</td><td>${s.transferred.toFixed(2)}</td><td>${s.fresh.toFixed(2)}</td><td>${s.firstIssue||(!s.transferred?'No transfer':'—')}</td></tr>`).join('')
  for(let b of $('matrix').querySelectorAll("button"))b.onclick=()=>{[A,B]=b.dataset.case.split('-');state={...compare};$('preset').value=compare?.title||'Reference';if(compare)$('preset').value=compareName;choice();window.scrollTo(0,0)}
 }
 function position(){
  let a=run.trace,i=0,j=a.length-1;while(i<j){let p=(i+j)>>1;if(a[p].s>=sec)j=p;else i=p+1}
  if(sec<a[0].s)return {...a[0],s:0,on:0,draw:0,arrival:0,drain:0,dose:0,tap:0,q:0,pHigh:0,pDrain:0,air:0,margin:a[0].margin-a[0].pDrain}
  return a[i].s>sec&&i>0?a[i-1]:a[i]
 }
 const f=v=>Math.abs(v)<.005?'0':v.toFixed(2)
 function paint(){
  const row=position(),id=A+'-'+B
  if(frameReady&&display3d&&(!anim||performance.now()-lastSent>55||sec>=run.r.seconds)){
   lastSent=performance.now();const start=sec<=0,ok=!start&&!(run.r.stopReason&&sec>=run.r.seconds)
   send({action:'motion',id,t:sec,draw:ok&&!!row.draw,gas:ok&&row.q>.001,in:ok&&row.drain>0,out:ok&&row.arrival>0,direct:ok&&row.arrival>0})
  }
  $('inventoryNow').textContent=(B==='B'?'Receiver '+f(row.tank)+' µL   /   ':'')+'Collector '+f(row.bowl)+' µL'
  $('routePhase').textContent=run.r.stopReason&&sec>=run.r.seconds?'Stopped':row.arrival>0&&sec>0?'To storage':row.drain>0&&sec>0?'Filling receiver':row.margin<=0?'Inlet stalled':B==='B'&&row.phase==='reset'?'Isolated':'No return flow'
  $('time').value=sec;$('clock').textContent=sec.toFixed(1)+' s'
  $('phase').textContent=sec>=run.r.seconds&&run.r.stopReason?'Stop':row.draw?'Drawing':row.on?'Driver on':row.phase=='empty'?'Transferring':row.phase=='reset'?'Isolated':'Rest'
  let svg=`<defs><marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3L0 6Z" fill="#0000FF"/></marker></defs>`
  const line=(d,l)=>svg+=`<path class="${l?'lit':''}" d="${d}" fill="none" stroke="${l?'#0000ff':'#818286'}" stroke-width="1.6" marker-end="url(#arr)"/>`
  const box=(x,y,title,value,on=true)=>svg+=`<rect x="${x}" y="${y}" width="202" height="58" fill="${on?'#eeeefe':'#fbfbfa'}" stroke="${on?'#0000ff':'#8f9091'}"/><text x="${x+12}" y="${y+22}" font-weight="bold" font-size="15">${title}</text><text x="${x+12}" y="${y+43}" font-size="15">${value}</text>`
  let local='CEG'.includes(A),gas=row.q>.001
  line('M204 56 H348',gas);line('M551 56 H696',gas);line('M798 27 V7 H103 V27',gas)
  line('M798 85 V136',row.dose>0||row.air>0);line('M697 165 H552',row.drain>0||B!='B'&&row.arrival>0);line('M348 165 H205',row.arrival>0);line('M103 136 V85',row.draw||row.dose>0)
  box(2,27,'Source · '+A,f(row.seat)+' Pa at seat',row.draw)
  box(349,27,'In transit',f(row.air)+' µL',gas)
  box(697,27,'Collector',f(row.bowl)+' µL held',row.bowl>.001)
  box(697,136,'Liquid drain',f(row.margin)+' Pa margin',row.margin>0)
  box(349,136,B==='B'?'Receiver · '+row.phase:B==='P'?'Assisted line':'Gravity line',B==='B'?f(row.tank)+' µL':f(row.transferred)+' µL passed',row.arrival>0||row.drain>0)
  box(2,136,'Storage',f(row.stock/1000)+' mL',row.arrival>0)
  svg+=`<text x="450" y="12" font-size="13" text-anchor="middle" style="paint-order:stroke;stroke:#fbfbfa;stroke-width:9px">Carrier flow · ${f(row.q)} mL/s</text><text x="450" y="114" font-size="14" text-anchor="middle">${local?'Local inventory '+f(row.local)+' µL':'Direct feed'}  /  ${f(row.pTank)} Pa storage  /  ${row.bulkC.toFixed(1)} °C</text>`
  if(window.innerWidth<=650){
   const small=(x,y,title,value)=>'<rect x="'+x+'" y="'+y+'" width="148" height="48" fill="#f1f1ff" stroke="#0000ff"/><text x="'+(x+7)+'" y="'+(y+18)+'" font-size="13" font-weight="bold">'+title+'</text><text x="'+(x+7)+'" y="'+(y+36)+'" font-size="12">'+value+'</text>'
   svg=small(2,8,'Source '+A,f(row.seat)+' Pa at seat')+small(206,8,'Collector',f(row.bowl)+' µL held')+small(206,95,B=='B'?'Receiver · '+row.phase:ways[B],B=='B'?f(row.tank)+' µL':f(row.transferred)+' µL')+small(2,95,'Storage',f(row.stock/1000)+' mL')+'<text fill="blue" x="178" y="37" text-anchor="middle">⇄</text><text x="276" y="82">↓</text><text x="74" y="82">↑</text><text x="178" y="126" text-anchor="middle">←</text><text x="178" y="167" text-anchor="middle" font-size="12">Flow '+f(row.q)+' mL/s · Inlet '+f(row.margin)+' Pa · '+f(row.bulkC)+' °C</text>'
   $('drawing').setAttribute('viewBox','0 0 356 178')
  }else $('drawing').setAttribute('viewBox','0 0 900 205')
  $('drawing').innerHTML=svg
  $('meters').innerHTML=[['Draw · Pa',row.tap],['Drain · Pa',row.pDrain],['Drawn · µL',row.drawn],['To tank · µL',row.transferred],['Retained · µL',row.wall],['Prime · mL',row.primeLeft/1000]].map(([k,v])=>`<div><small>${k}</small><em>${f(v)}</em></div>`).join('')
  plot()
 }
 function limit(){return Math.min(zoom?15:900,run.r.seconds)}
 function plot(){
  let c=$('graph'),w=c.clientWidth,h=c.clientHeight,d=window.devicePixelRatio||1
  c.width=w*d;c.height=h*d;let g=c.getContext('2d');g.scale(d,d)
  const left=52,right=w-46,top=14,bot=h-23,X=t=>left+(right-left)*t/limit()
  let lo=0,hi=500,bMax=1
  for(let p of run.trace){if(p.s>limit())break;lo=Math.min(lo,p.tap,p.margin);hi=Math.max(hi,p.tap,p.margin);bMax=Math.max(bMax,p.bowl+p.tank)}
  const Y=v=>bot-(bot-top)*(v-lo)/(hi-lo),Z=v=>bot-(bot-top)*v/bMax
  g.font='11px Arial';g.lineWidth=1
  for(let y of new Set([lo,0,hi])){if(y==0&&lo<0&&Y(lo)-Y(0)<12)continue;g.strokeStyle='#cbcdd0';g.beginPath();g.moveTo(left,Y(y));g.lineTo(right,Y(y));g.stroke();g.fillStyle='#373842';g.textAlign='right';g.fillText(Math.round(y),left-6,Y(y)+4)}
  g.textAlign='center'
  for(let j=0;j<=5;j++)g.fillText((limit()*j/5).toFixed(limit()<6?1:0)+' s',X(limit()*j/5),h-5)
  g.fillText(bMax.toFixed(2),right+23,top+4);g.fillText('0',right+15,bot)
  for(let [k,col,ys] of [['bowl','#7c7e8c',Z],['margin','#16171a',Y],['tap','#0000ff',Y]]){
   g.beginPath();g.strokeStyle=col;g.lineWidth=k=='bowl'?2:1.55;for(let p of run.trace){if(p.s>limit())break;g.lineTo(X(p.s),ys(k=='bowl'?p.bowl+p.tank:p[k]))}g.stroke()
  }
  if(sec<=limit()){g.fillStyle='#0000ff';g.fillRect(X(sec),top,1,bot-top)}
 }
 function stop(){anim=false;$('play').textContent='Run'}
 function tick(t){if(!anim)return;sec=Math.min(run.r.seconds,sec+Math.min(.2,(t-last)/1000)*speed);last=t;paint();if(sec>=run.r.seconds)stop();else requestAnimationFrame(tick)}
 $('play').onclick=()=>{if(anim)return stop();if(sec>=run.r.seconds)sec=0;anim=true;last=performance.now();$('play').textContent='Pause';requestAnimationFrame(tick)}
 $('next').onclick=()=>{stop();const next=run.events.find(ev=>ev.start>sec+.1);sec=next?Math.min(next.start+2,run.r.seconds):2;paint()}
 $('speed').onclick=()=>{speed=speed==1?10:speed==10?60:1;$('speed').textContent=speed+'×'}
 $('time').oninput=()=>{stop();sec=+$('time').value;paint()}
 $('zoom').onclick=()=>{zoom=!zoom;if(zoom&&sec>15)sec=3;$('zoom').textContent=zoom?'Full trace':'First 15 s';paint()}
 $('graph').onclick=e=>{stop();sec=limit()*Math.max(0,Math.min(1,(e.offsetX-52)/($('graph').clientWidth-98)));paint()}
 $('preset').onchange=()=>{let n=$('preset').value;state={...(state.routed===false?{routed:false}:{}),...cases[n]};if(n.startsWith('G ·'))A='G';if(state.receiverGas||state.fault=='miss')B='B';choice()}
 let compareName='Reference'
 $('compare').onclick=()=>{stop();$('compare').disabled=true;$('caption').textContent='Calculating…';setTimeout(()=>{compare={...state};compareName=$('preset').value;matrix=DATA.cases.map(id=>M.run({...compare,id}).r);renderTable();$('compare').disabled=false;$('caption').textContent='Eight-hour comparison · '+modeName()+' · '+compareName+' with current adjustments. Limits apply only where the part is present.'},10)}
 $('reset').onclick=()=>{A='F';B='B';state={};matrix=DRAWN;compare={};compareName='Reference';speed=10;$('speed').textContent='10×';zoom=false;$('zoom').textContent='First 15 s';$('caption').textContent='Reference comparison · eight hours';$('preset').value='Reference';choice();sec=0;paint()}
 $('save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({lineLengths:state.routed===false?DATA.legs[A]:LENGTHS[A+'-'+B],scenario:{routed:true,...M.base,...state,seconds:900,id:A+'-'+B,trace:true},result:run})],{type:'application/json'}));a.download='V72-'+A+'-'+B+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
 const sendCase=()=>{if(frameReady)send({layout:A,method:B,liquid:state.ID||4,feed:state.feedID||4})}
 const toggle=on=>{
  display3d=on;$('viewport').hidden=!on;$('diagram').hidden=on
  $('scene').classList.toggle('on',on);$('sketch').classList.toggle('on',!on)
  $('scene').setAttribute('aria-pressed',String(on));$('sketch').setAttribute('aria-pressed',String(!on))
  $('expand').hidden=!on;paint()
 }
 const expand=on=>{$('modelArea').classList.toggle('big',on);document.documentElement.style.overflow=on?'hidden':'';$('expand').textContent=on?'Close ×':'Expand';paint()}
 $('scene').onclick=()=>toggle(true)
 $('sketch').onclick=()=>{expand(false);toggle(false)}
 $('expand').onclick=()=>expand(!$('modelArea').classList.contains('big'))
 $('mode').onchange=()=>{
  if($('mode').value==='study')state.routed=false;else delete state.routed
  let clean=Object.keys(state).every(k=>k==='routed')
  if(clean){compare={...state};compareName='Reference';matrix=state.routed===false?BATCH:DRAWN}
  refresh()
 }
 window.addEventListener('message',e=>{
  if(e.source!==three.contentWindow)return
  if(e.data==='ready72'){frameReady=true;sendCase();paint()}
  if(e.data==='exit3D')expand(false)
 })
 window.addEventListener('keydown',e=>{if(e.key==='Escape')expand(false)})
 window.addEventListener('resize',paint)
 let req=initial.get('case')
 if(DATA.cases.includes(req))[A,B]=req.split('-')
 else if(/^[C-G]$/.test(initial.get('layout')||''))A=initial.get('layout')
 if(initial.get('length')==='study'){state={routed:false};compare={...state};matrix=BATCH}
 three.src='index3d.html?case='+A+'-'+B
 choice()
 toggle(initial.get('view')!=='diagram')
})()
