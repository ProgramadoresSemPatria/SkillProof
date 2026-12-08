"""Design system page + System design (architecture) page. Run: python pages.py -> calls_pages.json"""
from sp import *

TNUM = {"features": {"tnum": True}}
NOLIG = {"features": {"liga": False, "calt": False}}


def mono(text, size=13, color=None, **kw):
    kw.setdefault("features", NOLIG["features"])
    return T(text, size, MONO, "Regular", color or C["fog"], **kw)


def h2(text, size=32, color=None):
    return T(text, size, SERIF, "Regular", color or C["paper"], lh=round(size * 1.2))


def body(text, color=None, size=15, **kw):
    return T(text, size, color=color or C["fog"], lh=round(size * 1.55), fill=True, **kw)


def section(title, intro, *children):
    return Col(title, Col("Head", h2(title), body(intro) if intro else None, gap=8, sizingH="fill"),
               *children, gap=28, sizingH="fill", padding=[48, 0, 0, 0], **side("t"))


# =============================================================================
# DESIGN SYSTEM
# =============================================================================
def swatch(name, hexv, use, dark_text=False):
    return Col(f"Swatch/{name}",
               Rect(name, 176, 88, hexv, cornerRadius=8, stroke=C["rule"], strokeWeight=1),
               T(name, 14, style="SemiBold", color=C["paper"]),
               mono(hexv.upper(), 12, C["fog"]),
               T(use, 13, color=C["dim"], lh=19, w=176, textAutoResize="height"),
               gap=6, w=176, sizingH="fixed")


def colors():
    app = [("ink", C["ink"], "Fundo do app"), ("slate", C["slate"], "Superfície: cards, campos"),
           ("raised", C["raised"], "Superfície elevada, avatar"), ("rule", C["rule"], "Bordas e divisórias"),
           ("paper", C["paper"], "Texto principal"), ("fog", C["fog"], "Texto secundário"),
           ("dim", C["dim"], "Texto terciário, ajuda"), ("brass", C["brass"], "Ação principal, etapa atual"),
           ("brassSoft", C["brassSoft"], "Fundo de item selecionado")]
    sem = [("pass", C["pas"], "Concluído, teste passou"), ("passSoft", C["pasSoft"], "Fundo de sucesso"),
           ("fail", C["fail"], "Erro, recusa, teste falhou"), ("failSoft", C["failSoft"], "Fundo de erro")]
    doc = [("docBg", C["docBg"], "Fundo do certificado e da verificação"), ("docInk", C["docInk"], "Texto do documento"),
           ("docMuted", C["docMuted"], "Texto secundário do documento"), ("docRule", C["docRule"], "Divisórias do documento"),
           ("verified", "#2F8A5E", "Status válido no documento")]

    def group(title, items):
        return Col(title, T(title, 15, style="SemiBold", color=C["paper"]),
                   Row("Swatches", *[swatch(*i) for i in items], gap=20, wrap=True, sizingH="fill", crossAlign="min"),
                   gap=16, sizingH="fill")

    return section("Cores", "O latão é a única cor de destaque: ação principal, etapa atual e selo. Verde e vermelho "
                   "aparecem só como estado (passou, falhou, recusado).",
                   group("App, tema escuro", app), group("Estados", sem), group("Documento, tema claro", doc))


