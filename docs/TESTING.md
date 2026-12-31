# Testing and verification

## Local gates

```bash
npm run lint
npm run typecheck
npm test -- --run
npm run build
npm run test:e2e
npm run verify:python
```

The frontend unit suite runs in jsdom. The Playwright suite starts or reuses the production preview at `http://127.0.0.1:4173` and checks the optimizer/scheduler field matrix at 1440, 1024, 768, and 480 pixels wide.

`verify:python` is deliberately separate from the default unit command. It creates a temporary virtual environment, installs the generated `requirements.txt`, compiles the exported Python modules, then runs every optimizer × scheduler combination through training, held-out evaluation, and prediction. The current managed Windows environment did not produce a clean exit for this long-running gate; the exact blocker is recorded in `docs/MILESTONE_2.md`.

Synthetic fixtures are labeled in the app and are test data only. No production performance claim is inferred from them.
