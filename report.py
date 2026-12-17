import csv,base64
from pathlib import Path
rows=list(csv.DictReader(open('results.csv')))
def num(n):return f'{float(n):.2f}' if n else '—'
def table(head,data):
 return '<table><tr>'+''.join('<th>'+s+'</th>' for s in head.split('|'))+'</tr>'+''.join('<tr>'+''.join('<td>'+str(n)+'</td>' for n in row)+'</tr>' for row in data)+'</table>'
def results(k,keys):
 return table('Layout|'+keys.replace('initial_Pa','Draw Pa').replace('_',' '),[[r['layout']]+[num(r[n]) for n in keys.split('|')] for r in rows if r['property']==k])
s="""<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>VapeMachine · Spatial study</title><style>
@page{size:A4;margin:17mm}body{max-width:780px;margin:auto;font:13px/1.45 Arial,sans-serif;color:#172120}article{break-before:page;padding:10px;overflow:auto}article:first-child{break-before:auto}header{border-bottom:1px solid;padding-bottom:8px;letter-spacing:2px;font-size:11px}h1{font-size:28px}h2{font-size:17px;margin:18px 0 5px}table{border-collapse:collapse;font:13px Arial;width:100%}th,td{text-align:right;border-bottom:1px solid #ccd6d4;padding:5px}th{background:#e1efeb}td:first-child,th:first-child{text-align:left}a,b,h2{color:#05665e}</style>"""
def page(n,title):return f'<article><header>VAPEMACHINE &nbsp; / &nbsp; SPATIAL STUDY &nbsp; / &nbsp; 0{n}</header><h1>{title}</h1>'
s+=page(1,'Where the liquid goes')+"""<p><b>D gives the quickest first return. A has the greatest draw pressure margin.</b> Both depend on assumed pressures and an ideal sealed feed.</p>
<h2>Cold start · one hour</h2>"""+results('base','made_g|returned_g|first_s|lines_g|supply_g|initial_Pa')+"""
<p>Made and returned count repeated circulation. Supply is the remaining reservoir inventory. The first return occurs after the empty liquid lines fill. Liquid still in the tubing remains inside the system.</p>
<h2>Eight hours · same start</h2>"""+results('long','made_g|returned_g|supply_g|deposited_g|airborne_g')+"""
<p>Between hours one and eight every layout returns about 126 g more. The lead in cumulative return comes mainly from startup and line volume. Repeated circulation can exceed the initial 100 g. These results cannot establish continuous operation.</p>
<h2>What changes between layouts</h2>"""+results('base','feed_m|drain_m|return_m|gas_m|drainHead_m')+"""
<p><b>A</b> Elevated supply, separate receiver, powered return. Bypassing the pump leaves liquid in the receiver. The initial uphill return requires 1.465 m of lift before friction.</p>
<p><b>B</b> Shared supply between collector and vaporizer. Gravity feeds and drains, with only 0.14 m initial feed head and 0.18 m drain head.</p>
<p><b>C</b> Low shared supply. The powered feed overcomes 0.81 m of initial rise. Gravity returns condensate directly.</p>
<p><b>D</b> Vertical stack. The shortest liquid path holds 1.16 g. Its longer gas route leaves less draw margin than A. At a hypothetical 120 Pa threshold only A and C still activate.</p>
<p>Each preset changes routing and coordinates together. B and D share the same connections, so their differences isolate placement.</p></article>"""
s+=page(2,'Moving one part at a time')+"""<p>Each cell shows <b>grams returned in one hour</b> after moving one anchor −0.20 m / +0.20 m along the named axis. All other positions stay fixed. Heights stop at 0.15 m for C supply and D gas pump on the downward test. A dash means absent.</p>"""
def pair(i,k):
 return ' / '.join(num(r['returned_g']) for r in rows if r['layout']==i and r['property']==k) or '—'
s+=table('Anchor|A|B|C|D',[['Default']+[pair(i,'base') for i in 'ABCD']]+[[name+' · '+j]+[pair(i,k+j) for i in 'ABCD'] for k,name in zip('SVGDEP',['Supply','Vaporizer','Gas pump','Collector','Receiver','Liquid pump']) for j in 'XYZ'])
s+="""<h2>Elevation determines whether gravity works</h2>
<p>In B, lowering the bag by 20 cm stops feed. Raising it by the same distance allows generation but stops drainage. At 100 g the initial range for positive head is 0.93 &lt; bag Y &lt; 1.25 m. This excludes friction and the lower limit rises as the bag empties.</p>
<p>Lowering A’s collector or raising its receiver by 20 cm reverses the drain head. In D, lowering the collector leaves 5 cm of head and shortens the drain. Return improves slightly at this assumed viscosity.</p>
<h2>Horizontal position changes length</h2>
<p>X and Z affect line volume and resistance. Moving an intermediate pump changes the detour. Its elevation does not change net lift between fixed endpoints. Suction limits are omitted. Gas pump moves can change pressure without changing output while the threshold is met and transport capacity remains sufficient.</p></article>"""
s+=page(3,'Sensitivity to settings')+"""<p>One-hour return in grams. Each test starts fresh and changes one setting. Values in each cell follow the order in the second column. A dash indicates no pump. Zero can mean no generation, no collection or liquid held upstream. The CSV separates these cases.</p>"""
tests=[('Fill · g','charge','20 / 160'),('Liquid bore · mm','liquid','0.6 / 2.4'),('Gas bore · mm','gas','2 / 7'),('Bow · %','bend','0 / 60'),('Pump head · m','lift','0 / 1 / 3'),('Pump','enabled','Bypass'),('Gas','path','Trapped / open'),('Capture · %','capture','0 / 50 / 100'),('Cooling · W','q','0 / 5'),('Rate · g/min','v','0 / 2'),('Onset · Pa','threshold','120')]
for ids in ['AB','CD']:
 s+='<h2>Layouts '+ids[0]+' and '+ids[1]+'</h2>'+table('Setting|Values|'+'|'.join(ids),[[n,v]+[pair(i,k) for i in ids] for n,k,v in tests])