def typography():
    rows = [("Display", "Um certificado que mostra o trabalho", SERIF, "Light", 60, 68, "Fraunces Light 60/68, hero da landing"),
            ("Título 1", "Escolha a sua certificação", SERIF, "Regular", 40, 47, "Fraunces Regular 40/47, título de tela"),
            ("Título 2", "Como a avaliação acontece", SERIF, "Regular", 32, 38, "Fraunces Regular 32/38, seções"),
            ("Título 3", "Etapa 2  Resposta com citações", SERIF, "Regular", 22, 30, "Fraunces Regular 22/30, cards, perguntas"),
            ("Corpo", "Cada afirmação precisa citar o id de um trecho recuperado.", SANS, "Regular", 16, 25, "Public Sans Regular 16/25"),
            ("Corpo forte", "Envio recusado: 2 arquivos fora do escopo", SANS, "SemiBold", 16, 24, "Public Sans SemiBold 16/24, rótulos de ação"),
            ("Pequeno", "Se o tempo acabar, a questão conta como errada.", SANS, "Regular", 14, 21, "Public Sans Regular 14/21, ajuda e metadados"),
            ("Legenda", "Hash do conteúdo", SANS, "SemiBold", 12, 16, "Public Sans SemiBold 12/16, rótulos de dado"),
            ("Código", "a3f9c21  src/retriever.py:43", MONO, "Regular", 13, 20, "JetBrains Mono 13/20, só código, SHA e hash; ligaduras desligadas")]
    out = []
    for name, sample, fam, style, size, lh, spec in rows:
        extra = NOLIG if fam == MONO else {}
        out.append(Row(f"Type/{name}",
                       T(name, 14, style="SemiBold", color=C["fog"], w=140),
                       T(sample, size, fam, style, C["paper"], lh=lh, sizingH="fill", **extra),
                       T(spec, 13, color=C["dim"], w=300, textAutoResize="height"),
                       gap=32, sizingH="fill", padding=[0, 0, 20, 0], **side("b")))
    return section("Tipografia", "Fraunces dá o tom de documento nos títulos e números de nota. Public Sans, feita para "
                   "serviços de governo, cuida da interface. Números de nota e timer usam algarismos tabulares.",
                   Col("Scale", *out, gap=20, sizingH="fill"))


def spacing():
    steps = [4, 8, 12, 16, 24, 32, 48, 64, 96]
    radii = [("4", 4, "Documento"), ("6", 6, "Botões, campos, código"), ("8", 8, "Opções, avisos"),
             ("10", 10, "Cards"), ("999", 999, "Chips, timer, avatar")]
    return section("Espaçamento e raio", "Escala de 4 px. Telas do app usam 48 a 96 px de margem lateral no conteúdo.",
                   Row("Two", Col("Spacing", T("Espaçamento", 15, style="SemiBold", color=C["paper"]),
                                  *[Row(f"S{v}", mono(str(v), 13, C["fog"], w=40), Rect(f"bar{v}", v * 3, 12, C["brass"],
                                                                                    cornerRadius=2), gap=16)
                                    for v in steps], gap=10, sizingH="fill"),
                       Col("Radius", T("Raio", 15, style="SemiBold", color=C["paper"]),
                           Row("Samples", *[Col(f"R{n}", Rect(n, 88, 64, C["slate"], cornerRadius=r, stroke=C["rule"],
                                                             strokeWeight=1),
                                                mono(n, 12, C["paper"]), T(u, 12, color=C["dim"], w=88,
                                                                           textAutoResize="height"), gap=6)
                                            for n, r, u in radii], gap=20, crossAlign="min"), gap=16, sizingH="fill"),
                       gap=64, sizingH="fill", crossAlign="min"))


# ---- components -------------------------------------------------------------
def comp_block(title, usage, comps, set_name, set_props=None):
    holder_children = list(comps) + [Variants(set_name, comps, **(set_props or {}))]
    return Col(f"Block/{title}",
               Row("Head", T(title, 18, SERIF, "Regular", C["paper"], w=220),
                   body(usage, size=14), gap=24, sizingH="fill", crossAlign="min"),
               Row("Holder", *holder_children, gap=16, sizingH="fill", padding=24, cornerRadius=10,
                   fill="#0B111E", stroke=C["rule"], strokeWeight=1, wrap=True),
               gap=16, sizingH="fill")


SETP = dict(layout="horizontal", gap=16, padding=20, wrap=True, fill="none", cornerRadius=8, sizingH="fill", sizingV="hug")


