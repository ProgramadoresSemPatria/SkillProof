"""Skillproof UI kit for FigCraft create_node trees (dark, reference palette)."""
import random

# ---------------- tokens ----------------
BG = "#0E0D12"; SIDEBAR = "#111015"; LINE = "#1F1E26"
CARD = "#16151C"; CARD_BORDER = "#2A2833"; OPT = "#1B1A22"; CHIP = "#232229"
PURPLE = "#7C5CFC"; LILAC = "#A78BFA"; LILAC_SOFT = "#C4B5FD"; PURPLE_SOFT = "#1F1A33"; PURPLE_TAG = "#2A2140"
INFO_BG = "#1A1729"; INFO_TX = "#C9C3E6"
T1 = "#F4F4F6"; T2 = "#A1A1AA"; T3 = "#71717A"; T4 = "#52525B"
GREEN = "#4ADE80"; GREEN_BG = "#13291C"; GREEN_BORDER = "#1E4D2E"
AMBER = "#F5A524"; AMBER_BG = "#33260D"; AMBER_BORDER = "#5A4313"
RED = "#F87171"; RED_BG = "#2E1517"; RED_BORDER = "#5B2328"
WHITE = "#FFFFFF"

TITLE = "Space Grotesk"; BODY = "Poppins"; MONO = "JetBrains Mono"

TONES = {
    "green": (GREEN, GREEN_BG, GREEN_BORDER),
    "amber": (AMBER, AMBER_BG, AMBER_BORDER),
    "red": (RED, RED_BG, RED_BORDER),
    "purple": (LILAC_SOFT, PURPLE_TAG, "#3B2F66"),
    "neutral": (T2, CHIP, CARD_BORDER),
    "info": (LILAC, INFO_BG, "#2C2546"),
}

