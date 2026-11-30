"""Build KuuKyaMal's static data from hand-written content.

Reads   content/{sources,strokes,drills}.json
Checks  enums (read straight from src/types/swim.ts so they can't drift),
        unique ids/slugs, every claim has a known source, cross-references.
Adds    TF-IDF top-N similar drills.
Writes  public/data/app-data.json and public/data/app-data-preview.json.

Exits with code 1 if any integrity check fails. No third-party packages.
"""

from __future__ import annotations

import json
import math
import re
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
OUT = ROOT / "public" / "data"
TYPES = ROOT / "src" / "types" / "swim.ts"
SIMILAR_N = 5
DATA_VERSION = 2


def load_enums() -> dict[str, set[str]]:
    """Parse `export const NAME = [ ... ] as const;` blocks from swim.ts."""
    text = TYPES.read_text(encoding="utf-8")
    enums = {}
    for name, body in re.findall(r"export const (\w+) = \[(.*?)\] as const", text, re.S):
        enums[name] = set(re.findall(r"'([^']+)'", body))
    required = {"LEVELS", "STROKE_KEYS", "BODY_AREAS", "MUSCLES", "GOALS", "GEAR", "BENEFIT_TOPICS", "GUIDE_KEYS", "PHASE_KINDS"}
    missing = required - enums.keys()
    if missing:
        sys.exit(f"Could not read enums {sorted(missing)} from {TYPES}")
    return enums


def read(name: str) -> list[dict]:
    return json.loads((CONTENT / name).read_text(encoding="utf-8"))


# ---------------------------------------------------------------- TF-IDF ---

TOKEN = re.compile(r"[a-z]+")
STOP = set("a an and the to of in on with your you for as is it or at by be from this that then each one".split())


def tokens(text: str) -> list[str]:
    return [t for t in TOKEN.findall(text.lower()) if t not in STOP and len(t) > 2]


def drill_text(d: dict) -> str:
    return " ".join([d["name"], d["stroke"], d["focus"], d["focus"], d["summary"], *d["steps"], *d["cues"], *d["gear"]])


def similar(drills: list[dict], n: int = SIMILAR_N) -> dict[str, list[str]]:
    docs = [Counter(tokens(drill_text(d))) for d in drills]
    df = Counter(term for doc in docs for term in doc)
    total = len(docs)
    vecs = []
    for doc in docs:
        v = {t: (c / sum(doc.values())) * math.log((1 + total) / (1 + df[t]) + 1) for t, c in doc.items()}
        norm = math.sqrt(sum(x * x for x in v.values())) or 1.0
        vecs.append({t: x / norm for t, x in v.items()})
    out = {}
    for i, d in enumerate(drills):
        scores = []
        for j, other in enumerate(drills):
            if i != j:
                s = sum(w * vecs[j].get(t, 0.0) for t, w in vecs[i].items())
                scores.append((s, other["slug"]))
        scores.sort(key=lambda x: (-x[0], x[1]))
        out[d["slug"]] = [slug for s, slug in scores[:n] if s > 0]
    return out


# ---------------------------------------------------------------- checks ---

def check(checks: list[dict], cid: str, problems: list[str], ok_detail: str) -> None:
    checks.append({
        "id": cid,
        "passed": not problems,
        "detail": ok_detail if not problems else "; ".join(problems[:10]) + (f" (+{len(problems) - 10} more)" if len(problems) > 10 else ""),
    })