def btn_variant(kind, state):
    base = {"Primary": (C["brass"], C["brassInk"], None), "Secondary": ("none", C["paper"], C["rule"]),
            "Ghost": ("none", C["fog"], None)}[kind]
    fill, color, stroke = base
    if state == "Hover":
        fill = {"Primary": "#E2B866", "Secondary": C["slate"], "Ghost": C["slate"]}[kind]
        color = C["paper"] if kind == "Ghost" else color
    kw = dict(layout="horizontal", mainAlign="center", crossAlign="center", padding=[12, 20, 12, 20], cornerRadius=6,
              fill=fill, gap=8)
    if stroke:
        kw.update(stroke=stroke, strokeWeight=1)
    if state == "Disabled":
        kw["opacity"] = 0.4
    label = "Enviando" if state == "Loading" else "Enviar etapa 2"
    kids = [El("Spinner", 14, 14, stroke=color, strokeWeight=2)] if state == "Loading" else []
    return Comp(f"Tipo={kind}, Estado={state}", *kids, T(label, 15, style="SemiBold", color=color), **kw)


def input_variant(state):
    border = {"Default": C["rule"], "Focus": C["brass"], "Error": C["fail"], "Disabled": C["rule"]}[state]
    helper = {"Default": "Mínimo de 8 caracteres", "Focus": "Mínimo de 8 caracteres",
              "Error": "E-mail já cadastrado. Entre com a sua senha.", "Disabled": "Preenchido pelo GitHub"}[state]
    return Comp(f"Estado={state}",
                T("E-mail", 14, style="SemiBold", color=C["paper"]),
                Row("Input", T("ana.ribeiro@email.com", 16, color=C["paper"]), padding=[13, 14, 13, 14], cornerRadius=6,
                    fill=C["slate"], sizingH="fill", stroke=border, strokeWeight=2 if state == "Focus" else 1),
                T(helper, 13, color=C["fail"] if state == "Error" else C["dim"]),
                layout="vertical", gap=8, w=320, opacity=0.5 if state == "Disabled" else 1)


def chip_variant(tone):
    fg, bg, label = {"Neutral": (C["fog"], C["slate"], "Python"), "Brass": (C["brass"], C["brassSoft"], "Em andamento"),
                     "Pass": (C["pas"], C["pasSoft"], "Concluída"), "Fail": (C["fail"], C["failSoft"], "Recusada")}[tone]
    return Comp(f"Tom={tone}", T(label, 13, style="Medium", color=fg), layout="horizontal", padding=[4, 10, 4, 10],
                cornerRadius=999, fill=bg)


def timer_variant(state):
    dot = C["fail"] if state == "Final" else C["brass"]
    value = "0:42" if state == "Final" else "38:12"
    return Comp(f"Estado={state}", El("Pulse", 8, 8, fill=dot),
                T(value, 15, style="SemiBold", color=C["fail"] if state == "Final" else C["paper"], **TNUM),
                T("restantes", 14, color=C["fog"]), layout="horizontal", crossAlign="center", gap=8,
                padding=[6, 12, 6, 12], cornerRadius=999, fill=C["slate"],
                stroke=C["fail"] if state == "Final" else C["rule"], strokeWeight=1)


def option_variant(state):
    sel = state == "Selected"
    return Comp(f"Estado={state}",
                F("Key", T("B", 14, style="SemiBold", color=C["brassInk"] if sel else C["fog"]), w=32, h=32,
                  cornerRadius=6, fill=C["brass"] if sel else C["raised"], layout="horizontal", mainAlign="center",
                  crossAlign="center"),
                T("Exigir citação de um trecho recuperado", 16, color=C["paper"]),
                layout="horizontal", crossAlign="center", gap=16, padding=[16, 20, 16, 16], cornerRadius=8, w=440,
                fill=C["brassSoft"] if sel else C["slate"], stroke=C["brass"] if sel else C["rule"], strokeWeight=1)


