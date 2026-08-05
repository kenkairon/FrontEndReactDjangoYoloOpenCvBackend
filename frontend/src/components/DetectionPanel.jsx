export default function DetectionPanel({ imagen, objetos, ultimaActualizacion }) {
  return (
    <section className="panel">
      <header className="panel__header">
        <span className="eyebrow">Salida del modelo</span>
        <span className="eyebrow eyebrow--mono">
          {ultimaActualizacion ?? "--:--:--"}
        </span>
      </header>

      <div className="viewfinder">
        {imagen ? (
          <img src={imagen} alt="Resultado de la detección" />
        ) : (
          <div className="viewfinder__placeholder">
            Esperando la primera captura…
          </div>
        )}

        <span className="corner corner--tl" />
        <span className="corner corner--tr" />
        <span className="corner corner--bl" />
        <span className="corner corner--br" />
      </div>

      <div className="readout">
        <div className="readout__title">
          <span>Objetos detectados</span>
          <span className="chip">{objetos.length}</span>
        </div>

        {objetos.length === 0 ? (
          <p className="readout__vacio">Sin detecciones todavía.</p>
        ) : (
          <ul className="readout__lista">
            {objetos.map((obj, i) => (
              <li key={i} className="readout__item">
                <span className="readout__dot" />
                <span className="readout__clase">{obj.clase}</span>
                <div className="readout__barra">
                  <div
                    className="readout__barra-fill"
                    style={{ width: `${Math.round(obj.confianza * 100)}%` }}
                  />
                </div>
                <span className="readout__conf">
                  {Math.round(obj.confianza * 100)}%
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
