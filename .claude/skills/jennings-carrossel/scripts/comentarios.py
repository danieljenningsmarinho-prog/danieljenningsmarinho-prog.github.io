#!/usr/bin/env python3
"""Comentários do Instagram @danieljennings pelo Zernio.

Listar (só leitura): os posts recentes com comentário e os comentários que ainda não têm resposta do Daniel.
  python3 comentarios.py [--posts 15]

Responder (só depois de o Daniel aprovar o texto):
  python3 comentarios.py --responder <postId> <commentId> "texto da resposta"
"""
import argparse, json, urllib.request

API = "https://zernio.com/api/v1"


def req(path, body=None):
    r = urllib.request.Request(API + path, method="POST" if body else "GET",
                               data=json.dumps(body).encode() if body else None,
                               headers={"Authorization": "Bearer dummy", "Content-Type": "application/json"})
    with urllib.request.urlopen(r, timeout=30) as resp:
        return json.load(resp)


def conta():
    ig = next((c for c in req("/accounts").get("accounts", []) if c.get("platform") == "instagram"), None)
    if not ig or not ig.get("isActive"):
        raise SystemExit("Instagram inativo no Zernio: reconecte antes (ver seção 7 da skill).")
    return ig["_id"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--posts", type=int, default=15)
    ap.add_argument("--responder", nargs=3, metavar=("POST_ID", "COMMENT_ID", "TEXTO"))
    a = ap.parse_args()
    acc = conta()

    if a.responder:
        pid, cid, texto = a.responder
        print(json.dumps(req(f"/inbox/comments/{pid}", {"accountId": acc, "message": texto, "commentId": cid}),
                         ensure_ascii=False)[:300])
        return

    posts = req(f"/inbox/comments?platform=instagram&accountId={acc}&limit={a.posts}").get("data", [])
    for p in posts:
        if not p.get("commentCount"):
            continue
        print(f"\n== {p['permalink']}  ({p['commentCount']} coment., {p.get('likeCount', 0)} curt.)  postId={p['id']}")
        print("   " + (p.get("content") or "")[:80].replace("\n", " "))
        for c in req(f"/inbox/comments/{p['id']}?accountId={acc}").get("comments", []):
            if c.get("from", {}).get("isOwner"):
                continue
            respondido = any(r.get("from", {}).get("isOwner") for r in c.get("replies", []))
            marca = "ok " if respondido else "SEM RESPOSTA"
            print(f"   [{marca}] @{c.get('from', {}).get('username')}: {c.get('message', '')[:120]!r}  commentId={c['id']}")


if __name__ == "__main__":
    main()
