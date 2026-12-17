const refs=layouts.A, bodies={},decor=new T.Group()
scene.add(decor)
for(const id in refs){bodies[id]=new T.Group();scene.add(bodies[id])}
function group(id,list){for(let o of list){o.userData.node=id;bodies[id].add(o)}}
for(let c of candidates)group(({device:'V',h:'D',c:'D',d:'D',pump:'P',f:'G'})[c.key],c.objects)
group('D',[jacket,pool,...mist]);group('V',[led]);group('S',bag1);group('E',bag2)
const tmp=()=>scene.children.length
function fixture(fn){const n=tmp();tag='';fn();for(let o of scene.children.slice(n))decor.add(o)}
function clearDecor(){
 for(let o of [...decor.children]){o.geometry.dispose();if(o.material.isMeshBasicMaterial)o.material.dispose();decor.remove(o)}
 tracks=[]
}
let tracks=[],geo,reference=setup(),refgeo=geometry(reference),selected='S',mode='orbit'
function redraw(){
 clearDecor();geo=geometry(p)
 for(let k in refs){
 let pos=p.pos[k];bodies[k].visible=!!pos&&(k!=='P'||!!p.enabled)
 if(pos)bodies[k].position.set(...pos.map((n,i)=>n-refs[k][i]))
 }
 const {S,V:v,D,G,E,P}=p.pos
 fixture(()=>{
 const [u,h,z]=S
 post(u+.22,.10,z,h+.39,.014,steel);post(u+.22,.09,z,.15,.025,black)
 rod([u,h+.395,z],[u+.40,h+.395,z],.008,steel);post(u,h+.33,z,h+.395,.007,steel)
 for(let i=0;i<5;i++){let a=i*Math.PI*.4,m=u+.22+.27*Math.sin(a),n=z+.27*Math.cos(a)
 rod([u+.22,.12,z],[m,.065,n],.017,steel);rod([m,.032,n-.013],[m,.032,n+.013],.032,black)}
 const [j,t,k]=v,base=j+.28
 post(base,.05,k,t*.61,.014,black)
 for(let i=0;i<3;i++)rod([base,.09,k],[base+.26*Math.sin(i*2.094),.015,k+.26*Math.cos(i*2.094)],.013,black)
 rod([j,t-.05,k],[base+.16,t*.61-(t*.39-.05)*.16/.28,k],.012,black);ball([base,t*.61,k],.032,black)
 const plinth=([x,y,z],w,d)=>box([x,y/2,z],[w,y,d],white)
 const close=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])<.55&&Math.abs(a[1]-b[1])<.002
 const top=[D[0],D[1]-.076,D[2]]
 if(close(G,top))plinth([(G[0]+top[0])/2,top[1],top[2]],.80,.62)
 else {plinth(top,.48,.53);plinth(G,.36,.42)}
 box([D[0]-.07,top[1]+.01,D[2]-.035],[.27,.02,.29],black)
 post(D[0]-.15,top[1]+.02,D[2]-.12,D[1]+.734,.008,steel)
 if(E){const below=[E[0],E[1]-.15,E[2]]
 if(p.enabled&&close(P,below))plinth([(P[0]+E[0])/2,P[1],P[2]],.79,.46)
 else plinth(below,.33,.35)
 post(E[0]-.13,below[1],E[2]-.11,E[1]+.395,.008,steel)
 rod([E[0]-.13,E[1]+.385,E[2]-.11],[E[0],E[1]+.385,E[2]],.007,steel)
 post(E[0],E[1]+.325,E[2],E[1]+.385,.006,steel)}
 if(P&&p.enabled&&(!E||!close(P,[E[0],E[1]-.15,E[2]])))plinth(P,.36,.38)
 for(let path of geo.routes){
 const curve=new T.CatmullRomCurve3(path.pts.map(pt=>V(...pt))),gas=path.type==='gas'
 mesh(new T.TubeGeometry(curve,60,(gas?p.gas*.0019:p.liquid*.0045),8),path.k===5?teal:gas?edge:hose,[0,0,0])
 const dots=Array.from({length:Math.ceil(path.len*6)},()=>ball([0,0,0],.009,new T.MeshBasicMaterial({color:gas?0x227e9f:0xe67a10})))
 tracks.push({curve,dots,k:path.type==='gas'?5:path.k,phase:0})}
 })
 renderer.shadowMap.needsUpdate=true
 $('inside').hidden=!E&&!P
 $('pump').disabled=$('enabled').disabled=!P
 $('lift').disabled=!P||!p.enabled
 $('r').disabled=!E
 $('key').innerHTML='<i></i>Liquid <i></i>Gas · '+['Trapped','Recirculated','Open boundary'][p.path]
}
function pick(k){
 selected=k
 $('part').innerHTML=Object.keys(p.pos).map(n=>'<option value="'+n+'">'+names[n]+'</option>').join('')
 $('part').value=k
 for(let i=0;i<3;i++){
 const field=$('axis'+i)
 field.min=i===1?(k==='D'||k==='E'?.21:.15):-1.8;field.max=i===1?2.15:1.8
 field.value=p.pos[k][i];$('out'+i).value=p.pos[k][i].toFixed(3)+' m'}
}
function relocate(values){
 p.pos[selected]=values.map((v,i)=>Math.min(+$('axis'+i).max,Math.max(+$('axis'+i).min,+v.toFixed(3))))
 pick(selected);redraw();restart()
}
function restart(){running=false;x=fresh(p);y=fresh(reference);draw()}
function choose(id){
 p.id=id;p.pos=setup(id).pos;pick('S');$('layout').value=id;view('home');redraw();restart()
}
$('layout').onchange=()=>choose($('layout').value)
$('restore').onclick=()=>choose(p.id)
$('part').onchange=()=>pick($('part').value)
for(let i=0;i<3;i++)$('axis'+i).oninput=e=>{let a=[...p.pos[selected]];a[i]=+e.target.value;relocate(a)}
$('mode').onchange=e=>{mode=e.target.value;el.style.cursor=mode==='orbit'?'grab':'move'}
function compare(){
 let html='<table><tr><th>1 h</th><th>Made</th><th>Back</th><th>Supply</th></tr>'
 for(let id of ['Edit','A','B','C','D']){
 const a=id==='Edit'?p:{...p,id,pos:setup(id).pos},s=run(a)
 html+='<tr><td>'+id+'</td><td>'+fmt(s.H/1000)+'</td><td>'+fmt(s.R)+'</td><td>'+fmt(s.A)+'</td></tr>'}
 $('comparison').innerHTML=html+'</table><small>g · same controls · fresh start</small>'
}
$('bench').onclick=compare
function updateStatus(g){
 const h=assess(p,x,geo),hasE=!!p.pos.E, line=x.line.reduce((n,v)=>n+v,0)
 $('hydro').innerHTML='Feed head '+fmt(h.feedHead)+' m · Drain '+fmt(h.drainHead)+' m<br>Feed limit '+fmt(h.feed)+' g/min'+(hasE?' · Lift '+fmt(-h.returnHead)+' m':'')+'<br>Liquid '+fmt(geo.lf+geo.ld+geo.lr)+' m · Gas '+fmt(geo.lg)+' m<br>Lines '+fmt(line)+' / '+fmt(geo.vol)+' g · First return '+(x.first===null?'—':x.first+' s')+'<br>Gas moved '+fmt(x.liters)+' L · Backpressure '+fmt(x.back)+' Pa'
 $('alerts').textContent=[h.feed<=0&&'Feed stalled',h.drain<=0&&'Drain stalled',hasE&&h.ret<=0&&'Return stalled',h.potential**2*p.resistance<p.threshold&&'Below onset',p.path===2&&'Open boundary · residual exits',p.path===0&&'Trapped gas',!h.closed&&'Generation blocked'].filter(Boolean).join(' · ')
}
