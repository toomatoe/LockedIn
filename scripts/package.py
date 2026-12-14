"""Create a reproducible archive from the extension files only."""
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
app = root / "app"
manifest = json.loads((app / "manifest.json").read_text())
files = {"manifest.json", "core.js", "desk.js", "style.css", "lake.webp",
         manifest["side_panel"]["default_path"], manifest["background"]["service_worker"],
         *manifest["icons"].values()}
with ZipFile(root / "LockedIn.zip", "w") as archive:
    for filename in sorted(files):
        info = ZipInfo(filename)
        info.external_attr = 0o100644 << 16
        archive.writestr(info, (app / filename).read_bytes(), compress_type=ZIP_DEFLATED)
print("Packaged LockedIn", manifest["version"])
