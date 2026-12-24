# C64 Megademo: "Do Androids Dream of Electric Sheep?"
### Homenaje a Philip K. Dick, Vangelis y la Demoscene del Commodore 64

Una **megademo multiparte completa** implementada en **HTML5 / Web Audio API / Canvas 2D / CSS3 nativo** sin librerías externas ni dependencias, diseñada para recrear el look & feel, los efectos técnicos característicos y el sonido de las mejores producciones de la demoscene de C64.

---

## 🎹 1. Motor de Sonido: Doble SID (2x MOS 8580 / 6581)

La banda sonora emula la atmósfera ciberpunk/noir de *Blade Runner* y el sintetizador Yamaha CS-80 tocado a través de **dos chips SID (6 canales de audio simultáneos)**:

* **SID #1 ($D400 - Canal Izquierdo):**
  * **Voz 1 (Lead CS-80 Brass):** Onda de pulso con modulación de ancho de pulso continua (PWM), filtro paso-bajo resonante (Low-Pass Filter) con barrido agresivo de frecuencias y vibrato retardado con portamento.
  * **Voz 2 (Sub-Bass):** Onda triangular profunda (el bajo característico analógico del C64) con refuerzo de sierra suboctava.
  * **Voz 3 (Atmospheric Rain / Wind):** Generador de ruido analógico basado en el registro LFSR del SID filtrado por paso-banda (Band-Pass) modulado por un LFO suave para recrear la lluvia ácida de Los Ángeles 2019.
* **SID #2 ($D420 - Canal Derecho / Estéreo):**
  * **Voz 4 (Blade Runner 16th Arpeggio):** Secuencia sincopada hipnótica a semicorcheas con onda cuadrada estrecha (25% duty cycle).
  * **Voz 5 (Warm Pad Chords):** Acordes de apoyo con onda diente de sierra filtrada cálida.
  * **Voz 6 (Metallic Bells / SAM):** Tonos acampanados metálicos mediante modulación en anillo (*ring modulation*) y canal de voz sintética.
* **Módulo de Síntesis Vocal SAM (Software Automatic Mouth):**
  * Recrea el sintetizador de formantes de 8 bits de 1982 del Commodore 64.
  * Banco de 3 filtros de formantes (F1, F2, F3) excitados por pulsos glotales cuantizados y ruido para consonantes sordas.
  * Pronuncia frases icónicas:
    1. *"Do androids dream of electric sheep?"*
    2. *"All those moments will be lost in time..."*
    3. *"Like tears in rain."*

---

## 📺 2. Las 5 Partes de la Megademo

1. **Parte 0: Boot sequence & Fastloader (SYS 2048)**
   * Pantalla azul clásica del Commodore 64 BASIC v2 con contador de memoria RAM libre.
   * Ejecución de `LOAD "*",8,1`.
   * Efecto de **Fastloader**: bandas de barrido (*raster stripes*) parpadeando a toda velocidad en los bordes como un cartucho *Action Replay* o *Epyx Fastload*.
2. **Parte 1: Neopolis 2019 & Open Borders**
   * Hack de **apertura de bordes (*Open Borders*)**: la acción gráfica supera el marco de 320x200 del VIC-II y dibuja en los bordes superior e inferior.
   * Skyline pixel art de la monumental pirámide de la Tyrell Corporation y rascacielos con ventanas y luces de neón parpadeantes.
   * Vehículo Spinner surcando el cielo nocturno.
   * Lluvia procedural y scroller senoidal oscilante inferior con tipografía PETSCII auténtica.
3. **Parte 2: 3D Origami Sheep / Unicorn (Vector Wireframe)**
   * Motor vectorial 3D en tiempo real: rotación en los tres ejes ($X, Y, Z$) con proyección en perspectiva de una oveja cibernética / unicornio de origami.
   * Barras de color de cobre (*copper raster bars*) ondulando senoidalmente en el fondo.
   * Entrada de la voz SAM con subtítulo en pantalla.
4. **Parte 3: Voight-Kampff Test (The Amiga Twister & Cyber-Iris)**
   * Efecto **Twister 3D**: columnas retorcidas en rotación calculadas por modulación senoidal, demostrando el famoso truco con el que los programadores de C64 emulaban los efectos del chipset del Commodore Amiga.
   * Iris cibernético de replicante en el centro que **se dilata y reacciona en tiempo real a la energía de graves del motor SID**.
5. **Parte 4: Tears in Rain & Demoscene Greetings**
   * Campo de estrellas / lluvia en 3D en aceleración.
   * Banner de homenaje en caracteres PETSCII.
   * **Ecualizador de 6 canales del Dual SID** mostrando los registros activos en tiempo real.
   * Gran scroller de saludos a los grupos legendarios de la escena: *Crest, Booze Design, Fairlight, Censor Design, Smash Designs, Triad, Camelot, Oxyron, Plush, Noice, Offence, Genesis Project...*

---

## 🕹️ 3. Panel de Control Interactivo

En la base del monitor encontrarás:
* **Botones de Parte (0 a 4):** Para saltar directamente a cualquier escena.
* **AUTO-ADVANCE:** Activa o desactiva la transición automática entre escenas.
* **Mesa de Mezclas Dual SID:** Permite mutear/activar de forma independiente cualquiera de las 6 voces para apreciar la ingeniería de sonido.
* **Disparadores SAM:** Para hacer hablar al sintetizador en cualquier momento.
* **CRT FX:** Activa/desactiva las líneas de escaneado (*scanlines*) y brillo de fósforo.
* **FULLSCREEN:** Pantalla completa en monitor 1084S retro.

---

## 🚀 Cómo ejecutarlo

Solo tienes que abrir [index.html](index.html) en cualquier navegador web moderno (Chrome, Firefox, Edge, Safari):
* Puedes hacer doble clic directamente en el archivo `index.html`.
* O servirlo con un servidor local si lo prefieres: `python3 -m http.server 8080`.
