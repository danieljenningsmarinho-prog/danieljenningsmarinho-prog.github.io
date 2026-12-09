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
BAND_TOP, BAND_H = 400, 420          # faixa visual de cada slide de conteúdo
ACC, INK, PAPER = "#e0582b", "#151413", "#f3f2ee"
# Regra de contraste: texto pequeno (< 32 px) precisa de 4.5:1 sobre o papel.
# O terracota claro (3.35:1) só vale em título grande; em texto pequeno usa-se a versão escura.
ACC_TXT, MUTED = "#b5401a", "#6a665f"      # 5.05:1 e 5.10:1 sobre #f3f2ee

CSS = f"""
@import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;700;800&family=JetBrains+Mono:wght@400;500&display=swap');
*{{margin:0;padding:0;box-sizing:border-box}}
body{{background:{PAPER};color:{INK};font-family:Inter,sans-serif;position:relative;overflow:hidden}}
.acc{{color:{ACC}}} .hl{{background:#b5401a;color:#fff;font-style:normal;padding:0 .14em;border-radius:6px;box-decoration-break:clone;-webkit-box-decoration-break:clone}} i{{font-style:italic}} b{{font-weight:800;color:{INK}}}
.s{{position:absolute;top:0;width:{W}px;height:{H}px}}
.top{{position:absolute;top:70px;left:88px;right:88px;display:flex;justify-content:space-between;font-family:'JetBrains Mono';font-size:25px;letter-spacing:6px;color:#55524d;z-index:5}}
.top .h{{letter-spacing:0;font-family:Inter;font-size:26px;color:{INK};font-weight:500}}
.kick{{position:absolute;top:168px;width:100%;text-align:center;font-family:'JetBrains Mono';font-size:24px;letter-spacing:7px;color:{ACC_TXT}}}
.title{{position:absolute;top:210px;left:40px;right:40px;text-align:center;font-family:'Instrument Serif';line-height:1;color:{ACC};letter-spacing:-1px;white-space:nowrap}}
.rule{{position:absolute;top:350px;left:50%;width:200px;margin-left:-100px;height:2px;background:#d9d6cf}}
.band{{position:absolute;top:{BAND_TOP}px;left:88px;right:88px;height:{BAND_H}px;border-radius:26px;overflow:hidden}}
.band.card{{background:#fff;box-shadow:0 18px 50px rgba(0,0,0,.08)}}
.band img{{width:100%;height:100%;object-fit:cover;filter:saturate(.75) contrast(1.02)}}
.tag{{position:absolute;left:28px;top:24px;background:#fff;border-radius:40px;padding:10px 20px;font-family:'JetBrains Mono';font-size:19px;letter-spacing:3px;display:flex;align-items:center;gap:10px;z-index:3}}
.tag:before{{content:'';width:12px;height:12px;border-radius:50%;background:{ACC}}}
.note{{position:absolute;left:44px;right:44px;font-family:'Instrument Serif';font-size:46px;line-height:1.08;z-index:3}}
.cap{{position:absolute;top:840px;width:100%;text-align:center;font-family:'JetBrains Mono';font-size:21px;letter-spacing:4px;color:{ACC_TXT}}}
.items{{position:absolute;top:905px;left:88px;right:88px}}
.it{{display:flex;align-items:center;gap:30px;margin-bottom:34px;font-size:34px;line-height:1.3;color:#2a2826}}
.it .n{{flex:0 0 78px;height:78px;border:2px solid #efb9a4;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:'Instrument Serif';font-style:italic;font-size:42px;color:{ACC}}}
.mono{{font-family:'JetBrains Mono';letter-spacing:5px;color:{MUTED}}}
.cmp{{position:absolute;left:88px;right:88px;height:520px}}
.cmp .lab{{font-family:'Instrument Serif';font-size:92px;line-height:1;display:flex;align-items:center;gap:22px}}
.cmp .ico{{width:60px;height:60px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:Inter;font-size:34px;font-weight:800}}
.cmp .txt b{{color:inherit}}
.cmp .txt{{margin-top:22px;font-size:38px;line-height:1.3;max-width:520px}}
.cmp .pic{{position:absolute;right:0;top:40px;width:360px;height:420px;border-radius:22px;overflow:hidden;box-shadow:0 18px 40px rgba(0,0,0,.12)}}
.cmp .pic img{{width:100%;height:100%;object-fit:cover}}
.phrase{{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;font-family:'Instrument Serif';line-height:1}}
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
    return f'<div class="top"><span>{n:02d} / {total:02d}</span><span class="h">{handle}</span></div>'


def cover(s, handle, cache=None):
    if s.get("photo"):  # capa com foto: manchete grande no alto, foto em card embaixo (regra 6)
        return f"""<div class="top" style="justify-content:center"><span class="h">{handle}</span></div>
