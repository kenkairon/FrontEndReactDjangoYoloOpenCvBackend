import { useEffect, useRef, useState } from "react";
import CameraPanel from "./components/CameraPanel.jsx";
import DetectionPanel from "./components/DetectionPanel.jsx";
import HistoryPanel from "./components/HistoryPanel.jsx";
import { enviarFrame, obtenerHistorial } from "./api.js";

const INTERVALO_MS = 1000;

export default function App() {
  const videoRef = useRef(null);
  const canvasRef = useRef(document.createElement("canvas"));
  const intervaloRef = useRef(null);

  const [activo, setActivo] = useState(false);
  const [imagenResultado, setImagenResultado] = useState(null);
  const [objetos, setObjetos] = useState([]);
  const [ultimaActualizacion, setUltimaActualizacion] = useState(null);
  const [error, setError] = useState(null);

  const [historial, setHistorial] = useState([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);

  const refrescarHistorial = async () => {
    setCargandoHistorial(true);
    try {
      const datos = await obtenerHistorial(12);
      setHistorial(datos);
    } catch (e) {
      setError(`No se pudo cargar el historial: ${e.message}`);
    } finally {
      setCargandoHistorial(false);
    }
  };

  useEffect(() => {
    refrescarHistorial();
  }, []);

  const capturarYEnviar = async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;

    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        const datos = await enviarFrame(blob);
        setImagenResultado(datos.imagen);
        setObjetos(datos.objetos ?? []);
        setUltimaActualizacion(
          new Date().toLocaleTimeString("es-AR", { hour12: false })
        );
        setError(null);
        // El backend ya guardó este informe en SQLite; refrescamos la lista.
        refrescarHistorial();
      } catch (e) {
        setError(`No se pudo procesar el frame: ${e.message}`);
      }
    }, "image/jpeg");
  };

  const iniciar = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setActivo(true);
      setError(null);
      intervaloRef.current = setInterval(capturarYEnviar, INTERVALO_MS);
    } catch (e) {
      setError(`No se pudo acceder a la cámara: ${e.message}`);
    }
  };

  const detener = () => {
    clearInterval(intervaloRef.current);
    intervaloRef.current = null;

    const video = videoRef.current;
    if (video && video.srcObject) {
      video.srcObject.getTracks().forEach((track) => track.stop());
      video.srcObject = null;
    }
    setActivo(false);
  };

  useEffect(() => {
    return () => detener();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="layout">
      <header className="topbar">
        <div className="topbar__marca">
          <span className="topbar__diamante">◆</span>
          <span className="font-display">Visor de Detección</span>
        </div>

        <div className="topbar__estado">
          <span className={`status-dot ${activo ? "status-dot--activo" : ""}`} />
          <span className="mono">{activo ? "Escaneando" : "Inactivo"}</span>
          <button
            className={`btn ${activo ? "btn--outline" : "btn--accent"}`}
            onClick={activo ? detener : iniciar}
          >
            {activo ? "Detener" : "Iniciar"}
          </button>
        </div>
      </header>

      {error && <div className="alerta">{error}</div>}

      <main className="grid-principal">
        <CameraPanel videoRef={videoRef} activo={activo} />
        <DetectionPanel
          imagen={imagenResultado}
          objetos={objetos}
          ultimaActualizacion={ultimaActualizacion}
        />
      </main>

      <HistoryPanel
        historial={historial}
        cargando={cargandoHistorial}
        onRefrescar={refrescarHistorial}
      />
    </div>
  );
}
