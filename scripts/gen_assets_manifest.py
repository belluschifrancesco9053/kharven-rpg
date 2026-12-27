#!/usr/bin/env python3
"""Genera assets/manifest.json con l'elenco esatto dei file presenti in assets/.
Uso: python3 scripts/gen_assets_manifest.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
MANIFEST = ASSETS / "manifest.json"


def main():
    for folder in ("maps", "enemies"):
        (ASSETS / folder).mkdir(parents=True, exist_ok=True)
    files = []
    for p in ASSETS.rglob("*"):
        if not p.is_file() or p == MANIFEST:
            continue
        rel = p.relative_to(ASSETS)
        if any(part.startswith(".") for part in rel.parts):
            continue
        files.append(p.relative_to(ROOT).as_posix())
    files.sort()
    data = {"version": 1, "files": files}
    MANIFEST.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"assets/manifest.json: {len(files)} file")


if __name__ == "__main__":
    main()
