#!/usr/bin/env python3
"""Validate the static Bedtimexploit site before GitHub Pages publication."""
from __future__ import annotations

import json
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
ERRORS: list[str] = []
HTML_FILES = sorted(ROOT.glob("*.html"))


class SiteParser(HTMLParser):
    def __init__(self, page: Path) -> None:
        super().__init__(convert_charrefs=True)
        self.page = page
        self.ids: set[str] = set()
        self.refs: list[tuple[str, str]] = []
        self.jsonld_depth = 0
        self.jsonld: list[str] = []
        self.current_jsonld: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        for attr in ("id", "name"):
            if values.get(attr):
                self.ids.add(values[attr] or "")
        for attr in ("href", "src"):
            value = values.get(attr)
            if value:
                self.refs.append((attr, value.strip()))
        if tag == "script" and values.get("type", "").lower() == "application/ld+json":
            self.jsonld_depth += 1
            self.current_jsonld = []

    def handle_data(self, data: str) -> None:
        if self.jsonld_depth:
            self.current_jsonld.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag == "script" and self.jsonld_depth:
            self.jsonld_depth -= 1
            self.jsonld.append("".join(self.current_jsonld))
            self.current_jsonld = []


def check_reference(page: Path, value: str, known_ids: set[str]) -> None:
    if value.startswith(("#", "//")):
        if value.startswith("#") and unquote(value[1:]) not in known_ids:
            ERRORS.append(f"{page.relative_to(ROOT)}: missing fragment #{unquote(value[1:])}")
        return
    parsed = urlsplit(value)
    if parsed.scheme or not parsed.path:
        return
    target_path = unquote(parsed.path)
    target = (ROOT / target_path.lstrip("/")) if target_path.startswith("/") else (page.parent / target_path)
    target = target.resolve()
    if ROOT not in target.parents and target != ROOT:
        ERRORS.append(f"{page.relative_to(ROOT)}: reference escapes site root: {value}")
        return
    if target.is_dir():
        target = target / "index.html"
    if not target.is_file():
        ERRORS.append(f"{page.relative_to(ROOT)}: missing local {parsed.scheme or 'file'} target: {value}")
        return
    if parsed.fragment and target.suffix.lower() == ".html":
        target_parser = parsers.get(target)
        if target_parser and unquote(parsed.fragment) not in target_parser.ids:
            ERRORS.append(f"{page.relative_to(ROOT)}: {value} points to a missing fragment")


for required in ("index.html", "about.html", "writeups.html", "404.html", "style.css", "script.js", "CNAME", "robots.txt", "sitemap.xml", "site.webmanifest", "og-image.png"):
    if not (ROOT / required).is_file():
        ERRORS.append(f"required file missing: {required}")

cname = (ROOT / "CNAME").read_text(encoding="utf-8").strip()
if cname != "bedtimexploit.com":
    ERRORS.append(f"CNAME must contain exactly bedtimexploit.com (found {cname!r})")

parsers: dict[Path, SiteParser] = {}
for page in HTML_FILES:
    parser = SiteParser(page)
    try:
        parser.feed(page.read_text(encoding="utf-8"))
        parser.close()
    except Exception as exc:  # malformed HTML/parser errors
        ERRORS.append(f"{page.relative_to(ROOT)}: HTML parse failed: {exc}")
        continue
    parsers[page.resolve()] = parser
    for jsonld in parser.jsonld:
        try:
            json.loads(jsonld)
        except json.JSONDecodeError as exc:
            ERRORS.append(f"{page.relative_to(ROOT)}: invalid JSON-LD: {exc}")

for page, parser in parsers.items():
    for _attr, value in parser.refs:
        check_reference(page, value, parser.ids)

for manifest in sorted(ROOT.rglob("*.json")):
    try:
        json.loads(manifest.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        ERRORS.append(f"{manifest.relative_to(ROOT)}: invalid JSON: {exc}")

for xml_file in sorted(ROOT.rglob("*.xml")):
    try:
        ET.parse(xml_file)
    except (OSError, ET.ParseError) as exc:
        ERRORS.append(f"{xml_file.relative_to(ROOT)}: invalid XML: {exc}")

css = ROOT / "style.css"
if css.is_file():
    for raw in re.findall(r"url\((.*?)\)", css.read_text(encoding="utf-8"), flags=re.I):
        value = raw.strip().strip("\"'")
        if not value or value.startswith(("data:", "http:", "https:", "//", "#")):
            continue
        target = (ROOT / unquote(urlsplit(value).path)).resolve()
        if not target.is_file():
            ERRORS.append(f"style.css: missing local url() target: {value}")

if ERRORS:
    print("Static site validation failed:")
    for error in ERRORS:
        print(f"- {error}")
    sys.exit(1)

print(f"Static site validation passed: {len(HTML_FILES)} HTML pages, local links/fragments, JSON/JSON-LD, XML and bedtimexploit.com CNAME.")
