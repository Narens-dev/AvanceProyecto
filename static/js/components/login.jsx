// Login.jsx — Pantalla de bienvenida y registro de nombre
// Es la primera pantalla que ve el usuario al entrar a SOCRATIX.
// Pide el nombre, lo envía a /api/login y notifica al componente padre (App).

function Login({ onLogin }) {
  const [nombre, setNombre] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) return setError("Por favor escribe tu nombre");

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ nombre: nombre.trim() }),
      });
      const data = await res.json();

      if (data.ok) {
        onLogin(data.nombre); // Notifica al padre que el login fue exitoso
      } else {
        setError(data.error || "Error al iniciar sesión");
      }
    } catch {
      setError("No se pudo conectar al servidor. ¿Está corriendo Flask?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-screen">
      <div className="login-card">

        {/* Logo y slogan */}
        <div className="login-logo">SOCRATIX</div>
        <p className="login-tagline">Tu tutor socrático universitario con IA ✦</p>

        {/* Formulario de nombre */}
        <form onSubmit={handleSubmit}>
          <label className="login-label" htmlFor="nombre">
            ¿Cómo te llamas?
          </label>
          <input
            id="nombre"
            className="login-input"
            type="text"
            placeholder="Escribe tu nombre aquí..."
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            autoFocus
          />

          {/* Mensaje de error si algo falla */}
          {error && (
            <p style={{ color: "var(--error)", fontSize: "0.85rem", marginBottom: "16px" }}>
              {error}
            </p>
          )}

          <button className="login-btn" type="submit" disabled={loading}>
            {loading ? "Ingresando..." : "Comenzar ✦"}
          </button>
        </form>

      </div>
    </div>
  );
}
