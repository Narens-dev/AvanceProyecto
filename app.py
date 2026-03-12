# app.py — Entry point de SOCRATIX
# Levanta Flask, registra blueprints de rutas y sirve el frontend React.

from flask import Flask, render_template
from flask_cors import CORS
from dotenv import load_dotenv
import secrets

# Cargar variables de entorno desde .env (GEMINI_API_KEY)
load_dotenv()

from routes.chat_routes import chat_bp
from routes.auth_routes import auth_bp

# Inicializar la app Flask
app = Flask(__name__)

# Secret key para manejar sesiones Flask (guarda nombre del usuario)
app.secret_key = secrets.token_hex(32)

# Permitir cookies de sesion entre frontend y backend
CORS(app, supports_credentials=True)

# Registrar blueprints (grupos de rutas)
app.register_blueprint(auth_bp, url_prefix="/api")
app.register_blueprint(chat_bp, url_prefix="/api")

# Ruta principal: sirve el HTML que carga React via Babel CDN
@app.route("/")
def index():
    return render_template("index.html")

# Iniciar servidor en modo debug, puerto 5000
if __name__ == "__main__":
    app.run(debug=True, port=5000)
