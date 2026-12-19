# %% markdown
# # Four Entity LLM · V3
# Run this notebook privately on one Kaggle or Colab NVIDIA GPU. Enable the notebook's Internet connection for the initial download. No inference API key is required. Run the cells in order. The first time, allow about 9 GB of disk space for model files.
#
# If FELLM attached a reviewed map, the notebook uses that exact scope. In the standalone notebook you can change QUESTION in cell 1, inspect the map, then set APPROVE to True. Save the result JSON before ending a session. A hosted notebook receives any text it contains. Keep the notebook and outputs private.
# %% code
# 1 · Input. An attached map takes precedence over these defaults.
QUESTION = "A library had 37 books. It lent 12 and received 5 back. How many books remain?"
SOURCE_TEXT = ""
DEPTH = "standard"  # or "research"
LAB_EXERCISES = 0  # optional, 4 generations each. Set to 5 or more for a first skill estimate.
import base64, json
attached = json.loads(base64.b64decode("__MAP64__"))
provided = attached.get("map")
scores = attached.get("scores", [])
print("Approved map attached" if provided else "New question")
print(provided["q"] if provided else QUESTION)
# %% code
# 2 · Install only this session's dependencies and load one pinned checkpoint.
import sys, subprocess, shutil, os, tempfile, importlib.metadata, pathlib
from pathlib import Path
import torch
if not torch.cuda.is_available():
    raise RuntimeError("Select a GPU accelerator in your notebook settings, restart, and rerun these cells.")
print(torch.cuda.get_device_name(0), round(torch.cuda.get_device_properties(0).total_memory/2**30, 1), "GiB")
if torch.cuda.get_device_properties(0).total_memory < 11*2**30:
    raise RuntimeError("Choose a GPU with at least 11 GiB of memory.")
def install(*packages):
    subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", *packages])
def installed(package):
    try:
        return importlib.metadata.version(package)
    except importlib.metadata.PackageNotFoundError:
        return None
if installed("transformers") != "4.57.6":
    install("transformers==4.57.6")
node = shutil.which("node")
if not node or int(subprocess.check_output([node, "-p", "process.versions.node.split('.')[0]"])) < 18:
    install("nodejs-wheel-binaries==24.19.0")
    dist = importlib.metadata.distribution("nodejs-wheel-binaries")
    node = str(next(dist.locate_file(f) for f in dist.files if str(f).endswith("bin/node")))
from transformers import AutoTokenizer, AutoModelForCausalLM, __version__
if __version__ != "4.57.6":
    raise RuntimeError("Restart the kernel to use the installed Transformers version, then rerun.")
WORK = Path(tempfile.mkdtemp(prefix="fellm-"))
OUTPUT = Path("/kaggle/working") if Path("/kaggle/working").is_dir() else Path.cwd()
# The source bundle contains the same controller used in FELLM's HTML. Only these files are written.
bundle = json.loads(base64.b64decode("__ENGINE64__"))
for filename in ("engine.js", "cases.js", "core.js", "device.js", "lab.js", "driver.js", "manifest.json"):
    (WORK / filename).write_text(bundle[filename], encoding="utf-8")
config = json.loads(bundle["manifest.json"])
model_id, revision = config["model"], config["revision"]
tokenizer = AutoTokenizer.from_pretrained(model_id, revision=revision, trust_remote_code=False)
model = AutoModelForCausalLM.from_pretrained(
    model_id, revision=revision, dtype=torch.float16, use_safetensors=True,
    trust_remote_code=False, attn_implementation="sdpa"
).to("cuda:0").eval()
if getattr(model.config, "_commit_hash", None) != revision:
    raise RuntimeError("Checkpoint revision did not match. Reinstall the pinned weights.")
print("Ready", model_id, revision)
# %% code
# 3 · GPU inference and a private pipe to the FELLM controller.
@torch.inference_mode()
def generate(req):
    clean = lambda text: text.replace("<|", "< |").replace("|>", "| >")
    messages = [{"role": role, "content": clean(req[role])} for role in ("system", "user")]
    prompt = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
    batch = tokenizer(prompt, return_tensors="pt", add_special_tokens=False).to("cuda:0")
    length = batch.input_ids.shape[-1]
    if length > 16000:
        raise ValueError("Shorten the source material or deduction list.")
    result = model.generate(**batch, max_new_tokens=min(512, int(req["tokens"])), do_sample=False,
                            pad_token_id=tokenizer.eos_token_id)
    answer = tokenizer.decode(result[0, length:], skip_special_tokens=True).strip()
    if not answer:
        raise RuntimeError("Empty model response.")
    return {"text":answer, "model":model_id, "revision":model.config._commit_hash}

def request(action, **options):
    proc = subprocess.Popen([node, str(WORK/"driver.js")], cwd=WORK, stdin=subprocess.PIPE,
        stdout=subprocess.PIPE, text=True, encoding="utf-8")
    def send(msg):
        proc.stdin.write(json.dumps(msg, ensure_ascii=True, allow_nan=False)+"\n")
        proc.stdin.flush()
    try:
        send(dict(action=action, scores=scores, ratings=attached.get("ratings",{}), **options))
        calls = 0
        for line in proc.stdout:
            msg = json.loads(line)
            if msg["type"] == "result":
                return msg["result"]
            if msg["type"] == "error":
                raise RuntimeError(msg["error"])
            if msg["type"] == "event":
                print("·", msg["event"]["action"], flush=True)
            elif msg["type"] == "generate":
                calls += 1
                print("GPU generation", calls, flush=True)
                send(generate(msg))
        raise RuntimeError("The controller exited without a result.")
    finally:
        proc.stdin.close()
        proc.stdout.close()
        if proc.poll() is None:
            proc.terminate()
        proc.wait()
# %% code
# 4 · Optional Lab. Independent, seed-generated answer keys. No votes train the package.
for _ in range(min(max(int(LAB_EXERCISES),0),32)):
    sample = request("lab", seed=max([s["seed"] for s in scores], default=-1)+1)
    scores.append(sample)
    print(sample["topic"], {r:result["grade"] for r,result in sample["results"].items()})
intent = provided or request("plan", question=QUESTION.strip(), source=SOURCE_TEXT.strip(), depth=DEPTH)
print(json.dumps(intent, indent=2, ensure_ascii=False))
# %% markdown
# ## Review the scope above
# With a new question, edit the intent dictionary if needed, then explicitly change APPROVE to True below. Browser exports already carry your approval. If you edit a browser-approved map, return to FELLM and export it again.
# %% code
# 5 · Approval and execution.
APPROVE = bool(provided)  # set to True after reviewing a new question
if APPROVE:
    result = request("run", map=intent, approved=True)
    file = OUTPUT/"FELLM-result.json"
    file.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(result["report"])
    print("\nSaved", file, "\nDownload this JSON and open History → Import GPU run in FELLM.")
else:
    print("Paused for approval. Set APPROVE to True after review, then run just this cell again.")

