#!/usr/bin/env python3
"""Monta um carrossel 1080x1350 como UMA tela larga (N x 1080) e depois fatia em slides.

Assim os formatos que dependem de continuidade funcionam de verdade:
  - cena-continua: uma foto larga atravessa a faixa visual de todos os slides;
  - linha: linha de PENSAMENTO (nada de traço desenhado): fotos reais que se encadeiam numa
    jornada, e cada legenda faz a ponte para o slide seguinte;
  - zoom: a mesma frase chega mais perto a cada slide (campo "zoom" no slide);
  - nitido: a mesma imagem fica menos borrada a cada slide (campo "blur");
  - revelacao: a capa promete, o miolo segura, o último entrega (só no texto).

Uso: python3 build.py spec.json pasta_saida   ->   pasta_saida/carrossel.html
Depois: node render.js pasta_saida            ->   slideN.png + preview.jpg
Spec de exemplo: ../exemplos/spec-exemplo.json
"""
import base64, json, math, pathlib, subprocess, sys, hashlib

W, H = 1080, 1350
IMG_H = 690                          # altura da imagem (sangrada) no topo de cada slide de conteúdo
BAND_TOP, BAND_H = 0, IMG_H          # usado pelo panorama (cena-continua)
# Identidade própria do @danieljennings (não imita nenhum perfil de referência):
# fundo azul-noite, texto claro, acento âmbar, títulos em sans pesada (Montserrat Bold), corpo em Poppins.
# Dois temas que se alternam post a post: com 3 colunas no perfil, alternar escuro/claro vira xadrez na grade.
TEMAS = {
    "escuro": dict(BG="#0e1a2b", BG2="#17283f", RGB="14,26,43", HEAD="#ffffff", BODY="{BODY}",
                   MUTED="#a9b4c2", ACC="#f2a93b", ACC_TXT="#f2a93b", BOX="#22385a", BOX_TXT="#ffffff",
                   MARK="#f2a93b", TRACK="#2a3d5a"),
    "claro":  dict(BG="#ffffff", BG2="#eef1f5", RGB="255,255,255", HEAD="#0e1a2b", BODY="#2a3646",
                   MUTED="#566170", ACC="#f2a93b", ACC_TXT="#9a4f08", BOX="#ffffff", BOX_TXT="#0e1a2b",
                   MARK="#c27708", TRACK="#e3e7ec"),
}
NAVY = "#0e1a2b"                     # texto sobre o marca-texto âmbar, nos dois temas


def usar_tema(nome):
    globals().update(TEMAS[nome])
    globals()["CSS"] = css()


def css():
    return f"""
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700&family=Poppins:wght@400;500;600;700&display=swap');
*{{margin:0;padding:0;box-sizing:border-box}}
body{{background:{BG};color:{HEAD};font-family:Poppins,sans-serif;position:relative;overflow:hidden}}
.acc{{color:{ACC_TXT}}} i{{font-style:normal;color:{ACC_TXT}}} b{{font-weight:700;color:{HEAD}}}
.hl{{background:{ACC};color:{NAVY};font-style:normal;padding:0 .12em;border-radius:8px;box-decoration-break:clone;-webkit-box-decoration-break:clone}}
.s{{position:absolute;top:0;width:{W}px;height:{H}px;overflow:hidden}}
.img{{position:absolute;top:0;left:0;right:0;height:{IMG_H}px;overflow:hidden}}
.img img{{width:100%;height:100%;object-fit:cover}}
.img.chart:after{{display:none}}
.img:after{{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba({RGB},.55) 0%,rgba({RGB},0) 22%,rgba({RGB},0) 62%,{BG} 100%)}}
.top{{position:absolute;top:56px;left:72px;right:72px;display:flex;justify-content:space-between;align-items:center;font-family:'Montserrat';font-weight:700;font-size:26px;color:{HEAD};z-index:5}}
.top .pg{{background:rgba({RGB},.72);border-radius:30px;padding:8px 20px;letter-spacing:2px}}
.top .h{{background:rgba({RGB},.72);border-radius:30px;padding:8px 20px}}
.kick{{position:absolute;top:{IMG_H-40}px;left:72px;right:72px;font-family:'Montserrat';font-weight:700;font-size:24px;letter-spacing:4px;color:{ACC_TXT};display:flex;align-items:center;gap:16px;z-index:3}}
.kick:before{{content:'';width:8px;height:34px;background:{ACC};border-radius:3px}}
.title{{position:absolute;top:{IMG_H+12}px;left:72px;right:72px;height:200px;font-family:'Montserrat';font-weight:700;line-height:1.02;letter-spacing:-1.5px;color:{HEAD};overflow:hidden;z-index:3}}
.tag{{position:absolute;left:72px;bottom:70px;background:rgba({RGB},.78);color:{HEAD};border:2px solid {ACC_TXT};border-radius:40px;padding:10px 22px;font-family:'Montserrat';font-weight:700;font-size:20px;letter-spacing:2px;z-index:3}}
.note{{position:absolute;left:72px;right:72px;font-family:'Montserrat';font-weight:700;font-size:46px;line-height:1.08;z-index:3;color:{HEAD}}}
.items{{position:absolute;top:{IMG_H+235}px;left:72px;right:72px}}
.it{{display:flex;align-items:flex-start;gap:26px;margin-bottom:26px;font-size:33px;line-height:1.3;color:{BODY}}}
.it .n{{flex:0 0 auto;width:14px;height:14px;margin-top:15px;border-radius:3px;background:{ACC}}}
.cap{{position:absolute;bottom:62px;right:72px;font-family:'Montserrat';font-weight:700;font-size:23px;letter-spacing:3px;color:{ACC_TXT}}}
.mono{{font-family:'Montserrat';font-weight:700;letter-spacing:3px;color:{MUTED}}}
.cmp{{position:absolute;left:0;right:0;height:560px}}
.cmp .pic{{position:absolute;left:0;top:0;width:430px;height:100%;overflow:hidden}}
.cmp .pic img{{width:100%;height:100%;object-fit:cover}}
.cmp .body{{position:absolute;left:480px;right:72px;top:50%;transform:translateY(-50%)}}
.cmp .lab{{font-family:'Montserrat';font-weight:700;font-size:70px;line-height:1;display:flex;align-items:center;gap:18px;letter-spacing:-1px}}
.cmp .ico{{width:56px;height:56px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:800}}
.cmp .txt{{margin-top:22px;font-size:36px;line-height:1.3}}
.cmp .txt b{{color:inherit}}
.phrase{{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;font-family:'Montserrat';font-weight:700;line-height:1.02;color:{HEAD};padding:0 60px}}
"""


