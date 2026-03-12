# routes/auth_routes.py — Rutas de autenticación de SOCRATIX
# Maneja el login por nombre de usuario (sin contraseña).
# El nombre se guarda en la sesión Flask y se usa en todo el sistema
# para personalizar los saludos y separar el historial por usuario.

from flask import Blueprint, request, jsonify, session

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/login", methods=["POST"])
def login():
    """
    POST /api/login
    Recibe el nombre del usuario desde la pantalla de Login
    y lo guarda en la sesión Flask.

    Body JSON: { "nombre": "Naren" }
    Returns:   { "ok": true, "nombre": "Naren" }
    """
    data = request.get_json()
    nombre = (data.get("nombre") or "").strip()

    if not nombre:
        return jsonify({"ok": False, "error": "El nombre no puede estar vacío"}), 400

    session["nombre"] = nombre
    return jsonify({"ok": True, "nombre": nombre})


@auth_bp.route("/me", methods=["GET"])
def me():
    """
    GET /api/me
    Retorna el nombre guardado en sesión.
    El frontend lo llama al cargar la página para saber
    si ya hay una sesión activa y saltar el Login.

    Returns: { "nombre": "Naren" } o { "nombre": null }
    """
    return jsonify({"nombre": session.get("nombre")})

    
@auth_bp.route("/logout", methods=["POST"])
def logout():
    """
    POST /api/logout
    Limpia la sesión Flask del usuario.
    """
    session.clear()
    return jsonify({"ok": True})


