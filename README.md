# AvanceProyecto
                                                      Socratix AI Tutor
                                Documento de presentación técnica y guía de ejecución
                                                  Naren Santiago Rojas Sanchez
                                                  David Santiago Prieto Beltran
                                                  
Repositorio oficial: https://github.com/Narens-dev/AvanceProyecto

1. Descripción general
Socratix es una aplicación web educativa que implementa un tutor socrático apoyado por inteligencia artificial. El sistema guía al estudiante mediante preguntas estratégicas en lugar de entregar respuestas directas, manteniendo el enfoque en la materia activa y permitiendo interacción por chat, archivos y voz.
El proyecto fue construido en un solo repositorio, integrando backend y frontend en la misma aplicación. La ejecución final no depende de Node.js, ya que la interfaz se sirve desde Flask como archivos estáticos.
3. Objetivo del proyecto
Desarrollar un tutor académico inteligente capaz de asistir al estudiante en distintas materias, con control de contexto, soporte para documentos, audio, micrófono e historial de tutorías, todo dentro de una arquitectura simple y desplegable.
4. Arquitectura del sistema
La solución quedó organizada en una arquitectura monolítica ligera:
•	Backend en Flask para exponer endpoints, manejar sesiones y conectar con Gemini.
•	Frontend basado en HTML, CSS y React JSX servido desde la carpeta static.
•	Módulos Python separados para tutor, voz, lectura de archivos y rutas.
•	Una sola base de código para facilitar mantenimiento, ejecución y publicación en GitHub.
3.1 Estructura general del proyecto
   <img width="553" height="1228" alt="image" src="https://github.com/user-attachments/assets/7bbad49e-b114-44fd-9885-ef3f8183e9ce" />

 
5. Tecnologías utilizadas
   
4.1 Backend
•	Python
•	Flask
•	Google Gemini API
•	gTTS
•	PyPDF2
•	python-docx
•	python-dotenv

4.2 Frontend
•	HTML
•	CSS
•	React JSX
•	Fetch API
•	Web Speech API
7. Funcionalidades implementadas
•	Tutor socrático por materia.
•	Chat con contexto por asignatura.
•	Subida de archivos con lectura real del contenido.
•	Preguntas de seguimiento manteniendo contexto del archivo.
•	Restricción de enfoque para impedir que el tutor se desvíe a otra materia.
•	Audio de respuestas con control manual de reproducir y detener.
•	Reconocimiento por micrófono.
•	Historial de tutorías y modo lectura.
•	Botón de nueva tutoría para reiniciar sesión y contexto.
•	Selección de modelos Gemini compatible con chat, evitando modelos TTS o preview no aptos.
<img width="824" height="442" alt="image" src="https://github.com/user-attachments/assets/c96fbf2f-92ca-4d71-a3e2-e05fccfb6c35" />

 
8. Mejoras realizadas durante el desarrollo
6.1 Flujo de archivos
•	Se corrigió el comportamiento de subida automática del archivo.
•	Se permitió adjuntar el archivo y escribir una pregunta antes de enviarlo.
•	Se mejoró la construcción del mensaje al backend para que el contenido real del archivo se use en la tutoría.
<img width="900" height="471" alt="image" src="https://github.com/user-attachments/assets/2671ce15-a1c5-486d-a694-9cf3d56933c0" />


6.2 Contexto de archivo
•	Se guardó el contenido del archivo en sesión para permitir preguntas posteriores.
•	Se limpió el contexto del archivo al cambiar de materia o iniciar una nueva tutoría.
<img width="597" height="1350" alt="image" src="https://github.com/user-attachments/assets/a5efe4ec-f9c1-4b48-bc72-1190cf5d68cd" />

 
6.3 Restricción por materia
•	Se reforzó el prompt para mantener el foco en la materia activa.
•	Si el archivo pertenece a otra materia, el tutor lo identifica y redirige la conversación sin abandonar el contexto académico correspondiente.
 <img width="900" height="427" alt="image" src="https://github.com/user-attachments/assets/10cef348-c61d-4cab-8240-0d01886554ce" />

6.4 Audio
•	Se eliminó la reproducción automática de las respuestas.
•	Se añadió control global para evitar múltiples audios simultáneos.
•	El botón cambia dinámicamente entre Escuchar y Detener.
6.5 Micrófono
•	Se ajustó el flujo de captura por voz para permitir consultas habladas.
•	Se adoptó un enfoque más simple y estable según el navegador para el reconocimiento.
6.6 Nueva tutoría
•	Se conectó el botón de nueva tutoría de la barra lateral con el backend.
•	Ahora reinicia la sesión, limpia el contexto y restaura el estado del chat.
6.7 Modelo Gemini
•	Se filtraron modelos no compatibles con chat, especialmente modelos TTS.
•	Se evitó la selección accidental de modelos preview no apropiados para la herramienta de búsqueda o conversación.
7. Instalación del proyecto
1.	Clonar el repositorio:
git clone https://github.com/Narens-dev/AvanceProyecto
cd AvanceProyecto
2.	Crear el entorno virtual:
Windows:
python -m venv venv
venv\Scripts\activate
Linux/macOS:
python -m venv venv
source venv/bin/activate
3.	Instalar dependencias:
pip install -r requirements.txt
4.	Crear el archivo .env en la raíz del proyecto.
5.	Agregar la API Key de Gemini y las variables necesarias.
8. Configuración del archivo .env
Ejemplo básico:
GEMINI_API_KEY=tu_api_key_aqui
SECRET_KEY=tu_clave_secreta
9. Ejecución del proyecto
Como todo quedó integrado en un solo repositorio, el sistema se ejecuta levantando Flask:
python app.py
Luego abrir en el navegador: http://127.0.0.1:5000
O http:Localhost:5000
10. Guía de uso
10.1 Consultas por chat
6.	Escribir la pregunta en el cuadro de texto.
7.	Presionar Enter o el botón de enviar.
8.	Leer la respuesta guiada del tutor.

10.2 Subida de archivos
9.	Pulsar el botón +.
10.	Seleccionar la opción de subir archivo.
11.	Adjuntar el documento.
12.	Escribir una pregunta opcional sobre el archivo.
13.	Enviar el mensaje.


10.3 Uso del micrófono
14.	Pulsar el botón +.
15.	Seleccionar Hablar.
16.	Realizar la consulta por voz.
17.	Esperar la transcripción y envío al chat.


10.4 Reproducción de audio
18.	Pulsar Escuchar en una respuesta del asistente.
19.	Pulsar Detener si se desea interrumpir el audio.


10.5 Nueva tutoría
20.	Pulsar el botón + Nueva Tutoría en la barra lateral.
21.	Se reinicia el chat y el contexto de la sesión actual.


13. Posibles mejoras futuras
•	Persistencia del historial en base de datos.
•	Soporte para más materias.
•	Autenticación de usuarios.
•	Despliegue en la nube.
•	Panel administrativo.
•	Mejoras visuales y experiencia de usuario.


14. Conclusión
El proyecto Socratix AI Tutor evolucionó desde una base de tutoría inteligente hasta una plataforma educativa más robusta, con soporte para múltiples formas de interacción, control de contexto académico y una arquitectura clara para demostración y crecimiento futuro.