usar_tema("escuro")


def photo(ref, cache):
    """ID do Unsplash, URL https ou caminho local -> data URI."""
    p = pathlib.Path(ref)
    if p.exists():
        data = p.read_bytes()
    else:
        url = ref if ref.startswith("http") else f"https://images.unsplash.com/photo-{ref}?w=2400&q=80&fm=jpg"
        cache.mkdir(parents=True, exist_ok=True)
        dest = cache / (hashlib.md5(url.encode()).hexdigest() + ".jpg")
        if not dest.exists():
            subprocess.run(["curl", "-sfL", url, "-o", str(dest)], check=True)
        data = dest.read_bytes()
    return "data:image/jpeg;base64," + base64.b64encode(data).decode()


def sem_num(k):
    """Tira a numeração do kicker ("1 · O DADO" -> "O DADO")."""
    import re
    return re.sub(r"^\s*\d+\s*[·.\-–]\s*", "", k)


def top(n, total, handle):
    # sem paginação: o Daniel não quer números nos cards (09/12/2026)
    return f'<div class="top" style="justify-content:flex-end"><span class="h">{handle}</span></div>'


def img(ref, cache, extra=""):
    return f'<div class="img"><img src="{photo(ref, cache)}" style="{extra}"></div>'


def cover(s, handle, cache=None):
    """Capa: imagem sangrada na tela toda, degradê embaixo e manchete grande por cima (regra 6)."""
    bg = (f'<div style="position:absolute;inset:0"><img src="{photo(s["photo"], cache)}" style="width:100%;height:100%;object-fit:cover"></div>'
          f'<div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba({RGB},.5) 0%,rgba({RGB},0) 18%,rgba({RGB},0) {s.get('fade',[38,66])[0]}%,rgba({RGB},.92) {s.get('fade',[38,66])[1]}%,{BG} 100%)"></div>'
          if s.get("photo") else "")
    sub = (f'<div class="sobrefoto" style="font-size:40px;line-height:1.25;color:{BODY};margin-top:28px">{s["subtitle"]}</div>'
           if s.get("subtitle") else "")
    return f"""{bg}<div class="top" style="justify-content:center"><span class="h">{handle}</span></div>
<div class="sobrefoto" style="position:absolute;left:72px;right:72px;bottom:{s.get('bottom',170)}px">
<div style="width:90px;height:10px;background:{ACC};border-radius:4px;margin-bottom:34px"></div>
<div style="font-family:'Montserrat';font-weight:700;font-size:{s.get('size',96)}px;line-height:1.12;letter-spacing:-2px;color:{HEAD}">{s['headline']}</div>{sub}</div>
<div class="sobrefoto" style="position:absolute;bottom:72px;right:72px;font-family:'Montserrat';font-weight:700;font-size:24px;letter-spacing:4px;color:{ACC_TXT}">{s.get('footer','ARRASTA →')}</div>"""


