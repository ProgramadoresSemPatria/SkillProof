"""Tiny DSL -> FigCraft command.batch. Tokens for Skillproof."""
import itertools, json

# ---- tokens ---------------------------------------------------------------
C = dict(
    ink="#0F1626", slate="#172033", raised="#1E2940", rule="#2A3650",
    paper="#ECEFF4", fog="#94A0B7", dim="#66728A",
    brass="#D6A54A", brassInk="#21180A", brassSoft="#3A3020",
    pas="#5DBB8A", pasSoft="#1C3A2E", fail="#E26A5F", failSoft="#3D2226",
    docBg="#FAFAF8", docInk="#141B2B", docMuted="#5B6478", docRule="#DDE1E8",
)
SERIF, SANS, MONO = "Fraunces", "Public Sans", "JetBrains Mono"

_ids = itertools.count(1)


class Node:
    def __init__(self, kind, name, children=(), text=None, width=None, height=None, x=None, y=None, **props):
        self.kind, self.name, self.children = kind, name, [c for c in children if c is not None]
        self.text, self.width, self.height, self.x, self.y, self.props = text, width, height, x, y, props

    def compile(self, parent=None, out=None):
        out = [] if out is None else out
        ref = f"n{next(_ids)}"
        self.ref = ref
        params = {"type": self.kind, "name": self.name, "select": False}
        if parent:
            params["parent"] = {"$ref": parent}
        if self.text is not None:
            params["text"] = self.text
        for k in ("width", "height", "x", "y"):
            v = getattr(self, k)
            if v is not None:
                params[k] = v
        if self.props:
            params["props"] = self.props
        out.append({"command": "node.create", "as": ref, "params": params})
        for c in self.children:
            c.compile(ref, out)
        return out


def F(name, *children, w=None, h=None, x=None, y=None, **props):
    """Frame. Auto layout keys: layout, gap, padding, mainAlign, crossAlign, sizingH, sizingV, fill, stroke..."""
    props.setdefault("fill", "none")
    props.setdefault("clip", False)
    if props.get("layout"):
        props.setdefault("sizingH", "fixed" if w is not None else "hug")
        props.setdefault("sizingV", "fixed" if h is not None else "hug")
    return Node("frame", name, children, width=w, height=h, x=x, y=y, **props)


def Comp(name, *children, w=None, h=None, x=None, y=None, **props):
    """Main component (same props as F)."""
    n = F(name, *children, w=w, h=h, x=x, y=y, **props)
    n.kind = "component"
    return n


class Variants:
    """Combine the given Comp nodes (already compiled earlier among siblings) into a set, then style it."""
    def __init__(self, name, comps, **props):
        self.name, self.comps, self.props = name, comps, props

    def compile(self, parent=None, out=None):
        ref = f"n{next(_ids)}"
        out.append({"command": "component.combineVariants", "as": ref,
                    "params": {"ids": [{"$ref": c.ref} for c in self.comps]}})
        props = {"name": self.name, **self.props}
        out.append({"command": "node.set", "params": {"ids": [{"$ref": ref}], "props": props}})
        return out


class Vec:
    """Connector drawn as a vector path in the parent's coordinates, with an arrowhead at the end."""
    def __init__(self, points, color, weight=1.5, end="triangleArrow", name="Connector", dashes=None):
        self.points, self.color, self.weight, self.end, self.name, self.dashes = points, color, weight, end, name, dashes

    def compile(self, parent=None, out=None):
        xs = [p[0] for p in self.points]; ys = [p[1] for p in self.points]
        x0, y0 = min(xs), min(ys)
        path = " ".join(("M" if i == 0 else "L") + f"{px - x0} {py - y0}" for i, (px, py) in enumerate(self.points))
        props = {"fill": "none", "stroke": self.color, "strokeWeight": self.weight, "endCap": self.end}
        if self.dashes:
            props["dashes"] = self.dashes
        params = {"type": "vector", "name": self.name, "path": path, "x": x0, "y": y0, "props": props,
                  "select": False}
        if parent:
            params["parent"] = {"$ref": parent}
        out.append({"command": "node.create", "params": params})
        return out


