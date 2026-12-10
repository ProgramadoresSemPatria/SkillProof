"""All Skillproof screens. Run: python screens.py -> calls_all.json"""
import random
from sp import *

GAPX, GAPY = 1640, 1100
TNUM = {"features": {"tnum": True}}
CAND = "Ana Ribeiro"
REPO = "github.com/anaribeiro/skillproof-ai-engineer-7f3k"


def pos(col, row):
    return col * GAPX, row * GAPY


def timer_chip(label, value):
    return Row("Timer", El("Pulse", 8, 8, fill=C["brass"]),
               T(value, 15, style="SemiBold", color=C["paper"], **TNUM),
               T(label, 14, color=C["fog"]), gap=8, padding=[6, 12, 6, 12], cornerRadius=999,
               fill=C["slate"], stroke=C["rule"], strokeWeight=1)


def mono(text, size=13, color=None, **kw):
    kw.setdefault("features", {"liga": False, "calt": False})
    return T(text, size, MONO, "Regular", color or C["fog"], **kw)


def h1(text, size=40):
    return T(text, size, SERIF, "Regular", C["paper"], lh=round(size * 1.18), fill=True)


def body(text, color=None, size=16, **kw):
    return T(text, size, color=color or C["fog"], lh=round(size * 1.55), fill=True, **kw)


def divider(color=None):
    return Rect("Divider", 10, 1, color or C["rule"], sizingH="fill")


# =============================================================================
# 01 Landing
# =============================================================================
def landing():
    x, y = pos(0, 0)
    nav = Row("Top bar", wordmark(),
              Spacer("flex", sizingH="fill"),
              T("Como funciona", 15, color=C["fog"]),
              T("Verificar certificado", 15, color=C["fog"]),
              button("Entrar", "secondary"), button("Criar conta"),
              w=1440, padding=[0, 64, 0, 64], h=72, gap=28, sizingH="fill", sizingV="fixed")

    # the paper specimen: a verification excerpt, the product's proof
    test_rows = [("Etapa 1  Busca nos documentos", "6/6"), ("Etapa 2  Resposta com citações", "7/7"),
                 ("Etapa 3  Recusa e nova tentativa", "5/5")]
    specimen = Col("Specimen / verification excerpt",
                   Row("Status", El("Seal", 14, 14, fill=C["pas"]),
                       T("Certificado válido", 15, style="SemiBold", color=C["docInk"]),
                       Spacer("flex", sizingH="fill"), mono("SKP-7F3K-Q9DM", 12, C["docMuted"]), sizingH="fill", gap=10),
                   Col("Who", T(CAND, 30, SERIF, "Regular", C["docInk"]),
                       T("AI Engineer  |  emitido em 12 dez 2026  |  nota final 83", 14, color=C["docMuted"]), gap=4),
                   divider(C["docRule"]),
                   Col("Commit", T("Código avaliado", 13, style="SemiBold", color=C["docMuted"]),
                       mono("a3f9c21  " + REPO.split("/", 1)[1], 12, C["docInk"]), gap=6, sizingH="fill"),
                   Col("Tests", *[Row(n, T(n, 14, color=C["docInk"]), Spacer("flex", sizingH="fill"),
                                      T(v + " testes", 14, style="SemiBold", color="#2F8A5E"), sizingH="fill")
                                  for n, v in test_rows], gap=8, sizingH="fill"),
                   divider(C["docRule"]),
                   Col("Defense", T("Pergunta 3 da defesa técnica", 13, style="SemiBold", color=C["docMuted"]),
                       T("“Seu retriever usa limiar fixo de 0,72. O que acontece com perguntas curtas, "
                         "e como você calibraria esse valor?”", 16, SERIF, "Italic", C["docInk"], lh=24, fill=True),
                       gap=6, sizingH="fill"),
                   w=520, padding=32, gap=18, fill=C["docBg"], cornerRadius=4,
                   effects=[{"type": "dropShadow", "color": "#00000066", "offset": [0, 24], "radius": 48}])

    hero = Row("Hero",
               Col("Copy",
                   T("Um certificado que mostra o trabalho, não só a nota.", 60, SERIF, "Light", C["paper"],
                     lh=68, fill=True),
                   body("Teoria, um desafio de código no seu GitHub e uma defesa técnica com IA sobre o que você "
                        "escreveu. Quem confere o certificado vê o commit, os testes e as respostas.", size=19),
                   Row("CTAs", button("Começar certificação"), button("Verificar um certificado", "secondary"), gap=12),
                   T("Full Stack Engineer, AI Engineer ou Data Engineer. Você escolhe uma trilha.", 14, color=C["dim"]),
                   gap=28, sizingH="fill"),
               specimen,
               gap=96, padding=[88, 64, 96, 64], sizingH="fill", crossAlign="center")

    steps = [("Teoria", "15 questões de cenário, 3 minutos cada. Sem voltar para a anterior."),
             ("Code challenge", "Um repositório no seu GitHub, 3 etapas, 1 hora. Os testes rodam a cada push."),
             ("Defesa técnica", "A IA lê o seu código e pergunta por que você fez assim. Seis perguntas, por texto."),
             ("Certificado", "Assinado digitalmente, com QR code e página pública de evidências.")]
    how = Col("Como funciona",
              h1("Como a avaliação acontece", 32),
              Row("Sequence", *[Col(f"Step {i+1}",
                                    T(str(i + 1), 44, SERIF, "Light", C["brass"]),
                                    T(t, 18, style="SemiBold", color=C["paper"]),
                                    body(d, size=15), gap=10, sizingH="fill", padding=[24, 24, 0, 0], **side("t"))
                                for i, (t, d) in enumerate(steps)], gap=32, sizingH="fill", crossAlign="min"),
              gap=36, padding=[72, 64, 72, 64], sizingH="fill")

    tracks = [("AI Engineer", "Python",
               "RAG com citações, recusa quando não há evidência e saída validada por schema."),
              ("Full Stack Engineer", "TypeScript",
               "API de reservas com regra de conflito, paginação e a tela que consome a API."),
              ("Data Engineer", "Python e SQL",
               "Pipeline de CSVs sujos para DuckDB com deduplicação e relatório de qualidade.")]
    trk = Col("Trilhas",
              h1("Três trilhas. Uma certificação por pessoa.", 32),
              Row("Tracks", *[Col(t, T(t, 22, SERIF, "Regular", C["paper"]), chip(lang, C["fog"], C["slate"]),
                                  body(d, size=15), gap=14, sizingH="fill", padding=[0, 32, 0, 0],
                                  **(side("r") if i < 2 else {}))
                              for i, (t, lang, d) in enumerate(tracks)], gap=32, sizingH="fill", crossAlign="min"),
              gap=36, padding=[24, 64, 96, 64], sizingH="fill")

    foot = Row("Footer", wordmark(C["fog"], 16), Spacer("flex", sizingH="fill"),
               T("Projeto da equipe Megabrain para o Hackathon Borderless", 13, color=C["dim"]),
               padding=[28, 64, 28, 64], sizingH="fill", **side("t"))

    return Col("01 Landing", nav, hero, how, trk, foot, w=1440, x=x, y=y, fill=C["ink"], sizingV="hug")


