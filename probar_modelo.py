from ultralytics import YOLO

model = YOLO("models/yolov8n.pt")

results = model("foto.jpg", save=True)

print("Listo")