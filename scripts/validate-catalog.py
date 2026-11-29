#!/usr/bin/env python3
"""Validate Veylora's Wallhaven catalogue before it is copied into the APK."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOGUE = ROOT / "halation/catalog/wallhaven-catalog.json"
EXPECTED_DEFAULTS = {
    "categories": "100",
    "purity": "100",
    "resolutions": "3840x2160",
    "ratios": "16x9",
    "sorting": "relevance",
    "resultsPerPage": 24,
    "pagination": "all",
    "rotationIntervalMinutes": 15,
    "shuffleAcrossTitles": True,
    "noResolutionFallback": True,
    "deduplicateBy": "wallhavenId",
    "cacheMode": "progressive",
    "downloadOnStartup": False,
}

def fail(message):
    print(f"Catalogue validation failed: {message}", file=sys.stderr)
    raise SystemExit(1)

try:
    data = json.loads(CATALOGUE.read_text(encoding="utf-8"))
except (OSError, json.JSONDecodeError) as exc:
    fail(str(exc))

if data.get("schemaVersion") != 1:
    fail("schemaVersion must be 1")
if data.get("provider") != "Wallhaven":
    fail("provider must be Wallhaven")
if data.get("endpoint") != "https://wallhaven.cc/api/v1/search":
    fail("unexpected Wallhaven API endpoint")
if data.get("defaults") != EXPECTED_DEFAULTS:
    fail("wallpaper defaults changed; review the required 4K/SFW/16:9/15-minute policy")

titles = data.get("titles")
if not isinstance(titles, list) or not titles:
    fail("titles must be a non-empty array")

seen = set()
counts = {"film": 0, "tv": 0}
for index, item in enumerate(titles):
    if not isinstance(item, dict):
        fail(f"titles[{index}] must be an object")
    kind, title, query = item.get("type"), item.get("title"), item.get("query")
    if kind not in counts:
        fail(f"titles[{index}] has unsupported type {kind!r}")
    if not isinstance(title, str) or not title.strip():
        fail(f"titles[{index}] has an empty title")
    if not isinstance(query, str) or not query.strip():
        fail(f"titles[{index}] has an empty search query")
    key = (kind, title.strip().casefold())
    if key in seen:
        fail(f"duplicate {kind} title: {title}")
    seen.add(key)
    counts[kind] += 1

print(f"Catalogue valid: {len(titles)} unique titles ({counts['film']} films, {counts['tv']} TV series).")