def chart(c):
    """Gráfico estático na faixa de cima (skill dataviz): uma série só, cor da marca MARK (>= 3:1 contra o fundo,
    validada com validate_palette.js), trilho neutro TRACK, rótulos sempre na cor de texto, nunca na cor da série.
    waffle: {"type":"waffle","value":14,"label":"..."}  -> 100 quadradinhos, N preenchidos.
    bars:   {"type":"bars","rows":[["rótulo",36],["rótulo",14]],"unit":"%"} -> barras horizontais com rótulo direto.
    Opcional: "display" no waffle ("2/3") e um 3º item na linha das barras ("<2 min") para o texto do valor; "max" na escala."""
    if c["type"] == "waffle":
        v = int(round(c["value"]))
        unit = c.get("unit", "%")
        disp = c.get("display", f'{v}<span style="font-size:70px">{unit}</span>')
        cells = "".join(f'<div style="width:40px;height:40px;border-radius:6px;background:{MARK if i < v else TRACK}"></div>'
                        for i in range(100))
        return (f'<div class="img chart" style="background:{BG2};display:flex;align-items:center;gap:56px;padding:120px 72px 110px">'
                f'<div style="display:grid;grid-template-columns:repeat(10,40px);gap:8px;flex:none">{cells}</div>'
                f'<div><div style="font-family:Montserrat;font-weight:700;font-size:150px;line-height:.9;color:{HEAD};white-space:nowrap">'
                f'{disp}</div>'
                f'<div style="margin-top:18px;font-size:30px;line-height:1.3;color:{BODY}">{c.get("label","")}</div></div></div>')
    if c["type"] == "bars":
        mx = c.get("max", 100)
        rows = "".join(
            f'<div style="margin-bottom:38px"><div style="font-size:30px;font-weight:500;color:{BODY};margin-bottom:12px">{lab}</div>'
            f'<div style="display:flex;align-items:center;gap:20px"><div style="flex:1;height:54px;background:{TRACK};border-radius:4px;overflow:hidden">'
            f'<div style="width:{val/mx*100:.1f}%;height:100%;background:{MARK};border-radius:4px"></div></div>'
            f'<div style="font-family:Montserrat;font-weight:700;font-size:56px;color:{HEAD};min-width:150px;text-align:right;white-space:nowrap">{disp}</div></div></div>'
            for lab, val, disp in [(r[0], r[1], r[2] if len(r) > 2 else f'{r[1]}{c.get("unit","%")}') for r in c["rows"]])
        return f'<div class="img chart" style="background:{BG2};display:flex;flex-direction:column;justify-content:center;padding:110px 72px 40px">{rows}</div>'
    raise ValueError(c["type"])


def visual(s, spec, cache):
    """Parte de cima do slide de conteúdo: imagem sangrada, frase (zoom) ou diagrama (flow)."""
    tag = f'<div class="tag">{s["tag"]}</div>' if s.get("tag") else ""
    note = ""
    if s.get("note"):
        pos = "top:150px" if s.get("note_pos", "top") == "top" else "bottom:120px"
        note = f'<div class="note sobrefoto" style="{pos}">{s["note"]}</div>'
    if s.get("phrase"):                                    # zoom progressivo
        return (f'<div class="img" style="background:{BG2}"><div class="phrase" style="font-size:{s.get("zoom",60)}px">'
                f'<span>{s["phrase"]}</span></div></div>{tag}')
    if s.get("chart"):
        return chart(s["chart"]) + tag
    if s.get("flow"):                                      # diagrama: etapas ligadas por setas (slides 4-5)
        hl = s.get("flow_hl", -1)
        n = len(s["flow"])
        caixas = []
        for i, et in enumerate(s["flow"]):
            on = i == hl
            bg, fg, num = (ACC, NAVY, NAVY) if on else (BOX, BOX_TXT, ACC_TXT)
            caixas.append(f'<div style="flex:1;min-width:0;background:{bg};color:{fg};border-radius:22px;padding:26px 12px;text-align:center;'
                          f'display:flex;flex-direction:column;justify-content:center;box-shadow:0 14px 30px rgba(0,0,0,.25)">'
                          f'<div style="font-size:{s.get("flow_size", 30 if n > 3 else 34)}px;font-weight:700;line-height:1.2">{et}</div></div>')
        seta = f'<div style="font-size:46px;font-weight:800;color:{ACC_TXT};padding:0 8px;flex:none;align-self:center">→</div>'
        return (f'<div class="img" style="background:{BG2};display:flex;align-items:center;padding:110px 56px 120px">'
                f'<div style="display:flex;align-items:stretch;width:100%;height:250px">{seta.join(caixas)}</div></div>{tag}')
    if spec["format"] == "cena-continua" and not s.get("photo"):
        return f'{tag}{note}'
    if s.get("photo"):
        blur = s.get("blur", 0)
        return img(s["photo"], cache, f"filter:blur({blur}px);transform:scale({1.08 if blur else 1})") + tag + note
    return f'<div class="img" style="background:{BG2}"></div>{tag}{note}'


