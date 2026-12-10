import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import skp_screens as S
from skp_ui import T2, BG
from mcpsession import Session, equalize, W

s = Session()
s.call("open_file", {"path": "skillproof.figcraft"})
telas = s.call("get_node", {"id": 1, "depth": 1, "fields": ["name", "type", "x", "y"]})
estados = s.call("get_node", {"id": 1741, "depth": 1, "fields": ["name", "type", "x", "y"]})

# old Estados positions by name; section headers kept
pos = {c["name"]: (c["x"], c["y"]) for c in estados["children"] if c["type"] == "FRAME"}
headers = [c["id"] for c in estados["children"] if c["type"] == "TEXT"]
old = [c["id"] for c in telas["children"]] + [c["id"] for c in estados["children"] if c["type"] == "FRAME"]
s.cmd("edit.delete", {"ids": old})
print("deleted", len(old))

# Telas layout: rows without overlap
rows = [[S.s_landing, S.s_signup, S.s_choose_track, S.s_theory],
        [S.s_challenge, S.s_challenge_refused, S.s_defense, S.s_result_approved],
        [S.s_certificate_pdf, S.s_verify_public]]
y = 0
for r in rows:
    x = 0; tallest = 0
    for f in r:
        t = dict(f()); t.update(parent=1, x=x, y=y, fields=[])
        res = s.call("create_node", t)
        equalize(s, res["id"])
        x += t["width"] + 200; tallest = max(tallest, t["height"])
        print("tela", t["name"], res["id"])
    y += tallest + 240

for f in S.ESTADOS:
    t = dict(f())
    px, py = pos[t["name"]]
    t.update(parent=1741, x=px, y=py, fields=[])
    res = s.call("create_node", t)
    equalize(s, res["id"])
    print("estado", t["name"], res["id"])

s.call("set_properties", {"ids": headers, "props": {"fontFamily": "Space Grotesk", "fontStyle": "Bold", "fontSize": 40, "fill": T2,
                                                    "stroke": T2, "strokeWeight": 1.2, "strokeAlign": "center", "letterSpacing": "-2%"}, "fields": []})
for pg in (1, 1137, 1546, 1741):
    s.cmd("page.setBackground", {"id": pg, "color": "#09080C"})
print(s.call("save_file", {}))
for pg, nm in ((1, "telas"), (1741, "estados")):
    s.cmd("page.select", {"id": pg})
    s.call("screenshot", {"scale": 0.1, "maxSize": 1800}, image_to=os.path.join(W, "exports", "00-visao-geral-" + nm + ".png"))
s.close()
