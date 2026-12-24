<p align="center"><a href="https://pfelipm.github.io/c64-demo-bench/"><img src="img/compartir.png" alt="Ovejas eléctricas: una ciudad de noche, pirámides y una oveja en pixel art" width="768"></a></p>

<p align="center">🇪🇸 <strong>Español</strong> · 🇬🇧 <a href="README.en.md">English</a></p>

# C64-demo-bench · ¿Sueñan las máquinas con ovejas eléctricas?

Una misma idea, propuesta a distintos modelos de IA: crear una demo homenaje al Commodore 64, a *Blade Runner* y a la música de Vangelis.

**▶ Entra aquí: https://pfelipm.github.io/c64-demo-bench/**

⚠️ Las demos contienen luces intermitentes.

| Demo | Modelo | Ejecutar | Vídeo |
|---|---|---|---|
| Electric Sheep | Claude Opus 5.5 | [Demo](https://pfelipm.github.io/electric-sheep/) · [código](https://github.com/pfelipm/electric-sheep) | [YouTube](https://youtu.be/ZQ4pj_Nodhs) |
| Ovejas eléctricas | Claude Opus 5.6 | [Demo](https://pfelipm.github.io/c64-demo-bench/demos/opus-5.6/) · [código](demos/opus-5.6) | [YouTube](https://youtu.be/tOT4y9gUYoA) |

Se llama *bench*, pero no reparte notas: aquí manda la nostalgia. El encargo original, las reglas y las cifras están en la web.

## Añadir una demo

1. Copia la demo en `demos/<modelo>/`.
2. Añade su ficha a `DEMOS` en `construir.py`, y sus imágenes a `img/`.
3. Ejecuta `python3 construir.py`: genera `index.html` y `en/index.html`.

La fuente de los titulares sale del juego de caracteres de la demo de Opus 5.6 (`fuentes/crear_fuente.py`).

## Créditos

- **Idea y dirección:** Pablo Felip (aka NEXUS 10)
- **Demos:** el modelo de IA que figura en cada una
- **Web:** Claude Opus 5.6

Homenaje sin ánimo de lucro. Commodore 64, *Blade Runner* y *¿Sueñan los androides con ovejas eléctricas?* pertenecen a sus respectivos titulares.

## Licencia

[MIT](LICENSE)