<div style="position:absolute;top:{s.get('top',170)}px;left:60px;right:60px;text-align:center;font-family:'Instrument Serif';font-size:{s.get('size',104)}px;line-height:1.02;letter-spacing:-1.5px">{s['headline']}</div>
<div style="position:absolute;top:{s.get('photo_top',580)}px;left:88px;right:88px;bottom:150px;border-radius:26px;overflow:hidden;box-shadow:0 22px 50px rgba(0,0,0,.16)"><img src="{photo(s['photo'], cache)}" style="width:100%;height:100%;object-fit:cover;filter:saturate(.8)"></div>
<div class="mono" style="position:absolute;bottom:90px;width:100%;text-align:center;font-size:22px;letter-spacing:6px">{s.get('footer','ARRASTA →')}</div>"""
    return f"""<div class="top" style="justify-content:center"><span class="h">{handle}</span></div>
<div style="position:absolute;top:{s.get('top',300)}px;left:60px;right:60px;text-align:center;font-family:'Instrument Serif';font-size:{s.get('size',112)}px;line-height:1;letter-spacing:-1.5px">{s['headline']}</div>
<div style="position:absolute;top:{s.get('sub_top',800)}px;left:60px;right:60px;text-align:center;font-family:'Instrument Serif';font-size:58px;color:#2a2826">{s.get('subtitle','')}</div>
<div class="mono" style="position:absolute;bottom:90px;width:100%;text-align:center;font-size:22px;letter-spacing:6px">{s.get('footer','ARRASTA →')}</div>"""


def band(s, spec, cache):
    """Faixa visual do slide. Em cena-continua a faixa fica transparente e o panorama aparece por baixo."""
    tag = f'<div class="tag">{s["tag"]}</div>' if s.get("tag") else ""
    note = ""
    if s.get("note"):
        pos = "top:90px" if s.get("note_pos", "top") == "top" else "bottom:40px"
        note = f'<div class="note" style="{pos}">{s["note"]}</div>'
    if s.get("phrase"):                                    # zoom progressivo
        return f'<div class="band card">{tag}<div class="phrase" style="font-size:{s.get("zoom",60)}px"><span>{s["phrase"]}</span></div></div>'
    if s.get("flow"):                                      # diagrama: etapas ligadas por setas (regra 4, slides 4-5)
        hl = s.get("flow_hl", -1)
        n = len(s["flow"])
        caixas = []
        for i, et in enumerate(s["flow"]):
            on = i == hl
            bg, fg, bd = ("#b5401a", "#fff", "#b5401a") if on else ("#fff", "#151413", "#d9d6cf")
            caixas.append(f'<div style="flex:1;min-width:0;background:{bg};color:{fg};border:3px solid {bd};border-radius:20px;'
                          f'padding:26px 14px;text-align:center;box-shadow:0 10px 24px rgba(0,0,0,.08);display:flex;flex-direction:column;justify-content:center">'
                          f'<div style="font-family:\'Instrument Serif\';font-style:italic;font-size:54px;line-height:1">{i+1}</div>'
                          f'<div style="font-size:{s.get("flow_size", 27 if n > 3 else 31)}px;font-weight:700;line-height:1.2;margin-top:10px">{et}</div></div>')
        seta = '<div style="font-size:44px;color:#b5401a;padding:0 6px;flex:none;align-self:center">→</div>'
        return (f'<div class="band" style="background:#ebe8e1;display:flex;align-items:center;padding:0 30px;box-sizing:border-box">'
                f'{tag}<div style="display:flex;align-items:stretch;width:100%;height:210px;margin-top:50px">{seta.join(caixas)}</div></div>')
    if spec["format"] == "cena-continua" and not s.get("photo"):
        return f'<div class="band" style="background:transparent">{tag}{note}</div>'
    if s.get("photo"):
        blur = s.get("blur", 0)
        img = f'<img src="{photo(s["photo"], cache)}" style="filter:blur({blur}px) saturate(.75);transform:scale({1.08 if blur else 1})">'
        return f'<div class="band card">{img}{tag}{note}</div>'
    return f'<div class="band card">{tag}{note}</div>'


def step(s, n, total, spec, cache):
    items = "".join(f'<div class="it"><div class="n">{i+1:02d}</div><div>{t}</div></div>'
                    for i, t in enumerate(s.get("items", [])))
    return f"""{top(n, total, spec['handle'])}
