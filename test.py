import os
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
with sync_playwright() as w:
 b=w.chromium.launch(args=["--js-flags=--jitless","--disable-gpu","--disable-dev-shm-usage"],executable_path=os.getenv("CHROMIUM"))
 p=b.new_page()
 p.set_default_timeout(3000)
 p.goto(Path("index.html").resolve().as_uri())
 def click(i):p.click('#'+i)
 def check():
  assert p.evaluate("Math.abs(x.A+x.G+x.D+x.E+x.L-100)<1e-8 && Math.abs(x.H-x.Q-1000*(x.G+x.L))<1e-5 && Math.min(x.A,x.G,x.D,x.E,x.L)>=0")
  print(p.evaluate('[x.t,x.A,x.G,x.R,x.z]'))
 click('advance');check();assert p.evaluate('x.R>.99')
 click('weak');click('advance');check();assert p.evaluate('x.G>.6')
 click('base');p.fill('#v','0');click('advance');check();assert p.evaluate('x.H==0')
 p.fill('#v','2');p.fill('#q','0');click('advance');check();assert p.evaluate('x.Q==0')
 click('base');p.fill('#v','2');click('run')
 p.select_option('#f',label='KNF NMP 03 · 0.33');p.wait_for_timeout(350);check();assert p.evaluate('x.z[1]<1')
 p.select_option('#f',label='KNF NMP 05 · 0.45');p.wait_for_timeout(350);check();assert p.evaluate('x.z[1]>1')
 p.select_option('#c',index=1);p.select_option('#pump',index=1);p.wait_for_timeout(350);click('pause');check()
 assert p.evaluate('x.z[1]<.67 && x.z[2]<.67')
 assert p.inner_text('#warnings')
 click('openloop');p.evaluate('advance(10000)');check();assert p.evaluate('x.A==0 && x.R==0')
 click('reset');check()
 b.close()
