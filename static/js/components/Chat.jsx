function parsearTexto(texto) {
  return texto
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^\)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer" class="chat-link">$1</a>'
    )
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br/>');
}

function Chat({
  mensajes,
  loading,
  readOnly,
  materiaActiva,
  onEnviar,
  onArchivoSubido,
  onMicrofono,
  onReanudar,
  onReproducirAudio,
  grabando,
  nombre,
  audioActivo,
}) {
  const [input, setInput] = React.useState("");
  const [menuAbierto, setMenuAbierto] = React.useState(false);
  const [archivoAdjunto, setArchivoAdjunto] = React.useState(null); // ← archivo pendiente
  const bottomRef = React.useRef(null);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [mensajes, loading]);

  const handleSend = () => {
    const texto = input.trim();
    if ((!texto && !archivoAdjunto) || readOnly) return;

    if (archivoAdjunto) {
      // Enviar archivo junto con el texto del input como contexto
      onArchivoSubido(archivoAdjunto, texto);
      setArchivoAdjunto(null);
    } else {
      onEnviar(texto);
    }
    setInput("");
    setMenuAbierto(false);
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleArchivo = (e) => {
    if (e.target.files[0]) {
      setArchivoAdjunto(e.target.files[0]); // ← guardar archivo, NO enviar todavía
      setMenuAbierto(false);
    }
  };

  const handleMic = () => {
    onMicrofono();
    setMenuAbierto(false);
  };

  return (
    <div className="chat-panel">

      {readOnly && (
        <div className="readonly-banner">
          <span>📖 Revisando historial — modo solo lectura</span>
          <button className="readonly-resume-btn" onClick={onReanudar}>
            Continuar esta tutoría →
          </button>
        </div>
      )}

      <div className="chat-messages">
        {mensajes.map((msg, i) => (
          <div key={i} className={"message " + msg.rol}>
            <div className="message-avatar">
              {msg.rol === "assistant" ? "🤖" : nombre[0]?.toUpperCase() || "👤"}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <div
                className="message-bubble"
                dangerouslySetInnerHTML={{ __html: parsearTexto(msg.texto) }}
              />
              {msg.rol === "assistant" && msg.audio_b64 && (
                <button
  className={`listen-btn ${audioActivo === i ? "playing" : ""}`}
  onClick={() => onReproducirAudio(msg.audio_b64, i)}
>
  {audioActivo === i ? "⏹ Detener" : "🔊 Escuchar"}
</button>

              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="message assistant">
            <div className="message-avatar">🤖</div>
            <div className="typing-indicator">
              <div className="typing-dot"></div>
              <div className="typing-dot"></div>
              <div className="typing-dot"></div>
            </div>
          </div>
        )}
        <div ref={bottomRef}></div>
      </div>

      {!readOnly && (
        <div className="chat-input-area">

          {/* Banner del archivo adjunto — aparece cuando hay un archivo pendiente */}
          {archivoAdjunto && (
            <div className="archivo-adjunto-banner">
              <span>📎 {archivoAdjunto.name}</span>
              <button
                className="archivo-quitar-btn"
                onClick={() => setArchivoAdjunto(null)}
                title="Quitar archivo"
              >
                ✕
              </button>
            </div>
          )}

          <div className="chat-input-row">
            <div className="plus-menu-wrapper">
              <button
                className={"input-btn plus-btn" + (menuAbierto ? " active" : "")}
                onClick={() => setMenuAbierto(!menuAbierto)}
                title="Más opciones"
              >
                {menuAbierto ? "✕" : "+"}
              </button>

              {menuAbierto && (
                <div className="plus-menu">
                  <label className="plus-menu-item">
                    <input
                      type="file"
                      accept=".pdf,.docx,.sql,.txt,.csv,.json"
                      style={{ display: "none" }}
                      onChange={handleArchivo}
                    />
                    📎 Subir archivo
                  </label>
                  <button
                    className={"plus-menu-item" + (grabando ? " recording-item" : "")}
                    onClick={handleMic}
                  >
                    {grabando ? "⏹ Detener grabación" : "🎤 Hablar"}
                  </button>
                </div>
              )}
            </div>

            <textarea
              className="chat-input"
              placeholder={archivoAdjunto ? "Escribe tu pregunta sobre el archivo..." : "Escribe tu duda aquí... (Enter para enviar)"}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              rows={1}
            />

            <button className="input-btn" onClick={handleSend} title="Enviar">
              ➤
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