s+="""<p><b>Fill</b> changes level. B at 20 g begins with 12 mm of head and generates only 2.87 g. <b>Liquid bore</b> trades resistance against storage. Doubling diameter quadruples capacity. A at 2.4 mm takes 3,372 s to return liquid.</p>
<p><b>Gas bore</b> affects draw pressure. At 2 mm all four fall below 80 Pa. <b>Bow</b> lengthens both circuits without changing static head. A at 60% takes 1,296 s to return liquid.</p>
<p><b>Pump head</b> helps until another limit dominates. At 1 m A cannot return and C feeds slowly. Bypass removes the detour and boost. <b>Gas routing</b> determines whether residual material has another pass. Cooling and capture each limit recovery.</p></article>"""
s+=page(4,'Model & limits')+"""<h2>Reproduce the study</h2><p>Choose a layout, then Trials &amp; balance → Preset defaults → +1 h. Compare 1 h uses current settings for every layout, including pump bypass. Restore positions keeps settings. Reset empties lines and restores the selected charge. The supply chart displays the last 600 seconds against A defaults.</p>
<p>Use Position and X, Y, Z or drag in Move mode. Y is height above the floor. Anchors are bag bases, vaporizer center, pump bases and collector outlet. Tube widths are exaggerated visually. Supports and cooling equipment follow their assembly. No interference, clearance, hose sag or tipping checks.</p>
<h2>Liquid circuit</h2><p>Virtual non-nicotine fluid, 1 g/mL and 5 mPa·s. Initial fill 100 g. Bag surface equals base plus 1.6 mm per gram. Feed head uses surface minus vaporizer height. Drain destination is 335 mm above receiver base or 290 mm above shared bag base. Equal endpoint gas pressure assumed.</p>
<p>Each route bows sideways by 15% of span at midpoint using a sine curve sampled in 20 segments. Volume = area × length. Resistance = 128 μL / (π d⁴) in SI units. Pressure = ρg × elevation difference plus pump boost. The ideal pump loses head linearly from 2 m at zero flow to zero at 3 g/min. One-way flow, 1.2 mm bore, feed cap 1, drain 3, A return 1.5 g/min. Lines retain their prime. No air locks, reverse flow or transient pump behavior.</p>
<h2>Gas, capture and energy</h2><p>Three seconds on every ten. Virtual gas source 900 Pa at shutoff, 0.72 L/min free delivery. Solve 900 − backpressure = (900/0.72 + tube resistance) Q + 400 Q² with Q in L/min, 4 mm bore and 18 μPa·s viscosity. Activation requires 400 Q² ≥ 80 Pa. Trapped mode uses a 10 L idealized compression volume. Open mode discards uncaptured transported mass. Recirculation lets it pass again. Air itself does not condense here.</p>
<p>One-second steps. Generation 1 g/min during draws, 0.5 g pod, 3 g/L transport ceiling, 85% capture, 2%/min residual deposition. Cooling 20 W. Heat and cooler references 400/500 W at 5% coupling. A 1,000 J/g proxy tracks generation minus capture against airborne, deposited and exited mass. No thermal dynamics or measured efficiency.</p>
<h2>Verification</h2><p>228 runs. Final mass errors below 10⁻⁷ g and energy bookkeeping errors below 10⁻⁶ J. Named devices default to blocked. Onset, continuous feed, seals, pressure curves and recovery require measurement. No exposure or hardware validation.</p>
<p>Equation references · <a href="https://openstax.org/books/university-physics-volume-1/pages/14-key-equations">OpenStax fluid mechanics</a> · <a href="https://www.energy.gov/sites/default/files/2026-04/DOE-HDBK-1012-92_VOL3.pdf#page=78">DOE fluid flow</a>. Numerical settings are modeling assumptions.</p></article>"""
Path('study.html').write_text(s)
s=Path('index.html').read_text().replace('<script src="three.min.js"></script>','<script>/*'+Path('THREE-LICENSE.txt').read_text()+'*/\n'+Path('three.min.js').read_text()+'\n</script>')
for page in ['survey','study']:
 data=base64.b64encode(Path(page+'.html').read_bytes()).decode()
 s=s.replace('href="'+page+'.html"','id="'+page+'Link" href="#"')
 s+='<script>document.getElementById("'+page+'Link").href=URL.createObjectURL(new Blob([Uint8Array.from(atob("'+data+'"),c=>c.charCodeAt(0))],{type:"text/html"}))</script>'
Path('../VapeMachine-Spatial.html').write_text(s)
