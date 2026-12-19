"""Exercise an actual exported notebook without GPU use. Only tensor generation is substituted."""
import base64
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from contextlib import redirect_stdout
import io

BASE = Path(__file__).resolve().parents[1]

def test_notebook(notebook=BASE/"dist/FELLM-GPU.ipynb", target=None):
    nb = json.loads(Path(notebook).read_text(encoding="utf-8"))
    assert nb["nbformat"] == 4
    cells = ["".join(c["source"]) for c in nb["cells"] if c["cell_type"]=="code"]
    assert len(cells)==5
    for i,cell in enumerate(cells):
        compile(cell,"cell"+str(i),"exec")
    with tempfile.TemporaryDirectory() as temp:
        scope = {"WORK":Path(temp),"OUTPUT":Path(temp),"node":shutil.which("node"),"subprocess":subprocess}
        exec(cells[0],scope)
        setup = cells[1][cells[1].index("bundle = "):cells[1].index("tokenizer = ")]
        exec(setup,scope)
        for name,encoded in scope["bundle"].items():
            path=BASE/("gpu" if name in ["driver.js","manifest.json"] else "app")/name
            assert encoded==path.read_text(encoding="utf-8"),name+" is out of sync."
        def generate(req):
            user=req["user"]
            answer=("1. What is the initial quantity?\n2. What is the balance?" if "subquestions to solve" in user else
                    "D1: initial quantity given\nD2: estimated balance" if "D1:" in user else
                    "Inconclusive" if "Proposed answer" in user else
                    "0" if req["tokens"]==18 else "Simulated answer for the interface test.")
            return dict(text=answer, model=scope["model_id"],revision=scope["revision"])
        scope['generate']=generate
        exec(cells[2][cells[2].index("def request("):],scope)
        scope["LAB_EXERCISES"]=1
        with redirect_stdout(io.StringIO()):
            exec(cells[3],scope)
            if not scope["provided"]:
                exec(cells[4],scope)
                assert not (Path(temp)/"FELLM-result.json").exists()
                scope["APPROVE"]=True
                exec(cells[4][cells[4].index("if APPROVE:"):],scope)
            else:
                exec(cells[4],scope)
        result = json.loads((Path(temp)/"FELLM-result.json").read_text(encoding="utf-8"))
        r=result['run']
        assert len(result['scores'])>=1
        assert r["pkg"]==result["scores"][0]["pkg"]
        assert r["manifest"]["model"]=="Qwen/Qwen3-4B-Instruct-2507"
        assert r["map"]["approved"]
        assert r["status"]=="review",r["status"]
        assert any(t["stage"]=="challenge" for t in r["attempts"])
        assert r["attempts"][-1]["stage"]=="final"
        if target:
            Path(target).write_text(json.dumps(result), encoding="utf-8")
    print("Notebook passed with a simulated model. Plan, approval, Lab, checks, summary and export exercised.")

if __name__ == "__main__":
    test_notebook(*sys.argv[1:])