ICON = {
    "shield": "M12 22 C12 22 20 18 20 12 L20 5 L12 2 L4 5 L4 12 C4 18 12 22 12 22 Z M9 12 L11 14 L15 10",
    "home": "M3 10 L12 3 L21 10 L21 21 L3 21 Z M9 21 L9 14 L15 14 L15 21",
    "grid": "M3 3 L10 3 L10 10 L3 10 Z M14 3 L21 3 L21 10 L14 10 Z M14 14 L21 14 L21 21 L14 21 Z M3 14 L10 14 L10 21 L3 21 Z",
    "clock": "M12 2 A10 10 0 1 0 12 22 A10 10 0 1 0 12 2 Z M12 6 L12 12 L16 14",
    "award": "M12 2 A6 6 0 1 1 12 14 A6 6 0 1 1 12 2 Z M8.5 12.9 L7 22 L12 19 L17 22 L15.5 12.9",
    "search": "M11 4 A7 7 0 1 0 11 18 A7 7 0 1 0 11 4 Z M21 21 L16 16",
    "help": "M12 2 A10 10 0 1 0 12 22 A10 10 0 1 0 12 2 Z M9.1 9 A3 3 0 0 1 14.9 10 C14.9 12 12 13 12 13 M12 17 L12 17.01",
    "bell": "M6 8 A6 6 0 0 1 18 8 C18 15 21 17 21 17 L3 17 C3 17 6 15 6 8 Z M10.3 21 A1.94 1.94 0 0 0 13.7 21",
    "arrow": "M5 12 L19 12 M12 5 L19 12 L12 19",
    "back": "M19 12 L5 12 M12 19 L5 12 L12 5",
    "info": "M12 2 A10 10 0 1 0 12 22 A10 10 0 1 0 12 2 Z M12 16 L12 12 M12 8 L12 8.01",
    "timer": "M10 2 L14 2 M12 14 L15 11 M12 6 A8 8 0 1 0 12 22 A8 8 0 1 0 12 6 Z",
    "check": "M20 6 L9 17 L4 12",
    "x": "M18 6 L6 18 M6 6 L18 18",
    "lock": "M5 11 L19 11 L19 22 L5 22 Z M8 11 L8 7 A4 4 0 0 1 16 7 L16 11",
    "branch": "M6 3 L6 15 M18 3 A3 3 0 1 1 18 9 A3 3 0 1 1 18 3 Z M6 15 A3 3 0 1 1 6 21 A3 3 0 1 1 6 15 Z M18 9 C18 14 12 14 6 15",
    "download": "M12 3 L12 15 M7 10 L12 15 L17 10 M4 21 L20 21",
    "link": "M10 13 A5 5 0 0 0 17.5 13.5 L20.5 10.5 A5 5 0 0 0 13.5 3.5 L11.8 5.2 M14 11 A5 5 0 0 0 6.5 10.5 L3.5 13.5 A5 5 0 0 0 10.5 20.5 L12.2 18.8",
    "external": "M15 3 L21 3 L21 9 M10 14 L21 3 M18 13 L18 21 L3 21 L3 6 L11 6",
    "copy": "M9 9 L21 9 L21 21 L9 21 Z M15 9 L15 3 L3 3 L3 15 L9 15",
    "message": "M4 4 L20 4 L20 16 L10 16 L5 20 L5 16 L4 16 Z",
    "code": "M16 18 L22 12 L16 6 M8 6 L2 12 L8 18",
    "file": "M6 2 L14 2 L20 8 L20 22 L6 22 Z M14 2 L14 8 L20 8",
    "trend": "M22 7 L13.5 15.5 L8.5 10.5 L2 17 M16 7 L22 7 L22 13",
    "target": "M12 2 A10 10 0 1 0 12 22 A10 10 0 1 0 12 2 Z M12 6 A6 6 0 1 0 12 18 A6 6 0 1 0 12 6 Z M12 10 A2 2 0 1 0 12 14 A2 2 0 1 0 12 10 Z",
    "sparkle": "M12 3 L13.8 10.2 L21 12 L13.8 13.8 L12 21 L10.2 13.8 L3 12 L10.2 10.2 Z",
    "send": "M22 2 L11 13 M22 2 L15 22 L11 13 L2 9 Z",
    "alert": "M12 3 L22 20 L2 20 Z M12 9 L12 13 M12 17 L12 17.01",
    "pause": "M8 5 L8 19 M16 5 L16 19",
    "filter": "M3 4 L21 4 L14 12 L14 19 L10 21 L10 12 Z",
    "eye": "M2 12 C5 6 19 6 22 12 C19 18 5 18 2 12 Z M12 9 A3 3 0 1 0 12 15 A3 3 0 1 0 12 9 Z",
    "refresh": "M21 12 A9 9 0 1 1 18 5.3 M21 3 L21 9 L15 9",
    "flag": "M5 22 L5 3 L19 3 L16 8 L19 13 L5 13",
    "key": "M7 11 A4 4 0 1 0 7 19 A4 4 0 1 0 7 11 Z M10 13 L21 4 M17 8 L20 11 M15 10 L17 12",
    "user": "M12 3 A4 4 0 1 0 12 11 A4 4 0 1 0 12 3 Z M4 21 C4 16 8 14 12 14 C16 14 20 16 20 21",
    "logout": "M9 21 L4 21 L4 3 L9 3 M16 17 L21 12 L16 7 M21 12 L9 12",
    "qr": "M3 3 L9 3 L9 9 L3 9 Z M15 3 L21 3 L21 9 L15 9 Z M3 15 L9 15 L9 21 L3 21 Z M15 15 L17 15 M21 15 L21 17 M15 19 L15 21 L19 21 M19 17 L21 21",
    "list": "M8 6 L21 6 M8 12 L21 12 M8 18 L21 18 M3 6 L3.01 6 M3 12 L3.01 12 M3 18 L3.01 18",
}
TALL = {"award", "lock", "file", "flag", "user"}


# ---------------- primitives ----------------
def icon(name, color, box=16, size=None, weight=1.6):
    size = size or box - 2
    return {"type": "frame", "name": f"Icon/{name}", "width": box, "height": box,
            "props": {"fill": "none", "layout": "horizontal", "mainAlign": "center", "crossAlign": "center",
                      "sizingH": "fixed", "sizingV": "fixed"},
            "children": [{"type": "vector", "name": name, "path": ICON[name], ("height" if name in TALL else "width"): size,
                          "props": {"fill": "none", "stroke": color, "strokeWeight": weight,
                                    "strokeCap": "round", "strokeJoin": "round"}}]}


def text(s, size=14, color=T1, family=BODY, style="Regular", name=None, **extra):
    props = {"fontFamily": family, "fontStyle": style, "fontSize": size, "fill": color}
    props.update(extra)
    n = {"type": "text", "text": s, "props": props}
    if name:
        n["name"] = name
    return n