# =============================================================================
# 02 Cadastro
# =============================================================================
def field(label, value, helper=None, error=None, password=False):
    return Col(f"Field/{label}",
               T(label, 14, style="SemiBold", color=C["paper"]),
               Row("Input", T(value, 16, color=C["paper"] if value else C["dim"]),
                   padding=[13, 14, 13, 14], cornerRadius=6, fill=C["slate"], sizingH="fill",
                   stroke=C["fail"] if error else C["rule"], strokeWeight=1),
               T(error or helper, 13, color=C["fail"] if error else C["dim"]) if (error or helper) else None,
               gap=8, sizingH="fill")


def signup():
    x, y = pos(1, 0)
    form = Col("Form",
               wordmark(),
               Spacer(h=24),
               h1("Crie sua conta", 36),
               body("Depois você conecta o GitHub. Ele só é necessário a partir do code challenge.", size=15),
               Spacer(h=8),
               field("Nome", CAND),
               field("E-mail", "ana.ribeiro@email.com", error="E-mail já cadastrado. Entre com a sua senha."),
               field("Senha", "•" * 10, helper="Mínimo de 8 caracteres"),
               Spacer(h=4),
               button("Criar conta", w=420),
               Row("Login", T("Já tem conta?", 14, color=C["fog"]), T("Entrar", 14, style="SemiBold", color=C["brass"]),
                   gap=6),
               w=420, gap=18, sizingH="fixed")
    aside_items = [("Seu nome vai no certificado.", "Use o nome que uma empresa vai reconhecer."),
                   ("O repositório do desafio é público.", "Ele fica na sua conta do GitHub e entra como evidência."),
                   ("Uma trilha por pessoa.", "Depois da emissão, não é possível certificar outra trilha.")]
    aside = Col("Aside",
                T("Antes de começar", 15, style="SemiBold", color=C["paper"]),
                *[Col(a, T(a, 17, SERIF, "Regular", C["paper"], fill=True), body(b, size=15), gap=6, sizingH="fill",
                      padding=[20, 0, 0, 0], **side("t")) for a, b in aside_items],
                w=380, gap=24, sizingH="fixed")
    return Row("02 Cadastro", Spacer("flex", sizingH="fill"), form, Spacer(w=120), aside, Spacer("flex", sizingH="fill"),
               w=1440, h=900, x=x, y=y, fill=C["ink"], crossAlign="center")