def step_variant(state):
    dot_fill = {"Done": C["pas"], "Active": C["brass"], "Pending": "none"}[state]
    dot_txt = {"Done": "✓", "Active": "2", "Pending": "3"}[state]
    dot_col = {"Done": C["ink"], "Active": C["brassInk"], "Pending": C["dim"]}[state]
    line = {"Done": "Concluída com 87", "Active": "Etapa 2 de 3", "Pending": "Entrevista com IA"}[state]
    lcol = {"Done": C["pas"], "Active": C["brass"], "Pending": C["dim"]}[state]
    dot_kw = dict(stroke=C["rule"], strokeWeight=1.5) if state == "Pending" else {}
    return Comp(f"Estado={state}",
                F("Dot", T(dot_txt, 13, style="Bold", color=dot_col), w=28, h=28, cornerRadius=999, fill=dot_fill,
                  layout="horizontal", mainAlign="center", crossAlign="center", **dot_kw),
                Col("Text", T({"Done": "Teoria", "Active": "Code challenge", "Pending": "Defesa técnica"}[state], 15,
                              style="SemiBold", color=C["fog"] if state == "Pending" else C["paper"]),
                    T(line, 13, color=lcol), gap=2),
                layout="horizontal", gap=14, crossAlign="min", w=220)


def test_variant(result):
    ok = result == "Pass"
    return Comp(f"Resultado={result}", T("✓" if ok else "✗", 14, style="Bold", color=C["pas"] if ok else C["fail"]),
                mono("test_cites_existing_chunk", 13, C["paper"] if ok else C["fog"]),
                layout="horizontal", gap=10, crossAlign="center")


def badge_variant(status):
    color, label = {"Valid": ("#2F8A5E", "Certificado válido"), "Revoked": ("#B4433A", "Certificado revogado"),
                    "Expired": (C["docMuted"], "Certificado expirado"),
                    "BadSignature": ("#B4433A", "Assinatura inválida")}[status]
    return Comp(f"Status={status}", El("Dot", 12, 12, fill=color), T(label, 16, style="SemiBold", color=color),
                layout="horizontal", gap=10, crossAlign="center", padding=[10, 14, 10, 14], cornerRadius=4,
                fill=C["docBg"])


def banner_variant(tone):
    err = tone == "Error"
    return Comp(f"Tom={tone}",
                Row("Head", T("✗" if err else "i", 16, style="Bold", color=C["fail"] if err else C["brass"]),
                    T("Envio recusado: 2 arquivos fora do escopo" if err else "Sua avaliação está pausada",
                      16, style="SemiBold", color=C["paper"]), gap=10),
                T("Reverta os arquivos, faça push e envie de novo." if err else
                  "Um serviço externo falhou. Nenhuma nota foi perdida.", 14, color=C["fog"]),
                layout="vertical", gap=8, padding=20, cornerRadius=10, w=440,
                fill=C["failSoft"] if err else C["brassSoft"], stroke=C["fail"] if err else C["brass"], strokeWeight=1)


def code_block():
    lines = ["42      hits = index.search(vec, k=k)", "43      return [h for h in hits if h.score >= 0.72]"]
    return Comp("Code block",
                Row("File", mono("src/retriever.py", 12, C["fog"]), Spacer("flex", sizingH="fill"),
                    mono("linhas 42-43", 12, C["dim"]), sizingH="fill"),
                *[mono(l, 13, C["paper"]) for l in lines],
                layout="vertical", gap=6, padding=[14, 16, 14, 16], cornerRadius=6, fill=C["ink"], w=520)


