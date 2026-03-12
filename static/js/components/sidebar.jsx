// Sidebar.jsx — Panel lateral de SOCRATIX
// Muestra: logo, nombre del usuario, selector de materia e historial de sesiones.
// El historial permite tanto visualizar como continuar conversaciones antiguas.
// Props:
//   nombre:          string  — nombre del usuario logueado
//   materias:        array   — [{ id, nombre, icono, color }]
//   materiaActiva:   string  — id de la materia seleccionada actualmente
//   onCambiarMateria fn(id)  — callback al seleccionar una materia
//   historial:       object  — { session_id: [{ rol, texto }] }
//   sesionActiva:    string  — id de la sesión visible en pantalla
//   onRetomarSesion: fn(id)  — callback al hacer clic en una sesión del historial
//   onNuevaTutoria:  fn      — callback al crear una nueva sesión

function Sidebar({
  nombre,
  materias,
  materiaActiva,
  onCambiarMateria,
  historial,
  sesionActiva,
  onRetomarSesion,
  onNuevaTutoria,
}) {
  const sesiones = Object.keys(historial);

  // Usa el primer mensaje del usuario como etiqueta en el historial
  // Si no hay mensajes, muestra el ID de sesión como fallback
  const getEtiqueta = (session_id) => {
    const mensajes = historial[session_id] || [];
    const primero = mensajes.find((m) => m.rol === "user");
    return primero
      ? primero.texto.slice(0, 36) + "..."
      : `Tutoría ${session_id}`;
  };

  return (
    <div className="sidebar">

      {/* ── Encabezado: logo y saludo personalizado ───────────────────── */}
      <div className="sidebar-header">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
           <div className="sidebar-logo">SOCRATIX</div>
           <button
           className="logout-btn"
           onClick={async () => {
           await fetch("/api/logout", { method: "POST", credentials: "include" });
           window.location.reload();
      }}
      title="Cerrar sesión"
    >
      ⏻
    </button>
  </div>
  <div className="sidebar-user">
    Hola, <span>{nombre}</span> 👋
  </div>
</div>


      {/* ── Selector de materia ──────────────────────────────────────── */}
      <div className="subject-selector">
        <div className="subject-selector-label">Materia activa</div>
        {materias.map((m) => (
          <button
            key={m.id}
            className={"subject-btn" + (materiaActiva === m.id ? " active" : "")}
            onClick={() => onCambiarMateria(m.id)}
          >
            {/* Punto de color de la materia */}
            <span
              className="subject-dot"
              style={{ background: m.color }}
            ></span>
            {m.icono} {m.nombre}
          </button>
        ))}
      </div>

      {/* ── Historial de sesiones ────────────────────────────────────── */}
      <div className="sidebar-history">
        <div className="sidebar-history-label">Historial</div>

        {/* Mensaje si aún no hay tutorías guardadas */}
        {sesiones.length === 0 && (
          <p style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>
            Aún no tienes tutorías guardadas.
          </p>
        )}

        {/* Lista de sesiones — clic para retomar o visualizar */}
        {sesiones.map((sid) => (
          <div
            key={sid}
            className={"history-item" + (sesionActiva === sid ? " active" : "")}
            onClick={() => onRetomarSesion(sid)}
          >
            <span className="history-item-icon">💬</span>
            <span className="history-item-text">{getEtiqueta(sid)}</span>
          </div>
        ))}
      </div>

      {/* ── Botón nueva tutoría ──────────────────────────────────────── */}
      <div className="sidebar-footer">
        <button className="new-chat-btn" onClick={onNuevaTutoria}>
          + Nueva Tutoría
        </button>
      </div>

    </div>
  );
}
