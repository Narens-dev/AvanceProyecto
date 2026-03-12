// app.jsx — Componente raíz de SOCRATIX
// Orquesta todo el estado global de la aplicación:
// sesión de usuario, mensajes, materia activa, historial y audio.
// Conecta y pasa props a: Login, Sidebar, Avatar y Chat.

function App() {

  // ── Estado de sesión ───────────────────────────────────────────────────────
  const [nombre, setNombre] = React.useState(null);

  // ── Estado del chat ────────────────────────────────────────────────────────
  const [mensajes, setMensajes] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [readOnly, setReadOnly] = React.useState(false);
  const [sesionActiva, setSesionActiva] = React.useState(null);

  // ── Estado de materias ─────────────────────────────────────────────────────
  const [materias, setMaterias] = React.useState([]);
  const [materiaActiva, setMateriaActiva] = React.useState("db");

  // ── Estado del historial ───────────────────────────────────────────────────
  const [historial, setHistorial] = React.useState({});

  // ── Estado de audio y micrófono ────────────────────────────────────────────
  const [isSpeaking, setIsSpeaking] = React.useState(false);
  const [grabando, setGrabando] = React.useState(false);
  const mediaRecorderRef = React.useRef(null);
  const chunksRef = React.useRef([]);

  // ── Al cargar la página: verificar si ya hay sesión activa ─────────────────
  // Evita que el usuario tenga que volver a escribir su nombre al recargar
  React.useEffect(() => {
    fetch("/api/me", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => { if (d.nombre) iniciarApp(d.nombre); });
  }, []);

  // ── Inicializar app tras el login ──────────────────────────────────────────
  const iniciarApp = async (n) => {
    setNombre(n);

    // Cargar lista de materias disponibles desde el backend
    const resMaterias = await fetch("/api/materias", { credentials: "include" });
    const dataMaterias = await resMaterias.json();
    setMaterias(dataMaterias.materias);

    // Cargar historial previo del usuario
    await refrescarHistorial();

    // Mensaje de bienvenida personalizado con el nombre
    setMensajes([{
      rol: "assistant",
      texto: `¡Hola, ${n}! 👋 Soy SOCRATIX, tu tutor socrático.\nElige una materia en el panel izquierdo y cuéntame tu duda.`
    }]);
  };

  // ── Refrescar historial desde el backend ───────────────────────────────────
  const refrescarHistorial = async () => {
    const res = await fetch("/api/historial", { credentials: "include" });
    const data = await res.json();
    setHistorial(data.sesiones || {});
  };

  // ── Reproducir audio base64 recibido del backend ───────────────────────────
  // Al inicio del componente App, agrega estas referencias:
const audioRef = React.useRef(null);
const [audioActivo, setAudioActivo] = React.useState(null); // id del mensaje sonando

const reproducirAudio = (audio_b64, msgId) => {
  // Si ya hay audio sonando, detenerlo primero
  if (audioRef.current) {
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
    audioRef.current = null;
  }

  // Si el mismo mensaje ya estaba sonando, solo pausar (toggle)
  if (audioActivo === msgId) {
    setAudioActivo(null);
    return;
  }

  const src = `data:audio/mp3;base64,${audio_b64}`;
  const audio = new Audio(src);
  audioRef.current = audio;
  setAudioActivo(msgId);

  audio.play();
  audio.onended = () => {
    setAudioActivo(null);
    audioRef.current = null;
  };
};


  // ── Enviar mensaje de texto ────────────────────────────────────────────────
  const enviarMensaje = async (texto) => {
    // Mostrar mensaje del usuario inmediatamente
    setMensajes((prev) => [...prev, { rol: "user", texto }]);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ mensaje: texto, subject_id: materiaActiva }),
      });
      const data = await res.json();

      setMensajes((prev) => [...prev, {
        rol: "assistant",
        texto: data.respuesta,
        audio_b64: data.audio_b64
}]);

      await refrescarHistorial();

    } catch {
      setMensajes((prev) => [...prev, {
        rol: "assistant",
        texto: "❌ Error de conexión con el servidor."
      }]);
    } finally {
      setLoading(false);
    }
  };

  // ── Cambiar materia activa ─────────────────────────────────────────────────
  const cambiarMateria = async (id) => {
    setMateriaActiva(id);
    setReadOnly(false);

    await fetch("/api/cambiar-materia", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ subject_id: id }),
    });

    // Mensaje de confirmación con el nombre de la nueva materia
    const m = materias.find((x) => x.id === id);
    setMensajes([{
      rol: "assistant",
      texto: `Materia cambiada a ${m?.icono} ${m?.nombre}. ¿Qué duda tienes?`
    }]);
  };

  // ── Subir archivo ──────────────────────────────────────────────────────────
  const subirArchivo = async (file, pregunta = "") => {
  const form = new FormData();
  form.append("archivo", file);
  form.append("subject_id", materiaActiva);
  form.append("pregunta", pregunta); // ← texto adicional del usuario

  const textoMostrar = pregunta
    ? `📎 ${file.name} — "${pregunta}"`
    : `📎 Subió: ${file.name}`;

  setMensajes((prev) => [...prev, { rol: "user", texto: textoMostrar }]);
  setLoading(true);

  try {
    const res = await fetch("/api/upload", {
      method: "POST",
      credentials: "include",
      body: form,
    });
    const data = await res.json();
    setMensajes((prev) => [...prev, {
      rol: "assistant",
      texto: data.respuesta,
      audio_b64: data.audio_b64
    }]);
    await refrescarHistorial();
  } finally {
    setLoading(false);
  }
};

  // ── Retomar sesión del historial ───────────────────────────────────────────
  // Carga los mensajes de una sesión antigua y activa el modo lectura.
  // El usuario puede continuar la sesión con el botón del banner.
  const retomarSesion = async (session_id) => {
    const res = await fetch("/api/retomar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ session_id, subject_id: materiaActiva }),
    });
    const data = await res.json();
    if (data.ok) {
      setMensajes(data.mensajes.map((m) => ({ rol: m.rol, texto: m.texto })));
      setSesionActiva(session_id);
      setReadOnly(true); // Activar modo lectura
    }
  };

  // ── Reanudar sesión (salir del modo lectura) ───────────────────────────────
  const reanudarSesion = () => setReadOnly(false);
