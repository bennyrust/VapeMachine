import os
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
with sync_playwright() as w:
 b=w.chromium.launch(args=["--js-flags=--jitless","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"],executable_path=os.getenv("CHROMIUM"))
 p=b.new_page()
 p.set_default_timeout(15000);p.on("pageerror",lambda e: print(str(e)[:150]))
 p.goto(Path("index.html").resolve().as_uri())
 for i in 'ABCD':
  p.select_option('#layout',i,timeout=4000)
  p.click('#hour',timeout=4000)
  print(i,p.inner_text('#hydro'))
  p.screenshot(path='/tmp/'+i+'.png')
 p.click('#bench');print(p.inner_text('#comparison'))
