# ELECTRIC SHEEP // 6510

Homenaje multiparte (*trackmo*) a la **demoscene del Commodore 64**, a la novela *¿Sueñan los androides con ovejas eléctricas?* de **Philip K. Dick** y a la banda sonora de **Vangelis** para *Blade Runner*, construido 100 % desde cero en **HTML5 + CSS3 + JavaScript puro** sin dependencias externas.

## Ejecución

No requiere servidor ni compilación:
* Abre directamente `index.html` en cualquier navegador moderno, o bien sírvelo en local (`python3 -m http.server 8080`).
* Pulsa **`POWER ON C64 // RUN DEMO`** (o `Espacio` / `Enter`) para desbloquear el motor Web Audio API e iniciar la *trackmo*.

## Arquitectura Técnica

* **`js/c64-core.js` — Motor Gráfico VIC-II PAL (384×272):**
  * Área central de 320×200 rodeada por los bordes superior, inferior y laterales abiertos (384×272 píxeles totales).
  * Paleta exacta de 16 colores **Colodore / Pepto**, tramado ordenado Bayer 4×4 en modo multicolor (píxel doble 160×200), ROM 8×8 estilo C64 + símbolos gráficos **PETSCII**, *sprites* multicolor con expansión y rasterizador de triángulos con transparencia estilo *Glenz*.
* **`js/sid-synth.js` — Sintetizador MOS 6581/8580 + Voz S.A.M. de 4 bits:**
  * Síntesis DSP a nivel de muestra con 3 canales SID (acumuladores de fase, formas de onda combinadas Pulso+Sierra, PWM continuo, modulación en anillo, registro LFSR de ruido de 23 bits, envolventes ADSR y *wavetables* de percusión a 50 Hz).
  * Filtro multimodo resonante Chamberlin de 2 polos conmutable en vivo entre **MOS 6581** (saturación asimétrica cálida) y **MOS 8580** (barrido limpio y cristalino).
  * Sintetizador vocal por formantes inspirado en **S.A.M. (*Software Automatic Mouth*, 1982)** cuantizado a 4 bits (16 niveles) y diezmado a 7.812 Hz imitando la escritura directa sobre el registro `$D418` del SID.
* **`js/soundtrack.js` — Suite Musical *"Do Androids Dream? (6581 Suite)"*:**
  * Secuenciador sincronizado al reloj CIA PAL de 50,125 Hz que enlaza cinco movimientos originales inspirados en el Yamaha CS-80 de Vangelis y los clásicos del C64 (arpegios de acordes a 50 Hz en un solo canal, percusión intercalada en el canal de bajo y solos con *portamento* y vibrato progresivo).
* **`js/scenes.js` — Las 6 Partes de la Trackmo:**
  * **`BOOT`:** Reset en frío, BASIC V2, carga desde unidad 1541 (`LOAD"ELECTRIC SHEEP",8,1`) y descompresión *Exomizer* en el borde.
  * **`I · LOS ANGELES // NOV 2019`:** Horizonte *cyberpunk-noir* en *parallax* con la pirámide Tyrell/Rosen, antorchas de refinería animadas, reflejos sobre lluvia, *Spinners* cruzando los bordes laterales abiertos, logotipo oscilante en el borde superior y *sine-scroller* 2×2 en el borde inferior.
  * **`II · VOIGT-KAMPFF`:** Primer plano multicolor en *dithering* de un ojo replicante reflejando llamas con dilatación pupilar reactiva, columna 3D *Raster Twister / Kefrens* extendida a los bordes y diálogo hablado en 4 bits por S.A.M. con barras `$D020` de carga digital.
  * **`III · NEXUS-6 // AMIGA ENVY`:** Suelo ajedrezado en perspectiva 3D a 50 fps con el **Unicornio de Origami** en vectores translúcidos *Glenz*, esfera *Boing* facetada rebotando y enjambre de 14 *sprites* multiplexados orbitando por encima de los bordes abiertos.
  * **`IV · ELECTRIC SHEEP // PENFIELD`:** Plasma multicolor a pantalla completa, *scroll* de código máquina 6502 + PETSCII y ovejas eléctricas cibernéticas saltando un bus de empatía de Mercer entre chispas.
  * **`V · SPARKS IN THE DARK`:** Nocturno bajo la lluvia en la azotea del edificio Bradbury, paloma blanca pixelada alzando el vuelo, monólogo poético original fundido mediante rampas de luminancia hardware del C64, créditos y *greetings* a grupos míticos de la escena, y apagado físico del tubo CRT.

## Créditos

* **Idea y dirección:** Pablo Felip (aka Nexus 10)

## Controles y Atajos

* **`Espacio`**: Pausar / Reanudar (o iniciar)
* **`0` – `5`**: Saltar directamente a `BOOT` o a las Partes `I`–`V`
* **`S`**: Alternar chip **SID 6581** / **SID 8580** en tiempo real
* **`C`**: Alternar monitor **CRT 1702** (*scanlines* + sangrado PAL) / **RGB Pixel-Perfect**
* **`L`**: Activar / Desactivar bucle continuo
* **`F`**: Pantalla completa
* **`H`**: Mostrar / Ocultar el HUD con osciloscopio de 4 canales y botones de *mute* por voz