def components():
    b = [btn_variant(k, s) for k in ("Primary", "Secondary", "Ghost") for s in ("Default", "Hover", "Disabled", "Loading")]
    blocks = [
        comp_block("Botão", "Primário só para a ação que avança a jornada; no máximo um por tela. Secundário para "
                   "alternativas, Ghost para ações de baixo peso como Finalizar desafio.", b, "Botão", SETP),
        comp_block("Campo", "Rótulo sempre visível acima do campo. O erro diz o que aconteceu e o que fazer.",
                   [input_variant(s) for s in ("Default", "Focus", "Error", "Disabled")], "Campo", SETP),
        comp_block("Opção de resposta", "Teoria e escolha de trilha. A letra ajuda a navegar pelo teclado.",
                   [option_variant(s) for s in ("Default", "Selected")], "Opção", SETP),
        comp_block("Chip", "Estado curto ou linguagem do desafio. Nunca como botão.",
                   [chip_variant(t) for t in ("Neutral", "Brass", "Pass", "Fail")], "Chip", SETP),
        comp_block("Timer", "Contado no servidor. Fica vermelho no último minuto.",
                   [timer_variant(s) for s in ("Normal", "Final")], "Timer", SETP),
        comp_block("Etapa da jornada", "Item da trilha lateral. A linha abaixo do título mostra o status ou a nota.",
                   [step_variant(s) for s in ("Done", "Active", "Pending")], "Etapa da jornada", SETP),
        comp_block("Resultado de teste", "Nome do teste em código, como aparece no pipeline.",
                   [test_variant(r) for r in ("Pass", "Fail")], "Resultado de teste", SETP),
        comp_block("Aviso", "Erro diz o que fazer em seguida. Pausa garante que nada foi perdido.",
                   [banner_variant(t) for t in ("Error", "Info")], "Aviso", SETP),
        comp_block("Status do certificado", "Página de verificação e PDF, sobre fundo de documento.",
                   [badge_variant(s) for s in ("Valid", "Revoked", "Expired", "BadSignature")], "Status do certificado",
                   dict(SETP, fill=C["docBg"])),
    ]
    cb = code_block()
    blocks.append(Col("Block/Código", Row("Head", T("Bloco de código", 18, SERIF, "Regular", C["paper"], w=220),
                                         body("Trecho citado pela defesa ou comando de correção. Arquivo e linhas no "
                                              "topo.", size=14), gap=24, sizingH="fill"),
                      Row("Holder", cb, padding=24, cornerRadius=10, fill="#0B111E", stroke=C["rule"], strokeWeight=1,
                          sizingH="fill"), gap=16, sizingH="fill"))
    return section("Componentes", "Componentes reais do FigCraft, com variantes. As telas atuais ainda usam cópias "
                   "desenhadas; ao evoluir uma tela, troque pelas instâncias daqui.", *blocks)


def design_system():
    principles = [("Escuro para fazer a prova, claro para provar.",
                   "O app é um ambiente de trabalho. O certificado e a verificação são documentos."),
                  ("Uma cor de destaque.", "Latão marca a ação principal, a etapa atual e o selo. Nada mais."),
                  ("Código parece código.", "Mono só para SHA, hash, caminhos e trechos. Rótulos de dado usam Public Sans."),
                  ("Toda nota mostra de onde veio.", "Commit, testes, perguntas e justificativa sempre perto do número.")]
    head = Col("Header", wordmark(size=22),
               T("Design system", 56, SERIF, "Light", C["paper"], lh=64),
               body("Base visual do Skillproof: tokens, tipografia e componentes usados nas telas da jornada, no "
                    "certificado e na página de verificação.", size=18),
               Row("Principles", *[Col(t, T(t, 18, SERIF, "Regular", C["paper"], lh=25, fill=True), body(d, size=14),
                                       gap=8, sizingH="fill", padding=[20, 0, 0, 0], **side("t", C["brass"]))
                                   for t, d in principles], gap=32, sizingH="fill", crossAlign="min"),
               gap=24, sizingH="fill")
    return Col("Design system", head, colors(), typography(), spacing(), components(),
               w=1600, x=0, y=0, padding=[80, 96, 120, 96], gap=56, fill=C["ink"], sizingV="hug")


# =============================================================================
# SYSTEM DESIGN (architecture)
# =============================================================================
INK, MUT, RULE, BG = C["docInk"], C["docMuted"], C["docRule"], C["docBg"]
ACC = "#9A7428"  # brass darkened for contrast on paper


