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
# fundo azul-noite, texto claro, acento âmbar, títulos em sans pesada (Plus Jakarta Sans 800), corpo em Inter.
NAVY, NAVY2, INK = "#0e1a2b", "#17283f", "#f5f3ee"
ACC = "#f2a93b"                      # âmbar: 8.9:1 sobre o azul-noite
MUTED = "#a9b4c2"                    # 8.0:1 sobre o azul-noite
ACC_TXT = ACC

CSS = f"""
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap');
*{{margin:0;padding:0;box-sizing:border-box}}
body{{background:{NAVY};color:{INK};font-family:Inter,sans-serif;position:relative;overflow:hidden}}
.acc{{color:{ACC}}} i{{font-style:normal;color:{ACC}}} b{{font-weight:700;color:#fff}}
.hl{{background:{ACC};color:{NAVY};font-style:normal;padding:0 .12em;border-radius:8px;box-decoration-break:clone;-webkit-box-decoration-break:clone}}
.s{{position:absolute;top:0;width:{W}px;height:{H}px;overflow:hidden}}
.img{{position:absolute;top:0;left:0;right:0;height:{IMG_H}px;overflow:hidden}}
.img img{{width:100%;height:100%;object-fit:cover}}
.img:after{{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(14,26,43,.55) 0%,rgba(14,26,43,0) 22%,rgba(14,26,43,0) 62%,{NAVY} 100%)}}
.top{{position:absolute;top:56px;left:72px;right:72px;display:flex;justify-content:space-between;align-items:center;font-family:'Plus Jakarta Sans';font-weight:700;font-size:26px;color:#fff;z-index:5}}
.top .pg{{background:rgba(14,26,43,.72);border-radius:30px;padding:8px 20px;letter-spacing:2px}}
.top .h{{background:rgba(14,26,43,.72);border-radius:30px;padding:8px 20px}}
.kick{{position:absolute;top:{IMG_H-40}px;left:72px;right:72px;font-family:'Plus Jakarta Sans';font-weight:800;font-size:24px;letter-spacing:4px;color:{ACC};display:flex;align-items:center;gap:16px;z-index:3}}
.kick:before{{content:'';width:8px;height:34px;background:{ACC};border-radius:3px}}
.title{{position:absolute;top:{IMG_H+12}px;left:72px;right:72px;height:200px;font-family:'Plus Jakarta Sans';font-weight:800;line-height:1.02;letter-spacing:-1.5px;color:#fff;overflow:hidden;z-index:3}}
.tag{{position:absolute;left:72px;bottom:70px;background:rgba(14,26,43,.78);color:#fff;border:2px solid {ACC};border-radius:40px;padding:10px 22px;font-family:'Plus Jakarta Sans';font-weight:700;font-size:20px;letter-spacing:2px;z-index:3}}
.note{{position:absolute;left:72px;right:72px;font-family:'Plus Jakarta Sans';font-weight:800;font-size:46px;line-height:1.08;z-index:3;color:#fff}}
.items{{position:absolute;top:{IMG_H+235}px;left:72px;right:72px}}
.it{{display:flex;align-items:flex-start;gap:26px;margin-bottom:26px;font-size:33px;line-height:1.3;color:#e6e9ee}}
.it .n{{flex:0 0 auto;font-family:'Plus Jakarta Sans';font-weight:800;font-size:33px;color:{ACC};min-width:46px}}
.cap{{position:absolute;bottom:62px;right:72px;font-family:'Plus Jakarta Sans';font-weight:800;font-size:23px;letter-spacing:3px;color:{ACC}}}
.mono{{font-family:'Plus Jakarta Sans';font-weight:700;letter-spacing:3px;color:{MUTED}}}
.cmp{{position:absolute;left:0;right:0;height:560px}}
.cmp .pic{{position:absolute;left:0;top:0;width:430px;height:100%;overflow:hidden}}
.cmp .pic img{{width:100%;height:100%;object-fit:cover}}
.cmp .body{{position:absolute;left:480px;right:72px;top:50%;transform:translateY(-50%)}}
.cmp .lab{{font-family:'Plus Jakarta Sans';font-weight:800;font-size:70px;line-height:1;display:flex;align-items:center;gap:18px;letter-spacing:-1px}}
.cmp .ico{{width:56px;height:56px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:800}}
.cmp .txt{{margin-top:22px;font-size:36px;line-height:1.3}}
.cmp .txt b{{color:inherit}}
.phrase{{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;font-family:'Plus Jakarta Sans';font-weight:800;line-height:1.02;color:#fff;padding:0 60px}}
"""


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


def top(n, total, handle):
    return f'<div class="top"><span class="pg">{n:02d}/{total:02d}</span><span class="h">{handle}</span></div>'


def img(ref, cache, extra=""):
    return f'<div class="img"><img src="{photo(ref, cache)}" style="{extra}"></div>'


def cover(s, handle, cache=None):
    """Capa: imagem sangrada na tela toda, degradê embaixo e manchete grande por cima (regra 6)."""
    bg = (f'<div style="position:absolute;inset:0"><img src="{photo(s["photo"], cache)}" style="width:100%;height:100%;object-fit:cover"></div>'
          f'<div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(14,26,43,.5) 0%,rgba(14,26,43,0) 18%,rgba(14,26,43,0) 38%,rgba(14,26,43,.92) 66%,{NAVY} 100%)"></div>'
          if s.get("photo") else "")
    sub = (f'<div class="sobrefoto" style="font-size:40px;line-height:1.25;color:#e6e9ee;margin-top:28px">{s["subtitle"]}</div>'
           if s.get("subtitle") else "")
    return f"""{bg}<div class="top" style="justify-content:center"><span class="h">{handle}</span></div>
<div class="sobrefoto" style="position:absolute;left:72px;right:72px;bottom:{s.get('bottom',170)}px">
<div style="width:90px;height:10px;background:{ACC};border-radius:4px;margin-bottom:34px"></div>
<div style="font-family:'Plus Jakarta Sans';font-weight:800;font-size:{s.get('size',96)}px;line-height:1.12;letter-spacing:-2px;color:#fff">{s['headline']}</div>{sub}</div>
<div class="sobrefoto" style="position:absolute;bottom:72px;right:72px;font-family:'Plus Jakarta Sans';font-weight:800;font-size:24px;letter-spacing:4px;color:{ACC}">{s.get('footer','ARRASTA →')}</div>"""


