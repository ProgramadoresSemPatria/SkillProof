"""Missing states -> new page 'Estados'. Run: python states.py -> calls_states.json"""
from sp import *
import screens as S
from screens import timer_chip, mono, h1, body, divider, field, TNUM, CAND, REPO, test_line, step_row, qr

COLW, ROWH, TOP = 1640, 1240, 140
RIGHT = [chip("AI Engineer", C["paper"], C["raised"]), avatar("AR")]
DONE3 = {0: "Concluída com 87", 1: "Concluído com 78", 2: "Concluída com 86", 3: "Emitido"}


def at(col, row):
    return col * COLW, TOP + row * ROWH


def check_item(text, state):
    mark, color = {"done": ("✓", C["pas"]), "doing": ("", C["brass"]), "todo": ("○", C["dim"]),
                   "fail": ("✗", C["fail"])}[state]
    icon = (Row("Mark", El("Ring", 12, 12, stroke=C["brass"], strokeWeight=2, dashes=[4, 3]), w=20, sizingH="fixed")
            if state == "doing" else T(mark, 16, style="Bold", color=color, w=20))
    return Row(text, icon,
               T(text, 16, color=C["paper"] if state != "todo" else C["fog"]), gap=12)


def note_box(title, text, tone="info"):
    stroke, fill, mark, mcol = {"info": (C["brass"], C["brassSoft"], "i", C["brass"]),
                                "error": (C["fail"], C["failSoft"], "✗", C["fail"]),
                                "ok": (C["pas"], C["pasSoft"], "✓", C["pas"]),
                                "neutral": (C["rule"], C["slate"], "i", C["fog"])}[tone]
    return Col(f"Aviso/{title}",
               Row("Head", T(mark, 16, style="Bold", color=mcol), T(title, 16, style="SemiBold", color=C["paper"]), gap=10),
               body(text, size=14) if text else None, gap=8, padding=20, cornerRadius=10, sizingH="fill",
               fill=fill, stroke=stroke, strokeWeight=1)


def btn_disabled(label):
    b = button(label)
    b.props["opacity"] = 0.4
    return b


def kv(k, v, mono_v=False):
    return Col(k, T(k, 12, style="SemiBold", color=C["dim"]),
               mono(v, 14, C["paper"]) if mono_v else T(v, 16, color=C["paper"], **TNUM), gap=4)


def scores_table(rows, final, final_color):
    return Col("Breakdown",
               Row("Head", *[T(h, 13, style="SemiBold", color=C["dim"], **({"sizingH": "fill"} if i == 0 else {"w": 110}))
                             for i, h in enumerate(["Etapa", "Nota", "Peso", "Pontos"])], sizingH="fill",
                   padding=[0, 0, 10, 0], **side("b")),
               *[Row(r[0], T(r[0], 16, color=C["paper"], sizingH="fill"),
                     *[T(v, 16, color=C["fail"] if (j == 0 and v.isdigit() and int(v) < 60) else C["paper"], w=110, **TNUM)
                       for j, v in enumerate(r[1:])], sizingH="fill", padding=[0, 0, 12, 0], **side("b")) for r in rows],
               Row("Total", T("Nota final", 16, style="SemiBold", color=C["paper"], sizingH="fill"),
                   T(final, 16, style="SemiBold", color=final_color, w=110, **TNUM), Spacer(w=110), Spacer(w=110),
                   sizingH="fill"),
               gap=12, sizingH="fill")


# ============================================================================= conta e dashboard
def login_locked():
    x, y = at(0, 0)
    form = Col("Form", wordmark(), Spacer(h=24), h1("Entrar", 36),
               note_box("Login bloqueado por 15 minutos", "Foram 5 senhas erradas seguidas neste e-mail. Tente de novo "
                        "às 15:12 ou aguarde a recuperação de senha, que chega numa próxima versão.", "error"),
               field("E-mail", "ana.ribeiro@email.com"), field("Senha", ""),
               btn_disabled("Entrar"),
               Row("Signup", T("Ainda não tem conta?", 14, color=C["fog"]),
                   T("Criar conta", 14, style="SemiBold", color=C["brass"]), gap=6),
               w=420, gap=18, sizingH="fixed")
    return Row("Estados / Login bloqueado", Spacer("flex", sizingH="fill"), form, Spacer("flex", sizingH="fill"),
               w=1440, h=900, x=x, y=y, fill=C["ink"], crossAlign="center")


def dash_in_progress():
    x, y = at(1, 0)
    main = S.main_area(
        Col("Header", T("Tentativa em andamento", 15, style="SemiBold", color=C["brass"]),
            h1("AI Engineer"), body("Iniciada em 12 dez 2026, às 13:58. Você está na etapa 2 de 3 do code challenge."),
            gap=10, sizingH="fill"),
        Row("Now", Col("Left", T("Code challenge", 20, SERIF, "Regular", C["paper"]),
                       body("Etapa 2: resposta com citações. 4 de 7 testes passando no último push.", size=15), gap=6,
                       sizingH="fill"),
            timer_chip("restantes", "38:12"), button("Continuar code challenge"), gap=24, padding=24, cornerRadius=10,
            fill=C["slate"], stroke=C["brass"], strokeWeight=1, sizingH="fill"),
        Row("Facts", kv("Teoria", "87"), kv("Tentativas nesta etapa", "1 de 2"), kv("Repositório", REPO.split("/", 1)[1], True),
            gap=48, sizingH="fill"),
        gap=32, pad=(56, 96, 48, 96))
    return S.app_screen("Estados / Dashboard em andamento", x, y, 1, main, right=RIGHT,
                        notes={0: "Concluída com 87", 1: "Etapa 2 de 3"})