def box(name, x, y, w, h, title, sub, lines=(), tone="default"):
    fill, stroke = {"default": ("#FFFFFF", "#C9CFD9"), "ext": ("#F1F3F6", "#C9CFD9"), "core": ("#FFFFFF", INK),
                    "actor": (BG, MUT)}[tone]
    kids = [T(title, 18, SERIF, "Regular", INK, fill=True), T(sub, 13, color=MUT, fill=True, lh=18) if sub else None]
    for ln in lines:
        if isinstance(ln, tuple):
            kids.append(Col(ln[0], T(ln[0], 14, style="SemiBold", color=INK, fill=True),
                            T(ln[1], 12, color=MUT, fill=True, lh=17), gap=2, sizingH="fill", padding=[8, 10, 8, 10],
                            cornerRadius=4, fill="#F5F6F8"))
        else:
            kids.append(T("— " + ln, 13, color=INK, fill=True, lh=19))
    return F(name, *kids, x=x, y=y, w=w, h=h, layout="vertical", gap=10, padding=18, cornerRadius=6,
             fill=fill, stroke=stroke, strokeWeight=1.5 if tone == "core" else 1,
             dashes=[5, 4] if tone == "actor" else None, sizingH="fixed", sizingV="fixed")


def label(num, text, x, y, w=240):
    return Row(f"Label {num}",
               F("Num", T(str(num), 12, style="Bold", color="#FFFFFF"), w=22, h=22, cornerRadius=999, fill=ACC,
                 layout="horizontal", mainAlign="center", crossAlign="center"),
               T(text, 13, color=INK, lh=18, w=w - 30, textAutoResize="height"),
               x=x, y=y, gap=8, crossAlign="min")


def arrow(points, dashed=False):
    return Vec(points, ACC, 1.5, dashes=[5, 4] if dashed else None)


