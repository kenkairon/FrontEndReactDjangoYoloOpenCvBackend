function formatearFecha(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleString("es-AR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function HistoryPanel({ historial, cargando, onRefrescar }) {
  return (
    <section className="panel">
      <header className="panel__header">
        <span className="eyebrow">Historial · guardado en SQLite</span>
        <button className="btn btn--ghost" onClick={onRefrescar} disabled={cargando}>
          {cargando ? "Actualizando…" : "Actualizar"}
        </button>
      </header>

      <div className="historial">
        {historial.length === 0 ? (
          <p className="readout__vacio">Todavía no hay informes guardados.</p>
        ) : (
          <table className="historial__tabla">
            <thead>
              <tr>
                <th></th>
                <th>Fecha</th>
                <th>Objetos</th>
                <th className="historial__col-detalle">Detalle</th>
              </tr>
            </thead>
            <tbody>
              {historial.map((item) => (
                <tr key={item.id}>
                  <td>
                    {item.imagen_url ? (
                      <img
                        className="historial__thumb"
                        src={item.imagen_url}
                        alt={`Detección #${item.id}`}
                      />
                    ) : (
                      <div className="historial__thumb historial__thumb--vacio" />
                    )}
                  </td>
                  <td className="mono">{formatearFecha(item.fecha)}</td>
                  <td className="mono">{item.total_objetos}</td>
                  <td className="historial__col-detalle">
                    {item.objetos.length === 0 ? (
                      <span className="readout__vacio">—</span>
                    ) : (
                      [...new Set(item.objetos.map((o) => o.clase))].map(
                        (clase) => (
                          <span key={clase} className="badge">
                            {clase}
                          </span>
                        )
                      )
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