<div class="kick">{s.get('kick','')}</div>
<div class="title" style="font-size:{s.get('title_size',108)}px">{s['title']}</div><div class="rule"></div>
{band(s, spec, cache)}
<div class="cap">{s.get('caption','')}</div><div class="items">{items}</div>"""


def final(s, n, total, spec):
    return f"""{top(n, total, spec['handle'])}
<div class="kick">{s.get('kick','')}</div>
<div style="position:absolute;top:{s.get('top',300)}px;left:90px;right:90px;text-align:center;font-family:'Instrument Serif';font-size:{s.get('size',92)}px;line-height:1.04">{s['message']}</div>
<div style="position:absolute;top:{s.get('closing_top',920)}px;left:110px;right:110px;text-align:center;font-size:44px;line-height:1.32">{s.get('closing','')}</div>
<div class="mono" style="position:absolute;bottom:70px;width:100%;text-align:center;font-size:18px;letter-spacing:4px">{s.get('sources','')}</div>"""


def compare(s, n, total, spec, cache):
    """Slide comparativo Errado x Certo (do post de referência de design): metade de cima é o erro,
    em cinza e sem ênfase; metade de baixo é o acerto, em tinta forte. Foto opcional em cada metade."""
    def half(part, top, wrong):
        pic = ""
        if part.get("photo"):
            filt = "grayscale(1) contrast(.85) brightness(1.05)" if wrong else "saturate(.8)"
            pic = f'<div class="pic"><img src="{photo(part["photo"], cache)}" style="filter:{filt}"></div>'
        color = MUTED if wrong else INK
        ico = (f'<span class="ico" style="border:3px solid {MUTED};color:{MUTED}">✕</span>' if wrong else
               f'<span class="ico" style="background:{INK};color:#fff">✓</span>')
        return (f'<div class="cmp" style="top:{top}px"><div class="lab" style="color:{color}">'
                f'{part.get("label", "Errado" if wrong else "Certo")}{ico}</div>'
                f'<div class="txt" style="color:{color}">{part["text"]}</div>{pic}</div>')
    return f"""{top(n, total, spec['handle'])}
{half(s['wrong'], 150, True)}
<div style="position:absolute;top:680px;left:0;right:0;height:2px;background:#d9d6cf"></div>
{half(s['right'], 730, False)}"""


def panorama_layer(spec, total, cache):
    """Foto larga que atravessa a faixa visual de todos os slides de conteúdo."""
    pano = spec.get("panorama")
    if not pano:
        return ""
    first, last = spec.get("panorama_slides", [2, total - 1])
    x0 = (first - 1) * W + 88
    x1 = (last - 1) * W + W - 88
    return (f'<div style="position:absolute;top:{BAND_TOP}px;left:{x0}px;width:{x1-x0}px;height:{BAND_H}px;'
            f'background:url({photo(pano, cache)}) center/cover;filter:saturate(.75);border-radius:26px;z-index:0"></div>')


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
                "final": lambda: final(s, n, total, spec)}[s["type"]]()
        panels.append(f'<div class="s" style="left:{(n-1)*W}px;z-index:1">{body}</div>')
    doc = (f"<!DOCTYPE html><html><head><meta charset='utf-8'><style>{CSS}"
           f"html,body{{width:{total*W}px;height:{H}px}}</style></head><body>"
           f"{panorama_layer(spec, total, cache)}{''.join(panels)}</body></html>")
    (out / "carrossel.html").write_text(doc)
    (out / "meta.json").write_text(json.dumps({"total": total}))
    print(f"{total} slides ({spec['format']}) em {out/'carrossel.html'}")


if __name__ == "__main__":
    main()