# =============================================================================
# 03 Escolha de role (dashboard sem tentativa)
# =============================================================================
def role_option(title, lang, what, selected=False):
    return Row(f"Role/{title}",
               El("Radio", 20, 20, fill=C["brass"] if selected else "none",
                  stroke=C["brass"] if selected else C["rule"], strokeWeight=6 if selected else 1.5),
               Col("Text", Row("Title", T(title, 20, SERIF, "Regular", C["paper"]), chip(lang), gap=12),
                   body(what, size=15), gap=6, sizingH="fill"),
               gap=18, crossAlign="min", padding=[20, 24, 20, 20], cornerRadius=8, sizingH="fill",
               fill=C["brassSoft"] if selected else C["slate"], stroke=C["brass"] if selected else C["rule"],
               strokeWeight=1)


def role_select():
    x, y = pos(2, 0)
    main = main_area(
        Col("Header", h1("Escolha a sua certificação"),
            body("Você pode trocar de trilha entre tentativas enquanto não tiver certificado. Depois da emissão, "
                 "a trilha fica definitiva."), gap=12, sizingH="fill"),
        Col("Roles",
            role_option("AI Engineer", "Python",
                        "Teoria sobre LLMs, RAG e avaliação. Desafio: assistente de suporte com citações e recusa.",
                        True),
            role_option("Full Stack Engineer", "TypeScript",
                        "Teoria sobre APIs, front-end e dados. Desafio: API de reservas com regra de conflito e tela."),
            role_option("Data Engineer", "Python e SQL",
                        "Teoria sobre modelagem e qualidade de dados. Desafio: ETL de CSVs para DuckDB."),
            gap=10, sizingH="fill"),
        Row("GitHub notice",
            Col("Text", T("GitHub não conectado", 15, style="SemiBold", color=C["paper"]),
                body("Ele só é necessário no code challenge. Você pode conectar agora ou quando chegar lá.", size=14),
                gap=4, sizingH="fill"),
            button("Conectar GitHub", "secondary"),
            gap=20, padding=[16, 20, 16, 20], cornerRadius=8, sizingH="fill", stroke=C["rule"], strokeWeight=1,
            dashes=[4, 4]),
        Row("Actions", body("Cada etapa permite uma nova tentativa. Reprovar duas vezes na mesma etapa abre uma "
                            "espera de 3 dias.", size=14), button("Começar pela teoria"), gap=32, sizingH="fill"),
        gap=28, pad=(48, 96, 48, 96))
    return app_screen("03 Escolha da trilha", x, y, -1, main, right=[avatar("AR")])


# =============================================================================
# 04 Teoria
# =============================================================================
def theory():
    x, y = pos(3, 0)

    def option(letter, text, selected=False):
        return Row(f"Option {letter}",
                   F("Key", T(letter, 14, style="SemiBold", color=C["brassInk"] if selected else C["fog"]),
                     w=32, h=32, cornerRadius=6, fill=C["brass"] if selected else C["raised"],
                     layout="horizontal", mainAlign="center", crossAlign="center"),
                   T(text, 16, color=C["paper"], lh=24, fill=True),
                   gap=16, padding=[16, 20, 16, 16], cornerRadius=8, sizingH="fill",
                   fill=C["brassSoft"] if selected else C["slate"],
                   stroke=C["brass"] if selected else C["rule"], strokeWeight=1)

    main = main_area(
        Row("Question meta", T("Questão 7 de 15", 14, style="Medium", color=C["fog"]),
            Spacer("flex", sizingH="fill"), timer_chip("nesta questão", "2:14"), sizingH="fill"),
        Row("Progress", *[Rect(f"Seg {i}", 1, 4, C["pas"] if i < 6 else (C["brass"] if i == 6 else C["rule"]),
                               sizingH="fill", cornerRadius=2) for i in range(15)], gap=4, sizingH="fill"),
        Col("Question",
            T("Seu pipeline de RAG responde bem a perguntas frequentes, mas inventa uma política de reembolso "
              "quando a pergunta não está nos documentos. Qual mudança ataca a causa do problema?",
              26, SERIF, "Regular", C["paper"], lh=36, fill=True),
            T("Escolha uma alternativa. Depois de confirmar, não é possível voltar.", 14, color=C["fog"]),
            gap=12, sizingH="fill"),
        Col("Options",
            option("A", "Aumentar a temperatura do modelo para gerar respostas mais variadas"),
            option("B", "Exigir citação de um trecho recuperado e recusar quando a similaridade ficar abaixo do limiar",
                   selected=True),
            option("C", "Trocar o modelo de embeddings por um com mais dimensões"),
            option("D", "Adicionar ao prompt a instrução “não invente respostas”"),
            gap=10, sizingH="fill"),
        Row("Actions", T("Se o tempo acabar, a questão conta como errada e a próxima aparece.", 14, color=C["dim"]),
            Spacer("flex", sizingH="fill"), button("Confirmar resposta"), sizingH="fill"),
        gap=28, pad=(48, 96, 48, 96))
    return app_screen("04 Teoria / Questão", x, y, 0, main,
                      right=[chip("AI Engineer", C["paper"], C["raised"]), avatar("AR")],
                      notes={0: "Questão 7 de 15"})


