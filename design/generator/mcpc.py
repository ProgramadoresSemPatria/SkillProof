"""Minimal MCP stdio client for figcraft-cli.
Usage: python mcpc.py list            -> prints tools (name + description + schema)
       python mcpc.py call calls.json -> runs [{"name":..., "arguments":{...}}, ...] in one session
"""
import json, subprocess, sys
sys.stdout.reconfigure(encoding="utf-8")

CLI = r"C:\Program Files\ArtCraft\FigCraft\figcraft-cli.exe"
ROOT = r"C:\Users\mathe\Projects\Skillproof\equipe-megabrain\design"

p = subprocess.Popen([CLI, "mcp", "--automation-read-root", ROOT, "--automation-write-root", ROOT],
                     stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                     text=True, encoding="utf-8", bufsize=1)
_id = 0

def rpc(method, params=None, notify=False):
    global _id
    msg = {"jsonrpc": "2.0", "method": method}
    if params is not None:
        msg["params"] = params
    if not notify:
        _id += 1
        msg["id"] = _id
    p.stdin.write(json.dumps(msg) + "\n"); p.stdin.flush()
    if notify:
        return None
    while True:
        line = p.stdout.readline()
        if not line:
            raise SystemExit("server closed: " + p.stderr.read())
        r = json.loads(line)
        if r.get("id") == _id:
            return r

rpc("initialize", {"protocolVersion": "2025-06-18", "capabilities": {},
                   "clientInfo": {"name": "mcpc", "version": "0.1"}})
rpc("notifications/initialized", notify=True)

mode = sys.argv[1]
if mode == "list":
    r = rpc("tools/list")
    full = len(sys.argv) > 2
    for t in r["result"]["tools"]:
        if full:
            print(json.dumps(t, ensure_ascii=False))
        else:
            print(f"- {t['name']}: {t.get('description','')[:160]}")
elif mode == "call":
    calls = json.load(open(sys.argv[2], encoding="utf-8"))
    last_batch = None
    for c in calls:
        if "sleep" in c:
            import time; time.sleep(c["sleep"]); continue
        args = c.get("arguments", {})
        if "ids_from_batch" in c and last_batch is not None:
            args["ids"] = [last_batch[i]["id"] for i in c["ids_from_batch"]]
        r = rpc("tools/call", {"name": c["name"], "arguments": args})
        if c["name"] == "batch":
            try:
                last_batch = json.loads(r["result"]["content"][0]["text"])
            except Exception:
                last_batch = None
        out = r.get("result", r.get("error"))
        if isinstance(out, dict) and c.get("save_image"):
            import base64
            for item in out.get("content", []):
                if item.get("type") == "image":
                    open(c["save_image"], "wb").write(base64.b64decode(item["data"]))
                    item["data"] = f"<saved to {c['save_image']}>"
        txt = json.dumps(out, ensure_ascii=False)
        print(f"== {c['name']}: {txt[:int(__import__("os").environ.get("MAXOUT","4000"))]}")
p.stdin.close(); p.terminate()