def validate(strokes: list[dict], drills: list[dict], sources: list[dict], enums: dict[str, set[str]], guides: list[dict] | None = None) -> list[dict]:
    guides = guides or []
    checks: list[dict] = []
    source_ids = {s["id"] for s in sources}
    drill_slugs = {d["slug"] for d in drills}

    # unique ids / slugs
    probs = []
    for label, items, key in [("source", sources, "id"), ("stroke", strokes, "id"), ("stroke", strokes, "slug"),
                              ("drill", drills, "id"), ("drill", drills, "slug")]:
        dupes = [k for k, c in Counter(i[key] for i in items).items() if c > 1]
        probs += [f"duplicate {label} {key} '{k}'" for k in dupes]
    check(checks, "unique-ids-and-slugs", probs, f"{len(sources)} sources, {len(strokes)} strokes, {len(drills)} drills, all unique")

    # required fields present and non-empty
    probs = []
    for s in strokes:
        for f in ("id", "slug", "name", "summary", "firstSession"):
            if not str(s.get(f, "")).strip():
                probs.append(f"stroke {s.get('slug')}: empty {f}")
        if not s.get("steps"):
            probs.append(f"stroke {s['slug']}: no steps")
    for d in drills:
        for f in ("id", "slug", "name", "summary", "focus"):
            if not str(d.get(f, "")).strip():
                probs.append(f"drill {d.get('slug')}: empty {f}")
    for src in sources:
        for f in ("title", "short", "publisher", "url"):
            if not str(src.get(f, "")).strip():
                probs.append(f"source {src.get('id')}: empty {f}")
        if not str(src.get("url", "")).startswith("https://"):
            probs.append(f"source {src['id']}: url must be https")
    check(checks, "every-row-has-required-fields", probs, "all required fields present")

    # enums
    probs = []
    def enum(where: str, value: str, name: str) -> None:
        if value not in enums[name]:
            probs.append(f"{where}: '{value}' not in {name}")
    for s in strokes:
        w = f"stroke {s['slug']}"
        enum(w, s["level"], "LEVELS"); enum(w, s["key"], "STROKE_KEYS")
        for v in s["bodyAreas"]: enum(w, v, "BODY_AREAS")
        for v in s["goals"]: enum(w, v, "GOALS")
        for v in s["gear"]: enum(w, v, "GEAR")
        for v in s["muscles"]["primary"] + s["muscles"]["secondary"]: enum(w, v, "MUSCLES")
        for c in s["steps"] + s["benefits"] + s["safety"]:
            if c["depth"] not in ("basic", "deep"): probs.append(f"{w}: bad depth '{c['depth']}'")
        for c in s["steps"] + s["benefits"] + s["safety"] + s["mistakes"] + [s["muscles"]]:
            if c.get("status") not in ("draft", "verified"): probs.append(f"{w}: bad status '{c.get('status')}'")
    for d in drills:
        w = f"drill {d['slug']}"
        enum(w, d["level"], "LEVELS"); enum(w, d["stroke"], "STROKE_KEYS")
        for v in d["gear"]: enum(w, v, "GEAR")
    check(checks, "valid-enums", probs, "all levels, strokes, muscles, body areas, goals and gear are valid")

    # every claim has a known source
    probs = []
    def cites(where: str, ids: list[str]) -> None:
        if not ids:
            probs.append(f"{where}: no source")
        for i in ids:
            if i not in source_ids:
                probs.append(f"{where}: unknown source '{i}'")
    for s in strokes:
        for group in ("steps", "benefits", "safety"):
            for n, c in enumerate(s[group], 1):
                cites(f"stroke {s['slug']} {group}#{n}", c["sources"])
        for n, m in enumerate(s["mistakes"], 1):
            cites(f"stroke {s['slug']} mistakes#{n}", m["sources"])
        cites(f"stroke {s['slug']} muscles", s["muscles"]["sources"])
    for d in drills:
        cites(f"drill {d['slug']}", d["sources"])
    check(checks, "every-claim-has-source", probs, "every claim, mistake, muscle list and drill cites a known source")

    # cross-references
    probs = []
    for s in strokes:
        for slug in s["drillSlugs"]:
            if slug not in drill_slugs: probs.append(f"stroke {s['slug']}: unknown drill '{slug}'")
        for m in s["mistakes"]:
            if m.get("drillSlug") and m["drillSlug"] not in drill_slugs:
                probs.append(f"stroke {s['slug']}: mistake links unknown drill '{m['drillSlug']}'")
    for d in drills:
        for slug in d["relations"]["progressionOf"]:
            if slug not in drill_slugs: probs.append(f"drill {d['slug']}: progressionOf unknown '{slug}'")
    check(checks, "valid-cross-references", probs, "all drill links resolve")

    # MET sanity (Compendium values sit between ~1 and ~25)
    probs = []
    for s in strokes:
        met = s["met"]
        for k in ("recreational", "vigorous"):
            if k in met and not (1.0 <= met[k] <= 25.0):
                probs.append(f"stroke {s['slug']}: {k} MET {met[k]} out of range")
        has_value = "recreational" in met or "vigorous" in met
        if has_value and not met.get("compendiumCodes"):
            probs.append(f"stroke {s['slug']}: MET value without a Compendium code")
        if not has_value and met.get("compendiumCodes"):
            probs.append(f"stroke {s['slug']}: Compendium code but no MET value")
        for code in met.get("compendiumCodes", []):
            if not re.fullmatch(r"\d{5}", code): probs.append(f"stroke {s['slug']}: bad code '{code}'")
        if "recreational" in met and "vigorous" in met and met["recreational"] > met["vigorous"]:
            probs.append(f"stroke {s['slug']}: recreational MET above vigorous")
    check(checks, "valid-met-values", probs, "MET values in range and tied to Compendium codes (strokes with no Compendium entry show 'not measured')")

    # a claim can only be "verified" if every source it cites was actually opened
    probs = []
    opened = {s["id"] for s in sources if s.get("accessVerified")}
    items = [(f"stroke {s['slug']} {g}#{n}", c) for s in strokes for g in ("steps", "benefits", "safety", "mistakes")
             for n, c in enumerate(s[g], 1)]
    items += [(f"stroke {s['slug']} muscles", s["muscles"]) for s in strokes]
    items += [(f"drill {d['slug']}", d) for d in drills]
    items += [(f"guide {g['slug']} §{i}#{n}", c) for g in guides for i, sec in enumerate(g["sections"], 1) for n, c in enumerate(sec["claims"], 1)]
    for where, c in items:
        if c.get("status") == "verified":
            probs += [f"{where}: verified but cites unopened source '{i}'" for i in c["sources"] if i not in opened]
    check(checks, "verified-claims-use-opened-sources", probs, "every verified item cites only sources we actually read")

    # media: file exists under public/, alt text present, licence and credit complete
    probs = []
    for s in strokes:
        for n, m in enumerate(s.get("media", []), 1):
            w = f"stroke {s['slug']} media#{n}"
            if not (ROOT / "public" / m["src"]).is_file(): probs.append(f"{w}: missing file {m['src']}")
            if len(m.get("alt", "")) < 20: probs.append(f"{w}: alt text too short")
            if m.get("angle") not in ("side", "above", "front"): probs.append(f"{w}: bad angle")
            c = m.get("credit", {})
            for k in ("title", "author", "license", "licenseUrl", "url"):
                if not str(c.get(k, "")).strip(): probs.append(f"{w}: credit missing {k}")
            if c.get("license") and not c["license"].startswith(("CC BY", "CC0", "Public domain")):
                probs.append(f"{w}: licence '{c['license']}' is not an open licence we accept")
    total = sum(len(s.get("media", [])) for s in strokes)
    check(checks, "media-files-and-credits", probs, f"{total} media files present, with alt text and open-licence credits")

    # stroke phases: 3-6 per stroke, unique ids, valid kind, cited claim
    probs = []
    for s in strokes:
        ph = s.get("phases", [])
        if not 3 <= len(ph) <= 6: probs.append(f"stroke {s['slug']}: {len(ph)} phases (need 3-6)")
        ids = [p.get("id") for p in ph]
        if len(set(ids)) != len(ids): probs.append(f"stroke {s['slug']}: duplicate phase ids")
        for p in ph:
            if p.get("kind") not in enums["PHASE_KINDS"]: probs.append(f"stroke {s['slug']} phase {p.get('id')}: bad kind")
            c = p.get("claim", {})
            if not c.get("sources"): probs.append(f"stroke {s['slug']} phase {p.get('id')}: no source")
            for sid in c.get("sources", []):
                if sid not in source_ids: probs.append(f"stroke {s['slug']} phase {p.get('id')}: unknown source '{sid}'")
                elif c.get("status") == "verified" and sid not in {x["id"] for x in sources if x.get("accessVerified")}:
                    probs.append(f"stroke {s['slug']} phase {p.get('id')}: verified but cites unopened '{sid}'")
    check(checks, "stroke-phases-cited", probs, f"{sum(len(s.get('phases', [])) for s in strokes)} phases across {len(strokes)} strokes, all cited")

    # every stroke's benefits cover the four core topics
    probs = []
    core = ["fitness", "muscles", "joints", "suits"]
    for s in strokes:
        topics = [c.get("topic") for c in s["benefits"]]
        for t in topics:
            if t and t not in enums["BENEFIT_TOPICS"]: probs.append(f"stroke {s['slug']}: unknown benefit topic '{t}'")
        missing = [t for t in core if t not in topics]
        if missing: probs.append(f"stroke {s['slug']}: benefits missing {', '.join(missing)}")
    check(checks, "benefits-cover-core-topics", probs, f"all {len(strokes)} strokes cover fitness, muscles, joints and who it suits")

    # guides: valid keys, sections with cited claims, related links resolve
    probs = []
    stroke_slugs = {s["slug"] for s in strokes}
    seen = set()
    for g in guides:
        w = f"guide {g.get('slug')}"
        if g.get("slug") not in enums["GUIDE_KEYS"]: probs.append(f"{w}: slug not in GUIDE_KEYS")
        if g.get("slug") in seen: probs.append(f"{w}: duplicate")
        seen.add(g.get("slug"))
        if g.get("level") not in enums["LEVELS"]: probs.append(f"{w}: bad level")
        if len(g.get("sections", [])) < 2: probs.append(f"{w}: needs at least 2 sections")
        for i, sec in enumerate(g.get("sections", []), 1):
            if not sec.get("heading"): probs.append(f"{w} §{i}: no heading")
            if not sec.get("claims"): probs.append(f"{w} §{i}: no claims")
            for n, c in enumerate(sec.get("claims", []), 1):
                if not c.get("sources"): probs.append(f"{w} §{i}#{n}: no source")
                for sid in c.get("sources", []):
                    if sid not in source_ids: probs.append(f"{w} §{i}#{n}: unknown source '{sid}'")
                if c.get("status") not in ("draft", "verified"): probs.append(f"{w} §{i}#{n}: bad status")
                if c.get("depth") not in ("basic", "deep"): probs.append(f"{w} §{i}#{n}: bad depth")
        for slug in g.get("related", {}).get("strokes", []):
            if slug not in stroke_slugs: probs.append(f"{w}: related stroke '{slug}' not found")
        for slug in g.get("related", {}).get("drills", []):
            if slug not in drill_slugs: probs.append(f"{w}: related drill '{slug}' not found")
    missing = sorted(enums["GUIDE_KEYS"] - seen)
    if missing: probs.append(f"guides missing: {', '.join(missing)}")
    check(checks, "guides-complete-and-cited", probs, f"{len(guides)} guides, every claim cited, links resolve")

    # unused sources (warning-level but still reported)
    used = set()
    for s in strokes:
        used.update(s["muscles"]["sources"])
        for group in ("steps", "benefits", "safety", "mistakes"):
            for c in s[group]: used.update(c["sources"])
    for d in drills: used.update(d["sources"])
    for g in guides:
        for sec in g["sections"]:
            for c in sec["claims"]: used.update(c["sources"])
    unused = sorted(source_ids - used - {s["id"] for s in sources if s.get("usedFor")})
    check(checks, "no-unused-sources", [f"source '{u}' is never cited" for u in unused], "every source is cited at least once")

    return checks