# =============================================================================
# 05 / 06 Code challenge
# =============================================================================
def test_line(name, ok):
    return Row(name, T("✓" if ok else "✗", 14, style="Bold", color=C["pas"] if ok else C["fail"]),
               mono(name, 13, C["paper"] if ok else C["fog"]), gap=10)


def challenge_header():
    return Col("Header",
               Row("Title row", h1("Code challenge", 36), timer_chip("restantes", "38:12"), sizingH="fill", gap=24),
               Row("Repo", mono(REPO, 13, C["paper"]), T("Abrir no GitHub", 14, style="SemiBold", color=C["brass"]),
                   Spacer("flex", sizingH="fill"), T("Variante 7f3k", 13, color=C["dim"]), gap=16, sizingH="fill"),
               gap=14, sizingH="fill")


def step_row(n, title, status, detail, state):
    color = {"done": C["pas"], "active": C["brass"], "locked": C["dim"], "refused": C["fail"]}[state]
    return Row(f"Etapa {n}",
               T(f"Etapa {n}", 14, style="SemiBold", color=color, w=72),
               T(title, 16, style="SemiBold", color=C["paper"] if state != "locked" else C["fog"], sizingH="fill"),
               T(status, 14, color=color), T(detail, 13, MONO, "Regular", C["dim"]) if detail else None,
               gap=20, padding=[16, 20, 16, 20], sizingH="fill", **side("b"))


def challenge(refused=False):
    x, y = pos(0, 1) if not refused else pos(1, 1)
    allowed = ["src/answer.py", "src/schema.py", "tests/test_mine_*.py"]
    if refused:
        center = card("Envio recusado",
                      Row("Head", T("✗", 18, style="Bold", color=C["fail"]),
                          T("Envio recusado: 2 arquivos fora do escopo da etapa 2", 18, style="SemiBold",
                            color=C["paper"]), gap=12),
                      body("A etapa só avança quando o commit altera apenas os arquivos permitidos. Reverta os arquivos "
                           "abaixo, faça push e envie de novo. O tempo continua correndo e este envio não gasta "
                           "tentativa."),
                      Col("Files", mono(".github/workflows/grade.yml", 14, C["fail"]),
                          mono("tests/test_step2_citations.py", 14, C["fail"]), gap=8, padding=[14, 16, 14, 16],
                          cornerRadius=6, fill=C["ink"], sizingH="fill"),
                      Row("Cmd", T("Para desfazer:", 14, color=C["fog"]),
                          mono("git checkout a3f9c21 -- .github tests/test_step2_citations.py", 13, C["paper"]), gap=10),
                      fill=C["failSoft"], stroke=C["fail"], gap=16)
    else:
        center = card("Etapa atual",
                      Row("Head", T("Etapa 2  Resposta com citações", 20, SERIF, "Regular", C["paper"]),
                          Spacer("flex", sizingH="fill"), chip("Em andamento", C["brass"], C["brassSoft"]), sizingH="fill"),
                      body("Gere a resposta a partir dos trechos recuperados. Cada afirmação precisa citar o id de um "
                           "trecho, e a saída precisa validar contra o schema da sua variante.", size=15),
                      Row("Two cols",
                          Col("Allowed", T("Arquivos que você pode alterar", 13, style="SemiBold", color=C["fog"]),
                              *[mono(a, 13, C["paper"]) for a in allowed], gap=8, sizingH="fill"),
                          Col("Pipeline", Row("Last push", T("Último push", 13, style="SemiBold", color=C["fog"]),
                                              Spacer("flex", sizingH="fill"), mono("e81b04d  14:41:07", 12, C["dim"]),
                                              sizingH="fill"),
                              T("4 de 7 testes passando", 15, style="SemiBold", color=C["brass"]),
                              test_line("test_cites_existing_chunk", True), test_line("test_schema_valid", True),
                              test_line("test_answer_language", True), test_line("test_no_uncited_claims", True),
                              test_line("test_multi_chunk_citation", False), test_line("test_seed_fields", False),
                              test_line("test_max_tokens", False), gap=8, sizingH="fill"),
                          gap=32, sizingH="fill", crossAlign="min"),
                      gap=18)
    main = main_area(
        challenge_header(),
        Col("Steps", step_row(1, "Busca nos documentos", "Concluída", "6/6  a3f9c21", "done"),
            step_row(2, "Resposta com citações", "Recusada" if refused else "Em andamento",
                     None, "refused" if refused else "active"),
            step_row(3, "Recusa e nova tentativa", "Bloqueada", None, "locked"), sizingH="fill", **side("t")),
        center,
        Row("Actions",
            body("Para avançar, todos os testes da etapa precisam passar." if not refused else
                 "Depois de reverter, o pipeline roda de novo no próximo push.", size=14),
            button("Finalizar desafio", "ghost"), button("Enviar etapa 2"), gap=16, sizingH="fill"),
        gap=24, pad=(40, 96, 40, 96))
    return app_screen("06 Code challenge / Envio recusado" if refused else "05 Code challenge / Etapa 2", x, y, 1, main,
                      right=[chip("AI Engineer", C["paper"], C["raised"]), avatar("AR")],
                      notes={0: "Concluída com 87", 1: "Etapa 2 de 3"}, h=1000)


