# core/voice.py — Módulo de voz de SOCRATIX
# TTS: convierte texto a audio MP3 usando gTTS (Google Text-to-Speech).
# STT: transcribe audio WAV a texto usando SpeechRecognition + Google Speech API.

import io
import re
import os
import tempfile
from gtts import gTTS


def texto_a_voz(texto):
    """
    Convierte texto a audio MP3.
    Limpia Markdown y etiquetas [IMAGEN: ...] antes de leer
    para que el avatar no lea basura visual.
    Retorna los bytes del MP3 generado.
    """
    # Eliminar etiquetas de imagen y formato Markdown
    limpio = re.sub(r"\[IMAGEN:\s*.*?\]", "", texto, flags=re.IGNORECASE)
    limpio = re.sub(r"[*_#`]", "", limpio).strip()

    tts = gTTS(text=limpio, lang="es", tld="com.mx")
    buffer = io.BytesIO()
    tts.write_to_fp(buffer)
    return buffer.getvalue()


def voz_a_texto(audio_bytes):
    import speech_recognition as sr
    from pydub import AudioSegment
    import io

    texto = None
    try:
        # Convertir webm/ogg a WAV usando pydub
        audio_segment = AudioSegment.from_file(io.BytesIO(audio_bytes))
        
        wav_buffer = io.BytesIO()
        audio_segment.export(wav_buffer, format="wav")
        wav_buffer.seek(0)

        r = sr.Recognizer()
        with sr.AudioFile(wav_buffer) as source:
            r.adjust_for_ambient_noise(source)
            data = r.record(source)
            texto = r.recognize_google(data, language="es-ES")

    except sr.UnknownValueError:
        texto = None
    except Exception as e:
        print(f"[Voice STT] Error: {e}")
        texto = None

    return texto


