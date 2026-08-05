# Visor de Detección — Django + YOLO + OpenCV + React

Aplicación de detección de objetos en tiempo real. La cámara del navegador manda frames a un backend Django, que corre un modelo YOLO (Ultralytics) sobre cada frame con OpenCV, dibuja las cajas detectadas, guarda un informe en SQLite y devuelve el resultado a un frontend en React.

```
Cámara (React) → POST /detectar/ → Django + OpenCV + YOLO → SQLite → respuesta con imagen anotada + objetos
                                                          ↘ GET /historial/ → tabla de detecciones pasadas
```

---

## 1. Estructura del proyecto

```
DjangoYoloOpenCV/
├── config/                  # Configuración del proyecto Django
│   ├── settings.py          # CORS, base de datos, MEDIA, apps instaladas
│   └── urls.py               # Rutas raíz + servir /media en desarrollo
├── detector/                 # App Django con la lógica de detección
│   ├── models.py             # Modelo Deteccion (fecha, objetos, imagen)
│   ├── views.py               # detectar() e historial()
│   ├── urls.py
│   ├── yolo.py                 # Carga del modelo YOLO
│   ├── admin.py               # Registro del modelo en /admin
│   └── migrations/
├── frontend/                  # App React (Vite) — interfaz del visor
│   └── src/
│       ├── App.jsx             # Estado general, loop de captura de cámara
│       ├── api.js               # Llamadas a la API Django
│       ├── styles.css            # Sistema de diseño (visor / HUD)
│       └── components/
│           ├── CameraPanel.jsx
│           ├── DetectionPanel.jsx
│           └── HistoryPanel.jsx
├── models/
│   └── yolov8n.pt              # Pesos del modelo YOLOv8 nano
├── requirements.txt
└── manage.py
```

---

## 2. Requisitos

- Python 3.12+ (el proyecto se generó con 3.13)
- Node.js 18+ y npm
- Una cámara web accesible desde el navegador

---

## 3. Puesta en marcha — Backend (Django)

```bash
cd DjangoYoloOpenCV

python -m venv venv

# Windows
venv\Scripts\activate
# Linux / Mac
source venv/bin/activate

pip install -r requirements.txt

python manage.py migrate
python manage.py runserver
```

La API queda disponible en **http://127.0.0.1:8000/**.

> La primera vez que arranca, `detector/yolo.py` carga el modelo (`models/yolov8n.pt`), lo que puede tardar unos segundos.

### Crear un usuario admin (opcional)

Si querés ver las detecciones guardadas también desde el panel de administración de Django:

```bash
python manage.py createsuperuser
```

Y entrar a **http://127.0.0.1:8000/admin/**.

---

## 4. Puesta en marcha — Frontend (React)

En **otra terminal**, sin cerrar la anterior:

```bash
cd DjangoYoloOpenCV/frontend

npm install
npm run dev
```

El frontend queda en **http://localhost:5173/**. Abrilo, dale permiso a la cámara y tocá **Iniciar**.

### Compilar para producción

```bash
npm run build
```

Genera una carpeta `dist/` lista para servir de forma estática (con nginx, Vercel, etc.). Si la desplegás en un dominio distinto a `localhost:5173`, actualizá `CORS_ALLOWED_ORIGINS` en `config/settings.py` y la constante `API_BASE` en `frontend/src/api.js`.

---

## 5. Cómo funciona

1. `CameraPanel` muestra el video en vivo y `App.jsx` captura un frame por segundo en un `<canvas>` oculto.
2. Ese frame se manda como `multipart/form-data` a `POST /detectar/`.
3. En `views.py`:
   - OpenCV decodifica la imagen (`cv2.imdecode`).
   - El modelo YOLO corre inferencia sobre el frame (`model(frame)`).
   - Por cada objeto detectado se dibuja un rectángulo + etiqueta con OpenCV.
   - El frame anotado se codifica a JPEG y se manda de vuelta en base64.
   - Se crea un registro `Deteccion` en SQLite con la fecha, la lista de objetos (clase, confianza, coordenadas) y la imagen anotada guardada como archivo en `media/detecciones/AAAA/MM/DD/`.
4. El frontend muestra la imagen y la lista de objetos en `DetectionPanel`, y refresca el historial (`GET /historial/`) para que aparezca en `HistoryPanel`.

---

## 6. Endpoints de la API

| Método | Ruta                     | Descripción                                                            |
|--------|--------------------------|--------------------------------------------------------------------------|
| GET    | `/`                      | Info básica de la API (rutas disponibles)                                |
| POST   | `/detectar/`             | Recibe un campo `imagen` (form-data) y devuelve la detección             |
| GET    | `/historial/?limite=N`   | Devuelve las últimas `N` detecciones guardadas (por defecto 20, máx 100) |