def system_design():
    W, H = 2400, 2140
    kids = [
        T("System design", 48, SERIF, "Light", INK, x=80, y=64),
        T("Proposta v0, montada a partir da spec e das decisões AD-001 a AD-003. Módulos, contratos e escolha de "
          "modelos saem na fase de Design.", 16, color=MUT, x=80, y=132, w=1100, lh=24),
        T("Fluxo numerado na ordem em que acontece numa tentativa.", 14, color=ACC, x=80, y=186),

        # actors
        box("Candidato", 80, 300, 220, 110, "Candidato", "Navegador e git local", tone="actor"),
        box("Recrutador", 80, 830, 220, 110, "Empresa", "Abre o link ou o QR code, sem login", tone="actor"),

        # web
        box("Web", 400, 260, 340, 760, "Next.js", "apps/web", [
            ("Jornada", "Cadastro, trilha, teoria, desafio, defesa, resultado"),
            ("/verify/[código]", "Página pública com status e evidências"),
            ("i18n", "PT ou EN pelo idioma do navegador"),
            ("Integridade no cliente", "Registra troca de aba, foco e tentativa de colar"),
            ("Timers", "Só exibem o tempo; quem conta é a API")], tone="default"),

        # api
        box("API", 860, 260, 560, 980, "NestJS", "apps/api, monólito modular", [
            ("Auth", "E-mail e senha (argon2id), JWT 15 min + refresh, GitHub OAuth"),
            ("Tentativas", "Máquina de estados, carência por usuário, 2 chances por etapa"),
            ("Teoria", "Sorteio de 15 questões, timer no servidor, nunca envia gabarito"),
            ("Challenge", "Octokit: cria repo do template, webhook, compare contra a lista permitida"),
            ("Correção", "Lê o run de grade.yml e o artefato do SHA; 100% para avançar"),
            ("Defesa", "Orquestra as 6 perguntas e os timers de resposta"),
            ("Certificados", "Assinatura Ed25519, PDF com QR, revogação"),
            ("Jobs", "pg-boss no Postgres: análise, avaliação, novas tentativas com backoff"),
            ("Integridade", "Guarda sinais de aba, colar e histórico de commits; só o admin vê"),
            ("Admin (P2)", "Lista tentativas, revoga certificado, zera carência")], tone="core"),

        # ai + claude + db
        box("IA", 1540, 260, 420, 420, "Serviço de IA", "services/ai, Python + FastAPI", [
            ("Context Analyzer", "Lê código, testes e enunciado; escolhe o que perguntar"),
            ("Code Review", "Rubrica de 40 pontos com justificativa por critério"),
            ("Technical Interviewer", "Perguntas adaptativas citando arquivo e linha"),
            ("Evaluation Engine", "Rubrica da defesa 25/25/20/15/15")], tone="default"),
        box("Claude", 2060, 330, 260, 130, "Claude API", "Anthropic, atrás de um adapter", tone="ext"),
        box("DB", 1540, 780, 420, 190, "PostgreSQL", "Prisma", [
            "Usuários, tentativas, etapas, pushes",
            "Notas, evidências, certificados",
            "Filas do pg-boss"], tone="ext"),

        # guarantees
        F("Garantias",
          T("O que o desenho garante", 18, SERIF, "Regular", INK),
          *[T("— " + g, 14, color=INK, lh=21, fill=True) for g in [
              "A nota do desafio nunca vem do candidato: a API lê o GitHub (AD-003).",
              "Commit que altera arquivo fora da lista da etapa é recusado.",
              "Prazos usam o horário do servidor, não a data do commit.",
              "Os testes rodam em container separado do código do candidato.",
              "O certificado é assinado; a página confere a assinatura a cada visita."]],
          x=1540, y=1040, w=780, layout="vertical", gap=8, padding=22, cornerRadius=6, fill="#FFF8EA",
          stroke=ACC, strokeWeight=1, sizingH="fixed"),

        # github band
        F("GitHub band", T("GitHub", 22, SERIF, "Regular", INK, x=24, y=18), x=400, y=1340, w=1920, h=330,
          fill="#F1F3F6", cornerRadius=8, stroke="#C9CFD9", strokeWeight=1),
        box("Repo", 440, 1410, 640, 230, "Repositório do candidato", "Público, na conta do candidato", [
            "Criado a partir do template da trilha, com a seed da variante",
            "Actions: grade.yml sobe a app num container e os testes em outro",
            "Gera o artefato com o resultado de cada teste"], tone="default"),
        box("Templates", 1140, 1410, 380, 230, "Templates", "Um repositório por trilha", [
            "AI Engineer, Full Stack, Data Engineer", "STEPS.md, testes por etapa, grade.yml"], tone="default"),

        # arrows (main flow)
        arrow([(300, 350), (400, 350)]), label(1, "HTTPS", 304, 312, 96),
        arrow([(740, 420), (860, 420)]), label(2, "REST + JWT", 742, 386, 120),
        arrow([(1330, 1240), (1330, 1410)]), label(3, "Cria repo do template e webhook (Octokit)", 1342, 1262, 190),
        arrow([(300, 380), (350, 380), (350, 1525), (440, 1525)]), label(4, "git push", 360, 1480, 90),
        arrow([(900, 1410), (900, 1240)]), label(5, "Webhook de push: SHA e horário do servidor", 660, 1262, 230),
        arrow([(1040, 1240), (1040, 1410)]), label(6, "Lê run, artefato e compare (Octokit)", 1052, 1262, 240),
        arrow([(1420, 420), (1540, 420)]), label(7, "Código do SHA + rubrica (HTTP)", 1424, 300, 120),
        arrow([(1960, 395), (2060, 395)]), label(8, "Messages API", 1962, 470, 110),
        arrow([(1420, 870), (1540, 870)]), label(9, "Prisma", 1430, 836, 110),
        arrow([(300, 885), (400, 885)]), label(10, "Abre /verify; a API confere a assinatura", 80, 956, 230),

        # state machine
        T("Ciclo de vida da tentativa", 28, SERIF, "Regular", INK, x=80, y=1736),
    ]
    states = [("THEORY", "Teoria"), ("CHALLENGE", "Code challenge"), ("ANALYZING", "Correção e review"),
              ("DEFENSE", "Defesa técnica"), ("EVALUATING", "Avaliação final"), ("APPROVED", "Certificado emitido")]
    sx, sy, sw, sh, gap = 80, 1860, 210, 72, 50
    for i, (code, pt) in enumerate(states):
        x = sx + i * (sw + gap)
        tone_fill = "#E8F4EE" if code == "APPROVED" else "#FFFFFF"
        kids.append(F(code, mono(code, 13, INK), T(pt, 13, color=MUT), x=x, y=sy, w=sw, h=sh, layout="vertical",
                      gap=4, padding=[14, 16, 14, 16], cornerRadius=6, fill=tone_fill, stroke=INK, strokeWeight=1,
                      sizingH="fixed", sizingV="fixed"))
        if i < len(states) - 1:
            kids.append(arrow([(x + sw, sy + sh / 2), (x + sw + gap, sy + sh / 2)]))
    # paused
    ax = sx + 2 * (sw + gap)  # ANALYZING x
    ex = sx + 4 * (sw + gap)  # EVALUATING x
    kids += [F("PAUSED", mono("PAUSED", 13, INK), T("Falha externa", 13, color=MUT), x=ax, y=1736 + 0, w=sw, h=sh,
               layout="vertical", gap=4, padding=[14, 16, 14, 16], cornerRadius=6, fill="#FFF8EA", stroke=ACC,
               strokeWeight=1, sizingH="fixed", sizingV="fixed")]
    kids += [arrow([(ax + sw / 2, sy), (ax + sw / 2, 1736 + sh)], dashed=True),
             arrow([(ex + sw / 2, sy), (ex + sw / 2, 1772), (ax + sw, 1772)], dashed=True),
             T("Depois de 3 tentativas com backoff; o admin retoma de onde parou.", 13, color=MUT,
               x=ax + sw + 16, y=1742, w=520, lh=18)]
    # failed rail
    rail_y, fx = 1985, sx + 5 * (sw + gap)
    for i in (0, 1, 3, 4):
        cx = sx + i * (sw + gap) + sw / 2
        kids.append(Vec([(cx, sy + sh), (cx, rail_y)], "#B4433A", 1.5, end="none"))
    kids += [Vec([(sx + sw / 2, rail_y), (fx + sw / 2, rail_y), (fx + sw / 2, 2020)], "#B4433A", 1.5),
             F("FAILED", mono("FAILED", 13, INK), T("Carência de 3 dias", 13, color=MUT), x=fx, y=2020, w=sw, h=sh,
               layout="vertical", gap=4, padding=[14, 16, 14, 16], cornerRadius=6, fill="#FBECEA", stroke="#B4433A",
               strokeWeight=1, sizingH="fixed", sizingV="fixed"),
             T("Segunda reprovação na mesma etapa, defesa não iniciada em 24h ou nota final abaixo de 70.", 13,
               color="#B4433A", x=sx, y=rail_y + 12, w=760, lh=18)]
    return F("System design / Arquitetura", *kids, x=0, y=0, w=W, h=H, fill=BG)


# =============================================================================
def build():
    out = []
    pages = []
    for title, fn in (("Design system", design_system), ("System design", system_design)):
        pref = f"page_{len(pages)}"
        out.append({"command": "page.add", "as": pref, "params": {"name": title}})
        out.append({"command": "page.select", "params": {"id": {"$ref": pref}}})
        node = fn()
        root_idx = len(out)
        node.compile(None, out)
        pages.append((title, root_idx))
    calls = [{"name": "open_file", "arguments": {"path": DESIGN}},
             {"name": "batch", "arguments": {"commands": out, "label": "Design system + System design"}},
             {"name": "save_file", "arguments": {"path": DESIGN}}]
    for i, (title, idx) in enumerate(pages):
        calls.append({"name": "run_command", "arguments": {"command": "page.select", "params": {"index": i + 1}}})
        calls.append({"name": "screenshot", "arguments": {"maxSize": 2400}, "ids_from_batch": [idx],
                      "save_image": f"shot_page{i}.png"})
    dump(calls, "calls_pages.json")


if __name__ == "__main__":
    build()
    print("ok")
