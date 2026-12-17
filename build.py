from pathlib import Path
src=Path('template.html').read_text().splitlines()
def l(a,b):return '\n'.join(src[a-1:b])+'\n'
s=l(1,9).replace('</style>','''table{width:100%;text-align:right;font-size:12px}th,td{padding:3px}td:first-child{text-align:left}#alerts{color:#923914}#hydro,#alerts{line-height:1.5;margin:8px 0}#mode{width:110px;margin:0}section{flex-wrap:wrap}aside{overflow:auto} @media(max-width:760px){aside{overflow:visible}#hint{display:none}}</style>''').replace('Return pump','Liquid').replace('<span id=hint>Drag to orbit · Scroll to zoom · Select a part','<select id=mode><option value=orbit>Orbit</option><option value=xy>Move X / Y</option><option value=xz>Move X / Z</option></select><span id=hint>Move drags selected part').replace('<span id=clock>','<button id=hour>+1 h</button><span id=clock>')
s+='''<label>Arrangement<select id=layout><option value=A>A · Powered return</option><option value=B>B · Shared reservoir</option><option value=C>C · Powered feed</option><option value=D>D · Gravity stack</option></select></label>
<label>Position<select id=part></select></label>'''+''.join(f'<label>{n} <output id=out{i}></output><input id=axis{i} type=range step=.001></label>' for i,n in enumerate(['X','Y · elevation','Z']))+'''
<button id=restore>Restore positions</button> <button id=bench>Compare 1 h</button><div id=comparison></div>
<div id=hydro></div><div id=alerts></div><small>Geometry, fill and circuit edits restart time.</small>
<details><summary>Lines, fill &amp; circuit</summary><div id=factors></div></details>'''
s+=l(10,12).replace('Feasibility','Layout study').replace('<button id=hour>+1 h</button>','').replace('No return','A · No return').replace('Baseline','Preset defaults')
s+='''<p>Virtual surrogate only · Gas and liquid pressures assumed. Dashed chart = A defaults. Positions are anchors. No collision or clearance solver.</p>'''+l(14,16)+Path('model.js').read_text()+'\nconst p=setup()\n'+l(35,37).replace("$(['device'", "$(id in extra||['path','capture'].includes(id)?'factors':['device'").replace("'seal','path'].includes(id)?''","'seal','path','enabled'].includes(id)?''")
s+="""
$(id).oninput=()=>{p[id]=+$(id).value;$('comparison').innerHTML=''
if(id in extra||id==='path'){redraw();restart();return}
if(id==='device'){p.what=0;$('what').value=0;view('atom')}else if(['h','c','f','d','pump'].includes(id))view(id)
x.gate=null;x.z.fill(0);draw()}
}
"""+l(70,87)+l(96,102)+'let startBag=scene.children.length\n'+l(103,104)+"const bag1=scene.children.slice(startBag);tag=''\n"+l(116,158)+l(160,231)+l(236,278)+"startBag=scene.children.length;tag='inside'\n"+l(285,285)+"const bag2=scene.children.slice(startBag)\n"+l(286,292)+l(306,306)
s+=Path('spatial.js').read_text().replace("clearDecor();","$('comparison').innerHTML='';clearDecor();").replace("const {S,V:v,D,G,E,P}=p.pos","""const {S,V:v,D,G,E,P}=p.pos
 for(let c of candidates)if(c.key==='c')for(let o of c.objects){o.userData.y??=o.position.y;o.position.y=o.userData.y-bodies.D.position.y}""").replace("const [u,h,z]=S","""if(p.c!==500)for(let j of [-1,1])tube([[D[0]-.53+j*.05,p.c===220?.575:.585,D[2]+.2],[D[0]-.34,D[1]+.05,D[2]-.23],[D[0]-.2,D[1]+.374+j*.13,D[2]-.2],[D[0],D[1]+.369+j*.14,D[2]]],.006,teal)
 const [u,h,z]=S""")
s+=l(307,315).replace('-.12,.99,.12,5.18','0,1.14,.12,5.65')+l(316,316).replace('yaw,pitch','yaw,pitch,...p.pos[selected]')+"""el.onpointermove=e=>{if(!drag)return
if(mode!=='orbit'){let q=drag.slice(4),u=3.4*zoom/el.clientHeight;q[0]+=u*(e.clientX-drag[0]);q[mode==='xy'?1:2]+=u*(e.clientY-drag[1])*(mode==='xy'?-1:1);relocate(q);return}
"""+l(317,317).split('return;')[1]+l(318,318).replace('t=>t.visible','t=>t.visible&&t.parent.visible').replace('if(obj)view(obj.object.name)','if(obj&&obj.object.userData.node){pick(obj.object.userData.node);if(mode==="orbit")view(obj.object.name==="device"?"atom":obj.object.name)}')+l(319,323)
s+="""
let [a,b,c,r]=views[focus==='inside'&&!p.pos.E?'pump':focus]||views.home
let node=({atom:'V',feed:'S',catcher:'D',d:'D',c:'D',h:p.h===400?'V':'D',pump:'P',inside:p.pos.E?'E':'P',f:'G'})[focus]
if(node){let off=bodies[node].position;a+=off.x;b+=focus==='c'&&p.c!==500?0:off.y;c+=off.z}
else for(let [u,v,w] of Object.values(p.pos))r=Math.max(r,Math.hypot(u,w)*2.6+1,(v-.36)*4)
let dist=r*zoom*Math.max(1,(focus=='home'?1.27:.76)/cam.aspect)
"""+l(325,327)+l(328,328).split(';',1)[1]+l(329,335)+"const g=x.gate||assess(p,x,geo);updateStatus(g)\n"+l(337,345).replace('for(let i in p)','for(let i in defs)').replace("'Deposits':","'Lines':x.line.reduce((a,b)=>a+b,0),'Exited':x.out,'Deposits':")
s+="""
$('stats').textContent='Heat in / out '+fmt(x.H/1000)+' / '+fmt(x.Q/1000)+' kJ · Residuals '+(mass(x)-p.charge).toExponential(1)+' g · '+energy(x).toExponential(1)+' J'
$('warnings').textContent=[!p.capture&&'Capture off',p.v>p.h*p.k*.0006&&'Heat limited',p.q>p.c*p.k/100&&'Cooling clipped',p.pos.E&&!p.r&&'Return off'].filter(Boolean).join(' · ')
let hi=Math.max(...x.history,...y.history),lo=Math.max(0,Math.min(...x.history,...y.history,hi-1)-.1)
"""+l(349,357).replace('>100</text>',">'+fmt(hi)+'</text>").replace('(100-n)/(100-lo)','(hi-n)/(hi-lo)').replace("x.gate=null","redraw();x.gate=null").replace('configure(defaults)','configure({...defaults,f:.6})')
s+="""
function trial(mod){Object.assign(p,setup(p.id),mod);for(let i in defs)$(i).value=p[i];choose(p.id)}
function advance(n){while(n--){tick(x,p,geo);tick(y,reference,refgeo)}draw()}
"""+l(361,362).replace('onclick=reset','onclick=restart').replace('()=>trial({r:0})',"()=>{p.id='A';trial({r:0})}")
s=s.replace("if(id==='device'){p.what","if(id==='c')redraw();if(id==='device'){p.what")
Path('index.html').write_text(s)
Path('check.js').write_text(s.split('<script>')[-1].split('</script>')[0])
