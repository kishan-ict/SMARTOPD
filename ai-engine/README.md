# AI Engine (free / local only)

Pipeline lives in `backend/app/services/`:
- `ai_service.py` — OpenCV preprocessing (grayscale, median blur, Otsu threshold, upscale) + interchangeable recognizers:
  1. **TrOCR** (`microsoft/trocr-base-handwritten`, Hugging Face open model, local CPU) — enable with `AI_ENGINE=trocr` after `pip install -r backend/requirements-ai.txt` (heavy: torch+transformers, ~2–5 GB, one-time model download).
  2. **Tesseract** (`pytesseract`) — supplementary; good for printed text, weak on handwriting. Needs the Tesseract binary installed.
  3. **none** — default in this workspace (no Tesseract binary, TrOCR not installed): OpenCV still runs, raw_text empty, extraction = NEEDS_REVIEW with all fields flagged.
- `extraction_service.py` — conservative rule-based parser (medicine lexicon, strength/dosage/frequency/duration patterns). Never invents dosages; uncertain fields go to `flagged_fields`.
- `verification_service.py` — human corrections create VERIFIED diagnosis/medication rows + audit trail. Only verified rows enter analytics.

Folders `preprocessing/ recognition/ extraction/ validation/` are reserved stage packages mirroring the pipeline stages; the runtime implementation is in the backend services above (single source of truth, no duplication).

**Honesty note:** handwritten prescription recognition is hard. No clinical-grade accuracy is claimed. The original image is always preserved and a human must approve before anything is saved as verified.
