// V72 visual proposals. All coordinates in metres. Preserve V71 pressure datums.
// The visual scale, tube jacket, pump and valve envelopes are unqualified.
const jacket=mat(0x203fd4,1,.18), indicator=new T.MeshBasicMaterial({color:0x0000ff}),
 dormant=mat(0x68717a), chalk=new T.MeshBasicMaterial({color:0xffffff}),
 ghost=new T.MeshBasicMaterial({color:0x64738b,transparent:true,opacity:.095,depthWrite:false}),
 markers=[], paths=[], isos=[], details=[]
let rinfo,seeThrough=false,tool='',previousMotion=''
function register(path,stage,from,to,bodyLength=0){
 const points=path.getSpacedPoints(256)
 let length=0,up=0
 for(let j=1;j<points.length;j++){
  length+=points[j-1].distanceTo(points[j]);up+=Math.max(0,points[j].y-points[j-1].y)
 }
 paths.push({path,stage,from,to,length,up,bodyLength})
}
function ferrule(a,b,r=.006){
 let dir=V(...b).sub(V(...a)).normalize(),p=t=>V(...a).addScaledVector(dir,t).toArray()
 for(let [l,h,s,m] of [[-.004,.003,1.95,steel],[.003,.007,2,alloy],[.007,.010,1.5,ink],[.01,.016,1.45,steel],[.016,.019,1.25,gasket],[.019,.021,1.3,alloy]])rod(p(l),p(h),r*s,m)
}
function line72(pts,stage,bend=.05,ends=[true,true]){
 let r=state.a.liquid===2.1?.0045:.006
 let path=formed(pts,jacket,r,bend,false)
 if(ends[0])ferrule(pts[0],pts[1],r)
 if(ends[1])ferrule(pts.at(-1),pts.at(-2),r)
 register(path,stage,pts[0],pts.at(-1))
}
// The actuator is an illustrative housing with a continuous through-bore from seat to seat.
function pump72(x,y,z,dir,shelf){
 const f=(u,v)=>[x+u,y,z+v]
 const p1=f(-dir*.045,0),p2=f(dir*.045,0)
 tool='Return assist'
 const bottom=y-.057
 if(!shelf){
  panel('Return mount',[x,.626,z-.037],[.093,.012,.126])
  for(let a of [-1,1])for(let b of [-1,1])bolt(x+a*.036,.632,z-.037+b*.05,.0038)
  for(let dx of [-.026,.026]){
   rail('Return carriage',[x+dx,.632,z-.06],[x+dx,bottom,z-.06],.015)
   post(x+dx,.632,z-.06,.643,.014,alloy)
  }
  panel('Return deck',[x,bottom-.004,z-.033],[.098,.008,.118])
 }
 rounded([x,bottom+.004,z-.027],[.084,.008,.094],gasket,.003)
 rounded([x,y-.022,z-.041],[.073,.056,.058],satin,.004)
 rod(f(0,-.084),f(0,-.01),.035,ink)
 for(let i=0;i<8;i++)rod(f(0,-.078+.007*i),f(0,-.075+.007*i),.036,steel)
 rounded([x,y,z],[.09,.063,.044],satin,.009)
 rod(f(0,.022),f(0,.03),.03,ink)
 rod(f(0,.03),f(0,.034),.026,alloy)
 rod(f(0,.034),f(0,.036),.018,black)
 for(let j of [-1,1])for(let k of [-1,1])screw(x+.035*j,y+.021*k,z+.022,.003)
 const pointer=mesh(new T.ConeGeometry(.008,.017,3),chalk,[x,y,z+.0365]);pointer.rotation.z=-dir*Math.PI/2

 for(let sign of [-1,1])rod(f(.04*sign,0),f(.045*sign,0),.014,steel)
 badge(x,bottom+.015,z-.011,.061,'RETURN')
 isos.push([ball([x+.032,y-.012,z+.022],.003,dormant),'out'])
 rinfo.pump=[x,y,z]
 return [p1,p2]
}
function shutoff(p,axis,stage){
 const offset=v=>V(...p).addScaledVector(V(...axis),v).toArray()
 rod(offset(-.01),offset(.01),.014,steel)
 rod(offset(-.008),offset(.008),.015,ink)
 let side=axis[2]?[1,0,0]:[0,0,1]
 let u=V(...p).addScaledVector(V(...side),.016).toArray()
 rounded(u,axis[2]?[.022,.022,.017]:[.02,.018,.026],gasket,.003)
 isos.push([ball(V(...u).addScaledVector(V(...side),.011).toArray(),.004,dormant),stage])
}
function compactReceiver(x,y,z,shelf){
 tool='Batch receiver'
 post(x,shelf,z,y-.035,.047,ink)
 post(x,y-.035,z,y-.029,.049,alloy)
 post(x,y-.029,z,y+.078,.04,glass).renderOrder=3
 for(let i=0;i<=6;i++)box([x-.008,y+.01*i,z+.04],[i%3?.009:.015,.001,.001],ink)
 post(x,y-.029,z,y-.02,.042,steel)
 post(x,y+.078,z,y+.09,.04,glass,.025)
 stack(x,y+.09,z,.019,.03,alloy)
 post(x,y+.109,z,y+.121,.012,ink)
 ring(x,y-.022,z,.042,.001,gasket)
 badge(x,shelf+.012,z+.047,.054,'BATCH')
}
function makeReturn(a){
 const integrated=newer(a),B=a.method==='B',P=a.method==='P',C=a.layout==='C'
 const dir=a.layout==='D'?1:-1
 const D=integrated?[.288,.948,.018]:a.pos.D
 const S=integrated?[sourcePose.c,a.layout==='F'?.83075:.998,.141]:[a.pos.S[0]+.045,a.pos.S[1]+.3,a.pos.S[2]]
 const [x,y,z]=D,[ex,ey,ez]=S
 rinfo={id:a.layout+'-'+a.method,D,S,pump:null,receiver:null,segments:[]}
 const k=scene.children.length
 tool='Return line'
 if(integrated){
  // The port seats into the front edge of the reservoir cover. The fill cap remains separate.
  rounded([ex,ey+.003,.133],[.042,.031,.02],steel,.003)
  rod([ex,ey,.131],S,.014,ink)
  for(let dd of [-.016,.016])screw(ex+dd,ey+.009,.143,.0026)
 }
 if(integrated||B||P){
  let start=D,leg=B?'out':'direct',mid
  if(!integrated&&(B||P)){
   const rz=.14,ry=B?(y+ey-.121)/2:y-(y-ey)*.43,rx=x+dir*.13
   const px=x+dir*(B?.254:.151),py=ry
   const shelf=py-.057,span=Math.abs(px-x)
   // Back rail attaches to the collector tower. A folded channel supports the two modules.
   panel('Return bracket',[x,shelf-.022,z-.13],[.187,.083,.027])
   const tab=x+dir*.081
   rail('Return bracket',[tab,shelf-.014,z-.142],[tab,shelf-.014,rz+.013],.023,.022)
   rail('Return brace',[tab,shelf-.059,z-.121],[tab,shelf-.016,rz-.06],.012,.014)
   panel('Return deck',[(x+px)/2,shelf-.004,rz-.031],[span+.107,.008,.134])
   panel('Return flange',[(x+px)/2,shelf-.019,rz+.034],[span+.107,.029,.003])
   for(let sign of [-1,1])fixing(x+sign*.081,shelf-.045,z-.117)
   if(B){
    compactReceiver(rx,ry,rz,shelf)
    rinfo.receiver=[rx,ry,rz]
    const top=ry+.121,upper=[rx,top,rz]
    line72([D,[x,y-.027,z],[rx,top+.026,rz],upper],'in',.03)
    shutoff([x,y-.013,z],[0,1,0],'in')
    start=[rx+dir*.04,ry,rz]
    shutoff([start[0]+dir*.023,ry,rz],[1,0,0],'out')
   }
   mid=pump72(px,py,rz,dir,true)
   if(B)line72([start,mid[0]],leg)
   else line72([D,[x,y-.04,z],[px-dir*.098,py,rz],mid[0]],leg,.04)
   const [o,yy,zz]=mid[1]
   line72([mid[1],[o+dir*.034,yy,zz],[ex,ey+Math.min(.078,yy-ey-.006),ez],S],leg,.051)
  }else if(integrated){
   const fz=.246,px=.104,py=B?.75:a.layout==='F'?.902:.869,port=[ex,ey,fz]
   if(B){
    rinfo.receiver=[x,.75,z]
    line72([D,[x,.871,z]],'in')
    shutoff([x,.91,z],[0,1,0],'in')
    start=[x,.75,z+.071]
    rod([x,.75,z+.055],start,.014,steel)
    shutoff([x,.75,.13],[0,0,1],'out')
   }
   if(B||P){
    mid=pump72(px,py,fz,-1,false)
    if(B)line72([start,[x,py,fz],mid[0]],leg,.05)
    else line72([D,[x,py,z],[x,py,fz],mid[0]],leg,.048)
    line72([mid[1],[px-.092,py,fz],port,S],leg,.062)
   }else{
    const sy=y-(a.layout==='F'?.049:.036)
    line72([D,[x,sy,z],[x,sy,fz],port,S],leg,.056)
   }
   // Tube saddles bear on the front strip of the steel work surface.
   const run=paths.at(-1).path
   for(let ax of [-.151,-.344]){
    let lo=0,hi=1
    for(let j=0;j<30;j++){let m=(lo+hi)/2;if(run.getPoint(m).x>ax)lo=m;else hi=m}
    let p=run.getPoint(lo)
    panel('Tube foot',[ax,.624,p.z],[.066,.008,.054])
    post(ax,.628,p.z,p.y-.008,.006,alloy)
    for(let d of [-1,1])bolt(ax+d*.022,.628,p.z,.0035)
    let clamp=mesh(new T.TorusGeometry(.010,.0033,10,32),gasket,p.toArray())
    clamp.quaternion.setFromUnitVectors(V(0,0,1),run.getTangent(lo))
    post(ax,p.y-.036,p.z,p.y-.01,.0085,steel)
   }
  }
 }
 for(const o of scene.children.slice(k))o.userData.recovery=true
 for(let item of paths){
  rinfo.segments.push({stage:item.stage,from:item.from,to:item.to,length:item.length,rise:item.up})
  for(let i=0;i<4;i++){
   const obj=ball([0,0,0],.0085,indicator)
   obj.visible=false;obj.castShadow=false;obj.userData.signal=true
   markers.push({obj,path:item.path,stage:item.stage,i})
  }
 }
 const m=rinfo.pump? .09:0
 rinfo.lengths=B?{L1:paths[0].length,L2:paths[1].length+paths[2].length+m}:{L:paths.reduce((s,l)=>s+l.length,0)+m}
 // Loader makes the carrier and draw signals independent of the liquid outlet.
 for(const line of scene.children.slice(start)){
  if(line.geometry?.type!=='TubeGeometry'||line.material===jacket)continue
  if(line.material===greyline||line.material===edge){
   for(let i=0;i<4;i++){
    let o=ball([0,0,0],.008,indicator);o.visible=false;o.castShadow=false;o.userData.signal=true
    markers.push({obj:o,path:line.geometry.parameters.path,stage:'gas',i})
   }
  }
 }
 const v=integrated?[-.046,1.004,.018]:a.pos.V
 const mark=mesh(new T.TorusGeometry(integrated?.047:.032,.002,10,48),indicator,v)
 if(integrated)mark.rotation.x=Math.PI/2;else mark.rotation.y=Math.PI/2
 mark.visible=false;mark.userData.signal=true;mark.castShadow=false
 isos.push([mark,'draw'])
 for(const o of scene.children.slice(start)){
  if(o.userData.recovery||o.userData.signal||o.material===jacket||o.material===contact)continue
  if(B&&integrated&&o.position.x>=.16&&o.position.x<=.405&&o.position.y<=.875&&o.position.y>=.62&&Math.abs(o.position.z-.018)<.12)continue
  details.push([o,o.material])
 }
 tool=''
 document.body.dataset.case=rinfo.id
}
function highlight(on){
 seeThrough=on
 for(let [o,base] of details)o.material=on?ghost:base
 $('isolate').setAttribute('aria-pressed',String(on))
 lastFrame=''
}
function motion(a){
 if(!state||a.id!==rinfo.id)return
 for(let {obj,path,stage,i} of markers){
  obj.visible=!!a[stage]&&(!seeThrough||stage!=='gas')
  if(obj.visible){
   obj.material=stage==='gas'?indicator:chalk
   obj.position.copy(path.getPointAt((a.t*.37+i*.25)%1))
  }
 }
 for(let [o,kind] of isos){
  if(kind==='draw')o.visible=!!a.draw&&!seeThrough
  else o.material=a[kind]?indicator:dormant
 }
 const key=[a.gas,a.draw,a.in,a.out,a.direct,seeThrough].join()
 if(previousMotion!==key||markers.some(m=>m.obj.visible))lastFrame=''
 previousMotion=key
}
function returnViews(a){
 const {D,S,pump,receiver}=rinfo
 const c=V(...D).lerp(V(...S),.5);c.z=newer(a)?.132:.04
 c.y-=newer(a)?.047:0
 return {Return:[c.toArray(),newer(a)?1.38:a.layout==='C'?1.60:1.25],
 ...(pump?{Assist:[pump,.52]}:{}),...(receiver?{Receiver:[receiver,.68]}:{}),Entry:[S,.49]}
}
