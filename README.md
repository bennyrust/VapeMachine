# VapeMachine · Spatial
Open index.html locally with WebGL enabled, or run python3 -m http.server 8000 here and visit http://localhost:8000/. Open study.html for methods and results. survey.html and parts.csv / devices.csv preserve the component research.

Choose an arrangement, select a part, then drag in Move X/Y or X/Z or use sliders. Position edits reset inventories. Compare 1 h runs your edit and the four standard positions with shared controls. Use Trials & balance → Preset defaults before comparing with results.csv.

Run node study.js to regenerate results.csv and check balances. Each coordinate row gives the absolute edited value in metres, ordered lower then higher. S supply, V vaporizer, G gas pump, D collector, E receiver, P liquid pump. Settings use the units and codes in model.js. Blank first_s means no return. Long runs last eight hours, others one hour.

Rebuild with python3 build.py then node study.js then python3 report.py. template.html is the earlier UI source used by build.py. report.py writes standalone HTML one directory above. Browser checks require Python Playwright and CHROMIUM set to a Chromium executable. test.py checks the main page and verify.py exports the PDF and exercises the standalone.

Non-nicotine virtual fluid only. Model assumptions and dimensional approximations do not validate hardware, containment, exposure or sustained operation.
