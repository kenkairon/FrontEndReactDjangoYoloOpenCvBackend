export default function CameraPanel({ videoRef, activo }) {
  return (
    <section className="panel">
      <header className="panel__header">
        <span className="eyebrow">Entrada</span>
        <span className="eyebrow eyebrow--mono">CAM_01</span>
      </header>

      <div className="viewfinder">
        <video ref={videoRef} autoPlay muted playsInline />

        {activo && <div className="viewfinder__scanline" />}

        <span className="corner corner--tl" />
        <span className="corner corner--tr" />
        <span className="corner corner--bl" />
        <span className="corner corner--br" />

        {!activo && (
          <div className="viewfinder__placeholder">Cámara detenida</div>
        )}
      </div>
    </section>
  );
}
