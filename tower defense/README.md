# Tower Defense - Simple

Pequeño juego de Tower Defense hecho con HTML/CSS/JS. Abre `index.html` en tu navegador (doble-click o `abrir con` en Windows) y podrás jugar.

Controles básicos:
- Haz click en una torreta en la tienda y luego click en el mapa para colocarla. No puedes colocar torres sobre el camino.
- Ganas 1 dinero cada 3 segundos.
- Mata enemigos para obtener dinero extra (recompensas según enemigo).
- Pulsa "Iniciar siguiente wave" para lanzar la siguiente oleada.

Balance y ondas:
- `enemy1`: básico, poca vida y baja recompensa.
- `enemyStrong`: enemigo con más vida y mayor recompensa.
- `boss`: enemigo con muchísima vida y gran recompensa.

Consejos para completar:
- Coloca torres cerca del camino pero no encima de él, en puntos donde tengan mayor cobertura del trayecto.
- La partida es posible de completar con una estrategia razonable: los costes y recompensas están balanceados para permitir avanzar si se colocan torres inteligentemente.

Archivos relevantes:
- `index.html` - UI y canvas
- `style.css` - estilos
- `main.js` - lógica del juego
- `img/` - imágenes usadas (proveídas por el usuario)

Si quieres que mejore la IA de colocación, agregue mejoras, efectos visuales o un sistema de guardado, dímelo y lo implemento.