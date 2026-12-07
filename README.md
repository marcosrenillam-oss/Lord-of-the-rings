# The Lord of the Rings · Chronicles of Middle-earth

RPG web 2D en español. Sal de La Comarca con el Anillo, cruza la Tierra Media y llega al Monte del Destino. Trece etapas de historia, siete destinos secundarios, dos interiores, ocho hazañas y guardado local.

## Jugar

Ejecuta `npm start` con Node 20 o posterior y abre <http://localhost:8000>. Puedes cambiar el puerto con `PORT`. El juego está íntegramente en `dist/` y sirve también desde cualquier servidor HTTP estático.

| Control | Acción |
| --- | --- |
| WASD | Movimiento cardinal, 32 px por paso |
| E o Espacio | Hablar, examinar y avanzar el diálogo |
| Enter o Escape | Mochila o cerrar menú |
| M | Atlas de la Tierra Media |
| 1 a 4 | Acciones de combate |

Empiezas cerca de Bolsón Cerrado. Habla con Gandalf y cruza el puente oriental. En el atlas puedes volver a zonas visitadas y descubrir rutas secundarias. Las piedras de camino restauran la salud. El guardado pertenece al navegador y al dominio en el que juegas.

## Desplegar

- **Vercel.** Importa este repositorio y pulsa **Deploy**. `vercel.json` publica el directorio `dist` sin instalación ni compilación.
- **GitHub Pages.** En **Settings → Pages → Build and deployment**, selecciona **GitHub Actions**. Ejecuta el flujo **GitHub Pages** en **Actions**. Los próximos cambios en `main` vuelven a publicar el juego.

## Estructura

- `dist/world.js` contiene mapas, cuadrículas de colisión, portales y datos de las rutas.
- `dist/game.js` contiene movimiento, cámara, combate, diálogos, interfaz y guardado.
- `dist/assets/` contiene arte del proyecto y las referencias visuales. Véase [ART.md](ART.md) para el origen de cada recorte.
- `npm test` comprueba conectividad, portales, posiciones iniciales y recursos.

Los escenarios se componen de casillas de suelo y objetos independientes. Los pasos de la campaña están trazados en `dist/terrain.js`. Hobbiton y sus interiores tienen planos propios en `dist/levels.js`. Las colisiones salen del tipo de casilla y de la huella de cada objeto. El atlas gráfico de juego combina recortes de los recursos aportados con elementos dibujados por código. Las flechas señalan rutas disponibles y los puntos indican umbrales de puertas. Cada aventura permite escoger entre Frodo y Mara. El navegador puede instalar la aventura como app web con el icono del Anillo.
