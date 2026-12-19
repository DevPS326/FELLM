# Chaar-entity harness V2.1: source and tests

This folder holds the V2.1 page and everything used to test it. Nothing in it calls a model by itself; real runs need the claude.ai artifact host.

## What is where

| Path | What it is |
|---|---|
| `site/index.html` and 15 scripts | The page. Load order: core, state, deep, prompts, answer, engine, problems, memory, lab, demo, jaanch, words, view, desk, app. |
| `site/core.js` (Mool) | Small helpers: numbers, money, time zones, safe sums. |
| `site/state.js` (Khata) | The one append-only event log, the reducer that builds state from it, and `derive()`: statuses, evidence admission (`admit`, `rung`, `bare`), ledger, units of extra work, timings. |
| `site/deep.js` (Gehra) | Deep's quick policy in code: impact, estimates, options, choice, judging proposals, when to stop and why. |
| `site/engine.js` (Chaar) | Runs a book: scheduler, calls, task handlers, Deep's moves, replay, resume. |
| `site/prompts.js`, `site/answer.js` | Prompts per stage; the written answer and its audit. |
| `site/memory.js` (Yaad), `site/lab.js` (Prayog), `site/problems.js` | Package memory, lessons and their trials; the Lab; question families for it. |
| `site/demo.js` (Namoona) | Two prepared examples (Goa, Cricket). The real engine runs on hand-written replies; no model is called. |
| `site/jaanch.js` | The in-page self-check (13 rules) on the real engine with prepared and spoiled replies. |
| `site/words.js`, `site/view.js`, `site/desk.js`, `site/app.js` | Labels, the ten tabs, and the page shell (doors to the host: `ask`, `runCode`, `store`). |
| `tests/kit.mjs` | Test bench: the real engine, prepared minds, a virtual clock. |
| `tests/t21.mjs` | T01 to T18 of the specification, plus S07 (sensitivity check) and S09 (cricket regression). Writes `tests/evidence.json`. |
| `tests/units.test.mjs` | Single rules behind the acceptance tests. |
| `tests/fuzz.mjs` | Random damaged runs with invariant checks. `node tests/fuzz.mjs 9000 220` runs 220 seeds from 9000. |
| `tests/page_mock.js`, `tests/page_flow.py`, `tests/page_walk.py` | Browser flows with a stand-in host, and screenshot walks. Need Playwright and Chrome. |
| `problems.test.mjs`, `run.mjs` | Lab question families; the plain-JavaScript program runner used by the tests. |

## Running the checks

```
node --test tests/units.test.mjs tests/t21.mjs problems.test.mjs
node tests/fuzz.mjs 9000 220
python3 tests/page_flow.py            # all groups; or: run,break,steer,part,fore,lab
python3 tests/page_walk.py 1280 900 light c1 cricket
```

Paths inside `page_flow.py` and `page_walk.py` point at the folder this was built in; change `site=` at their top if you move it.

Two checks use the private record of the real V2 cricket run, which is not in this copy: the `old` group of `page_flow.py` (opening a V2 run read-only) and the part of T18 that compares the page against strings taken from that record. Without it, T18 checks id patterns only and says so in its evidence.

## Storage

V2.1 writes only its own documents: `yaad21`, `prefs21`, `khula21`, `lists/runs21/<id>` and `lists/log21/<id>-<i>`. V2's `yaad`, `prefs` and `lists/runs/<id>` are only read.
