const API_BASE = "http://127.0.0.1:8000";

/**
 * Manda un frame (blob de imagen) al backend para que YOLO lo procese.
 * Devuelve { estado, id, fecha, imagen (base64), objetos } o lanza un error.
 */
export async function enviarFrame(blob) {
  const formData = new FormData();
  formData.append("imagen", blob, "captura.jpg");

  const respuesta = await fetch(`${API_BASE}/detectar/`, {
    method: "POST",
    body: formData,
  });

  if (!respuesta.ok) {
    throw new Error(`El servidor respondió ${respuesta.status}`);
  }

  const datos = await respuesta.json();

  if (datos.error) {
    throw new Error(datos.error);
  }

  return datos;
}

/**
 * Trae las últimas detecciones guardadas en la base de datos.
 */
export async function obtenerHistorial(limite = 12) {
  const respuesta = await fetch(`${API_BASE}/historial/?limite=${limite}`);

  if (!respuesta.ok) {
    throw new Error(`El servidor respondió ${respuesta.status}`);
  }

  const datos = await respuesta.json();
  return datos.resultados ?? [];
}