def dash_cooldown():
    x, y = at(2, 0)
    main = S.main_area(
        Col("Header", T("Em espera", 15, style="SemiBold", color=C["fog"]),
            h1("Você pode começar uma nova tentativa em 15 dez 2026, às 15:44."),
            body("A defesa técnica ficou abaixo de 60 nas duas tentativas da etapa. Durante a espera, nenhuma trilha "
                 "pode ser iniciada. Depois dela, você pode escolher qualquer uma das três."), gap=10, sizingH="fill"),
        Col("Last", T("Última tentativa, AI Engineer", 15, style="SemiBold", color=C["paper"]),
            Row("Scores", kv("Teoria", "87"), kv("Code challenge", "72"), kv("Defesa, 1ª tentativa", "48"),
                kv("Defesa, 2ª tentativa", "55"), gap=48), gap=16, padding=24, cornerRadius=10, fill=C["slate"],
            stroke=C["rule"], strokeWeight=1, sizingH="fill"),
        Row("Actions", btn_disabled("Começar nova tentativa"), button("Ver detalhes da tentativa", "secondary"), gap=12),
        gap=32, pad=(56, 96, 48, 96))
    return S.app_screen("Estados / Dashboard em carência", x, y, -1, main, right=[avatar("AR")])


def dash_certified():
    x, y = at(3, 0)
    main = S.main_area(
        Col("Header", T("Certificada", 15, style="SemiBold", color=C["pas"]), h1("AI Engineer"),
            body("Certificado emitido em 12 dez 2026, válido até 12 dez 2028. A trilha está definitiva: não é possível "
                 "certificar outra trilha nesta conta."), gap=10, sizingH="fill"),
        Row("Cert", Col("L", kv("Código", "SKP-7F3K-Q9DM", True), kv("Nota final", "83"), gap=16),
            Col("R", T("Link de verificação", 12, style="SemiBold", color=C["dim"]),
                mono("skillproof.dev/verify/SKP-7F3K-Q9DM", 14, C["paper"]), gap=4, sizingH="fill"),
            gap=48, padding=24, cornerRadius=10, fill=C["slate"], stroke=C["rule"], strokeWeight=1, sizingH="fill",
            crossAlign="min"),
        Row("Actions", button("Ver certificado"), button("Copiar link de verificação", "secondary"), gap=12),
        gap=32, pad=(56, 96, 48, 96))
    return S.app_screen("Estados / Dashboard com certificado", x, y, 4, main, right=[avatar("AR")], notes=DONE3)


# ============================================================================= pausa e teoria
def paused():
    x, y = at(0, 1)
    main = S.main_area(
        h1("Análise do código"),
        note_box("Sua avaliação está pausada por um problema técnico; nenhuma nota foi perdida",
                 "A revisão de código pela IA não respondeu depois de 3 tentativas. A equipe do Skillproof foi avisada e "
                 "retoma a avaliação de onde parou. Os prazos não correm enquanto a tentativa está pausada."),
        Col("Progress", check_item("Arquivos do commit 8d24f31 coletados", "done"),
            check_item("Resultado dos testes registrado: 2 de 3 etapas", "done"),
            check_item("Revisão de código pela IA", "fail"), check_item("Preparando as perguntas da defesa", "todo"),
            gap=14),
        gap=32, pad=(56, 96, 48, 96))
    return S.app_screen("Estados / Tentativa pausada", x, y, 2, main, right=RIGHT,
                        notes={0: "Concluída com 87", 1: "Concluído, em análise", 2: "Pausada"})


