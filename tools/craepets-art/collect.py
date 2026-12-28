"""Combine independently rendered sheets into a single matching set before publishing."""
import hashlib
import json
from pathlib import Path
import shutil
import sys


def collect(root, dest):
    source = hashlib.sha1(Path(__file__).with_name("render.py").read_bytes()).hexdigest()[:12]
    files = []
    combined = None
    sheets = {}
    for group in ("blorb", "snorbit", "flarn", "twiggle", "puddlepop", "zibbit", "glimmr", "extras"):
        folder = root / ("sheets-" + group)
        header, raw = (folder / "manifest.js").read_text().split("window.CPArt = ")
        info = json.loads(raw.rstrip().rstrip(";"))
        parts = info.pop("sheets")
        if combined is None:
            combined = info
        if combined != info:
            raise ValueError(f"Frame layout mismatch for {group}")
        for name in (["egg", "petpets"] if group == "extras" else [group]):
            part = parts[name]
            if part["src"] != source:
                raise ValueError(f"Stale render for {name}")
            if group != "extras":
                for frame in info["frames"]:
                    if frame not in part["tiles"] or frame + "-id" not in part["tiles"]:
                        raise ValueError(f"Missing {name} pose or mask for {frame}")
            for filename in ([name + ".webp"] if name == "petpets" else [name + ".webp", name + "-id.webp"]):
                path = folder / filename
                if not path.exists() or not path.stat().st_size:
                    raise ValueError(f"Missing {path}")
                files.append(path)
            sheets[name] = part
    for path in files:
        shutil.copyfile(path, dest / path.name)
    combined["sheets"] = sheets
    (dest / "manifest.js").write_text(header + "window.CPArt = " + json.dumps(combined, indent=1, sort_keys=True) + ";\n")


if __name__ == "__main__":
    collect(Path(sys.argv[1]), Path(sys.argv[2]))
