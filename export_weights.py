"""Exports the model weights to JSON for the browser demo, plus a test case
(state -> next state with fire_rate=1, so deterministic) to check the JS."""
import json, sys
import torch
from nca import NCA, make_seed

run = sys.argv[1] if len(sys.argv) > 1 else "runs/regenerating"
m = NCA()
m.load_state_dict(torch.load(f"{run}/model.pt", map_location="cpu"))
r = lambda t: [float(f"{v:.6g}") for v in t.flatten().tolist()]
w = {"w1": r(m.fc1.weight), "b1": r(m.fc1.bias), "w2": r(m.fc2.weight)}  # w1: 128x48, w2: 16x128
json.dump(w, open("demo/weights.json", "w"))

# test case: state after 60 steps, then ONE step with fire_rate=1
torch.manual_seed(0)
with torch.no_grad():
    x = m.rollout(make_seed(72), 60)
    y = m(x, fire_rate=1.0)
hwc = lambda t: [float(f"{v:.7g}") for v in t[0].permute(1, 2, 0).flatten().tolist()]
json.dump({"x": hwc(x), "y": hwc(y)}, open("demo/testcase.json", "w"))
print("weights:", sum(len(v) for v in w.values()))