# =============================================================================
# 07 Defesa
# =============================================================================
def defense():
    x, y = pos(2, 1)
    code = ["40  def retrieve(query: str, k: int = 4) -> list[Chunk]:",
            "41      vec = embed(query)",
            "42      hits = index.search(vec, k=k)",
            "43      return [h for h in hits if h.score >= 0.72]"]
    past = Col("Past",
               Col("Q2", T("Pergunta 2", 13, style="SemiBold", color=C["dim"]),
                   body("Por que você separou a validação do schema da geração da resposta?", C["fog"], 15), gap=4,
                   sizingH="fill"),
               Col("A2", T("Sua resposta", 13, style="SemiBold", color=C["dim"]),
                   body("Para poder tentar de novo só a geração quando o JSON vem inválido, sem refazer a busca.",
                        C["dim"], 15), gap=4, sizingH="fill", padding=[0, 0, 0, 16], **side("l")),
               gap=14, sizingH="fill")
    current = card("Pergunta atual",
                   Row("Head", T("Pergunta 3 de 6", 14, style="SemiBold", color=C["brass"]), Spacer("flex", sizingH="fill"),
                       timer_chip("para responder", "3:12"), sizingH="fill"),
                   T("Seu retriever descarta trechos com score abaixo de 0,72. O que acontece com perguntas muito "
                     "curtas, como “reembolso?”, e como você calibraria esse valor?",
                     22, SERIF, "Regular", C["paper"], lh=31, fill=True),
                   Col("Code", Row("File", mono("src/retriever.py", 12, C["fog"]), Spacer("flex", sizingH="fill"),
                                   mono("linhas 40-43", 12, C["dim"]), sizingH="fill"),
                       *[mono(l, 13, C["paper"] if "0.72" in l else C["fog"]) for l in code],
                       gap=6, padding=[14, 16, 14, 16], cornerRadius=6, fill=C["ink"], sizingH="fill"),
                   Col("Answer", F("Textarea",
                                   T("Com pergunta curta o embedding carrega pouco sinal, então os scores caem e o "
                                     "limiar fixo pode descartar tudo", 15, color=C["paper"], lh=23, fill=True),
                                   padding=[14, 16, 14, 16], cornerRadius=6, fill=C["slate"], stroke=C["brass"],
                                   strokeWeight=1, layout="vertical", sizingH="fill", h=128, sizingV="fixed"),
                       Row("Hint", T("Colar está desativado nesta etapa.", 13, color=C["dim"]),
                           Spacer("flex", sizingH="fill"), button("Enviar resposta"), sizingH="fill"),
                       gap=12, sizingH="fill"),
                   gap=18)
    rubric = Col("Rubric",
                 T("Como a defesa é avaliada", 15, style="SemiBold", color=C["paper"]),
                 *[Row(c, T(c, 14, color=C["fog"], sizingH="fill"), T(w, 14, style="SemiBold", color=C["paper"], **TNUM),
                       sizingH="fill", padding=[0, 0, 10, 0], **side("b"))
                   for c, w in [("Compreensão do próprio código", "25%"), ("Justificativa das decisões", "25%"),
                                ("Domínio dos conceitos", "20%"), ("Identificar problemas", "15%"),
                                ("Propor melhorias", "15%")]],
                 body("O conteúdo técnico conta. Tamanho da resposta, fluência e erros de digitação não.", size=13),
                 w=280, gap=12, sizingH="fixed")
    main = Row("Main", Col("Conversation", past, current, gap=28, sizingH="fill"), rubric,
               gap=48, padding=[44, 64, 44, 64], sizingH="fill", sizingV="fill", crossAlign="min")
    return app_screen("07 Defesa técnica", x, y, 2, main,
                      right=[chip("AI Engineer", C["paper"], C["raised"]), avatar("AR")],
                      notes={0: "Concluída com 87", 1: "Concluído com 78", 2: "Pergunta 3 de 6"}, h=1000)


