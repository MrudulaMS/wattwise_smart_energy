import sys
from pathlib import Path

# Add backend/ to sys.path so `from app.main import app` works on Vercel Serverless
BACKEND_DIR = str(Path(__file__).resolve().parent.parent / "backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app.main import app  # noqa: E402, F401
