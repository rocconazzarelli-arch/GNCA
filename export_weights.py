"""Esporta i pesi del modello in JSON per la demo nel browser, più un caso di test
(stato -> stato successivo con fire_rate=1, quindi deterministico) per verificare il JS."""
import json, sys
import torch
from nca import NCA, make_seed

run = sys.argv[1] if len(sys.argv) > 1 else "runs/regenerating"
m = NCA()
m.load_state_dict(torch.load(f"{run}/model.pt", map_location="cpu"))
r = lambda t: [float(f"{v:.6g}") for v in t.flatten().tolist()]
w = {"w1": r(m.fc1.weight), "b1": r(m.fc1.bias), "w2": r(m.fc2.weight)}  # w1: 128x48, w2: 16x128
json.dump(w, open("demo/weights.json", "w"))

# caso di test: stato dopo 60 step, poi UN passo con fire_rate=1
torch.manual_seed(0)
with torch.no_grad():
    x = m.rollout(make_seed(72), 60)
    y = m(x, fire_rate=1.0)
hwc = lambda t: [float(f"{v:.7g}") for v in t[0].permute(1, 2, 0).flatten().tolist()]
json.dump({"x": hwc(x), "y": hwc(y)}, open("demo/testcase.json", "w"))
print("pesi:", sum(len(v) for v in w.values()))
