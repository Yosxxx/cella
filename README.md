# cella

cella estimates whether a breast lump is likely to be malignant from 30 measurements of cell nuclei
taken from a fine-needle biopsy. It shows the probability, places it on a four-band scale, and
explains which measurements pushed the score up or down.

This is a remake.

**Research prototype, not a medical device.** A clinician must review every result.

![A sample result: 83.6%, Likely malignant, with the measurements that raised it](docs/result.webp)

## Preview

| New check | History | About |
|---|---|---|
| ![Empty form for the 30 measurements, with sample cases above it](docs/new-check.webp) | ![Saved checks with a filter for each band](docs/history.webp) | ![Accuracy, privacy and data credit](docs/about.webp) |

**On a phone**

![New check, a result and History on a phone](docs/phone.webp)

All results shown are sample cases from the public dataset.

## What it does

- **New check.** Enter the 30 measurements by hand, try a sample case, pick a random real case, or
  import a CSV or Excel file (a template is included). The result shows the probability, its band
  (Normal, Uncertain, Likely, Highly likely) and the measurements that moved it most.
- **History.** Every check is saved in this browser. Filter by band, search by patient ID, open a
  check again, or export everything as CSV or Excel.
- **About.** Accuracy, privacy, data credit and a download of the model weights.

Dark mode is the default, with a light theme one click away. The app works on phones, tablets and
computers.

## Privacy

Everything runs in the browser. Measurements, imported files and history never leave the device;
history is kept in `localStorage`. Use an anonymised patient ID, never a name.

## The model

A scikit-learn pipeline: `StandardScaler` followed by `LogisticRegression`, trained on the Breast
Cancer Wisconsin (Diagnostic) dataset. Its weights are exported to `src/model/model.json` and the
calculation runs in the browser:

```
p = 1 / (1 + e^-(b + Σ wᵢ · (xᵢ − μᵢ) / σᵢ))
```

On the 171 cases held out from training it is right 98.2% of the time (ROC AUC 0.998).

## Run it

Requires Node.js.

```
npm install
npm run dev      # http://localhost:5190
npm test         # checks the model against the held-out test cases
npm run build    # static site in dist/
```

The app uses client-side routes, so a static host must serve `index.html` for unknown paths.

## Data

Breast Cancer Wisconsin (Diagnostic). W. H. Wolberg, W. N. Street and O. L. Mangasarian, University
of Wisconsin, 1995, via the UCI Machine Learning Repository, licensed CC BY 4.0. Also available on
[Kaggle](https://www.kaggle.com/datasets/uciml/breast-cancer-wisconsin-data).