### Respuesta de `POST /detectar/`

```json
{
  "estado": "ok",
  "id": 14,
  "fecha": "2026-08-05T01:40:12.345Z",
  "imagen": "data:image/jpeg;base64,....",
  "objetos": [
    { "clase": "persona", "confianza": 0.87, "caja": [10, 20, 100, 150] }
  ]
}
```

### Respuesta de `GET /historial/`

```json
{
  "resultados": [
    {
      "id": 14,
      "fecha": "2026-08-05T01:40:12.345Z",
      "total_objetos": 2,
      "objetos": [ { "clase": "persona", "confianza": 0.87, "caja": [10, 20, 100, 150] } ],
      "imagen_url": "http://127.0.0.1:8000/media/detecciones/2026/08/05/deteccion_14.jpg"
    }
  ]
}
```

---

## 7. Modelo de datos (SQLite)

Tabla `detector_deteccion`, creada por `detector/migrations/0001_initial.py`:

| Campo           | Tipo               | Descripción                                  |
|------------------|---------------------|------------------------------------------------|
| `id`             | BigAutoField         | Clave primaria                                  |
| `fecha`          | DateTimeField         | Se completa sola al crear el registro (`auto_now_add`) |
| `objetos`        | JSONField              | Lista de objetos detectados (clase, confianza, caja) |
| `total_objetos`  | PositiveIntegerField    | Cantidad de objetos detectados                  |
| `imagen`         | ImageField               | Foto anotada, guardada en `media/detecciones/...` |

Para inspeccionarla a mano:

```bash
python manage.py shell
>>> from detector.models import Deteccion
>>> Deteccion.objects.count()
>>> Deteccion.objects.first().objetos
```

---

## 8. Diseño del frontend

La interfaz sigue una identidad visual propia tipo *visor de instrumento de visión*: los corchetes en las esquinas de la cámara y del resultado imitan las cajas que dibuja YOLO, y hay una línea de escaneo animada mientras la cámara está activa.

- **Tipografía:** Space Grotesk (títulos), Inter (texto), JetBrains Mono (datos: confianza, timestamps).
- **Paleta:** fondo casi negro (`#12141c`), paneles (`#1a1d29`), acento ámbar (`#f5a623`), estado activo en verde agua (`#3ddc97`).
- Respeta `prefers-reduced-motion` (desactiva las animaciones si el sistema operativo lo pide) y tiene estados de foco visibles para navegación por teclado.

Todo el sistema de diseño vive en `frontend/src/styles.css`.

---

## 9. Notas y cosas a tener en cuenta

- **CORS:** `config/settings.py` solo permite pedidos desde `http://localhost:5173` y `http://127.0.0.1:5173`. Si cambiás el puerto del frontend o lo desplegás en otro dominio, hay que agregarlo ahí.
- **Crecimiento de `media/`:** cada frame procesado guarda una imagen en disco. Con el intervalo de 1 captura por segundo, esto crece rápido si se deja corriendo mucho tiempo. Si querés, se puede agregar una limpieza automática de informes viejos (por cantidad o por antigüedad) — no está implementada todavía.
- **MongoDB:** el proyecto quedó armado con SQLite (vía el ORM de Django) porque fue lo elegido, pero migrar a MongoDB más adelante es viable si hace falta.
- **`requirements.txt`:** incluye `django-cors-headers`, agregado para que el frontend en otro puerto pueda hablar con la API.
- El archivo `probar_modelo.py` en la raíz es un script suelto para probar el modelo YOLO directo sobre `foto.jpg`, sin pasar por Django — útil para debug rápido del modelo en sí.

---

## 10. Problemas comunes

| Síntoma                                              | Causa probable                                                        |
|--------------------------------------------------------|---------------------------------------------------------------------|
| El navegador no pide permiso de cámara                  | Estás abriendo el frontend por `http://` en un dominio que no es `localhost` — los navegadores exigen HTTPS o `localhost` para `getUserMedia` |
| La imagen de resultado nunca aparece                     | Revisá la consola del navegador: probablemente el backend no está corriendo en el puerto 8000, o CORS está bloqueando el pedido |
| `ModuleNotFoundError: No module named 'cv2'` al correr Django | Falta activar el entorno virtual o correr `pip install -r requirements.txt` |
| El historial no se actualiza                              | Fijate que `GET /historial/` responda bien desde el navegador directamente (`http://127.0.0.1:8000/historial/`) |