from pathlib import Path
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_PATH = BASE_DIR / "models" / "yolov8n.pt"

print("Cargando modelo...")

model = YOLO(str(MODEL_PATH))

print("Modelo cargado correctamente")