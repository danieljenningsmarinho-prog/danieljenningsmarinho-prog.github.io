#!/usr/bin/env python3
"""Busca fotos que combinam com o texto de cada slide (Pexels).

1. No spec.json, ponha em cada slide que precisa de foto um campo "busca": a CENA que o texto descreve,
   em inglês, concreta (quem, onde, fazendo o quê). Ex.: título "Às 22h, o cliente pergunta o preço"
   → "busca": "woman texting on phone in bed at night".
2. Buscar candidatas (gera <pasta>/busca.jpg: cada linha = texto do slide + 6 fotos numeradas):
     python3 fotos.py <pasta>
3. Olhar busca.jpg e escolher, para cada slide, a foto que mostra o que o texto diz:
     python3 fotos.py <pasta> --escolher 2:3 4:1      (slide 2 → candidata 3; slide 4 → candidata 1)
   Grava a URL em "photo" no spec.json e avisa se a foto já foi usada em outro carrossel.

Chave: a API do Pexels (gratuita, pexels.com/api) precisa da chave no cabeçalho Authorization.
Ela vem do segredo de rede do ambiente (api.pexels.com) ou da variável PEXELS_API_KEY.
"""
import argparse, glob, json, os, re, sys, textwrap, urllib.parse, urllib.request
from PIL import Image, ImageDraw, ImageFont

API = "https://api.pexels.com/v1/search"
FONTE = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


def busca(q, n=6, orient=None):
    params = {"query": q, "per_page": n}
    if orient:
        params["orientation"] = orient
    req = urllib.request.Request(API + "?" + urllib.parse.urlencode(params),
                                 headers={"Authorization": os.environ.get("PEXELS_API_KEY", "dummy"),
                                          "User-Agent": "jennings-carrossel/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r).get("photos", [])
    except urllib.error.HTTPError as e:
        if e.code in (401, 403):
            sys.exit("Pexels recusou (sem chave). Adicione a chave em Network secrets do ambiente "
                     "(host api.pexels.com, cabeçalho Authorization, sem prefixo) ou em PEXELS_API_KEY.")
        raise


def texto_do_slide(s):
    partes = [s.get(k, "") for k in ("kick", "title", "headline", "message", "caption")]
    partes += s.get("items", [])
    t = " · ".join(p for p in partes if p)
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", t)).strip()


def fotos_usadas(repo, pasta_atual):
    usadas = {}
    for spec in glob.glob(os.path.join(repo, "carrossel-*/spec.json")):
        if os.path.abspath(os.path.dirname(spec)) == os.path.abspath(pasta_atual):
            continue
        for s in json.load(open(spec))["slides"]:
            for f in [s.get("photo")] + [s.get(k, {}).get("photo") for k in ("wrong", "right")]:
                if f:
                    usadas[f] = os.path.basename(os.path.dirname(spec))
    return usadas


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pasta")
    ap.add_argument("--escolher", nargs="*")
    ap.add_argument("--todas", action="store_true", help="buscar também slides que já têm photo")
    ap.add_argument("--repo", default=".")
    a = ap.parse_args()
    spec_p = os.path.join(a.pasta, "spec.json")
    spec = json.load(open(spec_p))
    cand_p = os.path.join(a.pasta, ".busca", "candidatos.json")

    if a.escolher:
        cand = json.load(open(cand_p))
        usadas = fotos_usadas(a.repo, a.pasta)
        for par in a.escolher:
            n, k = (int(x) for x in par.split(":"))
            foto = cand[str(n)][k - 1]
            url = foto["src"]["original"] + "?auto=compress&w=2000"
            ja = next((p for f, p in usadas.items() if str(foto["id"]) in f), None)
            if ja:
                print(f"AVISO: slide {n}: essa foto já foi usada em {ja}. Escolha outra.")
                continue
            spec["slides"][n - 1]["photo"] = url
            spec["slides"][n - 1]["photo_credit"] = f"{foto['photographer']} / Pexels"
            print(f"slide {n} ← {foto.get('alt') or foto['url']}")
        json.dump(spec, open(spec_p, "w"), ensure_ascii=False, indent=2)
        return

    os.makedirs(os.path.dirname(cand_p), exist_ok=True)
    fonte = ImageFont.truetype(FONTE, 17)
    fonte_n = ImageFont.truetype(FONTE, 28)
    linhas, cand = [], {}
    for n, s in enumerate(spec["slides"], 1):
        q = s.get("busca")
        if not q or (s.get("photo") and not a.todas):
            continue
        fotos = busca(q, 6, s.get("orientacao"))
        cand[str(n)] = fotos
        linha = Image.new("RGB", (330 + 6 * 250, 230), "white")
        d = ImageDraw.Draw(linha)
        d.text((10, 8), f"SLIDE {n}", font=fonte_n, fill="#b5401a")
        txt = textwrap.fill(texto_do_slide(s), 34)[:420]
        d.text((10, 48), txt + f"\n\nbusca: {q}", font=fonte, fill="black")
        for k, f in enumerate(fotos, 1):
            dest = os.path.join(a.pasta, ".busca", f"s{n}_{k}.jpg")
            urllib.request.urlretrieve(f["src"]["medium"], dest)
            im = Image.open(dest).convert("RGB")
            im.thumbnail((240, 200))
            x = 330 + (k - 1) * 250
            linha.paste(im, (x, 10))
            d.rectangle([x, 10, x + 34, 46], fill="#151413")
            d.text((x + 9, 12), str(k), font=fonte_n, fill="white")
        linhas.append(linha)
    if not linhas:
        sys.exit('Nenhum slide com "busca" (e sem photo). Ponha "busca" nos slides.')
    json.dump(cand, open(cand_p, "w"))
    folha = Image.new("RGB", (linhas[0].width, 230 * len(linhas)), "#e9e7e1")
    for i, l in enumerate(linhas):
        folha.paste(l, (0, i * 230))
    folha.save(os.path.join(a.pasta, "busca.jpg"), quality=85)
    print(f"{len(linhas)} slides → {os.path.join(a.pasta, 'busca.jpg')}")


if __name__ == "__main__":
    main()