def wrap_text(s, size=14, color=T2, **extra):
    extra.setdefault("lineHeight", round(size * 1.55))
    return text(s, size, color, sizingH="fill", textAutoResize="height", **extra)


def mono(s, size=12.5, color=T1, **extra):
    return text(s, size, color, family=MONO, **extra)


def title(s, size=18, color=T1, **extra):
    """Bold title in Space Grotesk; a same-colour stroke makes the weight read clearly bold."""
    props = dict(family=TITLE, style="Bold", stroke=color, strokeWeight=max(0.4, round(size * 0.03, 2)),
                 strokeAlign="center", letterSpacing="-2%" if size >= 24 else "-1%")
    props.update(extra)
    return text(s, size, color, **props)


def title_rich(parts, size=40, name="Title", width=None, line=None):
    """Mixed-colour bold heading: one text per word inside a wrapping row."""
    kids = []
    for chunk, color in parts:
        for w in chunk.split():
            kids.append(title(w, size, color))
    p = dict(layout="horizontal", wrap=True, gap=round(size * 0.26), crossGap=round(size * (line or 0.12)), crossAlign="max")
    if width:
        return frame(name, kids, width=width, sizingH="fixed", **p)
    return frame(name, kids, sizingH="fill", **p)


def frame(name, children=None, **props):
    props.setdefault("fill", "none")
    n = {"type": "frame", "name": name, "props": props}
    for k in ("width", "height", "x", "y"):
        if k in props:
            n[k] = props.pop(k)
    if children is not None:
        n["children"] = children
    return n


def row(name, children, gap=8, **p):
    p.setdefault("crossAlign", "center")
    return frame(name, children, layout="horizontal", gap=gap, **p)


def stretch(name, children, gap=20, **p):
    """Top-aligned row; the builder later sets every child to the tallest child's height ([eq] marker)."""
    for c in children:
        c.setdefault("props", {})["sizingH"] = "fill"
    p.setdefault("sizingH", "fill")
    p.pop("crossAlign", None)
    return frame(f"{name} [eq]", children, layout="horizontal", gap=gap, crossAlign="min", **p)


def col(name, children, gap=8, **p):
    return frame(name, children, layout="vertical", gap=gap, **p)


def spacer(name="flex"):
    return frame(name, sizingH="fill", height=1, sizingV="fixed")


def divider():
    return frame("Divider", height=1, fill=LINE, sizingH="fill", sizingV="fixed")


def card(name, children, gap=16, padding=24, **p):
    p.setdefault("sizingH", "fill")
    return col(name, children, gap=gap, padding=padding, cornerRadius=16, fill=CARD, stroke=CARD_BORDER, strokeWeight=1, **p)


def section_label(s, color=T3):
    return text(s, 10.5, color, style="Bold", letterSpacing="8%", textCase="upper")


# ---------------- controls ----------------
def button(label, kind="primary", icon_left=None, icon_right=None, fill_width=False, size="md"):
    pad = [13, 20, 13, 20] if size == "md" else [9, 14, 9, 14]
    fs = 14 if size == "md" else 13
    styles = {
        "primary": dict(fill=PURPLE), "secondary": dict(stroke=CARD_BORDER, strokeWeight=1, fill="#141319"),
        "ghost": dict(), "danger": dict(fill="#B42335"), "danger-outline": dict(stroke=RED_BORDER, strokeWeight=1, fill=RED_BG),
        "disabled": dict(fill="#24232B"),
    }
    fg = {"primary": WHITE, "secondary": T1, "ghost": T2, "danger": WHITE, "danger-outline": RED, "disabled": T4}[kind]
    kids = []
    if icon_left:
        kids.append(icon(icon_left, fg, 16, 14, 1.8))
    kids.append(text(label, fs, fg, style="Bold"))
    if icon_right:
        kids.append(icon(icon_right, fg, 16, 13, 2))
    extra = dict(sizingH="fill", mainAlign="center") if fill_width else {}
    return row(f"Button/{label}", kids, gap=8, padding=pad, cornerRadius=10, **styles[kind], **extra)


def pill(label, tone="neutral", ic=None, size=11.5):
    fg, bg, _ = TONES[tone]
    kids = ([icon(ic, fg, 14, 11, 2)] if ic else []) + [text(label, size, fg, style="Bold")]
    return row(f"Pill/{label}", kids, gap=6, padding=[5, 10, 5, 10 if not ic else 8], cornerRadius=999, fill=bg)


