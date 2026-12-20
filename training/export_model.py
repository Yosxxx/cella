"""Write src/model/*.json from training/logreg_pipeline.joblib.

The .joblib file is read as bytes and never unpickled, so nothing inside it runs.
Standard library only. Run from the project root:  python training/export_model.py
"""
import csv
import json
import math
import struct
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
blob = (ROOT / "training" / "logreg_pipeline.joblib").read_bytes()


def array(name: str, length: int) -> list[float]:
    """Read the float64 array stored under a fitted attribute such as `coef_`."""
    key = blob.index(name.encode() + b"\x94")
    # joblib ends each array header with `numpy_array_alignment_bytes=16`,
    # then one padding-length byte, the padding and the raw values.
    header_end = blob.index(b"K\x10ub", key) + 4
    start = header_end + 1 + blob[header_end]
    return list(struct.unpack(f"<{length}d", blob[start : start + 8 * length]))


with open(ROOT / "training" / "breast-cancer.csv", newline="") as f:
    rows = list(csv.DictReader(f))

features = [c for c in rows[0] if c and c not in ("id", "diagnosis")]
values = [[float(r[c]) for r in rows] for c in features]
model = {
    "features": features,
    "mean": array("mean_", len(features)),
    "scale": array("scale_", len(features)),
    "coef": array("coef_", len(features)),
    "intercept": array("intercept_", 1)[0],
    "min": [min(v) for v in values],
    "max": [max(v) for v in values],
    # The usual number of decimal places, used by the arrow buttons.
    "decimals": [Counter(len(r[c].partition(".")[2]) for r in rows).most_common(1)[0][0] for c in features],
}
(ROOT / "src" / "model" / "model.json").write_text(json.dumps(model, indent=1) + "\n")
print(f"Wrote {len(features)} features.")

# Real dataset rows the app offers as sample data.
SAMPLES = [86, 172, 224, 413, 49, 38, 20, 263]
samples = [{"row": i, "values": [float(rows[i][c]) for c in features]} for i in SAMPLES]
(ROOT / "src" / "model" / "samples.json").write_text(json.dumps(samples) + "\n")
print(f"Wrote {len(samples)} sample rows.")

# Every dataset row, for the Randomize button: [row, malignant, ...30 values].
cases = [[i, int(r["diagnosis"] == "M")] + [float(r[c]) for c in features] for i, r in enumerate(rows)]
(ROOT / "src" / "model" / "cases.json").write_text(json.dumps(cases, separators=(",", ":")) + "\n")


def numpy_permutation(seed: int, n: int) -> list[int]:
    """numpy's RandomState(seed).permutation(n), which train_test_split uses."""
    state = [seed & 0xFFFFFFFF]
    for i in range(1, 624):
        state.append((1812433253 * (state[-1] ^ (state[-1] >> 30)) + i) & 0xFFFFFFFF)
    at = 624

    def draw() -> int:
        nonlocal at
        if at >= 624:
            for k in range(624):
                y = (state[k] & 0x80000000) | (state[(k + 1) % 624] & 0x7FFFFFFF)
                state[k] = state[(k + 397) % 624] ^ (y >> 1) ^ (0x9908B0DF if y & 1 else 0)
            at = 0
        y = state[at]
        at += 1
        y ^= y >> 11
        y ^= (y << 7) & 0x9D2C5680
        y ^= (y << 15) & 0xEFC60000
        return (y ^ (y >> 18)) & 0xFFFFFFFF

    order = list(range(n))
    for i in range(n - 1, 0, -1):
        mask = (1 << i.bit_length()) - 1
        j = draw() & mask
        while j > i:
            j = draw() & mask
        order[i], order[j] = order[j], order[i]
    return order


def probability(row: dict) -> float:
    z = model["intercept"] + sum(
        w * (float(row[c]) - mean) / scale
        for c, w, mean, scale in zip(features, model["coef"], model["mean"], model["scale"])
    )
    return 1 / (1 + math.exp(-z))


# The notebook's held-out cases: train_test_split(test_size=0.3, random_state=42).
test = [(probability(rows[i]), rows[i]["diagnosis"] == "M") for i in numpy_permutation(42, len(rows))[:171]]
positives = sum(m for _, m in test)
negatives = len(test) - positives
tp = sum(m and p >= 0.5 for p, m in test)
fp = sum(not m and p >= 0.5 for p, m in test)

roc = [[0.0, 0.0]]
hits = alarms = 0
for _, malignant in sorted(test, reverse=True):
    hits, alarms = hits + malignant, alarms + (not malignant)
    roc.append([round(alarms / negatives, 4), round(hits / positives, 4)])
auc = sum((b[0] - a[0]) * (a[1] + b[1]) / 2 for a, b in zip(roc, roc[1:]))

bands = []
for low, high in [(0, 0.35), (0.35, 0.65), (0.65, 0.9), (0.9, 1.01)]:
    inside = [m for p, m in test if low <= p < high]
    bands.append({"total": len(inside), "malignant": sum(inside)})

histogram = [[0, 0] for _ in range(10)]
for p, malignant in test:
    histogram[min(int(p * 10), 9)][malignant] += 1


def average(diagnosis: str) -> list[float]:
    group = [r for r in rows if r["diagnosis"] == diagnosis]
    return [round(sum(float(r[c]) for r in group) / len(group), 6) for c in features]


stats = {
    "tp": tp,
    "fp": fp,
    "fn": positives - tp,
    "tn": negatives - fp,
    "auc": round(auc, 4),
    "roc": roc,
    "bands": bands,
    "histogram": histogram,
    "benign": average("B"),
    "malignant": average("M"),
}
(ROOT / "src" / "model" / "stats.json").write_text(json.dumps(stats, separators=(",", ":")) + "\n")
print(f"Wrote {len(cases)} cases and test statistics: AUC {stats['auc']}, bands {bands}")
