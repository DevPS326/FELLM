# Four Entity LLM (FELLM) · V3

FELLM turns a problem into an editable map of goals and deductions. You approve the map. Deep schedules work for Center, Left and Right. Review the evidence for each step, challenge a result or export the record.

**Start with [FELLM-V3.html](v3/dist/FELLM-V3.html)**. Download the raw file and open it in a desktop browser. The app is self-contained. It makes no requests on first open. The English interface includes three worked examples and a local arithmetic parser.

## Recommended for a laptop with integrated graphics

1. Type your question in the app. If needed, paste a relevant passage. Choose **Build map**.
2. Edit the goal, constraints, outcomes and dependencies. Choose **Approve for GPU**.
3. Import the downloaded notebook into a private [Kaggle notebook](https://www.kaggle.com/code) or [Colab notebook](https://colab.research.google.com/). Enable a GPU and Internet access. Select a GPU with at least 11 GiB of memory. Run the cells in order.
4. Download `FELLM-result.json` from the output directory. In the HTML app choose **History → Import GPU run**. Open Deductions to inspect the contributions or rate individual responses.

The hosted notebook receives the map, any source text, GPU Lab samples and aggregate counts of your GPU ratings. Keep the notebook private. No always-on endpoint, tunnel, paid model API or API key is required. GPU availability and quotas depend on your account. Use the provider's free runtime if available. A hosted session can expire.

The [standalone notebook](v3/dist/FELLM-GPU.ipynb) also works without the app. Edit `QUESTION` and `SOURCE_TEXT` in the first cell. Review the proposed map after cell 4. Set `APPROVE = True` and execute the last cell. Changing a browser-approved map requires a fresh approval in the app.

## Choose how to run

| Path | What runs | Internet |
| --- | --- | --- |
| Worked example | Prepared explanations with recalculated expressions | None |
| Arithmetic | Built-in expression parser, e.g. `(18 + 6) × 4` | None |
| Local AI | [Qwen2.5 1.5B Instruct](https://huggingface.co/onnx-community/Qwen2.5-1.5B-Instruct) in a CPU WebAssembly worker | Initial model and runtime download |
| Notebook GPU | [Qwen3 4B Instruct 2507](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507) in FP16 using PyTorch | Model and notebook dependencies |

Each AI path uses four separate prompts on one checkpoint. Errors may be correlated. CPU and GPU packages have different identities and histories. Running one does not train or change the weights of the other. The software can control steps, context and review assignments. It cannot control a model's private computations.

## Local AI

Choose **Set up AI → Load local model**. The download includes 1.58 GB of model weights plus the runtime and tokenizer. Have several GB of free memory available. The worker uses your CPU even if your display adapter supports WebGPU. Browser caches can be evicted. A run can take several minutes.

For stronger offline support, use Python 3.10 or newer. Open a terminal inside `v3` and run the following once.

```sh
python start.py --install
```

The optional launcher downloads pinned files, verifies their SHA-256 digests, serves the app on loopback and enables up to four CPU threads where supported. On later starts run `python start.py` or double-click `Start-FELLM.cmd` on Windows. Choose **Load local model** after opening the page. Ctrl+C stops the static server. To remove the files delete only the generated `v3/weights` folder. Opening the standalone HTML directly uses a different storage origin from the launcher.

## How the controller works

- Every original question gets an editable intent map. A loaded local model can suggest subquestions. For a standalone notebook, GPU Deep can draft them. When no model is ready, local rules prepare an editable outline.
- Approval locks the problem, scope, graph and outcome links. A changed map needs fresh approval. Exact and approximate objectives can be kept separate.
- Deep receives the first turn in each batch. Center, Left and Right rotate in the queue. Each role gets one initial opportunity per deduction before answers are shared. The program reacts to controller events immediately. Hardware determines tokens per second.
- Deep assigns extra review using dependency risk, check type and measured performance. On GPU, Deep can request an eligible reviewer and step. The controller validates that choice and uses its own ranking if the request is malformed. Standard allows 4 steps, 12 calls and 1 extra review. Research allows 8 steps, 28 calls and 3 extra reviews. These are ceilings per run.
- The app distinguishes missing answers, explicit uncertainty, agreement, conflicting claims and executed arithmetic. Consensus cannot establish a proof. A failed challenge does not supply evidence.
- Reopen a local step to recompute affected descendants. Reject a claim with a reason to withhold its conclusions in a new review while preserving the original. For a fresh GPU run, edit the question and export another approved notebook.
- History retains 30 recent records in this browser. Download important runs. Model ratings and up to 300 distinct numeric Lab records per package are stored separately. Repeated ratings replace earlier judgments. Clear History and reset each package in Memory to remove those records. The current draft and approved map are saved separately in browser storage. Clearing site data removes all local app data.
- Every role gets a generated numeric answer key in Lab only after submitting its own response. Ambiguous replies stay unscored. Five distinct grades enable the first adjustment. Five human ratings for a task type and role take precedence over generic Lab scores for that combination. Human labels can be wrong. They are separate from measured Lab accuracy.

## Limits and integrity

FELLM has no live web search. Paste relevant sources. A model can still misstate a fact. The arithmetic check validates the entered expression and uses floating-point arithmetic. The ReLU analysis is a prepared example. Lab checks its numerical loss formula and a separate gradient counterexample, and does not mechanically prove the entire argument. Imported JSON is an untrusted record. The package ID and map digest detect mismatches, and do not authenticate files.

The GPU notebook runs Python and a bundled Node controller over a private process pipe. Inspect downloaded notebooks before executing them. The app never evaluates generated code or fetches links from model answers. The app excludes simulated and worked records from model performance measurements.

## Build and verify

From `v3` with Node 20+ and Python 3.10+ installed, run the following.

```sh
node build.mjs
node --test tests/core.test.js
python tests/notebook_test.py
python -m pip install playwright
python -m playwright install chromium
python tests/browser_test.py
```

The browser test runs offline at desktop and mobile widths. Both notebook tests substitute deterministic model responses and run the real controller and file exchange. An actual GPU run remains a separate hardware check.

The V3 source lives in `v3/app` and `v3/gpu`. `build.mjs` regenerates the browser notebook template and both files in `v3/dist`. The numeric parser and helper functions in `app/core.js` are adapted from the repository's earlier Claude and Skydive implementation. Existing V2.1 files remain intact. The Inter and Lucide license texts are included in `v3/assets` and in the standalone HTML. Model weights are retrieved from their original publishers and are excluded from the source distribution.