def Row(name, *children, **kw):
    kw.setdefault("layout", "horizontal")
    kw.setdefault("crossAlign", "center")
    return F(name, *children, **kw)


def Col(name, *children, **kw):
    kw.setdefault("layout", "vertical")
    return F(name, *children, **kw)


def T(text, size=16, font=SANS, style="Regular", color=None, lh=None, fill=False, w=None,
      align=None, name=None, **props):
    p = {"fontFamily": font, "fontStyle": style, "fontSize": size, "fill": color or C["paper"]}
    if lh:
        p["lineHeight"] = lh
    if fill:
        p["sizingH"] = "fill"
        p["textAutoResize"] = "height"
    if align:
        p["textAlign"] = align
    p.update(props)
    return Node("text", name or text[:40], text=text, width=w, **p)


def Rect(name, w, h, fill, **props):
    return Node("rectangle", name, width=w, height=h, fill=fill, **props)


def El(name, w, h, fill="none", **props):
    return Node("ellipse", name, width=w, height=h, fill=fill, **props)


def Spacer(name="spacer", w=None, h=None, **props):
    return F(name, w=w or 1, h=h or 1, **props)


# ---- shared components ------------------------------------------------------
def side(which, color=None):
    """Single-side 1px border: which in t/r/b/l (several allowed)."""
    d = {"stroke": color or C["rule"]}
    for k, n in (("t", "Top"), ("r", "Right"), ("b", "Bottom"), ("l", "Left")):
        d[f"stroke{n}Weight"] = 1 if k in which else 0
    return d

def button(label, kind="primary", w=None, icon=None):
    if kind == "primary":
        fill, color, stroke = C["brass"], C["brassInk"], None
    elif kind == "secondary":
        fill, color, stroke = "none", C["paper"], C["rule"]
    elif kind == "docPrimary":
        fill, color, stroke = C["docInk"], C["docBg"], None
    else:  # ghost
        fill, color, stroke = "none", C["fog"], None
    kw = dict(layout="horizontal", mainAlign="center", crossAlign="center", padding=[12, 20, 12, 20],
              cornerRadius=6, fill=fill, gap=8)
    if stroke:
        kw.update(stroke=stroke, strokeWeight=1)
    if w:
        kw.update(w=w, sizingH="fixed")
    return F(f"Button/{label}", T(label, 15, style="SemiBold", color=color), **kw)


def wordmark(color=None, size=20):
    color = color or C["paper"]
    return Row("Wordmark",
               El("Seal", 18, 18, stroke=C["brass"], strokeWeight=2),
               T("Skillproof", size, SERIF, "SemiBold", color),
               gap=10)


def topbar(right=()):
    return Row("Top bar", wordmark(), Spacer("flex", sizingH="fill"), *right,
               w=1440, h=64, padding=[0, 32, 0, 32], gap=20, sizingH="fill", sizingV="fixed",
               fill=C["ink"], **side("b"))


def chip(label, fg=None, bg=None, stroke=None):
    kw = dict(padding=[4, 10, 4, 10], cornerRadius=999, fill=bg or "none")
    if stroke:
        kw.update(stroke=stroke, strokeWeight=1)
    return Row(f"Chip/{label}", T(label, 13, style="Medium", color=fg or C["fog"]), **kw)


def avatar(initials="MC"):
    return F("Avatar", T(initials, 13, style="SemiBold", color=C["paper"]), w=32, h=32, cornerRadius=999,
             fill=C["raised"], layout="horizontal", mainAlign="center", crossAlign="center")


STEPS = [("Teoria", "15 questões de cenário"), ("Code challenge", "3 etapas no seu GitHub"),
         ("Defesa técnica", "Entrevista com IA sobre o seu código"), ("Certificado", "Assinado e verificável")]


