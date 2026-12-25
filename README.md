<picture><source media="(prefers-color-scheme: dark)" srcset="docs/cover-dark.webp"><img src="docs/cover-light.webp" alt="A gecko cut in half that regrows, then grows again from a single cell" width="100%"></picture>

# GNCA: Growing Neural Cellular Automata

A shape that grows from a single cell and heals itself when you cut it. Every pixel is a cell that runs
the same tiny neural network and sees only its 3×3 neighbourhood. No cell knows the final image: the
shape emerges from local rules learned with deep learning.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/damage-dark.webp"><img src="docs/damage-light.webp" alt="Three geckos: one cut in half, one with a hole in the middle, one without its head. Over 200 steps all three grow back" width="100%"></picture>

Both animations are real runs of the trained model. Nobody tells the cells that something is missing.

The project is a PyTorch reimplementation of the idea in
[Growing Neural Cellular Automata](https://distill.pub/2020/growing-ca/) (Mordvintsev et al., Distill 2020),
plus an interactive macOS app that runs the trained models in plain JavaScript and explains them step by step.

## How it works

Each cell holds 16 numbers: its colour, whether it is alive, and 12 hidden channels that cells use to communicate.
This is one cell of the trained gecko during a real run:

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/step-dark.svg"><img src="docs/step-light.svg" alt="One cell of a growing gecko looks at its eight neighbours, turns what it senses into 48 numbers and, through a small network, into a change of its own 16; after 240 steps the cells have drawn a gecko" width="100%"></picture>

The network is a small MLP shared by all cells (48 → 128 → 16, **8,320 parameters**). Each cell updates with
probability 0.5, so there is no global clock, and a cell with no living neighbour is reset to zero.

Training unrolls 64–96 steps and backpropagates through all of them (BPTT), with per-parameter gradient
normalisation to keep the recurrent gradients stable.

| Mode | Starting states | What the model learns |
|---|---|---|
| `growing` | always the seed | to grow the shape, with no guarantee of what happens afterwards |
| `persistent` | a pool of earlier states | to keep the shape stable |
| `regenerating` | the pool, with circular holes cut into some samples | to rebuild missing parts |

## Trained models

The weights are in `runs/`. The loss is the mean squared error on RGBA at the last training iteration.

| Model | Mode | Iterations | Final loss |
|---|---|---|---|
| Gecko | `growing` | 1,500 | 0.0026 |
| Gecko | `regenerating` | 4,000 | 0.0006 |
| Fish | `regenerating` | 3,000 | 0.0011 |

The gecko's regenerating model took about 80 minutes on an Apple M3 (MPS). This is what it produced from the
seed as training went on, above the error on a logarithmic scale:

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/training-dark.svg"><img src="docs/training-light.svg" alt="Seven geckos grown at training iterations 25, 100, 250, 500, 1,000, 2,000 and 4,000: from a pale blob to a sharp image, while the error falls" width="100%"></picture>

## The app

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/app-dark.webp"><img src="docs/app-light.webp" alt="The app: the gecko in the middle and a small toolbar below" width="100%"></picture>

A native macOS window (Swift + WebKit) around a web page with no dependencies, which also works on a phone. You can:

- cut the organism, plant new seeds, or damage it at random, and watch it recover;
- inspect a single cell and switch between colour, alpha, the 12 hidden channels and the activity map;
- follow 10 short lessons, from "a cell is 16 numbers" to why regeneration needs the sample pool. Many of the
  numbers are computed live from the cell you select.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/learn-dark.webp"><img src="docs/learn-light.webp" alt="Lesson 2, sensing the neighbours: the nine values around the selected cell and the two gradients computed from them" width="100%"></picture>

The automaton in `app/web/nca.js` is written by hand. One deterministic step matches PyTorch to within 3·10⁻⁶.

To try it without building anything, open `app/web/index.html` in a browser. To build the macOS app
(requires the Xcode command line tools):

```bash
pip install -r requirements.txt
bash app/build.sh          # creates app/dist/GNCA.app
```

## Training

```bash
python train.py --mode regenerating --iters 4000
python train.py --mode regenerating --target targets/fish.png --iters 3000 --out runs/emoji/fish
python visualize.py runs/regenerating      # growth.gif, damage.gif, training.gif, loss.png
python export_app_models.py                # weights → app/web/models.js
```

Training uses MPS or CUDA when available, otherwise the CPU.

## Repository layout

| Path | Contents |
|---|---|
| `nca.py` | The model: perception, update rule, alive mask |
| `train.py` | The three training modes |
| `visualize.py` | GIFs and loss curve of a trained model |
| `make_targets.py` | Renders new 40×40 targets from macOS emoji |
| `export_app_models.py`, `export_weights.py` | Export the weights for the app and the demo |
| `app/` | The macOS app and its web page |
| `demo/` | An earlier single-page demo, with the PyTorch test case |
| `runs/` | Trained weights, losses and training snapshots |

The target images are rendered from Apple Color Emoji, whose artwork belongs to Apple.

## Author

Rocco Nazzarelli, MSc student in Computer Science and Engineering (Artificial Intelligence) at Politecnico di Milano.
