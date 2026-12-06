#!/usr/bin/env python3
"""Génère notes.json à partir de _notes/*.md (front matter simple). Usage : python scripts/build.py"""
import json, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
notes = []
for p in sorted((root / "_notes").glob("*.md")):
    m = re.match(r"---\n(.*?)\n---\n?(.*)", p.read_text(encoding="utf-8"), re.S)
    meta, body = {}, p.read_text(encoding="utf-8")
    if m:
        for line in m.group(1).splitlines():
            k, _, v = line.partition(":")
            meta[k.strip()] = v.split("#")[0].strip().strip('"\'')
        body = m.group(2)
    notes.append({"id": p.stem, "title": meta.get("title", p.stem), "category": meta.get("category", "Divers"),
                  "date": meta.get("date", ""), "draft": meta.get("draft", "").lower() == "true", "body": body.strip()})
(root / "notes.json").write_text(json.dumps(notes, ensure_ascii=False, indent=1), encoding="utf-8")
print(f"{len(notes)} notes -> notes.json")
