// Avatar.jsx — Avatar animado con Lottie y anillos de pulso
// Muestra una animación Lottie de un robot/asistente IA.
// Cuando isSpeaking=true (la IA está hablando) los anillos se activan
// cambiando de color morado suave a cyan pulsante.
// Props:
//   isSpeaking: bool — true mientras se reproduce el audio de la respuesta

function Avatar({ isSpeaking }) {

  // Agrega la clase "speaking" a los anillos cuando la IA habla
  const ringClass = (base) => base + (isSpeaking ? " speaking" : "");

  return (
    <div className="avatar-panel">
      <div className="avatar-wrapper">

        {/* Anillos de pulso — 3 capas con delays distintos para efecto de onda */}
        <div className={ringClass("avatar-ring")}></div>
        <div className={ringClass("avatar-ring")}></div>
        <div className={ringClass("avatar-ring")}></div>

        {/* Animación Lottie del avatar — robot IA desde LottieFiles CDN */}
        {/* Si prefieres una animación local, cambia el src a: /static/js/Lottie/lottie.json */}
        <lottie-player
          src="/static/js/Lottie/lottie.json"
          background="transparent"
          speed="1"
          loop
          autoplay
        ></lottie-player>

      </div>
    </div>
  );
}
