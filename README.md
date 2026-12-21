# Vape Machine · V72

[3D workbench](https://bennyrust.github.io/VapeMachine/) · [Technical study](V72/Review.pdf) · [Return comparison](V72/Return-study-V71.pdf) · [15 GLB models](V72/VapeMachine-V72-3D.zip)

## Explore the loop

Open index.html or serve the repository with `python3 -m http.server 8000`. The calculations run locally. WebGL is required for the 3D scene. The diagram, plots, replay and numerical table can be used independently.

Select an architecture and return method. C meters the supply, D uses a raised bag, E isolates a local chamber, F shares one reservoir, and G includes a proposed thermal collar. G stays cold unless challenged. The second letter distinguishes direct gravity (G), assisted direct (P) and isolated batch (B). The default view is [F batch](https://bennyrust.github.io/VapeMachine/?case=F-B). Drag to orbit, scroll or pinch to zoom. Select **Return**, **Isolate return**, **Assist**, **Receiver** or **Entry** where applicable. Switch to **Diagram** for a flow schematic.

Blue identifies the proposed return even when stalled. Animated markers indicate modeled activity at the replay cursor. Their speed and spacing do not predict transport. The source and level surfaces are visual references. Use the numerical inventories. Scrub to 216 seconds in F batch at reference settings to inspect an assisted discharge.

## What changed

The 15 cases share the V72 solver and preserve the V71 elevation differences. Gravity bypasses the receiver. Pump adds a supported inline pressure source. Batch fills a separate receiver, isolates it and discharges through an assisted outlet. In C the feed meter remains independent. The outlets in E and G reach bulk storage. The outlet in F reaches its shared reservoir. Any viewer can switch between two length bases.

- **3D lengths** uses sampled return centrelines and a 90 mm equivalent tube through the assist envelope where present. The low receiver port is the reference for discharge geometry. This changes the straight-tube resistance and filled inventory. In F batch at 4 mm bore it gives 13.11 mL.
- **Study lengths** reproduces the archived 855 numerical comparisons on the original reference geometry. In F batch the same bore gives 10.23 mL. The [study mode](https://bennyrust.github.io/VapeMachine/?case=F-B&length=study) retains the same visible apparatus. The switch changes the analytical length basis.

Change a parameter to restart the short replay. Use **Apply settings to all 15** for the eight-hour table. Simulated transfer can displace initial liquid for multiple days before any freshly collected material is credited. Neither the pressure switch nor gross outlet volume proves recovery.

## Evidence and reproduction

[Route results](V72/routes.csv) · [Daily scenarios](V72/experiments.csv) · [Endurance](V72/endurance.csv) · [Acceptance requirements](V72/acceptance.csv) · [Equipment evidence](V72/inputs/V67/evidence.csv)

In a working copy of V72, run `node tests.cjs`, `node run.cjs`, `python3 verify.py`, then `node compare.cjs` with Node 24 and Python 3. The scripts recreate numerical output in that working directory. The final script checks the exported scenes in scenes.json, reproduces all study reference rows and runs the routed comparisons. The live scene is index3d.html, with the return geometry also available in routes.js. The standalone model ZIP contains static GLBs with no external textures. The root-level historical build.py belongs to a previous version.

All supports, return components, tube jackets, locations and connections are concept geometry. Hardware curves, real pressure and thermal response, capacity, leakage, two-phase flow, fitted tubing, priming and actual fluid properties require independent evidence. Local rises and bends can trap gas. The model assumes full lines and ignores those effects. The provisional envelope of an actuator does not identify a selected product. The rendering and validation of GLB files convey no design approval. All ten physical requirements remain open.

## Earlier versions

[Reservoir study](reservoirs.html) · [V70 workbench](V67/index.html) · [Equipment tables](V68/records.html) · [V60 replay](gallery.html)

