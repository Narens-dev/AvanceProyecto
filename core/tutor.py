# core/tutor.py — Clase TutorSocratico
# Consulta todos los modelos disponibles en tu API key de Gemini,
# prioriza flash y rota automáticamente cuando se agota la cuota (error 429).
# Soporta cambio de materia en caliente sin perder la sesión.

import os
from google import genai
from google.genai import types
from config.subjects import SUBJECTS


class TutorSocratico:

    def __init__(self, subject_id="db"):
        """
        Inicializa el cliente Gemini, obtiene todos los modelos disponibles
        en tu API key y arranca el chat con el system prompt de la materia.
        Args:
            subject_id: ID de la materia activa. Ver config/subjects.py
        """
        clave_api = os.getenv("GEMINI_API_KEY")
        if not clave_api:
            raise ValueError("No se encontró GEMINI_API_KEY en el archivo .env")

        # Inicializar cliente con el SDK nuevo (igual que en tu trabajo.py)
        self.client = genai.Client(api_key=clave_api)
        self.subject_id = subject_id
        self.current_model_idx = 0

        # Cargar lista de modelos disponibles en tu API key
        self.modelos_disponibles = self._cargar_modelos()
        print(f"✅ Modelo activo: {self.modelos_disponibles[0]}")
        print(f"📋 Modelos de respaldo: {self.modelos_disponibles[1:]}\n")

        # Iniciar sesión de chat
        self.chat = self._iniciar_chat()

    # ── Carga dinámica de modelos ─────────────────────────────────────────────
    def _cargar_modelos(self):
        """
        Consulta la API para obtener todos los modelos disponibles en tu key.
        Prioriza modelos 'flash' por velocidad y menor consumo de cuota.
        Excluye modelos 'vision' que no son compatibles con chat de texto.
        Fallback a lista manual si la API no responde.
        """
        try:
            disponibles = list(self.client.models.list())

            # Buscar modelo flash como principal (igual que en tu trabajo.py)
            modelo_principal = None
            for modelo in disponibles:
                nombre = modelo.name.lower()
                 # ← Agregar "tts" not in nombre y "preview" not in nombre
                if "flash" in nombre and "tts" not in nombre and "preview" not in nombre:
                    modelo_principal = modelo.name
                    break

            # Si no hay flash, usar el primero disponible
            if not modelo_principal:
                modelo_principal = disponibles[0].name

            # Construir lista: principal primero, luego los demás Gemini compatibles
            lista = [modelo_principal]
            for m in disponibles:
                nombre = m.name.lower()
                if (
                    "gemini" in nombre
                    and "vision" not in nombre
                    and "tts" not in nombre        # ← agregar
                    and "preview" not in nombre    # ← agregar
                    and m.name != modelo_principal
    ):
        
                    lista.append(m.name)

            return lista

        except Exception as e:
            # Fallback si no hay conexión al momento de iniciar
            print(f"[Advertencia] No se pudo listar modelos: {e}. Usando fallback.")
            return ["gemini-2.0-flash", "gemini-1.5-flash", "gemini-pro"]

    # ── Inicio de sesión de chat ──────────────────────────────────────────────
    def _iniciar_chat(self, historial_previo=None):
        modelo_actual = self.modelos_disponibles[self.current_model_idx]
        prompt = SUBJECTS[self.subject_id]["system_prompt"]
        return self.client.chats.create(
        model=modelo_actual,
        config=types.GenerateContentConfig(
            system_instruction=prompt,
            tools=[types.Tool(google_search=types.GoogleSearch())]
        ),
        history=historial_previo or []
      )


    # ── Cambio de materia en caliente ─────────────────────────────────────────
    def cambiar_materia(self, nuevo_subject_id):
        """
        Cambia la materia activa y reinicia el chat con el nuevo system prompt.
        Conserva el modelo actual, solo cambia el system prompt.
        Args:
            nuevo_subject_id: ID de la nueva materia. Ver config/subjects.py
        """
        if nuevo_subject_id not in SUBJECTS:
            raise ValueError(f"Materia '{nuevo_subject_id}' no encontrada")
        self.subject_id = nuevo_subject_id
        self.chat = self._iniciar_chat()

    # ── Migración al siguiente modelo (anticaídas 429) ────────────────────────
    def _migrar_modelo(self):
        """
        Avanza al siguiente modelo de la lista cuando se agota la cuota.
        Preserva el historial de conversación para no perder el contexto.
        Retorna False si ya se agotaron todos los modelos disponibles.
        """
        self.current_model_idx += 1

        if self.current_model_idx >= len(self.modelos_disponibles):
            return False  # No quedan más modelos

        nuevo_modelo = self.modelos_disponibles[self.current_model_idx]
        print(f"[Sistema] Cuota agotada. Migrando a: {nuevo_modelo}")

        # Recuperar historial antes de migrar para preservar el contexto
        try:
            historial = self.chat.get_history()
        except AttributeError:
            historial = getattr(self.chat, "history", [])

        self.chat = self._iniciar_chat(historial_previo=historial)
        return True

    # ── Envío de mensajes ─────────────────────────────────────────────────────
    def enviar_mensaje(self, mensaje):
        """
        Envía un mensaje y retorna la respuesta del tutor.
        Si hay error 429 (cuota agotada), migra automáticamente al
        siguiente modelo disponible y reintenta sin perder el contexto.
        Args:
            mensaje: Texto del estudiante (puede incluir contenido de archivo).
        Returns:
            Respuesta del tutor como string.
        """
        while True:
            try:
                respuesta = self.chat.send_message(mensaje)
                return respuesta.text

            except Exception as e:
                error = str(e).lower()

                # Error de cuota: migrar al siguiente modelo disponible
                if any(k in error for k in ["429", "quota", "exhausted"]):
                    if not self._migrar_modelo():
                        return "⚠️ Se agotaron todos los modelos disponibles. Intenta más tarde."
                else:
                    # Error inesperado: reportar sin crashear la app
                    return f"❌ Error al contactar la IA: {e}"