def theory_expired():
    x, y = at(1, 1)

    def option(letter, text):
        return Row(f"Option {letter}", F("Key", T(letter, 14, style="SemiBold", color=C["fog"]), w=32, h=32,
                                         cornerRadius=6, fill=C["raised"], layout="horizontal", mainAlign="center",
                                         crossAlign="center"),
                   T(text, 16, color=C["paper"], lh=24, fill=True), gap=16, padding=[16, 20, 16, 16], cornerRadius=8,
                   sizingH="fill", fill=C["slate"], stroke=C["rule"], strokeWeight=1)
    main = S.main_area(
        Row("Toast", T("⏱", 15, color=C["fail"]),
            T("O tempo da questão 7 acabou. Ela foi registrada como errada.", 15, style="SemiBold", color=C["paper"]),
            gap=10, padding=[12, 16, 12, 16], cornerRadius=8, fill=C["failSoft"], stroke=C["fail"], strokeWeight=1),
        Row("Question meta", T("Questão 8 de 15", 14, style="Medium", color=C["fog"]), Spacer("flex", sizingH="fill"),
            timer_chip("nesta questão", "3:00"), sizingH="fill"),
        Row("Progress", *[Rect(f"Seg {i}", 1, 4, C["fail"] if i == 6 else (C["pas"] if i < 7 else
                               (C["brass"] if i == 7 else C["rule"])), sizingH="fill", cornerRadius=2)
                          for i in range(15)], gap=4, sizingH="fill"),
        T("Seu eval de RAG mede só a taxa de respostas. Que métrica você adicionaria para detectar respostas "
          "sem base nos documentos?", 26, SERIF, "Regular", C["paper"], lh=36, fill=True),
        Col("Options", option("A", "Latência média por pergunta"),
            option("B", "Fidelidade: fração de afirmações sustentadas pelos trechos citados"),
            option("C", "Número de tokens da resposta"), option("D", "Taxa de cache hit do índice vetorial"),
            gap=10, sizingH="fill"),
        gap=24, pad=(40, 96, 40, 96))
    return S.app_screen("Estados / Teoria, questão expirada", x, y, 0, main, right=RIGHT, notes={0: "Questão 8 de 15"})


def theory_retry():
    x, y = at(2, 1)
    main = S.main_area(
        T("Abaixo do mínimo", 15, style="SemiBold", color=C["fail"]),
        Row("Verdict", Col("L", h1("Você fez 53 na teoria. O mínimo é 60."),
                           body("Foram 8 de 15 questões corretas. Você tem mais uma tentativa nesta etapa, com um novo "
                                "sorteio de 15 questões. Se a nota ficar abaixo de 60 de novo, a tentativa termina e "
                                "começa uma espera de 3 dias."), gap=12, sizingH="fill"),
            Col("Score", T("53", 96, SERIF, "Light", C["fail"], lh=96), T("de 100", 15, color=C["fog"]),
                crossAlign="max"), gap=48, sizingH="fill", crossAlign="max"),
        Row("Actions", button("Refazer a teoria"), button("Voltar ao painel", "ghost"), gap=12),
        gap=24, pad=(72, 96, 48, 96))
    return S.app_screen("Estados / Teoria, refazer", x, y, 0, main, right=RIGHT,
                        notes={0: "1ª tentativa: 53"})


def theory_passed():
    x, y = at(3, 1)
    main = S.main_area(
        T("Teoria concluída", 15, style="SemiBold", color=C["pas"]),
        Row("Verdict", Col("L", h1("13 de 15 questões corretas."),
                           body("Próxima etapa: o code challenge. Ele acontece num repositório público na sua conta do "
                                "GitHub, em 3 etapas e com 1 hora no total."), gap=12, sizingH="fill"),
            Col("Score", T("87", 96, SERIF, "Light", C["brass"], lh=96), T("de 100", 15, color=C["fog"]),
                crossAlign="max"), gap=48, sizingH="fill", crossAlign="max"),
        Row("GitHub", T("✓", 16, style="Bold", color=C["pas"]),
            T("GitHub conectado como", 15, color=C["fog"]), mono("anaribeiro", 14, C["paper"]), gap=10),
        Row("Actions", button("Ir para o code challenge"), gap=12),
        gap=24, pad=(72, 96, 48, 96))
    return S.app_screen("Estados / Teoria, aprovada", x, y, 1, main, right=RIGHT,
                        notes={0: "Concluída com 87", 1: "Não iniciado"})


# ============================================================================= code challenge
def chal_terms():
    x, y = at(0, 2)
    facts = [("O prazo de 1 hora começa quando o repositório fica pronto.", "Não dá para pausar."),
             ("O repositório é público, na sua conta.", "anaribeiro/skillproof-ai-engineer-7f3k, criado a partir do template."),
             ("São 3 etapas. Para avançar, 100% dos testes da etapa precisam passar.", "Os testes rodam no GitHub Actions a cada push."),
             ("Altere só os arquivos permitidos de cada etapa.", "Um envio com outro arquivo alterado é recusado."),
             ("Você pode usar IA para programar.", "Na defesa técnica, a IA pergunta por que o código é assim.")]
    main = S.main_area(
        Col("Header", h1("Antes de começar o code challenge"),
            body("Leia com atenção. Estas regras valem para a nota e para o que aparece no certificado."), gap=10,
            sizingH="fill"),
        Col("Facts", *[Row(a, T(str(i + 1), 18, SERIF, "Regular", C["brass"], w=28),
                           Col("T", T(a, 16, style="SemiBold", color=C["paper"], fill=True), body(b, size=14), gap=2,
                               sizingH="fill"), gap=12, crossAlign="min", sizingH="fill")
                       for i, (a, b) in enumerate(facts)], gap=18, sizingH="fill"),
        Row("Consent", F("Checkbox", T("✓", 13, style="Bold", color=C["brassInk"]), w=20, h=20, cornerRadius=4,
                         fill=C["brass"], layout="horizontal", mainAlign="center", crossAlign="center"),
            T("Entendo que o repositório e as evidências da avaliação serão públicos.", 15, color=C["paper"]),
            gap=12, padding=[14, 16, 14, 16], cornerRadius=8, stroke=C["rule"], strokeWeight=1, sizingH="fill"),
        Row("Actions", button("Iniciar desafio"), T("O cronômetro começa depois deste clique.", 14, color=C["dim"]),
            gap=16),
        gap=28, pad=(48, 96, 40, 96))
    return S.app_screen("Estados / Desafio, termo e início", x, y, 1, main, right=RIGHT,
                        notes={0: "Concluída com 87", 1: "Não iniciado"})