def tag(label, fg=T2, bg=CHIP):
    return row(f"Tag/{label}", [text(label, 11.5, fg, style="Bold")], padding=[5, 10, 5, 10], cornerRadius=6, fill=bg)


def chip_mono(s, color=T1):
    return row(f"Chip/{s}", [mono(s, 12, color)], padding=[6, 10, 6, 10], cornerRadius=7, fill=CHIP, stroke=CARD_BORDER, strokeWeight=1)


def notice(tone, ic, heading, body=None, children=None):
    fg, bg, border = TONES[tone]
    inner = [text(heading, 14, T1, style="Bold", sizingH="fill", textAutoResize="height", lineHeight=21)]
    if body:
        inner.append(wrap_text(body, 13, T2))
    if children:
        inner += children
    return row(f"Notice/{heading[:30]}", [
        frame("Badge", [icon(ic, fg, 18, 16, 1.8)], width=34, height=34, cornerRadius=10, fill=bg, stroke=border, strokeWeight=1,
              layout="horizontal", mainAlign="center", crossAlign="center", sizingH="fixed", sizingV="fixed"),
        col("Text", inner, gap=6, sizingH="fill"),
    ], gap=14, padding=18, cornerRadius=14, fill=bg, stroke=border, strokeWeight=1, crossAlign="min", sizingH="fill")


def kv(label, value, value_family=BODY, value_size=14, value_color=T1, width=None):
    v = text(value, value_size, value_color, family=value_family, style="Bold" if value_family != MONO else "Regular",
             features={"tnum": True})
    p = dict(sizingH="fixed", width=width) if width else {}
    return col(f"KV/{label}", [text(label, 11.5, T3), v], gap=4, **p)


def progress_bar(ratio, total_w, color=GREEN, height=6, track=LINE):
    return frame("Bar", [frame("Value", width=max(1, round(total_w * ratio)), height=height, cornerRadius=height / 2, fill=color,
                               sizingH="fixed", sizingV="fixed")],
                 layout="horizontal", height=height, width=total_w, cornerRadius=height / 2, fill=track, sizingH="fixed", sizingV="fixed")


def check_item(state, label, meta=None):
    """state: done | running | pending | failed"""
    if state == "done":
        badge = frame("Status", [icon("check", GREEN, 14, 11, 2.4)], width=24, height=24, cornerRadius=12, fill=GREEN_BG,
                      stroke=GREEN_BORDER, strokeWeight=1, layout="horizontal", mainAlign="center", crossAlign="center")
        color = T1
    elif state == "failed":
        badge = frame("Status", [icon("x", RED, 14, 10, 2.4)], width=24, height=24, cornerRadius=12, fill=RED_BG,
                      stroke=RED_BORDER, strokeWeight=1, layout="horizontal", mainAlign="center", crossAlign="center")
        color = T1
    elif state == "running":
        badge = frame("Status", [
            {"type": "ellipse", "name": "Track", "width": 24, "height": 24, "props": {"fill": PURPLE_TAG, "arcInner": 0.72}},
            {"type": "ellipse", "name": "Spin", "width": 24, "height": 24, "props": {"fill": LILAC, "arcInner": 0.72, "arcStart": -90, "arcSweep": 110, "absolute": True, "x": 0, "y": 0}},
        ], width=24, height=24, layout="horizontal")
        color = T1
    else:
        badge = frame("Status", width=24, height=24, cornerRadius=12, stroke="#3F3E47", strokeWeight=1.5)
        color = T3
    kids = [badge, text(label, 14, color, sizingH="fill", textAutoResize="height", lineHeight=21)]
    if meta:
        kids.append(text(meta, 12.5, T3 if state != "running" else LILAC))
    return row(f"Item/{label[:30]}", kids, gap=12, sizingH="fill")


def score_ring(score, size=150, color=GREEN, label="de 100", track="#22212A"):
    inner = 0.86
    return frame("Score ring", [
        {"type": "ellipse", "name": "Track", "width": size, "height": size, "props": {"fill": track, "arcInner": inner, "absolute": True, "x": 0, "y": 0}},
        {"type": "ellipse", "name": "Value", "width": size, "height": size,
         "props": {"fill": color, "arcInner": inner, "arcStart": -90, "arcSweep": round(360 * score / 100), "absolute": True, "x": 0, "y": 0}},
        col("Value text", [title(str(score), round(size * 0.29), T1, features={"tnum": True}), text(label, 11, T3)], gap=0,
            crossAlign="center"),
    ], width=size, height=size, layout="vertical", mainAlign="center", crossAlign="center", sizingH="fixed", sizingV="fixed")