def visual(s, spec, cache):
    """Parte de cima do slide de conteúdo: imagem sangrada, frase (zoom) ou diagrama (flow)."""
    tag = f'<div class="tag">{s["tag"]}</div>' if s.get("tag") else ""
    note = ""
    if s.get("note"):
        pos = "top:150px" if s.get("note_pos", "top") == "top" else "bottom:120px"
        note = f'<div class="note sobrefoto" style="{pos}">{s["note"]}</div>'
    if s.get("phrase"):                                    # zoom progressivo
        return (f'<div class="img" style="background:{NAVY2}"><div class="phrase" style="font-size:{s.get("zoom",60)}px">'
                f'<span>{s["phrase"]}</span></div></div>{tag}')
    if s.get("flow"):                                      # diagrama: etapas ligadas por setas (slides 4-5)
        hl = s.get("flow_hl", -1)
        n = len(s["flow"])
        caixas = []
        for i, et in enumerate(s["flow"]):
            on = i == hl
            bg, fg, num = (ACC, NAVY, NAVY) if on else ("#22385a", "#fff", ACC)
            caixas.append(f'<div style="flex:1;min-width:0;background:{bg};color:{fg};border-radius:22px;padding:26px 12px;text-align:center;'
                          f'display:flex;flex-direction:column;justify-content:center;box-shadow:0 14px 30px rgba(0,0,0,.25)">'
                          f'<div style="font-family:\'Plus Jakarta Sans\';font-weight:800;font-size:52px;line-height:1;color:{num}">{i+1}</div>'
                          f'<div style="font-size:{s.get("flow_size", 27 if n > 3 else 31)}px;font-weight:700;line-height:1.2;margin-top:12px">{et}</div></div>')
        seta = f'<div style="font-size:46px;font-weight:800;color:{ACC};padding:0 8px;flex:none;align-self:center">→</div>'
        return (f'<div class="img" style="background:{NAVY2};display:flex;align-items:center;padding:110px 56px 120px">'
                f'<div style="display:flex;align-items:stretch;width:100%;height:250px">{seta.join(caixas)}</div></div>{tag}')
    if spec["format"] == "cena-continua" and not s.get("photo"):
        return f'{tag}{note}'
    if s.get("photo"):
        blur = s.get("blur", 0)
        return img(s["photo"], cache, f"filter:blur({blur}px);transform:scale({1.08 if blur else 1})") + tag + note
    return f'<div class="img" style="background:{NAVY2}"></div>{tag}{note}'


def step(s, n, total, spec, cache):
    items = "".join(f'<div class="it"><div class="n">{i+1:02d}</div><div>{t}</div></div>'
                    for i, t in enumerate(s.get("items", [])))
    return f"""{visual(s, spec, cache)}{top(n, total, spec['handle'])}
<div class="kick">{s.get('kick','')}</div>
<div class="title" style="font-size:{s.get('title_size',84)}px">{s['title']}</div>
<div class="items">{items}</div><div class="cap">{s.get('caption','')}</div>"""


def final(s, n, total, spec, cache=None):
    bg = ""
    if s.get("photo"):
        bg = (f'<div style="position:absolute;inset:0;opacity:.28"><img src="{photo(s["photo"], cache)}" style="width:100%;height:100%;object-fit:cover"></div>')
    return f"""{bg}{top(n, total, spec['handle'])}
<div style="position:absolute;top:{s.get('top',300)}px;left:72px;right:72px">
<div class="kick" style="position:static;margin-bottom:40px">{s.get('kick','')}</div>
<div style="font-family:'Plus Jakarta Sans';font-weight:800;font-size:{s.get('size',84)}px;line-height:1.05;letter-spacing:-1.5px;color:#fff">{s['message']}</div>
<div style="margin-top:56px;font-size:40px;line-height:1.35;color:#e6e9ee">{s.get('closing','')}</div></div>
<div class="mono" style="position:absolute;bottom:64px;left:72px;right:72px;font-size:18px">{s.get('sources','')}</div>"""


def compare(s, n, total, spec, cache):
    """Errado x Certo: metade de cima é o erro (foto em P&B, texto apagado); metade de baixo é o acerto."""
    def half(part, top_, wrong):
        pic = ""
        if part.get("photo"):
            filt = "grayscale(1) brightness(.8)" if wrong else "none"
            pic = f'<div class="pic"><img src="{photo(part["photo"], cache)}" style="filter:{filt}"></div>'
        color = MUTED if wrong else "#fff"
        ico = (f'<span class="ico" style="border:3px solid {MUTED};color:{MUTED}">✕</span>' if wrong else
               f'<span class="ico" style="background:{ACC};color:{NAVY}">✓</span>')
        lab = part.get("label", "Errado" if wrong else "Certo")
        return (f'<div class="cmp" style="top:{top_}px">{pic}<div class="body"><div class="lab" style="color:{color if wrong else ACC}">'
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