# =============================================================================
# 08 Resultado
# =============================================================================
def result():
    x, y = pos(3, 1)
    rows = [("Teoria", "87", "20%", "17,4"), ("Code challenge", "78", "40%", "31,2"), ("Defesa técnica", "86", "40%", "34,4")]
    table = Col("Breakdown",
                Row("Head", *[T(h, 13, style="SemiBold", color=C["dim"], **({"sizingH": "fill"} if i == 0 else {"w": 110}))
                              for i, h in enumerate(["Etapa", "Nota", "Peso", "Pontos"])], sizingH="fill",
                    padding=[0, 0, 10, 0], **side("b")),
                *[Row(r[0], T(r[0], 16, color=C["paper"], sizingH="fill"),
                      *[T(v, 16, style="SemiBold" if j == 2 else "Regular", color=C["paper"], w=110, **TNUM)
                        for j, v in enumerate(r[1:])], sizingH="fill", padding=[0, 0, 12, 0], **side("b"))
                  for r in rows],
                Row("Total", T("Nota final", 16, style="SemiBold", color=C["paper"], sizingH="fill"),
                    T("83", 16, style="SemiBold", color=C["brass"], w=110, **TNUM), Spacer(w=110), Spacer(w=110),
                    sizingH="fill"),
                gap=12, sizingH="fill")
    main = main_area(
        Row("Verdict",
            Col("Left", T("Aprovada", 15, style="SemiBold", color=C["pas"]),
                h1("Você é AI Engineer certificada pelo Skillproof.", 40),
                body("Nota final 83. O mínimo é 70, com todas as etapas a partir de 60. Seu certificado foi emitido "
                     "e vale até 12 dez 2028."), gap=12, sizingH="fill"),
            Col("Score", T("83", 112, SERIF, "Light", C["brass"], lh=112), T("de 100", 15, color=C["fog"]),
                crossAlign="max", gap=0),
            gap=48, sizingH="fill", crossAlign="max"),
        table,
        Row("Public notice",
            body("A partir de agora, o repositório e as evidências da avaliação ficam visíveis na página de "
                 "verificação: SHA avaliado, testes, perguntas e respostas da defesa.", size=14),
            gap=12, padding=[14, 18, 14, 18], cornerRadius=8, sizingH="fill", stroke=C["rule"], strokeWeight=1),
        Row("Actions", button("Ver certificado"), button("Baixar PDF", "secondary"),
            button("Copiar link de verificação", "ghost"), gap=12),
        gap=32, pad=(56, 96, 48, 96))
    return app_screen("08 Resultado / Aprovado", x, y, 4, main, right=[avatar("AR")],
                      notes={0: "Concluída com 87", 1: "Concluído com 78", 2: "Concluída com 86", 3: "Emitido"})


# =============================================================================
# 09 Certificado (PDF, A4 landscape)
# =============================================================================
def qr(size=112, cells=21, seed=7):
    rnd = random.Random(seed)
    c = size / cells
    rects = []
    def finder(ox, oy):
        out = []
        for i in range(7):
            for j in range(7):
                ring = i in (0, 6) or j in (0, 6) or (2 <= i <= 4 and 2 <= j <= 4)
                if ring:
                    out.append((ox + i, oy + j))
        return out
    on = set(finder(0, 0) + finder(cells - 7, 0) + finder(0, cells - 7))
    for i in range(cells):
        for j in range(cells):
            inside_finder = (i < 8 and j < 8) or (i >= cells - 8 and j < 8) or (i < 8 and j >= cells - 8)
            if not inside_finder and rnd.random() < 0.5:
                on.add((i, j))
    for (i, j) in on:
        rects.append(Rect("m", round(c, 2), round(c, 2), C["docInk"], x=round(i * c, 2), y=round(j * c, 2)))
    return F("QR code", *rects, w=size, h=size, fill=C["docBg"])


def certificate():
    x, y = 0, 2 * GAPY
    seal = F("Seal",
             El("Outer", 132, 132, stroke=C["brass"], strokeWeight=2, x=0, y=0, absolute=True),
             El("Inner", 112, 112, stroke=C["brass"], strokeWeight=1, x=10, y=10, absolute=True),
             T("83", 40, SERIF, "Regular", C["docInk"], lh=44),
             T("de 100", 12, color=C["docMuted"]),
             w=132, h=132, layout="vertical", mainAlign="center", crossAlign="center", gap=0)
    doc = Col("Certificate",
              Row("Top", wordmark(C["docInk"], 22), Spacer("flex", sizingH="fill"),
                  mono("SKP-7F3K-Q9DM", 13, C["docMuted"]), sizingH="fill"),
              Spacer(h=40),
              T("Certificado de competência técnica", 16, style="SemiBold", color=C["docMuted"]),
              T(CAND, 64, SERIF, "Light", C["docInk"], lh=72),
              T("concluiu a certificação AI Engineer do Skillproof: avaliação teórica, code challenge em "
                "repositório público e defesa técnica conduzida por IA sobre o próprio código.", 18,
                color=C["docMuted"], lh=28, w=640),
              Spacer("flex", sizingV="fill"),
              Row("Bottom",
                  Row("Meta", *[Col(k, T(k, 12, style="SemiBold", color=C["docMuted"]), T(v, 15, color=C["docInk"]), gap=4)
                                for k, v in [("Emitido em", "12 dez 2026"), ("Válido até", "12 dez 2028"),
                                             ("Commit avaliado", "a3f9c21")]], gap=40),
                  Spacer("flex", sizingH="fill"),
                  seal,
                  Col("Verify", qr(), T("Confira em skillproof.dev/verify", 11, color=C["docMuted"]),
                      mono("SKP-7F3K-Q9DM", 11, C["docInk"]), gap=6, crossAlign="center"),
                  gap=40, sizingH="fill", crossAlign="max"),
              divider(C["docRule"]),
              Row("Sig", T("Assinatura digital Ed25519", 11, style="SemiBold", color=C["docMuted"]),
                  mono("sha256 9c4e 1a7b 22f0 b81d 5e33 07ac 4f19 d2e6", 11, C["docMuted"]), gap=16),
              w=1123, h=794, padding=[56, 64, 40, 64], gap=12, fill=C["docBg"], sizingV="fixed")
    return Col("09 Certificado PDF", doc, w=1123, x=x, y=y, fill="none")


