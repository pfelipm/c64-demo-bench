# Ovejas eléctricas

Demo multiparte (5 min 7 s) en homenaje a la escena del Commodore 64, a *¿Sueñan los androides con ovejas eléctricas?* y a *Blade Runner*.
HTML, CSS y JavaScript sin bibliotecas, imágenes ni sonidos grabados: todo se genera por código.

**Para verla:** abre `index.html` en un navegador actual y pulsa espacio. Contiene luces intermitentes.

| Tecla | Acción |
|---|---|
| Espacio / clic | Empezar, pausar |
| ← → | Cambiar de parte |
| F / doble clic | Pantalla completa |
| C | Tubo CRT o píxel puro |
| R | Con reverb o SID puro |

## Archivos

- `js/sid.js`: tres SID emulados (osciladores, ADSR, filtro), player a 50 Hz, eco y reverb. Corre en un AudioWorklet.
- `js/speech.js`: voz en español por síntesis de formantes.
- `js/song.js`: la música, los instrumentos, los textos hablados y la duración de cada parte.
- `js/vic.js`: framebuffer de 384×272 con 16 colores, fuente, sprites y rótulos.
- `js/crt.js`: salida WebGL con efecto de tubo; si no hay WebGL, usa canvas 2D.
- `js/partes1.js`, `partes2.js`, `partes3.js`: los efectos. Cada parte es una función del frame.
- `js/director.js`, `js/main.js`: transiciones, subtítulos, reloj y controles.

Es una recreación del estilo, no código 6502: respeta la paleta, la resolución y los 50 Hz, pero no los límites de ciclos ni de memoria de la máquina real.
