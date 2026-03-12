# routes/chat_routes.py — Rutas principales del chat de SOCRATIX
# Expone todos los endpoints para: enviar mensajes, cambiar materia,
# subir archivos, transcribir voz y gestionar el historial de sesiones.
# Todos los endpoints retornan JSON y requieren login previo.

import base64
import uuid
from flask import Blueprint, request, jsonify, session
from core.tutor import TutorSocratico
from core.voice import texto_a_voz, voz_a_texto
from core.file_reader import leer_archivo
from config.subjects import SUBJECTS

chat_bp = Blueprint("chat", __name__)

# ── Stores en memoria ─────────────────────────────────────────────────────────
# Instancia del tutor por usuario: { nombre: TutorSocratico }
_tutores = {}

# Historial de conversaciones: { nombre: { session_id: [{ rol, texto }] } }
_historiales = {}


def _get_tutor(subject_id="db"):
    """
    Obtiene la instancia del tutor para el usuario en sesión.
    Si no existe, crea una nueva con la materia indicada.
    """
    nombre = session.get("nombre", "guest")
    if nombre not in _tutores:
        _tutores[nombre] = TutorSocratico(subject_id=subject_id)
    return _tutores[nombre]


def _guardar_mensaje(rol, texto):
    """
    Guarda un mensaje en el historial del chat activo del usuario.
    Crea las estructuras necesarias si no existen.
    """
    nombre = session.get("nombre", "guest")
    chat_id = session.get("chat_id", "default")
    _historiales.setdefault(nombre, {}).setdefault(chat_id, [])
    _historiales[nombre][chat_id].append({"rol": rol, "texto": texto})


# ── POST /api/chat ─────────────────────────────────────────────────────────────
@chat_bp.route("/chat", methods=["POST"])
def chat():
    data = request.get_json()
    mensaje = (data.get("mensaje") or "").strip()
    subject_id = data.get("subject_id", "db")

    if not mensaje:
        return jsonify({"error": "Mensaje vacío"}), 400

    # Si hay un archivo en contexto, incluirlo en la pregunta de seguimiento
    archivo_contexto = session.get("archivo_contexto")
    archivo_nombre = session.get("archivo_nombre", "archivo")

    if archivo_contexto:
        mensaje_completo = (
            f"Pregunta de seguimiento sobre '{archivo_nombre}': {mensaje}\n\n"
            f"Recuerda que el contenido del archivo es:\n{archivo_contexto}"
        )
    else:
        mensaje_completo = mensaje

    tutor = _get_tutor(subject_id)
    respuesta = tutor.enviar_mensaje(mensaje_completo)
    audio_b64 = base64.b64encode(texto_a_voz(respuesta)).decode()

    _guardar_mensaje("user", mensaje)
    _guardar_mensaje("assistant", respuesta)

    return jsonify({"respuesta": respuesta, "audio_b64": audio_b64})



# ── POST /api/cambiar-materia ──────────────────────────────────────────────────
@chat_bp.route("/cambiar-materia", methods=["POST"])
def cambiar_materia():
    """
    Cambia la materia activa del tutor e inicia una nueva sub-sesión.
    Body JSON: { "subject_id": "redes" }
    Returns:   { "ok": true, "materia": "Redes y Comunicaciones" }
    """
    data = request.get_json()
    subject_id = data.get("subject_id", "db")

    if subject_id not in SUBJECTS:
        return jsonify({"ok": False, "error": "Materia no encontrada"}), 400

    _get_tutor().cambiar_materia(subject_id)

    # Generar nuevo ID de sesión para el historial
    session["chat_id"] = str(uuid.uuid4())[:8]

    session.pop("archivo_contexto", None)
    session.pop("archivo_nombre", None)


    return jsonify({"ok": True, "materia": SUBJECTS[subject_id]["nombre"]})


