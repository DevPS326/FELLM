"""Optional local FELLM launcher. No inference API is exposed."""
from argparse import ArgumentParser
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlsplit
import json
import sys
import webbrowser

BASE = Path(__file__).resolve().parent
FILES = BASE / "weights"
REV = "d54957e3af1be04546436e874a60fe386041b244"
PREFIX = {
    "runtime": "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/",
    "qwen": f"https://huggingface.co/onnx-community/Qwen2.5-1.5B-Instruct/resolve/{REV}/",
}
CHECKS = {
    "runtime/ort-wasm-simd-threaded.jsep.mjs": "08fb86ec433c78bfb032c5d84a68b8e8e5a8d81268fa39e24314179a5767a5b9",
    "runtime/ort-wasm-simd-threaded.jsep.wasm": "c46655e8a94afc45338d4cb2b840475f88e5012d524509916e505079c00bfa39",
    "runtime/transformers.min.js": "489ae9fa3deae4eed28f83b9f94a32342c63cffdabd56ad990f76d28c858a1c2",
    "qwen/config.json": "215eb99c4955b0c42ea9f6e0980d922c228950c5dbc09bde6dc451fbba4d21f3",
    "qwen/generation_config.json": "f7e7ce458658b2d40d9eb213b91b77a8bf698845ab89360976722d7ac46928a3",
    "qwen/tokenizer.json": "a8506e7111b80c6d8635951a02eab0f4e1a8e4e5772da83846579e97b16f61bf",
    "qwen/tokenizer_config.json": "6a14243f0ae04884e597b3f032c05e15de9f417318fdcac24ab4e2680e691430",
    "qwen/onnx/model_quantized.onnx": "ee8364373c6fb35644c67fd8127cbee6c3d98ac889f8bb32ea4ac04a29650787",
}

def digest(path):
    h = sha256()
    with path.open("rb") as f:
        for block in iter(lambda:f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()

def install():
    FILES.mkdir(exist_ok=True)
    marker = FILES / "ready.json"
    marker.unlink(missing_ok=True)
    for name, expected in CHECKS.items():
        path = FILES / name
        path.parent.mkdir(exist_ok=True, parents=True)
        if path.exists() and digest(path) == expected:
            print("Verified", name)
            continue
        group, rest = name.split("/", 1)
        url = PREFIX[group] + rest
        tmp = path.with_suffix(path.suffix + ".part")
        offset = tmp.stat().st_size if tmp.exists() else 0
        req = Request(url, headers={"Range":f"bytes={offset}-"} if offset else {})
        print("Downloading", name, flush=True)
        with urlopen(req, timeout=180) as resp:
            if resp.status != 206:
                offset = 0
            with tmp.open("ab" if offset else "wb") as dst:
                for block in iter(lambda:resp.read(1024*1024), b""):
                    dst.write(block)
                    if dst.tell() % (64*1024*1024) < len(block):
                        print(f"  {dst.tell()//(1024*1024)} MiB", flush=True)
        if digest(tmp) != expected:
            tmp.unlink(missing_ok=True)
            raise ValueError("File did not match the pinned revision. Rerun --install for "+name)
        tmp.replace(path)
    marker.write_text(json.dumps({"revision":REV}), encoding="utf-8")

class Static(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE), **kwargs)
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js":"text/javascript", ".mjs":"text/javascript", ".wasm":"application/wasm"}
    def send_head(self):
        path = urlsplit(self.path).path
        if path == "/":
            self.path = "/dist/FELLM-V3.html"
        elif path not in {"/weights/"+s for s in CHECKS} | {"/weights/ready.json", "/dist/FELLM-V3.html"}:
            return self.send_error(404)
        return super().send_head()
    def end_headers(self):
        if (FILES/"ready.json").exists():
            self.send_header("Cross-Origin-Opener-Policy","same-origin")
            self.send_header("Cross-Origin-Embedder-Policy","require-corp")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Cache-Control","no-cache")
        super().end_headers()

def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--install",action="store_true", help="Download and verify about 1.61 GB for offline local AI")
    parser.add_argument("--port",type=int,default=8765)
    parser.add_argument("--no-browser",action="store_true")
    args = parser.parse_args()
    if args.install:
        install()
    with ThreadingHTTPServer(("127.0.0.1",args.port), Static) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print("FELLM V3",url,"· Press Ctrl+C to close.",flush=True)
        if not args.no_browser:
            webbrowser.open(url)
        server.serve_forever()

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
    except (OSError,ValueError) as e:
        sys.exit(str(e))

