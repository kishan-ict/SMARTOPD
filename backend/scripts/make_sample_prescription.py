"""Generate a SYNTHETIC sample prescription image (Pillow) for demo/testing."""
import sys, os
from pathlib import Path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from PIL import Image, ImageDraw

def make(out: Path):
    img = Image.new("RGB", (900, 650), "white"); d = ImageDraw.Draw(img)
    lines = ["SMART OPD DEMO HOSPITAL (SYNTHETIC)", "Patient: Demo Patient   Date: 2026-01-01", "",
             "Complaints: fever, cough for 3 days", "Diagnosis: Fever", "",
             "Rx:", "  Paracetamol 500mg  1-0-1  for 3 days", "  Cetirizine 10mg  0-0-1  for 5 days", "",
             "Follow up: 2026-01-08"]
    y = 40
    for ln in lines: d.text((50, y), ln, fill="black"); y += 42
    out.parent.mkdir(parents=True, exist_ok=True); img.save(out); print(f"Wrote {out}")

if __name__ == "__main__":
    make(Path(__file__).resolve().parents[2] / "docs" / "sample_prescription.png")