def chal_creating():
    x, y = at(1, 2)
    main = S.main_area(
        h1("Preparando seu repositório"),
        body("O prazo de 1 hora começa quando os três passos terminarem."),
        Col("Progress", check_item("Repositório criado a partir do template", "done"),
            check_item("Configuração da sua variante gravada", "done"),
            check_item("Criando o webhook de push", "doing"), gap=14),
        Row("Repo", mono(REPO, 13, C["fog"]), gap=10),
        gap=24, pad=(72, 96, 48, 96))
    return S.app_screen("Estados / Desafio, criando repositório", x, y, 1, main, right=RIGHT,
                        notes={0: "Concluída com 87", 1: "Preparando"})


def chal_error():
    x, y = at(2, 2)
    main = S.main_area(
        h1("Preparando seu repositório"),
        note_box("Não foi possível criar o repositório",
                 "O GitHub respondeu que já existe um repositório chamado skillproof-ai-engineer-7f3k na sua conta. "
                 "Renomeie ou apague esse repositório e tente de novo. O prazo de 1 hora não começou.", "error"),
        Col("Progress", check_item("Repositório criado a partir do template", "fail"),
            check_item("Configuração da sua variante gravada", "todo"),
            check_item("Criando o webhook de push", "todo"), gap=14),
        Row("Actions", button("Tentar de novo"), button("Reconectar GitHub", "secondary"), gap=12),
        gap=24, pad=(72, 96, 48, 96))
    return S.app_screen("Estados / Desafio, erro ao criar repositório", x, y, 1, main, right=RIGHT,
                        notes={0: "Concluída com 87", 1: "Não iniciado"})


def chal_waiting():
    x, y = at(3, 2)
    center = card("Etapa atual",
                  Row("Head", T("Etapa 2  Resposta com citações", 20, SERIF, "Regular", C["paper"]),
                      Spacer("flex", sizingH="fill"), chip("Aguardando pipeline", C["brass"], C["brassSoft"]), sizingH="fill"),
                  Row("Run", El("Spinner", 16, 16, stroke=C["brass"], strokeWeight=2),
                      body("Push e81b04d recebido às 14:41:07. O GitHub Actions está rodando os testes da etapa 2. "
                           "Costuma levar de 1 a 3 minutos.", size=15), gap=12, sizingH="fill"),
                  body("Se o GitHub não iniciar o pipeline em 10 minutos, esta etapa mostra “Pipeline não encontrado "
                       "para este commit” e continua em andamento.", size=13, color=C["dim"]),
                  gap=16)
    main = S.main_area(
        S.challenge_header(),
        Col("Steps", step_row(1, "Busca nos documentos", "Concluída", "6/6  a3f9c21", "done"),
            step_row(2, "Resposta com citações", "Aguardando pipeline", None, "active"),
            step_row(3, "Recusa e nova tentativa", "Bloqueada", None, "locked"), sizingH="fill", **side("t")),
        center,
        Row("Actions", body("O envio fica disponível quando o pipeline terminar.", size=14),
            button("Finalizar desafio", "ghost"), btn_disabled("Enviar etapa 2"), gap=16, sizingH="fill"),
        gap=24, pad=(40, 96, 40, 96))
    return S.app_screen("Estados / Desafio, aguardando pipeline", x, y, 1, main, right=RIGHT,
                        notes={0: "Concluída com 87", 1: "Etapa 2 de 3"})


# ============================================================================= análise e defesa
def chal_closed():
    x, y = at(0, 3)
    main = S.main_area(
        T("Tempo esgotado", 15, style="SemiBold", color=C["brass"]),
        h1("Seu code challenge foi encerrado."),
        Row("Facts", kv("Etapas concluídas", "2 de 3"), kv("Pontos de testes", "40 de 60"),
            kv("Commit final", "8d24f31", True), kv("Último push no prazo", "15:19:42"), gap=48),
        body("Um push recebido às 15:58:03, depois do prazo, foi registrado e não entra na avaliação. A revisão de "
             "código pela IA avalia o commit final, mesmo com a etapa 3 incompleta."),
        Row("Actions", button("Acompanhar a análise"), gap=12),
        gap=28, pad=(72, 96, 48, 96))
    return S.app_screen("Estados / Desafio encerrado", x, y, 1, main, right=RIGHT,
                        notes={0: "Concluída com 87", 1: "Encerrado: 2 de 3"})