def code_block(lines, start=1, highlight=None, width_fill=True):
    rows_ = []
    for i, ln in enumerate(lines):
        n = start + i
        hl = highlight and n in highlight
        rows_.append(row(f"L{n}", [mono(str(n).rjust(2), 12, T4), mono(ln, 12.5, "#E4E4E7" if not hl else WHITE)], gap=14,
                         padding=[3, 12, 3, 12], fill="#2A2140" if hl else "none", sizingH="fill"))
    return col("Code", rows_, gap=0, padding=[10, 0, 10, 0], cornerRadius=10, fill="#0F0E14", stroke=CARD_BORDER, strokeWeight=1,
               sizingH="fill" if width_fill else "hug")


def qr(size=110, seed=7):
    """Illustrative QR-like matrix (25x25 with finder patterns) as one vector."""
    n = 25
    rnd = random.Random(seed)
    m = [[rnd.random() < 0.48 for _ in range(n)] for _ in range(n)]

    def finder(r0, c0):
        for r in range(-1, 8):
            for c in range(-1, 8):
                rr, cc = r0 + r, c0 + c
                if 0 <= rr < n and 0 <= cc < n:
                    on = (0 <= r <= 6 and 0 <= c <= 6) and (r in (0, 6) or c in (0, 6) or (2 <= r <= 4 and 2 <= c <= 4))
                    m[rr][cc] = on
    finder(0, 0); finder(0, n - 7); finder(n - 7, 0)
    for i in range(8, n - 8):
        m[6][i] = i % 2 == 0; m[i][6] = i % 2 == 0
    parts = []
    for r in range(n):
        for c in range(n):
            if m[r][c]:
                parts.append(f"M{c} {r} L{c + 1} {r} L{c + 1} {r + 1} L{c} {r + 1} Z")
    inner = size - 16
    return frame("QR code", [{"type": "vector", "name": "QR", "path": " ".join(parts), "width": inner, "props": {"fill": "#0E0D12"}}],
                 width=size, height=size, cornerRadius=10, fill=WHITE, layout="horizontal", mainAlign="center", crossAlign="center",
                 sizingH="fixed", sizingV="fixed")


def table(columns, rows_, widths, name="Table", tones=None):
    """columns: header labels; rows_: list of lists of str or node; widths: list (None = fill)."""
    def cell(content, w, header=False, bold=False):
        node = content if isinstance(content, dict) else text(str(content), 12 if header else 13.5,
                                                               T3 if header else (T1 if bold else T2),
                                                               style="Bold" if bold else "Regular", features={"tnum": True})
        p = dict(width=w, sizingH="fixed") if w else dict(sizingH="fill")
        return row("Cell", [node], **p)
    out = [row("Header", [cell(c, w, True) for c, w in zip(columns, widths)], gap=12, padding=[0, 20, 10, 20], sizingH="fill")]
    for r in rows_:
        out.append(divider())
        out.append(row("Row", [cell(c, w, bold=(i == 0)) for i, (c, w) in enumerate(zip(r, widths))], gap=12, padding=[14, 20, 14, 20],
                       sizingH="fill"))
    return col(name, out, gap=0, sizingH="fill")


# ---------------- shells ----------------
def logo(size=18):
    return row("Logo", [
        frame("Mark", [icon("shield", WHITE, 18, 15, 1.8)], width=32, height=32, cornerRadius=9, fill=PURPLE,
              layout="horizontal", mainAlign="center", crossAlign="center", sizingH="fixed", sizingV="fixed"),
        title("Skillproof", size, T1),
    ], gap=10)


def nav_item(label, ic, active=False, badge=None):
    kids = [icon(ic, T1 if active else T2), text(label, 13.5, T1 if active else T2, style="Bold" if active else "Regular")]
    if badge:
        kids += [spacer(), text(badge, 11.5, T3)]
    return row(f"Nav/{label}", kids, gap=12, padding=[10, 12, 10, 12], cornerRadius=8, fill=PURPLE_SOFT if active else "none", sizingH="fill")