# ── POST /api/upload ───────────────────────────────────────────────────────────
@chat_bp.route("/upload", methods=["POST"])
def upload():
    if "archivo" not in request.files:
        return jsonify({"error": "No se recibió ningún archivo"}), 400

    archivo = request.files["archivo"]
    subject_id = request.form.get("subject_id", "db")
    pregunta = request.form.get("pregunta", "").strip()

    contenido = leer_archivo(archivo.read(), archivo.filename)

    session["archivo_contexto"] = contenido
    session["archivo_nombre"] = archivo.filename

    # ← Solo esto es lo nuevo, reemplaza el bloque del mensaje anterior
    materia_nombre = SUBJECTS.get(subject_id, {}).get("nombre", "esta materia")

    if pregunta:
        mensaje = (
            f"El estudiante subió el archivo '{archivo.filename}' y pregunta: '{pregunta}'.\n\n"
            f"INSTRUCCIÓN IMPORTANTE: Eres el tutor de {materia_nombre}. "
            f"Tu foco SIEMPRE debe ser {materia_nombre}, sin excepción.\n\n"
            f"1. Lee el contenido del archivo.\n"
            f"2. Si el archivo es de {materia_nombre}: úsalo para guiar socráticamante al estudiante.\n"
            f"3. Si el archivo es de OTRA materia: identifica de qué trata, "
            f"informa al estudiante amablemente que ese documento no corresponde a {materia_nombre}, "
            f"y redirige la conversación hacia {materia_nombre}.\n"
            f"NUNCA abandones el foco de {materia_nombre}.\n\n"
            f"Contenido del archivo:\n{contenido}"
        )
    else:
        mensaje = (
            f"El estudiante subió el archivo '{archivo.filename}'.\n\n"
            f"INSTRUCCIÓN IMPORTANTE: Eres el tutor de {materia_nombre}. "
            f"Tu foco SIEMPRE debe ser {materia_nombre}, sin excepción.\n\n"
            f"1. Lee el contenido del archivo.\n"
            f"2. Si el archivo es de {materia_nombre}: úsalo para guiar socráticamante al estudiante.\n"
            f"3. Si el archivo es de OTRA materia: identifica de qué trata, "
            f"informa al estudiante amablemente que ese documento no corresponde a {materia_nombre}, "
            f"y redirige la conversación hacia {materia_nombre}.\n"
            f"NUNCA abandones el foco de {materia_nombre}.\n\n"
            f"Contenido del archivo:\n{contenido}"
        )

    tutor = _get_tutor(subject_id)
    respuesta = tutor.enviar_mensaje(mensaje)
    audio_b64 = base64.b64encode(texto_a_voz(respuesta)).decode()

    _guardar_mensaje("user", f"[Archivo: {archivo.filename}] {pregunta}")
    _guardar_mensaje("assistant", respuesta)

    return jsonify({"respuesta": respuesta, "audio_b64": audio_b64})



# ── POST /api/transcribir ──────────────────────────────────────────────────────
@chat_bp.route("/transcribir", methods=["POST"])
def transcribir():
    """
    Transcribe audio WAV enviado por el usuario a texto usando STT.
    Form data: audio (file WAV)
    Returns:   { "texto": "..." } o { "error": "..." }
    """
    if "audio" not in request.files:
        return jsonify({"error": "No se recibió audio"}), 400

    texto = voz_a_texto(request.files["audio"].read())

    if texto:
        return jsonify({"texto": texto})
    return jsonify({"error": "No se pudo transcribir el audio"}), 422


# ── GET /api/historial ─────────────────────────────────────────────────────────
@chat_bp.route("/historial", methods=["GET"])
def historial():
    """
    Retorna todas las sesiones de chat guardadas del usuario actual.
    Returns: { "sesiones": { "a1b2": [mensajes], "c3d4": [mensajes] } }
    """
    nombre = session.get("nombre", "guest")
    return jsonify({"sesiones": _historiales.get(nombre, {})})


# ── POST /api/retomar ──────────────────────────────────────────────────────────
@chat_bp.route("/retomar", methods=["POST"])
def retomar():
    """
    Reactiva una sesión del historial para poder continuar la conversación.
    Restaura el contexto del tutor con los mensajes de esa sesión.
    Body JSON: { "session_id": "a1b2", "subject_id": "db" }
    Returns:   { "ok": true, "mensajes": [...] }
    """
    data = request.get_json()
    session_id = data.get("session_id")
    subject_id = data.get("subject_id", "db")
    nombre = session.get("nombre", "guest")

    mensajes = _historiales.get(nombre, {}).get(session_id, [])
    if not mensajes:
        return jsonify({"ok": False, "error": "Sesión no encontrada"}), 404

    # Restaurar sesión activa y recrear el tutor
    session["chat_id"] = session_id
    _tutores[nombre] = TutorSocratico(subject_id=subject_id)

    return jsonify({"ok": True, "mensajes": mensajes})


# ── GET /api/materias ──────────────────────────────────────────────────────────
@chat_bp.route("/materias", methods=["GET"])
def materias():
    """
    Retorna la lista de materias disponibles para el selector del frontend.
    Returns: { "materias": [{ id, nombre, icono, color }] }
    """
    lista = [
        {"id": v["id"], "nombre": v["nombre"], "icono": v["icono"], "color": v["color"]}
        for v in SUBJECTS.values()
    ]
    return jsonify({"materias": lista})


# ── POST /api/nueva-sesion ─────────────────────────────────────────────────────
@chat_bp.route("/nueva-sesion", methods=["POST"])
def nueva_sesion():
    """
    Genera un nuevo chat_id e reinicia el tutor para comenzar una tutoría nueva.
    Returns: { "ok": true, "chat_id": "x7k2" }
    """
    session["chat_id"] = str(uuid.uuid4())[:8]
    nombre = session.get("nombre", "guest")

    # Eliminar tutor actual para forzar recreación en el próximo mensaje
    if nombre in _tutores:
        del _tutores[nombre]


    session.pop("archivo_contexto", None)
    session.pop("archivo_nombre", None)

    return jsonify({
    "ok": True,
    "chat_id": session["chat_id"],
    "mensaje": "¡Nueva tutoría iniciada! ¿Qué tema de la materia quieres explorar hoy?"  # ← agregar
})

