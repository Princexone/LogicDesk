
# Logic Desk.

A free, browser-based digital logic simulator built by Prince Kumar to make studying and practicing logic gates more interactive.

## About the Project

Logic Desk started as a personal project while I was studying logic gates as part of my BCA curriculum. I wanted to create my own workspace where I could build digital circuits, experiment with different inputs, and understand how logic gates work.

The project focuses on simplicity, accessibility, and learning through experimentation.

## Live Demo

Try Logic Desk here: [Launch Logic Desk](https://logicdesk.chauchanprince1985.workers.dev/)

No account, installation, or credentials required.

## Features

- Interactive digital logic simulation
- Real-time signal evaluation
- Drag-and-drop components
- Interactive wire connections
- Combinational and sequential circuits
- Automatic combinational truth table generation
- Input and output components
- Manual clock and flip-flops
- Undo and redo
- Circuit reset and wire disconnection
- Light and dark themes
- Customizable workspace
- Automatic local saving
- Responsive design for desktops, tablets, and mobile devices
- Touch gestures, panning, and zooming
- Downloadable source code

## Technologies Used

- HTML5
- CSS3
- JavaScript (ES Modules)
- SVG (Scalable Vector Graphics)
- Browser Local Storage
- Node.js for testing
- Cloudflare for deployment

## Getting Started

### Run Locally

Clone the repository:

```bash
git clone https://github.com/Princexone/LogicDesk.git
cd LogicDesk
```

Start a local server using Python 3:

```bash
python -m http.server 8000 --directory dist
```

Open the following address in your browser:

http://localhost:8000

No additional package installation or credentials are required to run the application.

### Deployment

Deploy the contents of the `dist` directory to a static hosting provider.

To refresh the downloadable source archive, run the following command with `zip` installed:

```bash
sh package.sh
```

## Build Your First Circuit

Follow these steps to create a simple AND gate circuit:

1. Add two Input components.
2. Add an AND gate.
3. Add an Output component.
4. Connect both inputs to the AND gate.
5. Connect the AND gate to the Output component.
6. Toggle the inputs to observe the output.

### AND Gate Truth Table

| Input A | Input B | Output |
|---------|---------|--------|
| 0       | 0       | 0      |
| 0       | 1       | 0      |
| 1       | 0       | 0      |
| 1       | 1       | 1      |

The output is 1 only when both inputs are 1.

Changes are automatically saved in the current browser. Reset clears all components and wires while retaining the project name. Undo can restore the previous circuit before reloading.

Only one project is stored locally per browser origin. Clearing browser site data removes the saved project.

## Workspace Controls

| Action | Control |
|--------|---------|
| Move a component | Drag the component |
| Connect components | Drag between pins or tap two compatible pins |
| Disconnect a wire | Select the wire and choose Disconnect wire or Delete |
| Pan the workspace | Drag a blank area, use the middle mouse button, or hold Space while dragging with the board focused |
| Touch panning | Two-finger movement |
| Zoom | Mouse wheel or pinch gesture |
| Fit circuit | Select Fit |
| Undo changes | Undo |
| Restore undone changes | Redo |
| Clear the workspace | Reset |

Individual input connections can also be disconnected through the receiving component's inspector.

On tablets, the workspace uses Parts and Properties drawers. On mobile devices, a scrolling parts strip and Tools menu provide access to New, Reset, and Settings.

## Wiring and Components

Each input pin supports one driver.

The active-high tri-state buffer produces a high-impedance state (Z) when disabled. Probe and Output components can display this state.

Ordinary logic gates conservatively treat floating inputs as unknown values. Multi-driver buses are not supported.

The Digit component reads four bits from top to bottom with weights of 8, 4, 2, and 1.

A three-input XOR gate produces a high output when an odd number of its inputs are high.

The Clock component is a manual low/high toggle. The Push component is momentary and remains active while held on the board.

## Sequential Logic

Logic Desk supports the following rising-edge flip-flops:

- SR flip-flop
- D flip-flop
- JK flip-flop
- T flip-flop

Each flip-flop has one Q output, initially set to zero.

The manual clock drives the flip-flops directly. All connected flip-flops sample their pre-edge input values together on a rising clock edge.

For the SR flip-flop, the invalid input combination S = 1 and R = 1 produces an unknown Q value.

The Q value can be reset through the inspector or restored using valid set or reset inputs on a rising clock edge.

Clocked circuits do not generate combinational truth tables.

## Development

Logic Desk uses native JavaScript modules without requiring a frontend framework.

### Running Tests

With Node.js 24 installed, run:

```bash
node --test test.mjs
```

### Main Application Files

| File | Purpose |
|------|---------|
| `dist/index.html` | Main application structure |
| `dist/engine.js` | Circuit validation and logic evaluation |
| `dist/app.js` | Workspace interaction, history, storage, and settings |
| `dist/art.js` | Landing page artwork and component symbols |
| `dist/view.js` | Workspace viewport and interaction utilities |
| `dist/style.css` | Responsive layouts, styling, and theme variables |
| `dist/fonts/` | Font files and their respective licences |
| `test.mjs` | Automated application tests |
| `package.sh` | Source archive packaging script |

The simulation engine validates version 1 JSON circuit data, recursively evaluates dependencies once per evaluation run, and rejects incomplete truth tables.

## Workspace Rendering

The workspace uses vector-based SVG rendering in CSS pixels.

Browsers rasterize SVG content according to the device pixel ratio. Pointer coordinates are handled without incorrectly multiplying them by the device pixel ratio, preventing offsets during pin selection.

Screen rotation preserves the visible workspace center and circuit coordinates.

During movement, rendering updates are limited to the viewport or the dragged component and its attached wires.

## Gesture Testing

To run the separate synthetic gesture checks, serve the repository root locally:

```bash
python -m http.server 8001 --bind 127.0.0.1
```

Open the following address in a fresh browser profile:

http://127.0.0.1:8001/layout-test.html

For production deployment, deploy only the `dist` directory.

## Current Limitations

Logic Desk is designed as an educational digital logic simulator rather than a professional hardware design tool.

Current limitations include:

- Maximum of 400 components per circuit
- Maximum of 10 independent truth table inputs
- One driver per input pin
- No multi-driver buses
- No physical timing simulation
- No asynchronous preset or clear
- No combinational truth tables for clocked circuits
- No server-side synchronization
- No guaranteed offline reload
- No Karnaugh maps (K-maps)
- No Hardware Description Language (HDL) support

Missing signals and unsupported feedback connections conservatively propagate unknown values.

Projects are stored locally in the browser and are not synchronized across devices.

## Reference Materials

The following educational resources were referenced for digital logic concepts:

- [UCR Flip-Flop Tables](https://cs.ucr.edu/~ehwang/courses/cs120b/flipflop.pdf)
- [Texas Instruments Logic Guide](https://www.ti.com/lit/an/scya049a/scya049a.pdf)
- [UCSD Multiplexer Exercise](https://cseweb.ucsd.edu/classes/sp07/cse140/exams/finalexercisesol.pdf)

## Feedback and Bug Reports

Logic Desk is a personal learning project, and there is always room for improvement.

If you encounter any bugs, unexpected behavior, or have suggestions for new features, feel free to open an issue on GitHub.

[Report a Bug or Suggest a Feature](https://github.com/Princexone/LogicDesk/issues)

All constructive feedback is appreciated.

## Author

**Prince Kumar**

BCA Student | Learning Software Development

- [GitHub](https://github.com/Princexone)

## License

The application source code is licensed under the MIT License.

Fonts and their respective licences are available in the `dist/fonts` directory.

See the LICENSE file for more information.

---

Built out of curiosity, maintained through learning.