STEP_LABELS = ["1. Avaliação teórica", "2. Code challenge", "3. Defesa técnica", "4. Resultado"]


def step_dot(state):
    if state == "done":
        return frame("Indicator", [icon("check", GREEN, 12, 9, 2.6)], width=18, height=18, cornerRadius=9, fill=GREEN_BG,
                     stroke=GREEN_BORDER, strokeWeight=1, layout="horizontal", mainAlign="center", crossAlign="center", sizingH="fixed", sizingV="fixed")
    if state == "failed":
        return frame("Indicator", [icon("x", RED, 12, 8, 2.6)], width=18, height=18, cornerRadius=9, fill=RED_BG,
                     stroke=RED_BORDER, strokeWeight=1, layout="horizontal", mainAlign="center", crossAlign="center", sizingH="fixed", sizingV="fixed")
    if state == "paused":
        return frame("Indicator", [icon("pause", AMBER, 12, 8, 2.4)], width=18, height=18, cornerRadius=9, fill=AMBER_BG,
                     stroke=AMBER_BORDER, strokeWeight=1, layout="horizontal", mainAlign="center", crossAlign="center", sizingH="fixed", sizingV="fixed")
    if state == "current":
        return frame("Indicator", [frame("Dot", width=6, height=6, cornerRadius=3, fill=PURPLE)], width=18, height=18, cornerRadius=9,
                     stroke=PURPLE, strokeWeight=1.5, layout="horizontal", mainAlign="center", crossAlign="center", sizingH="fixed", sizingV="fixed")
    return frame("Indicator", width=18, height=18, cornerRadius=9, stroke="#3F3E47", strokeWeight=1.5, sizingH="fixed", sizingV="fixed")


def step_item(label, state, meta=None):
    color = T1 if state in ("current", "done", "failed", "paused") else T3
    kids = [step_dot(state), text(label, 12.5, color)]
    if meta:
        mc = {"done": GREEN, "failed": RED, "paused": AMBER, "current": LILAC}.get(state, T3)
        kids += [spacer(), text(meta, 11.5, mc, style="Bold", features={"tnum": True})]
    return row(f"Step/{label}", kids, gap=10, padding=[6, 4, 6, 4], sizingH="fill")


def sidebar(active="Certificações", attempt=None, track="AI Engineer", attempt_title="Avaliação atual"):
    """attempt: list of 4 (state, meta) or None."""
    nav = col("Nav", [
        frame("Label wrap", [section_label("Geral")], layout="horizontal", padding=[0, 8, 4, 8]),
        nav_item("Início", "home", active == "Início"),
        nav_item("Certificações", "grid", active == "Certificações"),
        nav_item("Histórico", "clock", active == "Histórico"),
        nav_item("Meus certificados", "award", active == "Meus certificados"),
    ], gap=2, sizingH="fill")
    kids = [frame("Logo wrap", [logo()], layout="horizontal", padding=[0, 4, 0, 4]), nav]
    if attempt:
        kids.append(col("Current attempt", [
            section_label(attempt_title),
            text(track, 13.5, T1, style="Bold"),
            col("Steps", [step_item(l, s, m) for l, (s, m) in zip(STEP_LABELS, attempt)], gap=2, sizingH="fill"),
        ], gap=10, padding=[0, 8, 0, 8], sizingH="fill"))
    return col("Sidebar", kids, gap=28, width=248, padding=[22, 16, 22, 16], fill=SIDEBAR, sizingH="fixed", sizingV="fill",
               stroke=LINE, strokeWeight=1, strokeSides=[0, 1, 0, 0])


def admin_sidebar(active="Tentativas"):
    return col("Sidebar", [
        row("Logo wrap", [logo(), tag("Admin", LILAC_SOFT, PURPLE_TAG)], gap=8, padding=[0, 4, 0, 4]),
        col("Nav", [
            frame("Label wrap", [section_label("Administração")], layout="horizontal", padding=[0, 8, 4, 8]),
            nav_item("Tentativas", "list", active == "Tentativas", "128"),
            nav_item("Certificados", "award", active == "Certificados"),
            nav_item("Alertas técnicos", "alert", active == "Alertas técnicos", "1"),
        ], gap=2, sizingH="fill"),
    ], gap=28, width=248, padding=[22, 16, 22, 16], fill=SIDEBAR, sizingH="fixed", sizingV="fill",
        stroke=LINE, strokeWeight=1, strokeSides=[0, 1, 0, 0])


