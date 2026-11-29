# codepulse — a full checkup for your code

> 🌐 中文：[README.md](./README.md)


> One command. 21 dimensions. One table. Zero dependencies, fully offline.

## 30-second start

```bash
npx codepulse .
```

No install, no config, no network. You get a single table:

```
  codepulse · code health report
  ────────────────────────────────────────────────────────────────
   total 82/100 (B) · measured 19/21 · pass 12 / issues 7 / unknown 2
```

## Why

Code health tools exist, but nobody runs them — because each one needs its own install, config, and invocation. 21 tools means 21 context switches. The result: everyone knows they should check, nobody checks.

codepulse wraps 21 real engines (each a zero-dependency single-file CLI, independently tested) into **one action**:

- **Scan everything with one command**
- **See everything in one grouped table**
- **Stay honest** — axes with unreliable results are marked `?`, never faked as passing

## Three ways to use it

```bash
npx codepulse .                       # local checkup
npx codepulse . --min-score 70        # CI gate
npx codepulse . --html report.html    # shareable single-file HTML report
npx codepulse . --json > report.json  # machine-readable
```

## How scoring works (no hype)

Each engine has its own scale (0-100 / health score / issue count / density). codepulse:

1. **Normalizes** each to 0-100; count-only axes are converted by issue weight.
2. **Averages only measured axes** — `unknown` axes are excluded, not counted as 0 (which would wrongly punish a project) or 100 (which would lie).
3. **Never fabricates** — when an engine can't get reliable data (no `node_modules`, not a git repo), it says `?` with the reason.

All 21 engines are vendored in `engines/` for line-by-line review. `lib/normalize.js` explicitly registers each engine's score source — acknowledging differences instead of pretending uniformity.

## License

MIT
