#!/usr/bin/env python3
"""Builds store-ready zips in dist/, one per browser family.

The source manifest works unpacked in every browser. For the stores each zip
gets a manifest without the other family's keys, which avoids lint warnings:
- chromium (Chrome, Edge, Brave, Opera, Vivaldi): service_worker background,
  no browser_specific_settings.
- firefox: background.scripts (event page), no service_worker.

Usage: python3 scripts/package.py
"""

import json
import os
import zipfile

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
INCLUDE = ["_locales", "icons", "src"]


def manifest_for(target, manifest):
    m = json.loads(json.dumps(manifest))
    background = m["background"]
    if target == "chromium":
        background.pop("scripts", None)
        m.pop("browser_specific_settings", None)
    else:
        background.pop("service_worker", None)
    return m


def files():
    for folder in INCLUDE:
        for base, _dirs, names in os.walk(os.path.join(ROOT, folder)):
            for name in sorted(names):
                path = os.path.join(base, name)
                yield path, os.path.relpath(path, ROOT).replace(os.sep, "/")


def main():
    with open(os.path.join(ROOT, "manifest.json"), encoding="utf-8") as f:
        manifest = json.load(f)
    version = manifest["version"]
    dist = os.path.join(ROOT, "dist")
    os.makedirs(dist, exist_ok=True)

    for target in ("chromium", "firefox"):
        out = os.path.join(dist, f"polyglot-{version}-{target}.zip")
        with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as zf:
            zf.writestr("manifest.json", json.dumps(manifest_for(target, manifest), indent=2, ensure_ascii=False))
            zf.write(os.path.join(ROOT, "LICENSE"), "LICENSE")
            for path, arcname in files():
                zf.write(path, arcname)
        print("wrote", os.path.relpath(out, ROOT))


if __name__ == "__main__":
    main()
