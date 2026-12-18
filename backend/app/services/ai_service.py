"""Free/local handwriting recognition. Interchangeable engines, in priority order:
1) TrOCR (Hugging Face microsoft/trocr-base-handwritten) if AI_ENGINE=trocr and transformers installed.
2) Tesseract OCR if installed (good for printed text, poor for handwriting — supplementary only).
3) 'none' fallback: OpenCV preprocessing still runs; raw_text empty; everything flagged NEEDS_REVIEW.
No paid APIs are ever called. This module never invents a diagnosis.
"""
import logging
from pathlib import Path
from ..core.config import settings
log = logging.getLogger(__name__)

def preprocess(image_path: Path) -> Path | None:
    """OpenCV: grayscale, denoise, adaptive threshold, upscale. Returns temp path or None."""
    try:
        import cv2
        img = cv2.imread(str(image_path))
        if img is None: return None
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        gray = cv2.medianBlur(gray, 3)
        _, bw = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        h, w = bw.shape[:2]
        if max(h, w) < 1200:
            bw = cv2.resize(bw, (w*2, h*2), interpolation=cv2.INTER_CUBIC)
        out = Path(image_path).with_suffix(".enhanced.png")
        cv2.imwrite(str(out), bw)
        return out
    except Exception as e:
        log.warning("OpenCV preprocessing failed: %s", e); return None

def _run_trocr(path: Path) -> str:
    from PIL import Image
    from transformers import TrOCRProcessor, VisionEncoderDecoderModel
    import torch
    proc = TrOCRProcessor.from_pretrained(settings.ai_model_id)
    model = VisionEncoderDecoderModel.from_pretrained(settings.ai_model_id); model.eval()
    img = Image.open(path).convert("RGB")
    ids = proc(img, return_tensors="pt").pixel_values
    with torch.no_grad(): gen = model.generate(ids)
    return proc.batch_decode(gen, skip_special_tokens=True)[0]

def _run_tesseract(path: Path) -> str:
    import pytesseract
    from PIL import Image
    return pytesseract.image_to_string(Image.open(path))

def recognize(image_path: Path) -> tuple[str, str]:
    """Returns (raw_text, engine_name). Never raises."""
    enhanced = preprocess(image_path) or image_path
    want = settings.ai_engine.lower()
    attempts = []
    if want in ("auto","trocr"): attempts.append(("trocr", _run_trocr))
    if want in ("auto","tesseract"): attempts.append(("tesseract", _run_tesseract))
    for name, fn in attempts:
        try:
            text = (fn(enhanced) or "").strip()
            if text: return text, name
        except Exception as e:
            log.warning("AI engine %s unavailable/failed: %s", name, e)
    return "", "none"
