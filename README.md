# Logic Desk
A browser-based digital logic workbench by Prince Kumar.

Run locally with Python 3 using `python -m http.server 8000 --directory dist`, then visit http://localhost:8000. No package installation or credentials required. Deploy the contents of dist on a static host. To refresh the downloadable source, run `sh package.sh` with zip installed.

## First circuit
Add Input twice, AND and Output. Select AND and set both sources in the inspector. Set Output to AND. Toggle each input. Only 11 should produce 1. Changes save automatically in this browser. Reset clears all parts and wires while retaining the project name. Undo restores them before reloading. Download the source from Settings. Only one project is stored locally per browser origin and clearing site data removes it.

## Development
With Node 24 run `node --test test.mjs`. The app uses native JavaScript modules. dist/engine.js validates version 1 JSON, recursively evaluates dependencies once per run and rejects incomplete truth tables. dist/app.js handles history, SVG editing, browser storage and settings. dist/art.js provides the entrance and symbols. dist/style.css contains responsive layouts and theme variables.

## Limits
One driver per pin. The manual clock drives rising-edge SR, D, JK and T flip-flops directly. Each has one Q output, initially zero. All sample the pre-edge data together. Invalid SR = 11 produces unknown Q. Reset Q in the inspector or apply valid set or reset data on a rising edge. Clocked circuits do not generate combinational truth tables. Missing signals and unsupported feedback propagate unknown values conservatively. No physical timing, asynchronous preset or clear, server sync, guaranteed offline reload, K-maps or HDL. Maximum 400 components and 10 independent truth-table inputs.

Fonts and their separate licences are in dist/fonts. Application code uses MIT.

## Wiring and components
Select a line, then Disconnect wire or Delete. You can also select a receiving component and disconnect an individual input. Undo restores the connection.

The active-high tri-state buffer drives Z when disabled. Probe or Output can show Z. Ordinary gates conservatively treat floating inputs as unknown. Multi-driver buses are unsupported. Digit reads four bits from top to bottom with weights 8,4,2,1. Three-input XOR means odd parity. Clock is a manual low/high toggle. Push is momentary while held on the board.

Reference materials: [UCR flip-flop tables](https://cs.ucr.edu/~ehwang/courses/cs120b/flipflop.pdf), [TI logic guide](https://www.ti.com/lit/an/scya049a/scya049a.pdf), [UCSD multiplexer exercise](https://cseweb.ucsd.edu/classes/sp07/cse140/exams/finalexercisesol.pdf).

## Workspace controls
Drag a gate to move it. Drag between pins or tap two pins to connect. Pan with a blank area, middle mouse, Space and drag while the board has focus, or two fingers. Pinch to zoom or use the wheel over a point. Fit frames the circuit. Tablets use Parts and Properties drawers. Phones have a scrolling parts strip and a Tools menu with New, Reset and Settings. Circuits save automatically in this browser.

The board is vector SVG in CSS pixels. Browsers rasterize it at the device pixel ratio. Multiplying pointer coordinates by that ratio would offset pin selection. Rotation preserves the visible center and circuit coordinates. Motion frames update the viewport or the dragged component and attached wires only.

For the workspace update, replace dist/index.html, dist/app.js and dist/style.css together and include dist/view.js. The archive includes the complete site. To run the separate synthetic gesture checks, serve the repository root locally with `python -m http.server 8001 --bind 127.0.0.1` and open http://127.0.0.1:8001/layout-test.html in a fresh browser profile. Deploy only dist.