def analyzing():
    x, y = at(1, 3)
    main = S.main_area(
        h1("Analisando seu código"),
        body("Leva poucos minutos. Você pode sair desta página: a análise continua e a defesa fica liberada quando "
             "terminar."),
        Col("Progress", check_item("Arquivos do commit a3f9c21 coletados", "done"),
            check_item("Resultado dos testes registrado: 3 de 3 etapas", "done"),
            check_item("Revisão de código pela IA", "doing"), check_item("Preparando as perguntas da defesa", "todo"),
            gap=14),
        gap=28, pad=(72, 96, 48, 96))
    return S.app_screen("Estados / Analisando código", x, y, 2, main, right=RIGHT,
                        notes={0: "Concluída com 87", 1: "Concluído, em análise", 2: "Aguardando análise"})


def defense_intro():
    x, y = at(2, 3)
    rules = ["6 perguntas sobre o código do commit a3f9c21, uma por vez",
             "4 minutos por resposta; o tempo não pausa se você sair da página",
             "Colar está desativado no campo de resposta",
             "Conta o conteúdo técnico. Tamanho, fluência e erros de digitação não",
             "Abaixo de 60, você tem mais uma tentativa com perguntas novas"]
    main = S.main_area(
        Row("Header", Col("L", T("Code challenge aprovado com 78", 15, style="SemiBold", color=C["pas"]),
                          h1("Defesa técnica"), gap=10, sizingH="fill"),
            timer_chip("para começar", "23 h 12 min"), sizingH="fill", crossAlign="max"),
        body("Uma IA leu o seu código, os testes e o enunciado. Ela vai perguntar sobre decisões que você tomou e sobre "
             "o que mudaria. Você tem até 13 dez 2026, às 15:41 para começar."),
        Col("Rules", *[Row(r, T("—", 15, color=C["brass"]), T(r, 16, color=C["paper"]), gap=12) for r in rules],
            gap=12),
        Row("Actions", button("Começar a defesa"), gap=12),
        gap=28, pad=(56, 96, 48, 96))
    return S.app_screen("Estados / Defesa liberada", x, y, 2, main, right=RIGHT,
                        notes={0: "Concluída com 87", 1: "Concluído com 78", 2: "Liberada, prazo de 24 h"})


def evaluating():
    x, y = at(3, 3)
    main = S.main_area(
        h1("Respostas enviadas"),
        body("A IA está avaliando suas 6 respostas com a rubrica da defesa. O resultado final sai em seguida."),
        Col("Progress", check_item("6 respostas registradas", "done"), check_item("Avaliação por critério", "doing"),
            check_item("Nota final e emissão do certificado", "todo"), gap=14),
        gap=28, pad=(72, 96, 48, 96))
    return S.app_screen("Estados / Avaliando defesa", x, y, 2, main, right=RIGHT,
                        notes={0: "Concluída com 87", 1: "Concluído com 78", 2: "Em avaliação"})


# ============================================================================= resultado, certificado, admin
def result_failed():
    x, y = at(0, 4)
    rows = [("Teoria", "81", "20%", "16,2"), ("Code challenge", "62", "40%", "24,8"), ("Defesa técnica", "61", "40%", "24,4")]
    main = S.main_area(
        Row("Verdict", Col("L", T("Não aprovada", 15, style="SemiBold", color=C["fail"]),
                           h1("Nota final 65. O mínimo é 70."),
                           body("Todas as etapas passaram de 60, mas a soma ponderada ficou abaixo de 70. Você pode "
                                "começar uma nova tentativa a partir de 15 dez 2026, às 15:44, em qualquer trilha."),
                           gap=12, sizingH="fill"),
            Col("Score", T("65", 112, SERIF, "Light", C["fog"], lh=112), T("de 100", 15, color=C["dim"]),
                crossAlign="max"), gap=48, sizingH="fill", crossAlign="max"),
        scores_table(rows, "65", C["fail"]),
        Row("Actions", button("Ver notas por critério", "secondary"), button("Voltar ao painel", "ghost"), gap=12),
        gap=32, pad=(56, 96, 48, 96))
    return S.app_screen("Estados / Resultado reprovado", x, y, 3, main, right=[avatar("AR")],
                        notes={0: "Concluída com 81", 1: "Concluído com 62", 2: "Concluída com 61", 3: "Não emitido"})


def cert_page():
    x, y = at(1, 4)
    mini = Col("Preview",
               Row("Top", wordmark(C["docInk"], 14), Spacer("flex", sizingH="fill"), mono("SKP-7F3K-Q9DM", 10, C["docMuted"]),
                   sizingH="fill"),
               Spacer(h=18), T("Certificado de competência técnica", 10, style="SemiBold", color=C["docMuted"]),
               T(CAND, 34, SERIF, "Light", C["docInk"]),
               T("concluiu a certificação AI Engineer do Skillproof.", 11, color=C["docMuted"]),
               Spacer("flex", sizingV="fill"),
               Row("Bottom", Col("M", T("Válido até 12 dez 2028", 10, color=C["docInk"]), gap=2),
                   Spacer("flex", sizingH="fill"), qr(56, 21, 7), sizingH="fill", crossAlign="max"),
               w=480, h=340, padding=24, gap=4, fill=C["docBg"], cornerRadius=4, sizingV="fixed",
               effects=[{"type": "dropShadow", "color": "#00000066", "offset": [0, 16], "radius": 32}])
    main = S.main_area(
        h1("Seu certificado"),
        Row("Body", mini,
            Col("Details", kv("Código", "SKP-7F3K-Q9DM", True), kv("Emitido em", "12 dez 2026"),
                kv("Válido até", "12 dez 2028"), kv("Assinatura", "Ed25519, conferida", False),
                Col("Link", T("Link de verificação", 12, style="SemiBold", color=C["dim"]),
                    mono("skillproof.dev/verify/SKP-7F3K-Q9DM", 13, C["paper"]), gap=4),
                gap=18, sizingH="fill"), gap=48, sizingH="fill", crossAlign="min"),
        Row("Actions", button("Baixar PDF"), button("Copiar link de verificação", "secondary"),
            button("Adicionar ao LinkedIn", "ghost"), chip("P2", C["dim"], C["slate"]), gap=12),
        gap=32, pad=(56, 96, 48, 96))
    return S.app_screen("Estados / Certificado no app", x, y, 4, main, right=[avatar("AR")], notes=DONE3)


