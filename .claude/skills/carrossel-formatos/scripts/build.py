#!/usr/bin/env python3
"""Monta um carrossel 1080x1350 como UMA tela larga (N x 1080) e depois fatia em slides.

Assim os formatos que dependem de continuidade funcionam de verdade:
  - cena-continua: uma foto larga atravessa a faixa visual de todos os slides;
  - linha: um traço contínuo corre de slide em slide e termina no último;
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

CSS = f"""
@import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;700;800&family=JetBrains+Mono:wght@400;500&display=swap');
*{{margin:0;padding:0;box-sizing:border-box}}
body{{background:{PAPER};color:{INK};font-family:Inter,sans-serif;position:relative;overflow:hidden}}
.acc{{color:{ACC}}} i{{font-style:italic}} b{{font-weight:800;color:{INK}}}
.s{{position:absolute;top:0;width:{W}px;height:{H}px}}
.top{{position:absolute;top:70px;left:88px;right:88px;display:flex;justify-content:space-between;font-family:'JetBrains Mono';font-size:25px;letter-spacing:6px;color:#55524d;z-index:5}}
.top .h{{letter-spacing:0;font-family:Inter;font-size:26px;color:{INK};font-weight:500}}
.kick{{position:absolute;top:168px;width:100%;text-align:center;font-family:'JetBrains Mono';font-size:24px;letter-spacing:7px;color:{ACC}}}
.title{{position:absolute;top:210px;left:40px;right:40px;text-align:center;font-family:'Instrument Serif';line-height:1;color:{ACC};letter-spacing:-1px;white-space:nowrap}}
.rule{{position:absolute;top:350px;left:50%;width:200px;margin-left:-100px;height:2px;background:#d9d6cf}}
.band{{position:absolute;top:{BAND_TOP}px;left:88px;right:88px;height:{BAND_H}px;border-radius:26px;overflow:hidden}}
.band.card{{background:#fff;box-shadow:0 18px 50px rgba(0,0,0,.08)}}
.band img{{width:100%;height:100%;object-fit:cover;filter:saturate(.75) contrast(1.02)}}
.tag{{position:absolute;left:28px;top:24px;background:#fff;border-radius:40px;padding:10px 20px;font-family:'JetBrains Mono';font-size:19px;letter-spacing:3px;display:flex;align-items:center;gap:10px;z-index:3}}
.tag:before{{content:'';width:12px;height:12px;border-radius:50%;background:{ACC}}}
.note{{position:absolute;left:44px;right:44px;font-family:'Instrument Serif';font-size:46px;line-height:1.08;z-index:3}}
.cap{{position:absolute;top:842px;width:100%;text-align:center;font-family:'JetBrains Mono';font-size:18px;letter-spacing:5px;color:#8f8b84}}
.items{{position:absolute;top:905px;left:88px;right:88px}}
.it{{display:flex;align-items:center;gap:30px;margin-bottom:34px;font-size:34px;line-height:1.3;color:#2a2826}}
.it .n{{flex:0 0 78px;height:78px;border:2px solid #efb9a4;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:'Instrument Serif';font-style:italic;font-size:42px;color:{ACC}}}
.mono{{font-family:'JetBrains Mono';letter-spacing:5px;color:#8f8b84}}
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


def cover(s, handle):
    return f"""<div class="top" style="justify-content:center"><span class="h">{handle}</span></div>
<div style="position:absolute;top:{s.get('top',300)}px;left:60px;right:60px;text-align:center;font-family:'Instrument Serif';font-size:{s.get('size',112)}px;line-height:1;letter-spacing:-1.5px">{s['headline']}</div>
<div style="position:absolute;top:{s.get('sub_top',800)}px;left:60px;right:60px;text-align:center;font-family:'Instrument Serif';font-size:58px;color:#2a2826">{s.get('subtitle','')}</div>
<div class="mono" style="position:absolute;bottom:90px;width:100%;text-align:center;font-size:22px;letter-spacing:6px">{s.get('footer','ARRASTA →')}</div>"""


def band(s, spec, cache):
    """Faixa visual do slide. Em cena-continua e linha a faixa fica transparente:
    o que aparece é a camada contínua desenhada por baixo/por cima."""
    tag = f'<div class="tag">{s["tag"]}</div>' if s.get("tag") else ""
    note = ""
    if s.get("note"):
        pos = "top:90px" if s.get("note_pos", "top") == "top" else "bottom:40px"
        note = f'<div class="note" style="{pos}">{s["note"]}</div>'
    if s.get("phrase"):                                    # zoom progressivo
        return f'<div class="band card">{tag}<div class="phrase" style="font-size:{s.get("zoom",60)}px"><span>{s["phrase"]}</span></div></div>'
    if spec["format"] in ("cena-continua", "linha") and not s.get("photo"):
        cls = "band" if spec["format"] == "cena-continua" else "band card"
        return f'<div class="{cls}" style="background:{"transparent" if cls=="band" else "#fff"}">{tag}{note}</div>'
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


def line_layer(spec, total):
    """Traço tracejado contínuo que passa por todos os slides e termina num ponto no último."""
    if spec["format"] != "linha":
        return ""
    end_slide = spec.get("line_end_slide", total)
    x_end = (end_slide - 1) * W + spec.get("line_end_x", 540)
    y_end = spec.get("line_end_y", 760)
    # nasce embaixo da capa (perto do "ARRASTA"), sobe para a faixa visual,
    # ondula pela parte de baixo da faixa (as notas ficam no alto) e desce até o ponto final
    band_y = lambda k: BAND_TOP + BAND_H * (0.68 + 0.14 * math.sin(k))
    start = (W / 2 + 120, H - 130)
    pts, steps = [start], 24
    for i in range(1, steps + 1):                       # capa -> faixa do slide 2
        t = i / steps
        x = start[0] + (W + 88 - start[0]) * (1 - (1 - t) ** 2)   # anda para o lado primeiro
        y = start[1] + (band_y(0) - start[1]) * t ** 2              # e só sobe perto da borda
        pts.append((x, y))
    x, k = W + 88, 0.0
    stop = x_end - 260
    while x < stop:                                     # onda pelos slides do miolo
        x += 30; k += 0.18
        pts.append((x, band_y(k)))
    last = pts[-1]
    for i in range(1, steps + 1):                       # pousa no ponto do último slide
        t = i / steps
        pts.append((last[0] + (x_end - last[0]) * t, last[1] + (y_end - last[1]) * t * t))
    d = "M" + " L".join(f"{px:.0f} {py:.0f}" for px, py in pts)
    return (f'<svg style="position:absolute;left:0;top:0;z-index:4;pointer-events:none" width="{total*W}" height="{H}">'
            f'<path d="{d}" fill="none" stroke="{ACC}" stroke-width="5" stroke-dasharray="16 12" stroke-linecap="round"/>'
            f'<circle cx="{x_end}" cy="{y_end}" r="18" fill="{ACC}"/></svg>')


def main():
    spec = json.loads(pathlib.Path(sys.argv[1]).read_text())
    out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
    spec.setdefault("handle", "@danieljennings")
    cache = out / ".fotos"
    slides = spec["slides"]; total = len(slides)
    panels = []
    for n, s in enumerate(slides, 1):
        body = {"cover": lambda: cover(s, spec["handle"]),
                "step": lambda: step(s, n, total, spec, cache),
                "final": lambda: final(s, n, total, spec)}[s["type"]]()
        panels.append(f'<div class="s" style="left:{(n-1)*W}px;z-index:1">{body}</div>')
    doc = (f"<!DOCTYPE html><html><head><meta charset='utf-8'><style>{CSS}"
           f"html,body{{width:{total*W}px;height:{H}px}}</style></head><body>"
           f"{panorama_layer(spec, total, cache)}{''.join(panels)}{line_layer(spec, total)}</body></html>")
    (out / "carrossel.html").write_text(doc)
    (out / "meta.json").write_text(json.dumps({"total": total}))
    print(f"{total} slides ({spec['format']}) em {out/'carrossel.html'}")


if __name__ == "__main__":
    main()
