<p align="center"><a href="https://pfelipm.github.io/c64-demo-bench/en/"><img src="img/compartir.png" alt="Ovejas eléctricas: a city at night, pyramids and a pixel art sheep" width="768"></a></p>

<p align="center">🇪🇸 <a href="README.md">Español</a> · 🇬🇧 <strong>English</strong></p>

# C64-demo-bench · Do machines dream of electric sheep?

One idea, given to different AI models: make a tribute demo to the Commodore 64, *Blade Runner* and the music of Vangelis.

**▶ Come in: https://pfelipm.github.io/c64-demo-bench/en/**

⚠️ The demos contain flashing lights.

| Demo | Model | Run | Video |
|---|---|---|---|
| Electric Sheep | Claude Opus 5.5 | [Demo](https://pfelipm.github.io/electric-sheep/) · [code](https://github.com/pfelipm/electric-sheep) | [YouTube](https://youtu.be/ZQ4pj_Nodhs) |
| Ovejas eléctricas | Claude Opus 5.6 | [Demo](https://pfelipm.github.io/c64-demo-bench/demos/opus-5.6/) · [code](demos/opus-5.6) | [YouTube](https://youtu.be/tOT4y9gUYoA) |

It is called a *bench*, but nobody gets a score: nostalgia rules here. The original brief, the rules and the figures are on the website.

## Adding a demo

1. Copy the demo to `demos/<model>/`.
2. Add its entry to `DEMOS` in `construir.py`, and its images to `img/`.
3. Run `python3 construir.py`: it generates `index.html` and `en/index.html`.

The headline font comes from the character set of the Opus 5.6 demo (`fuentes/crear_fuente.py`).

## Credits

- **Idea and direction:** Pablo Felip (aka NEXUS 10)
- **Demos:** the AI model named in each one
- **Website:** Claude Opus 5.6

A non-profit tribute. Commodore 64, *Blade Runner* and *Do Androids Dream of Electric Sheep?* belong to their respective owners.

## Licence

[MIT](LICENSE)
