# core/file_reader.py — Módulo de lectura de archivos de SOCRATIX
# Extrae texto de archivos subidos por el estudiante.
# Soporta: PDF, DOCX, SQL, TXT, CSV, JSON.
# Limita el contenido a 10.000 caracteres para no saturar el contexto de Gemini.

MAX_CHARS = 10_000


def leer_archivo(file_bytes, filename):
    """
    Extrae el contenido textual de un archivo subido.
    Args:
        file_bytes: Contenido del archivo en bytes.
        filename:   Nombre del archivo (para detectar tipo por extensión).
    Returns:
        Texto extraído con encabezado y límite aplicado,
        listo para enviarse al tutor como parte del mensaje.
    """
    import io

    nombre = filename.lower()
    texto = ""

    try:
        if nombre.endswith(".pdf"):
            texto = _leer_pdf(io.BytesIO(file_bytes))

        elif nombre.endswith(".docx"):
            texto = _leer_docx(io.BytesIO(file_bytes))

        elif nombre.endswith((".sql", ".txt", ".csv", ".json")):
            texto = file_bytes.decode("utf-8", errors="ignore")

        else:
            return f"[Archivo no soportado: {filename}. Usa PDF, DOCX, SQL, TXT, CSV o JSON]"

    except Exception as e:
        return f"[Error leyendo {filename}: {str(e)}]"

    # Aplicar límite de caracteres y retornar con encabezado
    return f"\n--- ARCHIVO: {filename} ---\n{texto[:MAX_CHARS]}\n--- FIN ---\n"


def _leer_pdf(file_obj):
    """Extrae texto de todas las páginas de un PDF usando PyPDF2."""
    import PyPDF2
    lector = PyPDF2.PdfReader(file_obj)
    return "\n".join(pagina.extract_text() or "" for pagina in lector.pages)


def _leer_docx(file_obj):
    """Extrae texto de todos los párrafos de un documento Word (.docx)."""
    import docx
    doc = docx.Document(file_obj)
    return "\n".join(parrafo.text for parrafo in doc.paragraphs)
