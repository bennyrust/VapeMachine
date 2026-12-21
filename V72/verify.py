from pathlib import Path as P
import json,csv,math,hashlib
for path in P('inputs').rglob('*.csv'):
 assert hashlib.sha256(path.read_bytes()).hexdigest()==json.loads(P('inputs.json').read_text())[str(path.relative_to('inputs'))]
assert len(list(P('inputs').rglob('*.csv')))==8
def read(n):
 with P(n+'.csv').open() as f:return list(csv.DictReader(f))
def save(n,a):
 with P(n+'.csv').open('w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=a[0]);w.writeheader();w.writerows(a)
def near(x,y,t=2e-5):assert math.isclose(float(x),float(y),abs_tol=t,rel_tol=1e-10),(x,y)
D=json.loads(P('basis.json').read_text());cases=D['cases']
r=read('experiments');cv=read('resolution');b=read('burden');h=read('end-state');d=read('endurance')
assert [len(z) for z in (r,cv,b,h)]==[480,60,300,15]
assert len(set((x['probe'],x['id']) for x in r))==len(r)
assert all(x['Current status']=='OPEN' for x in read('acceptance'))
for x in r+cv+b+h:
 assert x['wetRelease']=='false' and float(x['peakErr'])<1e-4
 assert float(x['peakGasErr'])<1e-8
 f=lambda k:float(x[k])
 near(f('drawn'),f('air')+f('bowl')+f('tank')+f('wall')+f('transferred'))
 near(f('swallowed'),f('tank')+f('bowl')+f('transferred'))
 near(f('attemptVolume'),f('drawn')+f('deficit'))
 near(f('fresh'),max(0,f('transferred')-f('prime0')))
 near(f('stock')+f('local')+f('air')+f('wall')+f('bowl')+f('tank')+f('leak'),90000+(60 if x.get('probe')=='double buffer' else 30 if x['id'][0] in 'CEG' else 0))
for x in d:
 near(sum(float(x[k]) for k in ['stock','local','air','wall','bowl','tank','leak']),90000+(30 if x['id'][0] in 'CEG' else 0))
rho=1151.6;g=9.80665;P0=100000
results=[];refs=[x for x in r if x['probe']=='reference']
for case in cases:
 a,m=case.split('-');l=D['legs'][a];batch=m=='B'
 y=next(x for x in refs if x['id']==case)
 h0=next(x for x in h if x['id']==case)
 for v in [4,2.1]:
  h1= l['z1'] if batch else l['fall']
  L=l['L1'] if batch else l['L']
  def visc(L):return 8*.35598*L*1e-9/(math.pi*(v/2000)**4)
  H1=h1*.001*rho*g
  S=H1-visc(L)
  # Quiescent equal-pressure endpoints, wetting barrier zero. Strictly positive residual required.
  def gasmin(M):return 10*(1+P0/M) if batch and M>0 else None
  vol=math.pi*(v/2000)**2*(L+(l['L2'] if batch else 0))*1e6
  if v==4:near(vol*1000,y['prime0'])
  base=next(q for q in read('inputs/V71/reference-direct') if q['arch']==a and float(q['d_mm'])==v)
  near(base['H_Pa'],l['fall']*.001*rho*g)
  near(base['K'],visc(l['L']))
  low=visc(l['L2'])-l['z2']*.001*rho*g if batch else None
  u=float(y['transferred'])
  results.append(dict(id=case,ID_mm=v,first_static_Pa=H1,first_friction_Pa_at_1uLs=visc(L),
   equal_gas_drive_balance_Pa_at_1uLs=S,first_assist_floor_Pa_at_1uLs=max(0,-S),first_assist_floor_Pa_at_1uLs_and_1kPa=max(0,1000-S),
   receiver_headspace_floor_uL_at_rest_zero_rate=gasmin(H1),receiver_headspace_floor_uL_at_rest_at_1uLs=gasmin(S),
   discharge_assist_floor_at_low_level_Pa_at_1uLs=max(0,low) if batch else '',
   line_mL=vol,one_day_prime_bore_ceiling_mm=math.sqrt(u/(250*math.pi*(L+(l['L2'] if batch else 0)))) if u and v==4 else '',
   first_positive_after_prime_day=(math.floor(float(h0['firstFresh'])/86400)+1) if v==4 and h0['firstFresh'] else '',
   scope='fixed reference comparisons from scene coordinates. no safety allowance or part acceptance'))
 days=[x for x in d if x['id']==case]
 assert [int(x['day']) for x in days]==([1] if h0['stopReason'] else [1,7,30,90])
 for k in ['drawn','transferred','stock','fresh','deficit']:near(days[0][k],y[k])
assert all(float(v['fresh'])==0 for v in refs)
save('envelopes',results)
diff=[]
for case in cases:
 sub=[z for z in cv if z['id']==case];assert len(sub)==4
 assert len(set((p['firstIssue'],p['stopReason']) for p in sub))==1
 diff.append({'id':case,**{k:max(float(y[k]) for y in sub)-min(float(y[k]) for y in sub) for k in ['drawn','transferred','highBowl','deficit','seconds','lowSeat']}})
save('numerical-spread',diff)
print('All 15 cases independently checked. Total',len(r+cv+b+h),'runs. Checkpoints',len(d))
print('Maximum absolute liquid residual and gas residual',max(float(x['peakErr']) for x in r+b+cv+h),max(float(x['peakGasErr']) for x in r+b+cv+h))
print('Largest step spread over first 1800 s or stop', {k: max(x[k] for x in diff) for k in list(diff[0])[1:]})
print('V71 pressure losses and charge recomputed from radii. Predictions withheld. No gate change.')

bores=[]
for z in results:
 if z['ID_mm']!=4:continue
 a,mode=z['id'].split('-')
 dz=z['first_static_Pa'];fr=z['first_friction_Pa_at_1uLs']
 if mode!='G':continue
 q=next(x for x in refs if x['id']==z['id'])
 for gas in [0,1000]:
  for rate in [1,float(q['swallowed'])/float(q['seconds'])]:
   low=4*(fr*rate/(dz-gas))**.25 if dz>gas else None
   hi=z['one_day_prime_bore_ceiling_mm'] or None
   bores.append(dict(id=z['id'],adverse_Pa=gas,comparison_uLs=rate,
     friction_floor_mm=low,prime_ceiling_mm=hi,overlap=bool(hi and low and low<hi),
     caveat='fixed throughput from 4 mm run, circular filled line and constant pressure. Neither a specified tube nor a forecast'))
save('bore-conflict',bores)
