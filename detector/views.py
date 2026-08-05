import base64

from django.core.files.base import ContentFile
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

import cv2
import numpy as np

from .models import Deteccion
from .yolo import model


def index(request):
    """Endpoint raíz: solo informativo, el frontend real vive en /frontend (React)."""
    return JsonResponse({
        "servicio": "API de Detección YOLO",
        "endpoints": {
            "detectar": "/detectar/ (POST, form-data con campo 'imagen')",
            "historial": "/historial/ (GET, admite ?limite=N)",
        },
    })


@csrf_exempt
def detectar(request):

    if request.method != "POST" or "imagen" not in request.FILES:
        return JsonResponse({"error": "No llegó imagen"}, status=400)

    archivo = request.FILES["imagen"]
    bytes_imagen = archivo.read()

    if not bytes_imagen:
        return JsonResponse({"error": "Imagen vacía"}, status=400)

    npimg = np.frombuffer(bytes_imagen, np.uint8)
    frame = cv2.imdecode(npimg, cv2.IMREAD_COLOR)

    if frame is None:
        return JsonResponse({"error": "No se pudo convertir imagen"}, status=400)

    # --- Correr el modelo YOLO sobre el frame ---
    resultados = model(frame, verbose=False)
    resultado = resultados[0]

    objetos = []

    for caja in resultado.boxes:
        clase_id = int(caja.cls[0])
        nombre = resultado.names[clase_id]
        confianza = float(caja.conf[0])
        x1, y1, x2, y2 = map(int, caja.xyxy[0])

        objetos.append({
            "clase": nombre,
            "confianza": round(confianza, 2),
            "caja": [x1, y1, x2, y2],
        })

        # Dibujar la caja y la etiqueta sobre el frame
        cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)
        etiqueta = f"{nombre} {confianza:.2f}"
        cv2.putText(
            frame, etiqueta, (x1, max(y1 - 10, 0)),
            cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2
        )

    # Codificar el frame ya anotado como JPEG
    ok, buffer = cv2.imencode(".jpg", frame)

    if not ok:
        return JsonResponse({"error": "No se pudo codificar la imagen resultante"}, status=500)

    jpg_bytes = buffer.tobytes()
    imagen_base64 = base64.b64encode(jpg_bytes).decode("utf-8")

    # --- Guardar el informe en la base de datos (SQLite, vía el ORM de Django) ---
    deteccion = Deteccion.objects.create(
        objetos=objetos,
        total_objetos=len(objetos),
    )
    deteccion.imagen.save(
        f"deteccion_{deteccion.id}.jpg",
        ContentFile(jpg_bytes),
        save=True,
    )

    return JsonResponse({
        "estado": "ok",
        "id": deteccion.id,
        "fecha": deteccion.fecha.isoformat(),
        "imagen": f"data:image/jpeg;base64,{imagen_base64}",
        "objetos": objetos,
    })


def historial(request):
    """Devuelve las últimas detecciones guardadas en la base de datos, más recientes primero."""

    try:
        limite = int(request.GET.get("limite", 20))
    except ValueError:
        limite = 20

    limite = max(1, min(limite, 100))

    detecciones = Deteccion.objects.all()[:limite]

    resultados = [
        {
            "id": d.id,
            "fecha": d.fecha.isoformat(),
            "total_objetos": d.total_objetos,
            "objetos": d.objetos,
            "imagen_url": request.build_absolute_uri(d.imagen.url) if d.imagen else None,
        }
        for d in detecciones
    ]

    return JsonResponse({"resultados": resultados})
