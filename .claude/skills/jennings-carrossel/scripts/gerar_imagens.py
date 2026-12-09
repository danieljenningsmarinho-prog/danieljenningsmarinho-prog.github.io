#!/usr/bin/env python3
"""Gera com o Nano Banana (Gemini) a imagem de cada slide a partir do texto do slide.

No spec.json, ponha em cada slide que precisa de imagem um campo "gerar": a CENA que o texto descreve,
concreta (quem, onde, fazendo o quê, luz). O script junta o estilo da marca, chama a API, salva em
<pasta>/imagens/slideN.png e grava "photo" no spec. Slides que já têm a imagem gerada são pulados
(use --refazer 3 5 para gerar de novo).

  python3 gerar_imagens.py <pasta> [--modelo gemini-3.1-flash-image] [--refazer 2 4]

Chave: cabeçalho x-goog-api-key. Vem do segredo de rede do ambiente (generativelanguage.googleapis.com),
da variável GEMINI_API_KEY ou do arquivo indicado em GEMINI_API_KEY_FILE. Nunca grave a chave no repositório.
"""
import argparse, base64, json, os, sys, time, urllib.error, urllib.request

API = "https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent"
ESTILO = ("Fotografia editorial realista, como foto de revista de negócios. Pessoas e lugares do Brasil, "
          "naturais, sem pose de banco de imagem. Luz natural ou de ambiente, cores sóbrias com um toque âmbar quente, "
          "profundidade de campo rasa. SEM nenhum texto, letreiro legível, logotipo ou marca d'água na imagem. "
          "Deixe a metade de baixo da imagem com área mais calma (o texto do slide entra embaixo).")


def chave():
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"]
    f = os.environ.get("GEMINI_API_KEY_FILE")
    if f and os.path.exists(f):
        return open(f).read().strip()
    return "dummy"  # o proxy troca pelo segredo de rede, se houver


def gerar(prompt, proporcao, modelo, key):
    body = {"contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": proporcao}}}
    req = urllib.request.Request(API.format(m=modelo), data=json.dumps(body).encode(),
                                 headers={"x-goog-api-key": key, "Content-Type": "application/json"})
    for tent in range(3):
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                d = json.load(r)
            for p in d["candidates"][0]["content"]["parts"]:
                if "inlineData" in p:
                    return base64.b64decode(p["inlineData"]["data"])
            raise RuntimeError("resposta sem imagem: " + json.dumps(d)[:300])
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:300]
            if e.code in (429, 500, 503) and tent < 2:
                time.sleep(20 * (tent + 1)); continue
            sys.exit(f"Gemini {e.code}: {msg}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pasta")
    ap.add_argument("--modelo", default="gemini-3.1-flash-image")
    ap.add_argument("--refazer", nargs="*", type=int, default=[])
    a = ap.parse_args()
    spec_p = os.path.join(a.pasta, "spec.json")
    spec = json.load(open(spec_p))
    os.makedirs(os.path.join(a.pasta, "imagens"), exist_ok=True)
    key = chave()
    for n, s in enumerate(spec["slides"], 1):
        partes = [(None, s)] if s.get("gerar") else []
        if s.get("type") == "compare":
            partes = [(k, s[k]) for k in ("wrong", "right") if s[k].get("gerar")]
        for lado, alvo in partes:
            nome = f"slide{n}{'-' + lado if lado else ''}.png"
            dest = os.path.join(a.pasta, "imagens", nome)
            if os.path.exists(dest) and n not in a.refazer:
                alvo["photo"] = os.path.relpath(dest); continue
            # proporção pelo lugar onde a imagem entra
            prop = {"cover": "4:5", "final": "4:5"}.get(s["type"], "3:4" if lado else "3:2")
            extra = " Versão em preto e branco não é necessária." if lado else ""
            prompt = f"Cena: {alvo['gerar']}\n\nEstilo: {ESTILO}{extra}"
            print(f"slide {n}{' ' + lado if lado else ''}: gerando ({prop})…", flush=True)
            open(dest, "wb").write(gerar(prompt, prop, a.modelo, key))
            alvo["photo"] = os.path.relpath(dest)
    json.dump(spec, open(spec_p, "w"), ensure_ascii=False, indent=2)
    print("ok: imagens em", os.path.join(a.pasta, "imagens"))


if __name__ == "__main__":
    main()