// ── Iniciar nueva sesión (borrar historial actual) ─────────────────────────
  const nuevaSesion = async () => {
  try {
    await fetch("/api/nueva-sesion", {
      method: "POST",
      credentials: "include",
    });
    // Reiniciar el chat con mensaje de bienvenida
    setMensajes([{
      rol: "assistant",
      texto: "¡Nueva tutoría iniciada! ¿Qué tema quieres explorar hoy?"
    }]);
    setReadOnly(false);
  } catch (e) {
    console.error("Error nueva sesión:", e);
  }
};


  // ── Iniciar nueva tutoría ──────────────────────────────────────────────────
  const nuevaTutoria = async () => {
    await fetch("/api/nueva-sesion", { method: "POST", credentials: "include" });
    setSesionActiva(null);
    setReadOnly(false);
    setMensajes([{
      rol: "assistant",
      texto: `Nueva tutoría iniciada. ¿Por dónde empezamos, ${nombre}?`
    }]);
    await refrescarHistorial();
  };

  // ── Toggle de micrófono ────────────────────────────────────────────────────
  const toggleMicrofono = () => {
  if (grabando) {
    // Detener reconocimiento
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    }
    setGrabando(false);
    return;
  }

  // Verificar soporte
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert("Tu navegador no soporta reconocimiento de voz. Usa Chrome.");
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "es-ES";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (e) => {
    const texto = e.results[0][0].transcript;
    if (texto) enviarMensaje(texto);
  };

  recognition.onerror = (e) => {
    console.error("Error de voz:", e.error);
    setGrabando(false);
  };

  recognition.onend = () => {
    setGrabando(false);
  };

  recognition.start();
  mediaRecorderRef.current = recognition;
  setGrabando(true);
};

  // ── Si no hay sesión, mostrar pantalla de Login ────────────────────────────
  if (!nombre) return <Login onLogin={iniciarApp} />;

  // Datos de la materia activa para el topbar
  const materiaInfo = materias.find((m) => m.id === materiaActiva) || {};

  // ── Render principal ───────────────────────────────────────────────────────
  return (
    <div className="app-layout">

      {/* Panel lateral */}
      <Sidebar
        nombre={nombre}
        materias={materias}
        materiaActiva={materiaActiva}
        onCambiarMateria={cambiarMateria}
        historial={historial}
        sesionActiva={sesionActiva}
        onRetomarSesion={retomarSesion}
        onNuevaTutoria={nuevaSesion}
      />

      {/* Zona principal */}
      <div className="main-area">

        {/* Barra superior con materia activa */}
        <div className="topbar">
          <span className="topbar-title">Tutoría activa</span>
          <span className="topbar-materia">
            {materiaInfo.icono} {materiaInfo.nombre}
          </span>
        </div>

        {/* Avatar con anillos de pulso */}
        <Avatar isSpeaking={isSpeaking} />

        {/* Área de chat */}
        <Chat
          audioActivo={audioActivo}
          onReproducirAudio={reproducirAudio}
          mensajes={mensajes}
          loading={loading}
          readOnly={readOnly}
          materiaActiva={materiaActiva}
          onEnviar={enviarMensaje}
          onArchivoSubido={subirArchivo}
          onMicrofono={toggleMicrofono}
          onReanudar={reanudarSesion}
          grabando={grabando}
          nombre={nombre}
        />

      </div>
    </div>
  );
}

// Montar React en el div#root del index.html
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