def admin_bar():
    return Row("Top bar", wordmark(), chip("Admin", C["brass"], C["brassSoft"]), Spacer("flex", sizingH="fill"),
               avatar("AD"), w=1440, h=64, padding=[0, 32, 0, 32], gap=16, sizingH="fill", sizingV="fixed",
               fill=C["ink"], **side("b"))


def admin_list():
    x, y = at(2, 4)
    cols = [("Candidato", 220), ("Trilha", 180), ("Status", 200), ("Nota", 80), ("Sinais", 150), ("Atualizado", 160)]
    data = [("Ana Ribeiro", "AI Engineer", ("Aprovada", "Pass"), "83", "3", "12 dez, 15:44"),
            ("Bruno Lima", "Full Stack", ("Code challenge", "Brass"), "-", "0", "12 dez, 15:30"),
            ("Carla Souza", "Data Engineer", ("Pausada", "Fail"), "-", "1", "12 dez, 15:36"),
            ("Diego Alves", "AI Engineer", ("Reprovada", "Neutral"), "65", "0", "12 dez, 14:02"),
            ("Elisa Prado", "Full Stack", ("Teoria", "Brass"), "-", "0", "12 dez, 13:55"),
            ("Felipe Rocha", "AI Engineer", ("Defesa", "Brass"), "-", "5", "12 dez, 13:40"),
            ("Gabi Nunes", "Data Engineer", ("Aprovada", "Pass"), "77", "0", "11 dez, 18:21")]
    tone = {"Pass": (C["pas"], C["pasSoft"]), "Brass": (C["brass"], C["brassSoft"]), "Fail": (C["fail"], C["failSoft"]),
            "Neutral": (C["fog"], C["raised"])}

    def cell(i, v):
        w = cols[i][1]
        if i == 2:
            fg, bg = tone[v[1]]
            return Row("c", chip(v[0], fg, bg), w=w, sizingH="fixed")
        if i == 4:
            n = int(v)
            return Row("c", T((f"{n} sinais" if n > 1 else "1 sinal") if n else "Nenhum", 14, style="SemiBold" if n >= 3 else "Regular",
                              color=C["fail"] if n >= 3 else C["fog"]), w=w, sizingH="fixed")
        return Row("c", T(v, 15, color=C["paper"] if i == 0 else C["fog"], **TNUM), w=w, sizingH="fixed")

    table = Col("Table",
                Row("Head", *[Row(n, T(n, 13, style="SemiBold", color=C["dim"]), w=w, sizingH="fixed") for n, w in cols],
                    padding=[0, 16, 12, 16], sizingH="fill", **side("b")),
                *[Row(d[0], *[cell(i, v) for i, v in enumerate(d)], padding=[14, 16, 14, 16], sizingH="fill",
                      **side("b")) for d in data], sizingH="fill")
    filters = Col("Filters", T("Filtros", 15, style="SemiBold", color=C["paper"]),
                  *[Col(t, T(t, 13, style="SemiBold", color=C["dim"]),
                        *[Row(o, F("Box", w=16, h=16, cornerRadius=3, stroke=C["brass"] if sel else C["rule"],
                                   strokeWeight=1.5, fill=C["brass"] if sel else "none"),
                              T(o, 14, color=C["paper"] if sel else C["fog"]), gap=10) for o, sel in opts], gap=10)
                    for t, opts in [("Trilha", [("AI Engineer", True), ("Full Stack", True), ("Data Engineer", True)]),
                                    ("Status", [("Em andamento", True), ("Pausada", True), ("Aprovada", True),
                                                ("Reprovada", True)]),
                                    ("Sinais de integridade", [("Com sinais", False)])]],
                  w=240, gap=24, padding=[40, 28, 40, 32], sizingH="fixed", sizingV="fill", **side("r"))
    main = Col("Main", Row("Head", h1("Tentativas", 36), Spacer("flex", sizingH="fill"),
                           T("128 tentativas, 7 nesta página", 14, color=C["dim"]), sizingH="fill"),
               table, gap=24, padding=[40, 48, 40, 48], sizingH="fill")
    return Col("Estados / Admin, tentativas", admin_bar(), Row("Body", filters, main, sizingH="fill", sizingV="fill",
                                                               crossAlign="min"),
               w=1440, h=900, x=x, y=y, fill=C["ink"], sizingV="fixed", clip=True)