def main() -> int:
    enums = load_enums()
    sources, strokes, drills = read("sources.json"), read("strokes.json"), read("drills.json")
    guides = read("guides.json") if (CONTENT / "guides.json").exists() else []
    checks = validate(strokes, drills, sources, enums, guides)

    sims = similar(drills)
    for d in drills:
        d["similarSlugs"] = sims[d["slug"]]

    now = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    app = {"generatedAt": now, "version": DATA_VERSION, "strokes": strokes, "drills": drills, "guides": guides, "sources": sources, "checks": checks}
    preview = {
        "generatedAt": now,
        "strokes": [{k: s[k] for k in ("slug", "name", "level", "summary", "met", "bodyAreas")} for s in strokes],
        "drills": [{k: d[k] for k in ("slug", "name", "stroke", "level", "focus")} for d in drills],
    }

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "app-data.json").write_text(json.dumps(app, ensure_ascii=False, indent=1), encoding="utf-8")
    (OUT / "app-data-preview.json").write_text(json.dumps(preview, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    claims = [c for s in strokes for g in ("steps", "benefits", "safety", "mistakes") for c in s[g]]
    claims += [s["muscles"] for s in strokes] + drills
    claims += [c for g in guides for sec in g["sections"] for c in sec["claims"]]
    claims += [p["claim"] for s in strokes for p in s.get("phases", [])]
    verified = sum(c["status"] == "verified" for c in claims)
    for c in checks:
        print(f"  {'PASS' if c['passed'] else 'FAIL'}  {c['id']}: {c['detail']}")
    print(f"Wrote {len(strokes)} strokes, {len(drills)} drills, {len(sources)} sources to {OUT.relative_to(ROOT)}")
    print(f"Claims: {len(claims)} total, {verified} verified, {len(claims) - verified} draft")
    return 0 if all(c["passed"] for c in checks) else 1


if __name__ == "__main__":
    sys.exit(main())
