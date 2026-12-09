#!/usr/bin/env python3
"""Publica um carrossel no Instagram pelo Zernio (credencial injetada pelo proxy da sessão).

Uso: python3 publish.py pasta legenda.txt [--dry-run] [--at 2026-12-10T08:00]
  --at agenda no horário de Brasília (America/Sao_Paulo) em vez de publicar agora.
  Para escolher o horário: GET /api/v1/analytics/best-time?platform=instagram&accountId=<id>
  (day_of_week 0=segunda; hour em UTC, Brasília = UTC-3).
- Confere em /api/v1/accounts a conta instagram ativa (o accountId muda a cada reconexão).
- Converte slideN.png em JPEG, faz presign + PUT de cada um, cria o post com publishNow
  e acompanha até "published" ou "failed".
Só rode depois que o Daniel aprovar a prévia e a legenda.
"""
import json, pathlib, subprocess, sys, time

API = "https://zernio.com/api/v1"
AUTH = ["-H", "Authorization: Bearer dummy"]   # o proxy troca pelo token real


def call(method, path, body=None):
    cmd = ["curl", "-s", "-X", method, API + path, *AUTH]
    if body is not None:
        cmd += ["-H", "Content-Type: application/json", "-d", json.dumps(body)]
    return json.loads(subprocess.run(cmd, capture_output=True, text=True, check=True).stdout)


def main():
    folder, caption_file = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    dry = "--dry-run" in sys.argv
    at = sys.argv[sys.argv.index("--at") + 1] if "--at" in sys.argv else None
    accs = call("GET", "/accounts")
    accs = accs.get("accounts", accs)
    ig = [a for a in accs if a.get("platform") == "instagram"]
    if not ig or not ig[0].get("isActive"):
        print("Instagram não está ativo no Zernio. Gere o link de reconexão com "
              "GET /api/v1/connect/instagram?profileId=<id> e peça ao Daniel para autorizar.")
        sys.exit(1)
    acc = ig[0].get("_id") or ig[0].get("id")
    print("conta:", ig[0].get("username"), acc)

    from PIL import Image
    pngs = sorted(folder.glob("slide*.png"), key=lambda p: int(p.stem[5:]))
    urls = []
    for p in pngs:
        jpg = p.with_suffix(".jpg")
        Image.open(p).convert("RGB").save(jpg, quality=93)
        if dry:
            continue
        pre = call("POST", "/media/presign", {"filename": jpg.name, "contentType": "image/jpeg"})
        subprocess.run(["curl", "-sf", "-X", "PUT", pre["uploadUrl"], "-H", "Content-Type: image/jpeg",
                        "--data-binary", f"@{jpg}"], check=True)
        urls.append(pre["publicUrl"])
        jpg.unlink()
    if dry:
        print(f"dry-run: {len(pngs)} slides prontos, nada enviado"); return

    body = {"content": caption_file.read_text().strip(),
            "mediaItems": [{"type": "image", "url": u} for u in urls],
            "platforms": [{"platform": "instagram", "accountId": acc}]}
    if at:
        body.update({"scheduledFor": at, "timezone": "America/Sao_Paulo", "publishNow": False})
    else:
        body["publishNow"] = True
    res = call("POST", "/posts", body)
    if "post" not in res:
        print("erro:", res); sys.exit(1)
    post = res["post"]
    pid = post["_id"]
    if at:
        print("agendado:", pid, post.get("status"), post.get("scheduledFor"), post.get("timezone")); return
    for _ in range(30):
        p = call("GET", f"/posts/{pid}").get("post", {})
        plats = p.get("platforms", [])
        st = plats[0].get("status") if plats else p.get("status")
        if st in ("published", "failed"):
            print(st, plats[0].get("platformPostUrl") or plats[0].get("errorMessage")); return
        time.sleep(10)
    print("ainda processando; confira GET /api/v1/posts/" + pid)


if __name__ == "__main__":
    main()
