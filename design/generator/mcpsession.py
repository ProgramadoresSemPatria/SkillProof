import json, subprocess, base64, sys, os
EXE = r"C:\Program Files\ArtCraft\FigCraft\figcraft-cli.exe"
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # design/

class Session:
    def __init__(self):
        self.p = subprocess.Popen([EXE, "mcp", "--headless", "--automation-read-root", W, "--automation-write-root", W],
                                  stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8", bufsize=1, cwd=W)
        self.nid = 0
        self._send("initialize", {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "builder", "version": "1"}})
        self.p.stdin.write(json.dumps({"jsonrpc": "2.0", "method": "notifications/initialized"}) + "\n"); self.p.stdin.flush()

    def _send(self, method, params):
        self.nid += 1
        self.p.stdin.write(json.dumps({"jsonrpc": "2.0", "id": self.nid, "method": method, "params": params}, ensure_ascii=False) + "\n")
        self.p.stdin.flush()
        while True:
            line = self.p.stdout.readline()
            if not line:
                raise RuntimeError("server closed: " + self.p.stderr.read())
            try:
                r = json.loads(line)
            except Exception:
                continue
            if r.get("id") == self.nid:
                return r

    def call(self, tool, args, image_to=None):
        r = self._send("tools/call", {"name": tool, "arguments": args})
        if "error" in r:
            raise RuntimeError(f"{tool}: {r['error']}")
        res = r["result"]
        out = None
        for c in res.get("content", []):
            if c.get("type") == "text":
                try:
                    out = json.loads(c["text"])
                except Exception:
                    out = c["text"]
            elif c.get("type") == "image" and image_to:
                open(image_to, "wb").write(base64.b64decode(c["data"]))
        if res.get("isError"):
            raise RuntimeError(f"{tool}: {str(out)[:1500]}")
        return out

    def cmd(self, command, params):
        return self.call("run_command", {"command": command, "params": params})

    def close(self):
        self.p.stdin.close(); self.p.terminate()


def equalize(s, root_id):
    """Find '[eq]' rows under root and give their children the tallest child's height."""
    tree = s.call("get_node", {"id": root_id, "depth": 30, "fields": ["name", "height", "type"]})
    fixes = []
    def walk(n):
        if isinstance(n.get("name"), str) and n["name"].endswith("[eq]") and n.get("children"):
            h = max(c.get("height", 0) for c in n["children"])
            for c in n["children"]:
                fixes.append(c["id"])
                fixes_h[c["id"]] = h
        for c in n.get("children", []) or []:
            walk(c)
    fixes_h = {}
    walk(tree)
    for cid, h in fixes_h.items():
        s.call("set_properties", {"ids": [cid], "props": {"sizingV": "fixed", "height": h}, "fields": []})
    return len(fixes_h)