def admin_detail(modal=False):
    x, y = at(3, 4) if not modal else at(0, 5)
    signals = [("Troca de aba durante a teoria", "3 vezes, nas questões 4, 9 e 11"),
               ("Tentativa de colar na defesa", "2 vezes, nas perguntas 2 e 5"),
               ("Commit concentrado", "Um commit com 84% das linhas do diff final")]
    main = Col("Main",
               Row("Head", Col("L", T("Tentativas  /  Ana Ribeiro", 14, color=C["dim"]), h1("Ana Ribeiro", 36),
                               Row("Meta", chip("AI Engineer", C["paper"], C["raised"]), chip("Aprovada", C["pas"], C["pasSoft"]),
                                   mono("SKP-7F3K-Q9DM", 13, C["fog"]), gap=10), gap=10, sizingH="fill"),
                   button("Zerar carência", "secondary"),
                   F("Revoke", T("Revogar certificado", 15, style="SemiBold", color=C["fail"]), layout="horizontal",
                     padding=[12, 20, 12, 20], cornerRadius=6, stroke=C["fail"], strokeWeight=1),
                   gap=12, sizingH="fill", crossAlign="max"),
               Row("Cols",
                   Col("Signals", T("Sinais de integridade", 18, SERIF, "Regular", C["paper"]),
                       body("Só o admin vê. Nenhum sinal muda a nota sozinho.", size=13),
                       *[Col(a, T(a, 15, style="SemiBold", color=C["paper"]), T(b, 14, color=C["fog"]), gap=4,
                             padding=[12, 0, 12, 0], sizingH="fill", **side("b")) for a, b in signals],
                       gap=8, sizingH="fill"),
                   Col("Tech", T("Alertas técnicos", 18, SERIF, "Regular", C["paper"]),
                       Col("A", T("Serviço de IA sem resposta", 15, style="SemiBold", color=C["paper"]),
                           T("3 tentativas às 15:36; pausada e retomada pelo admin às 15:39", 14, color=C["fog"]),
                           gap=4, padding=[12, 0, 12, 0], sizingH="fill", **side("b")),
                       T("Notas", 18, SERIF, "Regular", C["paper"]),
                       Row("Scores", kv("Teoria", "87"), kv("Code challenge", "78"), kv("Defesa", "86"), kv("Final", "83"),
                           gap=32), gap=12, sizingH="fill"),
                   gap=48, sizingH="fill", crossAlign="min"),
               gap=32, padding=[40, 64, 40, 64], sizingH="fill")
    kids = [admin_bar(), main]
    root = Col("Estados / Admin, revogar certificado" if modal else "Estados / Admin, detalhe da tentativa", *kids,
               w=1440, h=900, x=x, y=y, fill=C["ink"], sizingV="fixed", clip=True)
    if modal:
        overlay = F("Overlay", w=1440, h=900, x=0, y=0, fill="#05080FCC", absolute=True)
        dialog = Col("Dialog",
                     T("Revogar este certificado?", 24, SERIF, "Regular", C["paper"], fill=True),
                     Row("Which", mono("SKP-7F3K-Q9DM", 13, C["paper"]), T("Ana Ribeiro, AI Engineer", 14, color=C["fog"]), gap=12),
                     body("A página de verificação passa a mostrar “Certificado revogado” para qualquer pessoa. "
                          "Não é possível desfazer.", size=15),
                     Col("Reason", T("Motivo", 14, style="SemiBold", color=C["paper"]),
                         F("Textarea", T("Defesa feita por outra pessoa, confirmado em revisão com a candidata.", 15,
                                         color=C["paper"], lh=23, fill=True), padding=[12, 14, 12, 14], cornerRadius=6,
                           fill=C["slate"], stroke=C["brass"], strokeWeight=1, layout="vertical", sizingH="fill", h=96,
                           sizingV="fixed"),
                         T("Obrigatório. Fica no registro da tentativa.", 13, color=C["dim"]), gap=8, sizingH="fill"),
                     Row("Actions", Spacer("flex", sizingH="fill"), button("Cancelar", "ghost"),
                         F("Danger", T("Revogar certificado", 15, style="SemiBold", color="#FFFFFF"), layout="horizontal",
                           padding=[12, 20, 12, 20], cornerRadius=6, fill=C["fail"]), gap=12, sizingH="fill"),
                     w=520, x=460, y=230, gap=18, padding=32, cornerRadius=12, fill=C["raised"], stroke=C["rule"],
                     strokeWeight=1, absolute=True, sizingH="fixed",
                     effects=[{"type": "dropShadow", "color": "#00000080", "offset": [0, 24], "radius": 48}])
        root.children += [overlay, dialog]
    return root


# ============================================================================= verificação (claro)
INK, MUT, RULE = C["docInk"], C["docMuted"], C["docRule"]


