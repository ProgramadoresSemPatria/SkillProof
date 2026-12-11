"""Exporta as telas e os estados de ../skillproof.figcraft para ../exports/.

Uso: python export.py
Não salva o arquivo; só abre e tira as capturas.
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import skp_screens as S
from mcpsession import Session, W

TELAS_FILES = ["01-landing", "02-cadastro", "03-escolha-trilha", "04-teoria", "05-code-challenge",
               "06-envio-recusado", "07-defesa", "08-resultado", "09-certificado-pdf", "10-verificacao-publica"]
PAGE_TELAS, PAGE_ESTADOS = 1, 1741


def slug(name):
    s = name.lower()
    for a, b in (("áàâã", "a"), ("éê", "e"), ("í", "i"), ("óôõ", "o"), ("ú", "u"), ("ç", "c")):
        s = re.sub(f"[{a}]", b, s)
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def main():
    out = os.path.join(W, "exports")
    s = Session()
    s.call("open_file", {"path": "skillproof.figcraft"})
    frames = {}
    for pg in (PAGE_TELAS, PAGE_ESTADOS):
        node = s.call("get_node", {"id": pg, "depth": 1, "fields": ["name", "type"]})
        for c in node["children"]:
            if c["type"] == "FRAME":
                frames[c["name"]] = c["id"]

    jobs = []
    for f, fname in zip(S.TELAS, TELAS_FILES):
        jobs.append((f()["name"], fname))
    # Reaproveita os nomes já existentes (mesma ordem de S.ESTADOS); senão, gera pelo nome do frame.
    existing = sorted(f[:-4] for f in os.listdir(out) if f.startswith("13-estados-") and f.endswith(".png"))
    for i, f in enumerate(S.ESTADOS):
        name = f()["name"]
        fname = existing[i] if len(existing) == len(S.ESTADOS) else f"13-estados-{i:02d}-{slug(name)}"
        jobs.append((name, fname))

    for name, fname in jobs:
        if name not in frames:
            print("NÃO ENCONTRADO:", name); continue
        s.call("screenshot", {"ids": [frames[name]], "scale": 1, "maxSize": 1440},
               image_to=os.path.join(out, fname + ".png"))
        print(fname, "<-", name)
    s.close()


if __name__ == "__main__":
    main()
