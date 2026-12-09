#!/usr/bin/env python3
"""Set the guided-search discount code for the In-person visit.

Usage:  python3 i18n/set_promo.py CODIGO [https://buy.stripe.com/...]
Then:   python3 i18n/build.py

The 30 EUR payment link is stored encrypted with the code (i18n/promo.json),
so the code itself never appears in the repo or on the website, and the link
can only be read by someone who types the right code on the visit form.
Codes: letters and numbers only; upper/lower case and spaces don't matter.
"""
import hashlib, json, re, secrets, sys
from pathlib import Path

if len(sys.argv) < 2:
    sys.exit(__doc__)
code = re.sub(r"\s+", "", sys.argv[1]).upper()
if not re.fullmatch(r"[A-Z0-9]{4,40}", code):
    sys.exit("El código solo puede tener letras y números (4-40).")
link = sys.argv[2].strip() if len(sys.argv) > 2 else ""
if link and not link.startswith("https://buy.stripe.com/"):
    sys.exit("El enlace debe empezar por https://buy.stripe.com/")

plain = ("CONFIRMAD|" + link).encode()
salt = secrets.token_hex(8)
stream = b"".join(
    hashlib.sha256("{}|{}|{}".format(salt, code, i).encode()).digest()
    for i in range((len(plain) + 31) // 32)
)
blob = bytes(a ^ b for a, b in zip(plain, stream)).hex()
out = Path(__file__).resolve().parent / "promo.json"
out.write_text(json.dumps({
    "_comment": "Generado por i18n/set_promo.py. No editar a mano.",
    "salt": salt, "blob": blob,
}, indent=2) + "\n", encoding="utf-8")
print("promo.json actualizado ({}).".format("con enlace" if link else "sin enlace todavía: el pago irá por WhatsApp"))