def step(s, n, total, spec, cache):
    items = "".join(f'<div class="it"><div class="n"></div><div>{t}</div></div>'
                    for t in s.get("items", []))
    return f"""{visual(s, spec, cache)}{top(n, total, spec['handle'])}
<div class="kick">{sem_num(s.get('kick',''))}</div>
<div class="title" style="font-size:{s.get('title_size',84)}px">{s['title']}</div>
<div class="items">{items}</div><div class="cap">{s.get('caption','')}</div>"""


def final(s, n, total, spec, cache=None):
    bg = ""
    if s.get("photo"):
        bg = (f'<div style="position:absolute;inset:0;opacity:.28"><img src="{photo(s["photo"], cache)}" style="width:100%;height:100%;object-fit:cover"></div>')
    return f"""{bg}{top(n, total, spec['handle'])}
<div style="position:absolute;top:{s.get('top',300)}px;left:72px;right:72px">
<div class="kick" style="position:static;margin-bottom:40px">{sem_num(s.get('kick',''))}</div>
<div style="font-family:'Montserrat';font-weight:700;font-size:{s.get('size',84)}px;line-height:1.05;letter-spacing:-1.5px;color:{HEAD}">{s['message']}</div>
<div style="margin-top:56px;font-size:40px;line-height:1.35;color:{BODY}">{s.get('closing','')}</div></div>
<div class="mono" style="position:absolute;bottom:64px;left:72px;right:72px;font-size:18px">{s.get('sources','')}</div>"""


def compare(s, n, total, spec, cache):
    """Errado x Certo: metade de cima é o erro (foto em P&B, texto apagado); metade de baixo é o acerto."""
    def half(part, top_, wrong):
        pic = ""
        if part.get("photo"):
            filt = "grayscale(1) brightness(.8)" if wrong else "none"
            pic = f'<div class="pic"><img src="{photo(part["photo"], cache)}" style="filter:{filt}"></div>'
        color = MUTED if wrong else HEAD
        ico = (f'<span class="ico" style="border:3px solid {MUTED};color:{MUTED}">✕</span>' if wrong else
               f'<span class="ico" style="background:{ACC};color:{NAVY}">✓</span>')
        lab = part.get("label", "Errado" if wrong else "Certo")
        return (f'<div class="cmp" style="top:{top_}px">{pic}<div class="body"><div class="lab" style="color:{color if wrong else ACC_TXT}">'
                f'{lab}{ico}</div><div class="txt" style="color:{color}">{part["text"]}</div></div></div>')
    return f"""{half(s['wrong'], 130, True)}
<div style="position:absolute;top:700px;left:0;right:0;height:4px;background:{ACC}"></div>
{half(s['right'], 720, False)}{top(n, total, spec['handle'])}"""


def panorama_layer(spec, total, cache):
    """Foto larga que atravessa a faixa visual de todos os slides de conteúdo."""
    pano = spec.get("panorama")
    if not pano:
        return ""
    first, last = spec.get("panorama_slides", [2, total - 1])
    x0 = (first - 1) * W
    x1 = (last - 1) * W + W
    return (f'<div style="position:absolute;top:{BAND_TOP}px;left:{x0}px;width:{x1-x0}px;height:{BAND_H}px;'
            f'background:url({photo(pano, cache)}) center/cover;z-index:0"></div>')


def main():
    spec = json.loads(pathlib.Path(sys.argv[1]).read_text())
    out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
    spec.setdefault("handle", "@danieljennings")
    usar_tema(spec.get("tema", "escuro"))
    cache = out / ".fotos"
    slides = spec["slides"]; total = len(slides)
    panels = []
    for n, s in enumerate(slides, 1):
        body = {"cover": lambda: cover(s, spec["handle"], cache),
                "step": lambda: step(s, n, total, spec, cache),
                "compare": lambda: compare(s, n, total, spec, cache),
                "final": lambda: final(s, n, total, spec, cache)}[s["type"]]()
        panels.append(f'<div class="s" style="left:{(n-1)*W}px;z-index:1">{body}</div>')
    doc = (f"<!DOCTYPE html><html><head><meta charset='utf-8'><style>{CSS}"
           f"html,body{{width:{total*W}px;height:{H}px}}</style></head><body>"
           f"{panorama_layer(spec, total, cache)}{''.join(panels)}</body></html>")
    (out / "carrossel.html").write_text(doc)
    (out / "meta.json").write_text(json.dumps({"total": total}))
    print(f"{total} slides ({spec['format']}) em {out/'carrossel.html'}")


if __name__ == "__main__":
    main()
