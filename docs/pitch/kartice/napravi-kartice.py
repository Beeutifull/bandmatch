"""Kartice za pristup demou (A4, 4 kartice). Sadrže lozinke: NE komitovati, NE objavljivati.

Upotreba:
  PYTHONPATH=<scratchpad>/pylib python3 napravi-kartice.py <gosti.json> <url-aplikacije> <izlaz.html>

<gosti.json> je isti JSON kao DEMO_GUESTS. Četvrta kartica je nalog škole (skola@bandmatch.test).
QR kod vodi na prijavu sa već upisanim emailom i lozinkom, gost samo klikne „Prijavi se“.
Pored kartica, u folder izlaza upisuje i qr-<email>.svg za slajd u prezentaciji.
QR kod se pravi lokalno (biblioteka qrcode), ništa se ne šalje spoljnim servisima.
"""

import html
import io
import json
import os
import sys
from urllib.parse import urlencode

import qrcode
import qrcode.image.svg

ULOGE = {"VOCAL": "Vokal", "GUITAR": "Gitara", "BEGINNER_DRUMS": "Bubnjevi, početnik"}


def qr_svg(url: str) -> str:
    img = qrcode.make(url, image_factory=qrcode.image.svg.SvgPathImage, box_size=10, border=1)
    buf = io.BytesIO()
    img.save(buf)
    svg = buf.getvalue().decode()
    return svg[svg.index("<svg") :]


def login_link(url: str, email: str, lozinka: str) -> str:
    """Link koji na /prijava popunjava email i lozinku (radi samo za @bandmatch.test)."""
    return url.rstrip("/") + "/prijava?" + urlencode({"email": email, "lozinka": lozinka})


def kartica(naslov: str, ime: str, uloga: str, email: str, lozinka: str, url: str) -> str:
    e = html.escape
    login = url.rstrip("/") + "/prijava"
    return f"""
<div class="k">
  <div class="top"><span class="logo">BandMatch</span><span class="tag">{e(naslov)}</span></div>
  <h2>{e(ime)}</h2><p class="uloga">{e(uloga)}</p>
  <div class="row">
    <dl>
      <dt>Adresa</dt><dd>{e(login)}</dd>
      <dt>Email</dt><dd class="mono">{e(email)}</dd>
      <dt>Lozinka</dt><dd class="mono">{e(lozinka)}</dd>
    </dl>
    <div class="qr">{qr_svg(login_link(url, email, lozinka))}</div>
  </div>
</div>"""


def main() -> None:
    gosti_path, url, out = sys.argv[1], sys.argv[2], sys.argv[3]
    gosti = json.load(open(gosti_path, encoding="utf-8"))
    kartice = [
        kartica("Muzičar", g["name"], ULOGE.get(g["role"], g["role"]), g["email"], g["password"], url)
        for g in gosti
    ]
    kartice.append(
        kartica("Škola", "SuperVoice tim", "Panel škole: kodovi i polaznici", "skola@bandmatch.test", "Demo123!", url)
    )
    page = f"""<!doctype html><html lang="sr"><head><meta charset="utf-8"><title>Kartice za demo</title>
<style>
@page {{ size: A4; margin: 12mm; }}
* {{ box-sizing: border-box; margin: 0; }}
body {{ font-family: -apple-system, "Segoe UI", Arial, sans-serif; color: #1a1426; background: #fff; }}
.grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 8mm; }}
.k {{ border: 1.5px dashed #9b8fb0; border-radius: 4mm; padding: 6mm; height: 128mm; display: flex; flex-direction: column; gap: 3mm; break-inside: avoid; }}
.top {{ display: flex; justify-content: space-between; align-items: center; }}
.logo {{ font-weight: 800; color: #7c3aed; font-size: 14pt; }}
.tag {{ font-size: 9pt; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; background: #f3ecfb; color: #7c3aed; padding: 1mm 3mm; border-radius: 10mm; }}
h2 {{ font-size: 18pt; margin-top: 4mm; }}
.uloga {{ color: #6b5f80; font-size: 11pt; }}
.row {{ display: flex; flex-direction: column; gap: 4mm; margin-top: auto; }}
dt {{ font-size: 8pt; text-transform: uppercase; letter-spacing: .08em; color: #8d80a3; margin-top: 2mm; }}
dd {{ font-size: 11pt; font-weight: 600; word-break: break-all; }}
.mono {{ font-family: ui-monospace, Menlo, monospace; }}
.qr {{ width: 34mm; height: 34mm; align-self: flex-end; }}
.qr svg {{ width: 100%; height: 100%; }}
</style></head><body><div class="grid">{"".join(kartice)}</div></body></html>"""
    open(out, "w", encoding="utf-8").write(page)
    # Posebni QR kodovi za slajd "Probajte sami" (sadrže lozinke: ne komitovati).
    folder = os.path.dirname(os.path.abspath(out))
    svi = [(g["email"], g["password"]) for g in gosti] + [("skola@bandmatch.test", "Demo123!")]
    for email, lozinka in svi:
        ime = "qr-" + email.split("@")[0] + ".svg"
        open(os.path.join(folder, ime), "w", encoding="utf-8").write(qr_svg(login_link(url, email, lozinka)))
    print(f"kartice: {len(kartice)} → {out}")


if __name__ == "__main__":
    main()
