#!/usr/bin/env python3
"""Radar da semana para o @danieljennings.

Mostra, antes de escolher pautas:
  1. o que já saiu ou está pronto (temas das capas em carrossel-*/spec.json), para não repetir assunto;
  2. as fotos já usadas, para não repetir imagem;
  3. os posts que mais engajaram no perfil e os já agendados no Zernio;
  4. os melhores horários livres dos próximos N dias (best-time da conta, em horário de Brasília).

Uso: python3 radar.py [--dias 7] [--repo .]
"""
import argparse, glob, json, os, re, urllib.request
from datetime import datetime, timedelta, timezone

API = "https://zernio.com/api/v1"
BRT = timezone(timedelta(hours=-3))
DIAS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"]


def get(path):
    req = urllib.request.Request(API + path, headers={"Authorization": "Bearer dummy"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def limpa(html):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html)).strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dias", type=int, default=7)
    ap.add_argument("--repo", default=".")
    a = ap.parse_args()

    print("== JÁ FEITO (não repetir o assunto) ==")
    fotos = {}
    for spec in sorted(glob.glob(os.path.join(a.repo, "carrossel-*/spec.json"))):
        d = json.load(open(spec))
        pasta = os.path.basename(os.path.dirname(spec))
        capa = next((s for s in d["slides"] if s.get("type") == "cover"), {})
        print(f"- {pasta}: {limpa(capa.get('headline', ''))}")
        for s in d["slides"]:
            for f in [s.get("photo")] + [s.get(k, {}).get("photo") for k in ("wrong", "right")]:
                if f:
                    fotos.setdefault(f, pasta)
    print(f"\n== FOTOS JÁ USADAS ({len(fotos)}) ==")
    print(" ".join(sorted(fotos)))

    contas = get("/accounts").get("accounts", [])
    ig = next((c for c in contas if c.get("platform") == "instagram"), None)
    if not ig:
        print("\nInstagram não conectado no Zernio.")
        return
    print(f"\n== INSTAGRAM: {ig.get('username')} ativo={ig.get('isActive')} id={ig['_id']} ==")

    print("\n== O QUE MAIS ENGAJOU NO SEU PERFIL (últimos 20 posts) ==")
    recentes = get(f"/inbox/comments?platform=instagram&accountId={ig['_id']}&limit=20").get("data", [])
    for p in sorted(recentes, key=lambda p: -(p.get("likeCount", 0) + 3 * p.get("commentCount", 0)))[:5]:
        print(f"- {p.get('likeCount', 0):>3} curt. {p.get('commentCount', 0):>2} coment.  {p['permalink']}  "
              f"{(p.get('content') or '')[:60].replace(chr(10), ' ')!r}")

    ag = get("/posts?status=scheduled&limit=50").get("posts", [])
    ocupados = set()
    print("\n== JÁ AGENDADO ==")
    for p in ag:
        t = datetime.fromisoformat(p["scheduledFor"].replace("Z", "+00:00")).astimezone(BRT)
        ocupados.add(t.date())
        print(f"- {DIAS[t.weekday()]} {t:%d/%m %H:%M}  {(p.get('content') or '')[:60]!r}  ({p.get('_id')})")

    slots = get(f"/analytics/best-time?platform=instagram&accountId={ig['_id']}").get("slots", [])
    melhor = {}
    for s in slots:  # day_of_week 0 = segunda, hour em UTC
        utc = datetime(2026, 1, 5, tzinfo=timezone.utc) + timedelta(days=s["day_of_week"], hours=s["hour"])
        brt = utc.astimezone(BRT)
        if s["avg_engagement"] > melhor.get(brt.weekday(), (None, -1))[1]:
            melhor[brt.weekday()] = (brt.hour, s["avg_engagement"], s["post_count"])

    print(f"\n== MELHOR HORÁRIO LIVRE, PRÓXIMOS {a.dias} DIAS (Brasília) ==")
    agora = datetime.now(BRT)
    for i in range(a.dias):
        dia = (agora + timedelta(days=i)).date()
        if dia.weekday() not in melhor:
            print(f"- {DIAS[dia.weekday()]} {dia:%d/%m}: sem dado de horário")
            continue
        h, eng, n = melhor[dia.weekday()]
        quando = datetime(dia.year, dia.month, dia.day, h, tzinfo=BRT)
        estado = "OCUPADO" if dia in ocupados else ("já passou" if quando < agora else "livre")
        print(f"- {DIAS[dia.weekday()]} {dia:%d/%m} {h:02d}:00  engaj. médio {eng} ({n} post{'s' if n > 1 else ''})  {estado}")


if __name__ == "__main__":
    main()
