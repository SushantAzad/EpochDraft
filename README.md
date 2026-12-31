# EpochDraft

EpochDraft is a local-first machine-learning engineering workspace for turning a tabular CSV into a readable, reproducible PyTorch MLP project.

It profiles the dataset in the browser, makes preprocessing and split choices explicit, previews deterministic Python templates, and downloads a ZIP without uploading the original rows.

## Development

```bash
npm install
npm run dev
```

Quality checks:

```bash
npm run lint
npm test -- --run
npm run build
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/CONFIGURATION.md](docs/CONFIGURATION.md), and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the project boundaries and Cloudflare Pages settings.

The bundled customer churn CSV is synthetic. Imported CSVs are processed in memory and are not persisted or transmitted.
