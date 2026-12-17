import os
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
with sync_playwright() as w:
 b=w.chromium.launch(args=["--js-flags=--jitless","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"],executable_path=os.getenv("CHROMIUM"))
 p=b.new_page()
 p.set_default_timeout(15000);p.on("pageerror",lambda e: print(str(e)[:150]))
 p.goto(Path('study.html').resolve().as_uri())
 p.pdf(path='../VapeMachine-Study-Spatial.pdf',scale=.82,print_background=True,prefer_css_page_size=True)
 p.goto(Path('../VapeMachine-Spatial.html').resolve().as_uri())
 p.click('#pause')
 print(p.evaluate("""()=>{let ans=[]
 function input(k,v){$(k).value=v;$(k).dispatchEvent(new Event('input'))}
 for(let i of 'ABCD'){choose(i);advance(3600);ans.push([i,x.R,x.first]);}
 choose('B');input('axis1',.87);advance(3600);ans.push(x.H)
 choose('C');input('enabled',0);advance(3600);ans.push(x.H);input('enabled',1);input('pump',.7);advance(3600);ans.push(x.R)
 input('f',.45);restart();advance(60);ans.push(x.hits)
 trial({});input('device',1);advance(60);ans.push(x.hits);input('what',1);advance(60);ans.push(x.hits)
 trial({});input('q',0);advance(3600);ans.push(x.R);trial({});input('v',0);advance(3600);ans.push(x.H);trial({});$('kit').click();return ans}"""))
 p.select_option('#mode','xy')
 p.mouse.move(400,330);p.mouse.down();p.mouse.move(450,310);p.mouse.up()
 print(p.input_value('#axis0'),p.input_value('#axis1'))
 with p.expect_popup() as win:p.click('#studyLink')
 print(win.value.locator('h1').first.inner_text())