def spine(current, notes=None):
    """Journey rail. current = 0-based index of the active step; notes = per-step status lines."""
    notes = notes or {}
    items = []
    for i, (title, sub) in enumerate(STEPS):
        done, active = i < current, i == current
        if done:
            dot = F("Dot", T("✓", 13, style="Bold", color=C["ink"]), w=28, h=28, cornerRadius=999,
                    fill=C["pas"], layout="horizontal", mainAlign="center", crossAlign="center")
        elif active:
            dot = F("Dot", T(str(i + 1), 13, style="Bold", color=C["brassInk"]), w=28, h=28, cornerRadius=999,
                    fill=C["brass"], layout="horizontal", mainAlign="center", crossAlign="center")
        else:
            dot = F("Dot", T(str(i + 1), 13, style="SemiBold", color=C["dim"]), w=28, h=28, cornerRadius=999,
                    stroke=C["rule"], strokeWeight=1.5, layout="horizontal", mainAlign="center", crossAlign="center")
        tcolor = C["paper"] if (done or active) else C["fog"]
        line = notes.get(i, sub)
        lcolor = C["pas"] if done else (C["brass"] if active else C["dim"])
        col = Col("Text", T(title, 15, style="SemiBold", color=tcolor), T(line, 13, color=lcolor, fill=True),
                  gap=2, sizingH="fill")
        rail = Col("Rail", dot, Rect("Line", 2, 34, C["pas"] if done else C["rule"]) if i < 3 else None,
                   gap=6, crossAlign="center")
        items.append(Row(f"Step {i+1}", rail, col, gap=14, crossAlign="min", sizingH="fill"))
    return Col("Journey", T("Sua certificação", 13, style="Medium", color=C["dim"]),
               Col("Steps", *items, gap=6, sizingH="fill"),
               w=280, padding=[40, 28, 40, 32], gap=24, sizingV="fill", sizingH="fixed",
               fill=C["ink"], **side("r"))


def app_screen(name, x, y, current, main, right=(), notes=None, h=900):
    return Col(name,
               topbar(right),
               Row("Body", spine(current, notes), main, sizingH="fill", sizingV="fill", crossAlign="min"),
               w=1440, h=h, x=x, y=y, fill=C["ink"], sizingH="fixed", sizingV="fixed", clip=True)


def main_area(*children, gap=28, pad=(48, 64, 48, 64)):
    return Col("Main", *children, gap=gap, padding=list(pad), sizingH="fill", sizingV="fill")


def card(name, *children, pad=24, gap=16, fill=None, stroke=None, **kw):
    return Col(name, *children, padding=pad, gap=gap, cornerRadius=10, fill=fill or C["slate"],
               stroke=stroke or C["rule"], strokeWeight=1, sizingH=kw.pop("sizingH", "fill"), **kw)


# ---- io ---------------------------------------------------------------------
DESIGN = r"C:\Users\mathe\Projects\Skillproof\equipe-megabrain\design\skillproof.figcraft"


def calls_for(nodes, label, open_existing=True, page=None, shots=None, extra_before=()):
    cmds, roots = [], []
    for n in nodes:
        roots.append(len(cmds))
        n.compile(None, cmds)
    calls = []
    if open_existing:
        calls.append({"name": "open_file", "arguments": {"path": DESIGN}})
    calls.extend(extra_before)
    calls.append({"name": "batch", "arguments": {"commands": cmds, "label": label}})
    calls.append({"name": "save_file", "arguments": {"path": DESIGN}})
    for i, path in enumerate(shots or []):
        calls.append({"name": "screenshot", "arguments": {"maxSize": 1600}, "ids_from_batch": [roots[i]],
                      "save_image": path})
    return calls


def dump(calls, path):
    json.dump(calls, open(path, "w", encoding="utf-8"), ensure_ascii=False)