def icon_button(ic):
    return frame(f"Button/{ic}", [icon(ic, T1, 16, 15)], width=36, height=36, cornerRadius=10, stroke=CARD_BORDER, strokeWeight=1,
                 layout="horizontal", mainAlign="center", crossAlign="center", sizingH="fixed", sizingV="fixed")


def avatar(initials, size=36, fill="#3B2F7A"):
    return frame("Avatar", [text(initials, round(size * 0.35), "#E9E3FF", style="Bold")], width=size, height=size, cornerRadius=size / 2,
                 fill=fill, layout="horizontal", mainAlign="center", crossAlign="center", sizingH="fixed", sizingV="fixed")


def topbar(initials="AR", placeholder="Buscar certificações, avaliações…"):
    return row("Top bar", [
        row("Search", [icon("search", T3, 16, 14), text(placeholder, 13, T3)],
            gap=10, width=400, height=38, padding=[0, 14, 0, 14], cornerRadius=10, fill=CARD, stroke=CARD_BORDER, strokeWeight=1,
            sizingH="fixed", sizingV="fixed"),
        spacer(), icon_button("help"), icon_button("bell"), avatar(initials),
    ], gap=10, height=68, padding=[0, 32, 0, 32], sizingH="fill", sizingV="fixed", stroke=LINE, strokeWeight=1, strokeSides=[0, 0, 1, 0])


def page_header(crumb, heading, right=None, size=32):
    kids = [col("Title", ([text(crumb, 12.5, T2)] if crumb else []) + [title(heading, size, T1)], gap=4, sizingH="fill")]
    if right:
        kids.append(right if isinstance(right, dict) else row("Right", right, gap=12))
    return row("Header", kids, gap=16, sizingH="fill", crossAlign="max")


def timer_chip(value, caption=None, tone="amber"):
    fg, bg, _ = TONES[tone]
    kids = []
    if caption:
        kids.append(text(caption, 12, T2))
    kids.append(row("Chip", [icon("timer", fg, 18, 16, 1.8), title(value, 17, fg, features={"tnum": True})], gap=8,
                    padding=[9, 14, 9, 14], cornerRadius=10, fill=bg))
    return row("Timer", kids, gap=12)


CONTENT_W = 1440 - 248 - 64  # 1128


def app_screen(name, content, active="Certificações", attempt=None, height=900, initials="AR", admin=False, gap=22, track="AI Engineer",
               overlay=None):
    side = admin_sidebar(active) if admin else sidebar(active, attempt, track)
    main = col("Main", [topbar(initials if not admin else "AD", "Buscar tentativas, candidatos…" if admin else "Buscar certificações, avaliações…"),
                        col("Content", content, gap=gap, padding=[30, 32, 32, 32], sizingH="fill", sizingV="fill")],
               gap=0, sizingH="fill", sizingV="fill")
    kids = [side, main]
    if overlay:
        kids += overlay
    return {"type": "frame", "name": name, "width": 1440, "height": height,
            "props": {"fill": BG, "layout": "horizontal", "gap": 0, "crossAlign": "min", "clip": True, "sizingH": "fixed", "sizingV": "fixed"},
            "children": kids}


def public_topbar(right=None, links=True):
    kids = [logo()]
    if links:
        kids += [frame("gap", width=24, height=1, sizingH="fixed"), text("Como funciona", 13.5, T2), text("Trilhas", 13.5, T2),
                 text("Verificar certificado", 13.5, T2)]
    kids.append(spacer())
    if right:
        kids += right
    return row("Top bar", kids, gap=24, height=72, padding=[0, 48, 0, 48], sizingH="fill", sizingV="fixed",
               stroke=LINE, strokeWeight=1, strokeSides=[0, 0, 1, 0])


def public_screen(name, content, height=900, right=None, links=True, gap=28, padding=None, cross="center"):
    return {"type": "frame", "name": name, "width": 1440, "height": height,
            "props": {"fill": BG, "layout": "vertical", "gap": 0, "clip": True, "sizingH": "fixed", "sizingV": "fixed"},
            "children": [public_topbar(right, links),
                         col("Content", content, gap=gap, padding=padding or [48, 48, 48, 48], sizingH="fill", sizingV="fill", crossAlign=cross)]}