def verify_state(col, row, name, color, badge, lines, extra=None, show_person=True):
    x, y = at(col, row)
    top = Row("Top bar", wordmark(INK), Spacer("flex", sizingH="fill"),
              Row("Search", T("Conferir outro código", 14, color=MUT), padding=[9, 14, 9, 14], cornerRadius=6,
                  stroke=RULE, strokeWeight=1, w=260, sizingH="fixed"),
              w=1440, h=72, padding=[0, 64, 0, 64], sizingH="fill", sizingV="fixed", **side("b", RULE))
    person = [T(CAND, 56, SERIF, "Light", INK, lh=62), T("AI Engineer", 22, SERIF, "Regular", INK)] if show_person else []
    content = Col("Content",
                  Row("Badge", El("Dot", 12, 12, fill=color), T(badge, 16, style="SemiBold", color=color), gap=10),
                  *person,
                  *[T(l, 17, color=INK if i == 0 else MUT, lh=27, w=760, textAutoResize="height") for i, l in enumerate(lines)],
                  extra,
                  gap=16, padding=[72, 160, 72, 160], sizingH="fill")
    return Col(f"Estados / Verificação, {name}", top, content, w=1440, h=900, x=x, y=y, fill=C["docBg"],
               sizingV="fixed", clip=True)


def verify_states():
    meta = Row("Meta", *[Col(k, T(k, 12, style="SemiBold", color=MUT), T(v, 16, color=INK, **TNUM), gap=4)
                         for k, v in [("Nota final", "83 de 100"), ("Emitido em", "12 dez 2026"), ("Válido até", "12 dez 2028"),
                                      ("Código", "SKP-7F3K-Q9DM")]], gap=40, padding=[8, 0, 0, 0])
    lookup = Row("Lookup", Row("Input", mono("SKP-7F3K-Q9DX", 15, INK), padding=[12, 14, 12, 14], cornerRadius=6,
                               stroke=RULE, strokeWeight=1, w=320, sizingH="fixed"),
                 button("Conferir", "docPrimary"), gap=12, padding=[8, 0, 0, 0])
    return [
        verify_state(1, 5, "revogado", "#B4433A", "Certificado revogado",
                     ["Este certificado foi revogado pelo Skillproof em 20 dez 2026 e não vale como prova de competência.",
                      "A assinatura digital continua conferindo; o que mudou foi o status. Em caso de dúvida, fale com quem "
                      "apresentou o certificado."], meta),
        verify_state(2, 5, "expirado", MUT, "Certificado expirado",
                     ["A validade deste certificado terminou em 12 dez 2028.",
                      "A nota e as evidências da avaliação continuam públicas para consulta."],
                     meta),
        verify_state(3, 5, "assinatura inválida", "#B4433A", "Assinatura inválida",
                     ["O conteúdo desta página não confere com a assinatura do Skillproof.",
                      "Não use este certificado como prova. Peça à pessoa o link original ou o PDF com o QR code."],
                     Col("Hash", T("Hash calculado", 12, style="SemiBold", color=MUT),
                         mono("4d1e09a7c3b2f88e01d6a95c7e2b3f40", 13, "#B4433A"), gap=4, padding=[8, 0, 0, 0])),
        verify_state(0, 6, "não encontrado", MUT, "Certificado não encontrado",
                     ["Nenhum certificado tem o código SKP-7F3K-Q9DX.",
                      "Confira o código no PDF ou escaneie o QR code de novo.", "Os códigos seguem o formato SKP-XXXX-XXXX."],
                     lookup, show_person=False),
    ]


GROUPS = [(0, "Conta e dashboard"), (1, "Pausa e teoria"), (2, "Code challenge"), (3, "Fim do desafio, análise e defesa"),
          (4, "Resultado, certificado e admin"), (5, "Admin e verificação pública"), (6, "Verificação pública")]


def build():
    frames = [login_locked(), dash_in_progress(), dash_cooldown(), dash_certified(),
              paused(), theory_expired(), theory_retry(), theory_passed(),
              chal_terms(), chal_creating(), chal_error(), chal_waiting(),
              chal_closed(), analyzing(), defense_intro(), evaluating(),
              result_failed(), cert_page(), admin_list(), admin_detail(),
              admin_detail(modal=True), *verify_states()]
    labels = [T(t, 40, SERIF, "Light", C["fog"], x=0, y=TOP + r * ROWH - 100) for r, t in GROUPS]
    out = [{"command": "page.add", "as": "pg", "params": {"name": "Estados"}},
           {"command": "page.select", "params": {"id": {"$ref": "pg"}}},
           {"command": "page.setBackground", "params": {"color": "#080C15"}}]
    roots = []
    for n in labels:
        n.compile(None, out)
    for n in frames:
        roots.append((n.name, len(out)))
        n.compile(None, out)
    calls = [{"name": "open_file", "arguments": {"path": DESIGN}},
             {"name": "batch", "arguments": {"commands": out, "label": "Estados"}},
             {"name": "save_file", "arguments": {"path": DESIGN}}]
    for i, (name, idx) in enumerate(roots):
        calls.append({"name": "screenshot", "arguments": {"maxSize": 1440}, "ids_from_batch": [idx],
                      "save_image": f"st_{i:02d}.png"})
    dump(calls, "calls_states.json")
    print(len(frames), "frames")


if __name__ == "__main__":
    build()