# =============================================================================
# 10 Verificação pública (light, documental)
# =============================================================================
def verification():
    x, y = 1300, 2 * GAPY
    ink, mut, rule = C["docInk"], C["docMuted"], C["docRule"]

    def dh(text, size=26):
        return T(text, size, SERIF, "Regular", ink, fill=True)

    def db(text, size=15, color=None):
        return T(text, size, color=color or mut, lh=round(size * 1.55), fill=True)

    def section(title, *children):
        return Col(title, dh(title), *children, gap=20, sizingH="fill", padding=[40, 0, 0, 0], **side("t", rule))

    top = Row("Top bar", wordmark(ink), Spacer("flex", sizingH="fill"),
              Row("Search", T("Conferir outro código", 14, color=mut), padding=[9, 14, 9, 14], cornerRadius=6,
                  stroke=rule, strokeWeight=1, w=260, sizingH="fixed"),
              w=1440, h=72, padding=[0, 64, 0, 64], sizingH="fill", sizingV="fixed", **side("b", rule))

    status = Row("Status",
                 Col("Left",
                     Row("Badge", El("Dot", 12, 12, fill="#2F8A5E"),
                         T("Certificado válido", 16, style="SemiBold", color="#2F8A5E"), gap=10),
                     T(CAND, 56, SERIF, "Light", ink, lh=62),
                     T("AI Engineer", 22, SERIF, "Regular", ink),
                     Row("Meta", *[Col(k, T(k, 12, style="SemiBold", color=mut), T(v, 16, color=ink, **TNUM), gap=4)
                                   for k, v in [("Nota final", "83 de 100"), ("Emitido em", "12 dez 2026"),
                                                ("Válido até", "12 dez 2028"), ("Código", "SKP-7F3K-Q9DM")]], gap=40),
                     gap=14, sizingH="fill"),
                 Col("Signature",
                     T("Assinatura conferida", 14, style="SemiBold", color=ink),
                     db("O conteúdo desta página foi assinado pelo Skillproof com Ed25519 e confere com a chave "
                        "pública publicada.", 14),
                     Col("Hash", T("Hash do conteúdo", 12, style="SemiBold", color=mut),
                         mono("9c4e1a7b22f0b81d5e3307ac4f19d2e6", 12, ink),
                         mono("b0a1e47c93f25d18e6a7c0b4f2d91e85", 12, ink), gap=4),
                     T("Ver chave pública", 14, style="SemiBold", color=ink, textDecoration="underline"),
                     w=380, gap=12, padding=24, cornerRadius=4, fill="#F0F2F0", sizingH="fixed"),
                 gap=64, sizingH="fill", crossAlign="min")

    def score_col(name, score, weight, crit):
        return Col(name, Row("H", T(name, 16, style="SemiBold", color=ink, sizingH="fill"),
                             T(score, 28, SERIF, "Regular", ink, **TNUM), sizingH="fill"),
                   T(f"peso {weight}", 13, color=mut),
                   *[Row(c, T(c, 13, color=mut, sizingH="fill"), T(v, 13, style="SemiBold", color=ink, **TNUM), sizingH="fill")
                     for c, v in crit], gap=8, sizingH="fill")

    scores = section("Notas",
                     Row("Cols",
                         score_col("Teoria", "87", "20%", [("Questões corretas", "13 de 15")]),
                         score_col("Code challenge", "78", "40%", [("Testes (3 de 3 etapas)", "60 de 60"),
                                                                   ("Revisão de código pela IA", "18 de 40")]),
                         score_col("Defesa técnica", "86", "40%", [("Compreensão do código", "23 de 25"),
                                                                   ("Justificativa das decisões", "21 de 25"),
                                                                   ("Domínio dos conceitos", "17 de 20"),
                                                                   ("Identificar problemas", "13 de 15"),
                                                                   ("Propor melhorias", "12 de 15")]),
                         gap=48, sizingH="fill", crossAlign="min"),
                     db("As questões da teoria não são publicadas, para não expor o banco de questões.", 13))

    def tests_block(step, title, n):
        return Col(step, Row("H", T(f"{step}  {title}", 15, style="SemiBold", color=ink, sizingH="fill"),
                             T(f"{n}/{n} testes", 14, style="SemiBold", color="#2F8A5E"), sizingH="fill"),
                   gap=6, sizingH="fill", padding=[0, 0, 12, 0], **side("b", rule))

    code = section("Code challenge",
                   Row("Repo", Col("L", T("Repositório", 12, style="SemiBold", color=mut), mono(REPO, 13, ink), gap=4),
                       Col("R", T("Commit avaliado", 12, style="SemiBold", color=mut),
                           mono("a3f9c21e0b7d4c1f9a2e5b8c3d6f0a1b2c3d4e5f", 13, ink), gap=4), gap=48),
                   db("O repositório pode mudar depois da avaliação. A nota vale para o commit acima.", 13),
                   tests_block("Etapa 1", "Busca nos documentos", 6),
                   tests_block("Etapa 2", "Resposta com citações", 7),
                   tests_block("Etapa 3", "Recusa e nova tentativa", 5),
                   Col("Review", T("Revisão de código pela IA", 15, style="SemiBold", color=ink),
                       db("Separação clara entre busca, geração e validação. O limiar de similaridade está fixo em "
                          "src/retriever.py:43 e não é configurável; o tratamento de erro da chamada ao LLM repete "
                          "sem limite de tentativas.", 14), gap=6, sizingH="fill"))

    qa = [("1", "Por que você escolheu chunks de 400 tokens com sobreposição de 50?",
           "Testei 200 e 800 com as perguntas do eval. Com 200 a resposta perdia contexto de tabela; com 800 a citação "
           "ficava vaga. A sobreposição evita cortar uma regra no meio.",
           "Justificou com experimento próprio e relacionou o tamanho do chunk à qualidade da citação."),
          ("3", "Seu retriever descarta trechos com score abaixo de 0,72. O que acontece com perguntas muito curtas?",
           "O embedding de pergunta curta carrega pouco sinal e os scores caem, então o limiar fixo pode descartar "
           "tudo. Eu calibraria com o set de eval por faixa de tamanho da pergunta.",
           "Identificou o problema no próprio código e propôs calibração com dados.")]
    defense = section("Defesa técnica",
                      db("Perguntas geradas pela IA a partir do código, respostas da candidata e a justificativa da "
                         "avaliação. Mostrando 2 de 6.", 14),
                      *[Col(f"QA {n}",
                            T(f"Pergunta {n}", 12, style="SemiBold", color=mut),
                            T(q, 18, SERIF, "Regular", ink, lh=26, fill=True),
                            db(a, 15, ink),
                            Row("Why", T("Avaliação", 12, style="SemiBold", color=mut, w=80), db(j, 14), gap=12,
                                sizingH="fill", crossAlign="min"),
                            gap=10, sizingH="fill", padding=[0, 0, 0, 20], **side("l", rule)) for n, q, a, j in qa],
                      T("Ver as 6 perguntas", 14, style="SemiBold", color=ink, textDecoration="underline"))

    events = [("12 dez 2026, 13:58", "Tentativa iniciada na trilha AI Engineer"),
              ("12 dez 2026, 14:31", "Teoria concluída com 87"),
              ("12 dez 2026, 14:36", "Repositório criado a partir do template"),
              ("12 dez 2026, 14:52", "Etapa 1 aceita no commit 51c0e9a"),
              ("12 dez 2026, 15:19", "Etapa 2 aceita no commit 8d24f31"),
              ("12 dez 2026, 15:33", "Etapa 3 aceita no commit a3f9c21"),
              ("12 dez 2026, 15:41", "Defesa técnica concluída com 86"),
              ("12 dez 2026, 15:44", "Certificado emitido")]
    timeline = section("Linha do tempo",
                       db("Horários registrados pelo servidor do Skillproof, não pelo commit.", 13),
                       *[Row(f"Event {i}", T(t, 14, color=mut, w=180, **TNUM),
                             El("Node", 9, 9, fill=ink if i == len(events) - 1 else "none", stroke=ink, strokeWeight=1.5),
                             T(e, 15, color=ink, sizingH="fill"), gap=16, sizingH="fill")
                         for i, (t, e) in enumerate(events)])

    page = Col("Content", status, scores, code, defense, timeline,
               gap=48, padding=[56, 160, 96, 160], sizingH="fill")
    return Col("10 Verificação pública", top, page, w=1440, x=x, y=y, fill=C["docBg"], sizingV="hug")


SCREENS = [landing, signup, role_select, theory, lambda: challenge(False), lambda: challenge(True), defense, result,
           certificate, verification]

if __name__ == "__main__":
    import sys
    which = [int(a) for a in sys.argv[1:]] or list(range(len(SCREENS)))
    nodes = [SCREENS[i]() for i in which]
    shots = [f"shot_{i:02d}.png" for i in which]
    first = 0 in which and len(which) == len(SCREENS)
    extra = [{"name": "run_command", "arguments": {"command": "page.rename", "params": {"name": "Telas"}}},
             {"name": "run_command", "arguments": {"command": "page.setBackground", "params": {"color": "#080C15"}}}]
    calls = calls_for(nodes, "Skillproof screens", open_existing=not first, extra_before=extra if first else [],
                      shots=shots)
    dump(calls, "calls_all.json")
    print("screens:", which)
