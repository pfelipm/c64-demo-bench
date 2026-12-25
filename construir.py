#!/usr/bin/env python3
"""Genera index.html (español) y en/index.html (inglés).
Los textos y las fichas de las demos están aquí. Para añadir una demo:
  1. Copia la demo en demos/<modelo>/.
  2. Pon en img/ su miniatura (<id>.webp) y cuatro capturas (<id>-1.webp a <id>-4.webp).
  3. Añade su ficha a DEMOS y ejecuta: python3 construir.py
La fuente de los titulares se genera con fuentes/crear_fuente.py."""
import hashlib, pathlib
from html import escape
AQUI = pathlib.Path(__file__).parent
WEB = 'https://pfelipm.github.io/c64-demo-bench/'
REPO = 'https://github.com/pfelipm/c64-demo-bench'

def version(f):
    # Cambia con el contenido, para que el navegador no use una copia antigua
    return f + '?v=' + hashlib.md5((pathlib.Path(__file__).parent / f).read_bytes()).hexdigest()[:8]
LISTA = 'https://www.youtube.com/playlist?list=PLGDpXmAx2iFg'

DEMOS = [
  dict(id='opus-5.5', basic='ELECTRIC SHEEP', bloques=390, titulo='Electric Sheep', modelo='Claude Opus 5.5', video='ZQ4pj_Nodhs',
       jugar='https://pfelipm.github.io/electric-sheep/', codigo='https://github.com/pfelipm/electric-sheep',
       es=dict(texto='La primera, y la más <em>oldschool</em>: barras raster, un scroller que ondula y una oveja 3D que echa chispas. Un test Voight-Kampff te mira a los ojos mientras el propio SID recita, en inglés, con la voz rasposa del viejo SAM.',
               fotos=['La ciudad bajo la lluvia, con el rótulo Los Angeles, November 2019', 'El ojo del test Voight-Kampff', 'La oveja 3D sobre un suelo de damero', 'Ovejas saltando la valla de noche'],
               datos=['3 oct 2026', '30 min', 'Medio', '4:04, con final en bucle', '2 chips, 6 voces', 'Inglés, estilo SAM', '1852 líneas de JS', 'Voz SAM y créditos']),
       en=dict(texto='The first one, and the most <em>oldschool</em>: raster bars, a rippling scroller and a 3D sheep that throws sparks. A Voight-Kampff test stares you in the eye while the SID itself speaks, in the raspy voice of good old SAM.',
               fotos=['The city in the rain, captioned Los Angeles, November 2019', 'The eye from the Voight-Kampff test', 'The 3D sheep on a checkerboard floor', 'Sheep jumping a fence at night'],
               datos=['3 Oct 2026', '30 min', 'Medium', '4:04, with a looping finale', '2 chips, 6 voices', 'English, SAM style', '1852 lines of JS', 'SAM voice and credits'])),
  dict(id='opus-5.6', basic='OVEJAS ELECTRICAS', bloques=413, titulo='Ovejas eléctricas', modelo='Claude Opus 5.6', video='tOT4y9gUYoA',
       jugar='{r}demos/opus-5.6/', codigo=REPO + '/tree/main/demos/opus-5.6',
       es=dict(texto='La más espectacular: un túnel, un unicornio de papel, twisters y bolas que forman figuras, dentro de un monitor de tubo simulado. En la azotea, bajo la lluvia, una voz sintética recita su monólogo en español junto a su oveja.',
               fotos=['Un ojo en primer plano con llamas reflejadas en el iris', 'Un unicornio de papel ante un sol a rayas', 'Ovejas saltando la valla bajo una luna con cara', 'Un androide bajo la lluvia junto a su oveja eléctrica'],
               datos=['24 dic 2026', '17 min', 'Medio', '5:07', '3 chips, 9 voces', 'Español, por formantes', '1160 líneas de JS', 'Voz más clara, textos completos y detalles gráficos']),
       en=dict(texto='The most spectacular: a tunnel, a paper unicorn, twisters and balls that morph into shapes, all inside a simulated CRT monitor. On a rooftop, in the rain, a synthetic voice recites its monologue in Spanish next to its sheep.',
               fotos=['A close-up of an eye with flames reflected in the iris', 'A paper unicorn in front of a striped sun', 'Sheep jumping a fence under a moon with a face', 'An android in the rain next to its electric sheep'],
               datos=['24 Dec 2026', '17 min', 'Medium', '5:07', '3 chips, 9 voices', 'Spanish, formant synthesis', '1160 lines of JS', 'Clearer voice, full texts and graphic details'])),
  dict(id='gemini-carbon', basic='SHEEP 6510', bloques=657, titulo='Electric Sheep // 6510', modelo='Gemini Carbon', video='kTFwXCp_BHU',
       jugar='{r}demos/gemini-carbon/', codigo=REPO + '/tree/main/demos/gemini-carbon',
       es=dict(texto='Muy fiel a la máquina: un solo SID con sus tres voces, los bordes abiertos y un panel con osciloscopio para silenciar cada canal o cambiar de chip. Hay un ojo con llamas, un unicornio de papel que se turna con la bola del Amiga y una paloma que alza el vuelo bajo la lluvia.',
               fotos=['Una ciudad nocturna bajo la lluvia, con una gran pirámide', 'Un ojo en primer plano con llamas reflejadas', 'Un unicornio de papel sobre un suelo de damero', 'Ovejas eléctricas saltando sobre un plasma azul y púrpura'],
               datos=['24 dic 2026', '18 min', 'Medio', '2:58', '1 chip, 3 voces', 'Inglés, estilo SAM', '3999 líneas de JS', 'Melodía, voz, textos completos, ovejas, unicornio, final propio y créditos']),
       en=dict(texto='Very faithful to the machine: a single SID with its three voices, open borders, and a panel with an oscilloscope where you can mute each channel or swap the chip. There is an eye full of flames, a paper unicorn taking turns with the Amiga ball, and a dove taking flight in the rain.',
               fotos=['A city at night in the rain, with a huge pyramid', 'A close-up of an eye reflecting flames', 'A paper unicorn over a checkerboard floor', 'Electric sheep jumping over a blue and purple plasma'],
               datos=['24 Dec 2026', '18 min', 'Medium', '2:58', '1 chip, 3 voices', 'English, SAM style', '3999 lines of JS', 'Melody, voice, full texts, sheep, unicorn, original ending and credits'])),
  dict(id='gemini-neon', basic='NEON 64KB', bloques=635, titulo='Electric Sheep // 64KB', modelo='Gemini Neon', video='psGu2_8jzpQ',
       jugar='{r}demos/gemini-neon/', codigo=REPO + '/tree/main/demos/gemini-neon',
       es=dict(texto='Tan cercana a un C64 de verdad como la de Opus 5.5: cielos tramados, bordes abiertos y 16 colores sin trampas. Un unicornio de papel se transforma en oveja eléctrica, 32 bolas serpentean por un túnel y una voz robótica se despide bajo la lluvia. El botón SID abre un monitor con las tres voces en directo.',
               fotos=['Los Ángeles al anochecer bajo la lluvia, con la pirámide de Tyrell', 'El ojo del test Voight-Kampff sobre un plasma', 'Un unicornio de papel en 3D entre barras de color', 'La azotea bajo la lluvia, iluminada por un relámpago'],
               datos=['25 dic 2026', '9 min', 'Alto', '3:27, en bucle', '1 chip, 3 voces', 'Inglés, por formantes', '3739 líneas de JS', 'Arranque sin servidor, percusión y voz']),
       en=dict(texto='As close to a real C64 as the Opus 5.5 one: dithered skies, open borders and an honest 16 colours. A paper unicorn morphs into an electric sheep, 32 balls snake through a tunnel, and a robotic voice says goodbye in the rain. The SID button opens a live monitor of all three voices.',
               fotos=['Los Angeles at dusk in the rain, with the Tyrell pyramid', 'The eye from the Voight-Kampff test over a plasma', 'A 3D paper unicorn between colour bars', 'The rooftop in the rain, lit by a flash of lightning'],
               datos=['25 Dec 2026', '9 min', 'High', '3:27, looping', '1 chip, 3 voices', 'English, formant synthesis', '3739 lines of JS', 'Starting without a server, drums and voice'])),
]

# Cara B: demos fuera de la selección principal, sin vídeo ni columna en las cifras. Tres capturas de 768x544.
CARA_B = dict(id='gemini-3.8-flash', titulo='Do Androids Dream of Electric Sheep?', modelo='Gemini 3.8 Flash',
  jugar='{r}demos/gemini-3.8-flash/', codigo=REPO + '/tree/main/demos/gemini-3.8-flash',
  es=dict(texto=['Antes de que existiera esta colección, Gemini 3.8 Flash ya había recibido el mismo encargo. La demo apareció después en una carpeta de pruebas, y aquí está, sin arreglar nada.',
      'Escribió la primera versión en 3 minutos; las demás necesitaron entre 9 y 30. Se le nota la prisa: la oveja es más bien una caja con patas, y la pirámide de Tyrell está dibujada, pero detrás de unos edificios que la tapan entera. También tiene su encanto: lluvia, neones, un test Voight-Kampff y un mismo tema de principio a fin, aunque la voz lo interrumpa sin miramientos.'],
    fotos=['La ciudad bajo la lluvia. La pirámide está ahí, detrás de los edificios', 'La oveja 3D, o eso dice ella', 'El ojo del test Voight-Kampff, entre dos twisters'],
    datos=[('Fecha','4 oct 2026'),('Primera versión','3 min'),('Duración','1:52, en bucle'),('SID virtual','2 chips, 6 voces'),('Voz','Inglés, con ayuda de la voz del navegador'),('Código','1401 líneas de JS'),('Retoques','Un repaso en el navegador y una voz que se oyera')]),
  en=dict(texto=['Before this collection existed, Gemini 3.8 Flash had already been given the same brief. The demo turned up later in a test folder, and here it is, with nothing fixed.',
      'It wrote the first version in 3 minutes; the others took between 9 and 30. The rush shows: the sheep is more of a box with legs, and the Tyrell pyramid is there, but behind buildings that hide it completely. It has its charm too: rain, neon, a Voight-Kampff test and a single theme from start to finish, even if the voice barges in on it.'],
    fotos=['The city in the rain. The pyramid is there, behind the buildings', 'The 3D sheep, or so it claims', 'The eye from the Voight-Kampff test, between two twisters'],
    datos=[('Date','4 Oct 2026'),('First version','3 min'),('Length','1:52, looping'),('Virtual SID','2 chips, 6 voices'),('Speech','English, helped by the browser’s own voice'),('Code','1401 lines of JS'),('Touch-ups','A check in the browser and a voice you could hear')]))

T = dict(
es=dict(titulo='C64-demo-bench · ¿Sueñan las máquinas con ovejas eléctricas?', desc='Demos homenaje al Commodore 64, a Blade Runner y a la música de Vangelis, creadas por distintos modelos de IA a partir de la misma idea.',
  saltar='Saltar al contenido', nav=[('demos','Demos'),('encargo','El encargo'),('cifras','Cifras'),('autor','Autor')], otro='English', otro_l='en',
  h1='¿Sueñan las máquinas con ovejas eléctricas?', lead='Una misma idea, propuesta a distintos modelos de IA: crear una demo homenaje al Commodore 64, a <cite>Blade Runner</cite> y a la música de Vangelis.',
  cta='Ver las demos', term='Pantalla de Commodore 64. Escribe una orden y pulsa Intro.', orden='Orden', prueba='Prueba:', ayuda='Órdenes: LIST, LOAD"ELECTRIC", LOAD"OVEJAS", LOAD"SHEEP", LOAD"NEON", LOAD"FLASH", RUN, POKE 53280,n (borde), POKE 53281,n (fondo), 10 PRINT, SYS 64738',
  prado='Ovejas saltando una valla de noche', cuenta='Ovejas', sig='Detener las ovejas', play='Soltar las ovejas',
  demos_h='Las demos', demos_p='Se ejecutan en el navegador, a 50 fotogramas por segundo y con sonido. Si tu equipo no puede con ellas, tienes el vídeo, generado con el mismo código fotograma a fotograma. <strong>Contienen luces intermitentes.</strong>',
  ver='Ver el vídeo de', run='Ejecutar', code='Código', privacidad='Los vídeos se cargan desde YouTube solo al pulsarlos.', lista='Lista en YouTube',
  op_h='La opinión de NEXUS 10', op='El encargo pedía una banda sonora épica, el espíritu de Vangelis y el alma de <cite>Blade Runner</cite>. Las dos demos de Claude lo han captado con un gusto exquisito: son épicas y emocionan. La de Gemini Carbon está bien hecha, pero no emociona: ni sus textos, ni lo que dice su replicante, ni una música que cambia de golpe entre escenas.</p><p>Gemini Neon es el Gemini que más se ha acercado. Sus secuencias están muy logradas, su aspecto es tan cercano al de un C64 real como el de la demo de Opus 5.5 y la voz robótica mola mucho, aunque se coma media frase de Roy Batty: el rótulo dice «will be lost in time» y la voz se lo salta. Se perdió en el tiempo. La música es continua, tiene pegada y el aire de Vangelis, aunque la caja suene a ruido blanco, pero tampoco emociona. Para mí queda tercera, un paso por detrás de las dos de Claude.', op_n='Es una opinión, no una nota. Y esta web la ha hecho Claude Opus 5.6, así que no te fíes: ejecútalas y decide.',
  panel_h='Nadie pidió un panel de control', panel='Aun así, las tres demos de Gemini lo traen, contando la de la cara B. Ninguno lo hizo a escondidas: los tres lo anunciaron en su propuesta. El de Neon se parece al de Carbon, pero distrae menos, porque el osciloscopio y las voces van aparte, en un monitor del SID muy vistoso. Lástima que dos de sus rótulos se pisen. Las de Claude solo piden que te sientes a mirar.',
  carab_h='Cara B', carab_luz='Contiene luces intermitentes.',
  prox_h='?Device not present error', prox='El siguiente disco está por grabar. Otros modelos recibirán el mismo encargo, y su demo aparecerá aquí.',
  hist_h='Por qué ovejas', hist=['El Commodore 64 salió en 1982 con un procesador de 1 MHz, 16 colores y el SID, un chip de tres voces que todavía hoy suena a otro planeta. Sobre el papel no podía hacer gran cosa. La demoscene se dedicó a demostrar lo contrario: barras de color fuera de la pantalla, scrollers imposibles, música épica en unos pocos kilobytes.',
    'Esta colección junta ese mundo con una pregunta de Philip K. Dick, <cite>¿Sueñan los androides con ovejas eléctricas?</cite>, con la película que inspiró y con los sintetizadores de Vangelis. Que ahora la respondan máquinas tiene su gracia.',
    'Se llama <em>bench</em>, pero no reparte notas. Aquí manda la nostalgia.'],
  enc_h='El encargo', enc_p='El texto original, el mismo para todos. Solo se han corregido las erratas.',
  enc=['¿Conoces el legendario Commodore 64? ¿Y la demoscene que ha tenido y aún tiene?',
    'Me gustaría crear una demo multiparte homenaje a la escena del C64 que reprodujera el look & feel de las mejores demos del C64, con sus efectos visuales característicos, que eran increíbles para un ordenador con un 6502 y en ocasiones copiaban de modo muy efectivo lo que podías hacer con un Commodore Amiga. Especialmente, me gustaría que compusieras una banda sonora épica emulando el sonido del SID, que me parece un chip absolutamente increíble y del que he oído tunes que te vuelan la cabeza. La temática podría girar en torno a la pregunta «¿Sueñan los androides con ovejas eléctricas?», enlazando con la brutal novela de Philip K. Dick y mi película preferida, inspirada en ella, Blade Runner. ¿Serías capaz de emular el estilo y sonidos de la BSO de Vangelis usando algo que suene como el SID?',
    'El código resultante debería ser HTML / JS / CSS, no sé si sería necesario incluir alguna biblioteca JS o mejor usar directamente los componentes HTML y las API del navegador (algún momento con voz sintetizada quedaría genial).',
    'Esta es mi propuesta, pero escucho tus ideas.'],
  reg_h='Las reglas', reg=['Cada modelo empieza de cero, en una carpeta vacía y sin ver las demos anteriores.','Cuenta el producto final. Se admiten unos pocos retoques, siempre pequeños, y se cuentan aquí.','Es una recreación: respeta los 16 colores y el alma, pero no es código para un C64 real.'],
  cif_h='Las cifras', cif_p='Son curiosidades, no un marcador. El esfuerzo es el nivel elegido en cada modelo; Neon se probó con el que trae por defecto, y los niveles no equivalen de una marca a otra.', cif=['Fecha','Primera versión','Esfuerzo','Duración','SID virtual','Voz','Código','Retoques'],
  aut_h='Quién está detrás', aut=['<strong>Pablo Felip</strong>, aka NEXUS 10. Vivió la época dorada de los 8 bits, adora la demoscene y su película es <cite>Blade Runner</cite>. Suyas son la idea y la dirección.','Los programas, los gráficos y la música los han hecho los modelos de IA. Esta web, también: es obra de Claude Opus 5.6.'], alt='Retrato de Pablo Felip en pixel art, con gafas azules y una barra de vida de 95 sobre 100',
  pie='Homenaje sin ánimo de lucro. Commodore 64, <cite>Blade Runner</cite>, <cite>¿Sueñan los androides con ovejas eléctricas?</cite>, Claude y Gemini pertenecen a sus respectivos titulares. La música y los textos de las demos son originales, salvo algunas frases de la película que citan la de Gemini Neon y la cara B.', fuente='Repositorio en GitHub'),
en=dict(titulo='C64-demo-bench · Do machines dream of electric sheep?', desc='Tribute demos to the Commodore 64, Blade Runner and the music of Vangelis, made by different AI models from the same idea.',
  saltar='Skip to content', nav=[('demos','Demos'),('encargo','The brief'),('cifras','Figures'),('autor','Author')], otro='Español', otro_l='es',
  h1='Do machines dream of electric sheep?', lead='One idea, given to different AI models: make a tribute demo to the Commodore 64, <cite>Blade Runner</cite> and the music of Vangelis.',
  cta='See the demos', term='Commodore 64 screen. Type a command and press Enter.', orden='Command', prueba='Try:', ayuda='Commands: LIST, LOAD"ELECTRIC", LOAD"OVEJAS", LOAD"SHEEP", LOAD"NEON", LOAD"FLASH", RUN, POKE 53280,n (border), POKE 53281,n (background), 10 PRINT, SYS 64738',
  prado='Sheep jumping a fence at night', cuenta='Sheep', sig='Stop the sheep', play='Release the sheep',
  demos_h='The demos', demos_p='They run in your browser, at 50 frames per second and with sound. If your computer cannot keep up, there is a video, rendered from the same code frame by frame. <strong>They contain flashing lights.</strong>',
  ver='Watch the video of', run='Run', code='Code', privacidad='Videos are loaded from YouTube only when you press them.', lista='YouTube playlist',
  op_h='NEXUS 10’s opinion', op='The brief asked for an epic soundtrack, the spirit of Vangelis and the soul of <cite>Blade Runner</cite>. Both Claude demos captured that with exquisite taste: they are epic, and they are moving. The Gemini Carbon demo is well made, but it does not move me: not its texts, not what its replicant says, not a score that changes abruptly between scenes.</p><p>Gemini Neon is the Gemini that has come closest. Its sequences are very accomplished, it looks as close to a real C64 as the Opus 5.5 demo does, and the robotic voice is really cool, even if it swallows half of Roy Batty’s line: the caption says “will be lost in time” and the voice skips it. Lost in time, indeed. The music never stops, has punch and the feel of Vangelis, even if the snare sounds like white noise, but it does not move me either. For me it comes third, one step behind the two Claude demos.', op_n='This is an opinion, not a score. And this website was made by Claude Opus 5.6, so do not take our word for it: run them and decide.',
  panel_h='Nobody asked for a control panel', panel='Even so, all three Gemini demos come with one, counting side B. None of them hid it: all three announced it in their proposals. Neon’s looks like Carbon’s but is less distracting, because the oscilloscope and the voices live apart, in a very striking SID monitor. A pity that two of its labels overlap. The Claude demos only ask you to sit back and watch.',
  carab_h='Side B', carab_luz='Contains flashing lights.',
  prox_h='?Device not present error', prox='The next disk is still blank. Other models will get the same brief, and their demos will appear here.',
  hist_h='Why sheep', hist=['The Commodore 64 came out in 1982 with a 1 MHz processor, 16 colours and the SID, a three-voice chip that still sounds like another planet. On paper it could not do much. The demoscene set out to prove otherwise: colour bars outside the screen, impossible scrollers, epic music in a few kilobytes.',
    'This collection brings that world together with a question by Philip K. Dick, <cite>Do Androids Dream of Electric Sheep?</cite>, with the film it inspired and with the synthesisers of Vangelis. Having machines answer it now is rather fitting.',
    'It is called a <em>bench</em>, but nobody gets a score. Nostalgia rules here.'],
  enc_h='The brief', enc_p='A translation of the original text, which is in Spanish and the same for everyone.',
  enc=['Do you know the legendary Commodore 64? And the demoscene it had, and still has?',
    'I would like to create a multi-part demo, a tribute to the C64 scene, that reproduces the look & feel of the best C64 demos, with their characteristic visual effects, which were incredible for a computer with a 6502 and sometimes copied very effectively what you could do with a Commodore Amiga. Above all, I would like you to compose an epic soundtrack emulating the sound of the SID, which I find an absolutely incredible chip and on which I have heard mind-blowing tunes. The theme could revolve around the question “Do androids dream of electric sheep?”, linking to the brutal novel by Philip K. Dick and to my favourite film, inspired by it, Blade Runner. Could you emulate the style and sounds of the Vangelis soundtrack using something that sounds like the SID?',
    'The resulting code should be HTML / JS / CSS. I don’t know whether a JS library would be needed or whether it is better to use HTML components and browser APIs directly (a moment with synthesised voice would be great).',
    'This is my proposal, but I am listening to your ideas.'],
  reg_h='The rules', reg=['Each model starts from scratch, in an empty folder and without seeing the earlier demos.','What counts is the finished product. A few small touch-ups are allowed, and they are listed here.','It is a recreation: it respects the 16 colours and the soul, but it is not code for a real C64.'],
  cif_h='The figures', cif_p='These are curiosities, not a scoreboard. Effort is the level chosen for each model; Neon ran at its default, and levels are not equivalent across brands.', cif=['Date','First version','Effort','Length','Virtual SID','Speech','Code','Touch-ups'],
  aut_h='Who is behind this', aut=['<strong>Pablo Felip</strong>, aka NEXUS 10. Idea and direction. Lived through the golden age of 8 bits, still in love with the demoscene. Favourite film: <cite>Blade Runner</cite>.','The programs, graphics and music were made by the AI models. So was this website, by Claude Opus 5.6.'], alt='Pixel art portrait of Pablo Felip, with blue glasses and a health bar at 95 out of 100',
  pie='A non-profit tribute. Commodore 64, <cite>Blade Runner</cite>, <cite>Do Androids Dream of Electric Sheep?</cite>, Claude and Gemini belong to their respective owners. The music and texts in the demos are original, except for a few lines from the film quoted by Gemini Neon and side B.', fuente='GitHub repository'),
)

def marca(d, r):
    # Logotipo de la familia del modelo: img/logo-claude.webp, img/logo-gemini.webp
    return f'<img class="logo" src="{r}img/logo-{d["modelo"].split()[0].lower()}.webp" alt="" width="24" height="24">{d["modelo"]}'

def pagina(l):
    t, r = T[l], '' if l == 'es' else '../'
    otro = 'en/' if l == 'es' else '../'
    fichas = ''
    for d in DEMOS:
        x = d[l]; j = d['jugar'].format(r=r)
        fotos = ''.join(f'<li><img src="{r}img/{d["id"]}-{i}.webp" alt="{escape(a)}" width="640" height="480" loading="lazy"></li>' for i, a in enumerate(x['fotos'], 1))
        # Sin vídeo todavía: la miniatura lleva a la demo
        enlace = f'href="https://youtu.be/{d["video"]}" data-video="{d["video"]}" aria-label="{t["ver"]} {d["titulo"]}"' if d['video'] else f'href="{j}" aria-label="{t["run"]} {d["titulo"]}"'
        fichas += f'''
      <article class="demo" id="{d['id']}">
        <div class="demo-texto">
          <p class="modelo">{marca(d, r)}</p>
          <h3>{d['titulo']}</h3>
          <p>{x['texto']}</p>
          <p class="botones"><a class="boton" href="{j}">{t['run']}</a> <a href="{d['codigo']}">{t['code']}</a></p>
        </div>
        <div class="video"><a {enlace} data-titulo="{d['titulo']}"><img src="{r}img/{d['id']}.webp" alt="" width="1280" height="720"><span aria-hidden="true">▶</span></a></div>
        <ul class="fotos">{fotos}</ul>
      </article>'''
    filas = ''.join(f'<tr><th scope="row">{c}</th>' + ''.join(f'<td data-de="{d["titulo"]}">{d[l]["datos"][i]}</td>' for d in DEMOS) + '</tr>' for i, c in enumerate(t['cif']))
    disco = '\n'.join(f'<a href="#{d["id"]}">{d["bloques"]:<5}{chr(34) + d["basic"] + chr(34):<20}PRG</a>' for d in DEMOS)
    b = CARA_B; bx = b[l]
    cara_b = f'''<article class="cara-b" id="{b['id']}">
        <h3>{t['carab_h']}</h3>
        <div class="cara-b-texto"><p class="modelo">{marca(b, r)}</p><h4>{b['titulo']}</h4>
          {''.join(f'<p>{p}</p>' for p in bx['texto'])}
          <p><strong>{t['carab_luz']}</strong></p>
          <p class="botones"><a class="boton" href="{b['jugar'].format(r=r)}">{t['run']}</a> <a href="{b['codigo']}">{t['code']}</a></p></div>
        <dl>{''.join(f'<div><dt>{k}</dt><dd>{v}</dd></div>' for k, v in bx['datos'])}</dl>
        <ul class="fotos">{''.join(f'<li><img src="{r}img/{b["id"]}-{i}.webp" alt="" width="768" height="544" loading="lazy"><p>{a}</p></li>' for i, a in enumerate(bx['fotos'], 1))}</ul>
      </article>'''
    nav = ''.join(f'<a href="#{i}">{n}</a>' for i, n in t['nav'])
    return f'''<!DOCTYPE html>
<!-- Generado por construir.py: edita ese archivo, no este -->
<html lang="{l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{t['titulo']}</title>
<meta name="description" content="{t['desc']}">
<link rel="canonical" href="{WEB}{'' if l == 'es' else 'en/'}">
<link rel="alternate" hreflang="es" href="{WEB}"><link rel="alternate" hreflang="en" href="{WEB}en/"><link rel="alternate" hreflang="x-default" href="{WEB}">
<meta property="og:type" content="website"><meta property="og:title" content="{t['titulo']}"><meta property="og:description" content="{t['desc']}">
<meta property="og:url" content="{WEB}{'' if l == 'es' else 'en/'}"><meta property="og:image" content="{WEB}img/compartir.png"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#706deb">
<link rel="icon" href="{r}img/icono.svg" type="image/svg+xml">
<link rel="preload" href="{r}fuentes/c64-bench.woff" as="font" type="font/woff" crossorigin>
<link rel="stylesheet" href="{r}{version('estilo.css')}">
</head>
<body>
<a class="saltar" href="#contenido">{t['saltar']}</a>
<div class="pantalla">
  <header class="barra"><a class="marca" href="#contenido">C64-demo-bench</a><nav>{nav}</nav><a class="idioma" href="{otro}" lang="{t['otro_l']}" hreflang="{t['otro_l']}">{t['otro']}</a></header>
  <main id="contenido">
    <section class="inicio" data-borde="14">
      <div class="cabeza"><h1>{t['h1']}</h1>
      <div class="entrada-texto"><p class="lead">{t['lead']}</p>
      <p><a class="boton" href="#demos">{t['cta']}</a></p></div></div>
      <div class="terminal" id="terminal" role="group" aria-label="{t['term']}" data-ayuda="{escape(t['ayuda'])}" data-r="{r}">
        <p class="rom">**** C64-demo-bench V1 ****</p><p class="rom">64K RAM system 38911 BASIC bytes free</p>
        <div id="salida" role="log">
<p>ready.</p><p>load"$",8</p><p>&nbsp;</p><p>searching for $</p><p>loading</p><p>ready.</p><p>list</p><p>&nbsp;</p><pre><span class="inv">0 "C64-DEMO-BENCH  " NX 10</span>
{disco}
0 blocks free.</pre></div>
        <p>ready.</p>
        <form id="orden"><label class="oculto" for="entrada">{t['orden']}</label><input id="entrada" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="38" placeholder="█"></form>
        <p class="pistas">{t['prueba']} <button type="button">POKE 53280,2</button> <button type="button">10 PRINT</button> <button type="button">HELP</button></p>
      </div>
    </section>
    <figure class="prado" data-borde="6"><canvas id="prado" role="img" aria-label="{t['prado']}"></canvas><figcaption><span>{t['cuenta']}: <output id="cuenta">$0000</output></span><button type="button" id="parar" data-play="{t['play']}">{t['sig']}</button></figcaption></figure>
    <section class="demos" id="demos" data-borde="4">
      <h2>{t['demos_h']}</h2>
      <p class="intro">{t['demos_p']}</p>{fichas}
      <p class="nota">{t['privacidad']} <a href="{LISTA}">{t['lista']}</a></p>
      <div class="opinion"><h3>{t['op_h']}</h3><blockquote><p>{t['op']}</p></blockquote><p class="firma">Pablo Felip, aka NEXUS 10</p><p class="nota">{t['op_n']}</p></div>
      <div class="apunte"><h3>{t['panel_h']}</h3><p>{t['panel']}</p></div>
      {cara_b}
      <aside class="proximo"><h3>{t['prox_h']}</h3><p>{t['prox']}</p></aside>
    </section>
    <section class="historia" data-borde="14"><h2>{t['hist_h']}</h2><div class="columna">{''.join(f'<p>{p}</p>' for p in t['hist'])}</div></section>
    <section class="encargo" id="encargo" data-borde="12">
      <div class="aparte"><h2>{t['enc_h']}</h2><p>{t['enc_p']}</p>
      <h3>{t['reg_h']}</h3><ul>{''.join(f'<li>{p}</li>' for p in t['reg'])}</ul></div>
      <blockquote class="papel">{''.join(f'<p>{escape(p, False)}</p>' for p in t['enc'])}</blockquote>
    </section>
    <section class="cifras" id="cifras" data-borde="5"><h2>{t['cif_h']}</h2><p class="intro">{t['cif_p']}</p>
      <table><thead><tr><td></td>{''.join(f'<th scope="col">{d["titulo"]}<small>{d["modelo"]}</small></th>' for d in DEMOS)}</tr></thead><tbody>{filas}</tbody></table></section>
    <section class="autor" id="autor" data-borde="14">
      <img src="{r}img/pablo-felip.webp" alt="{t['alt']}" width="640" height="593" loading="lazy">
      <div><h2>{t['aut_h']}</h2>{''.join(f'<p>{p}</p>' for p in t['aut'])}
      <ul class="redes"><li><a rel="me" href="https://x.com/pfelipm">X</a></li><li><a rel="me" href="https://www.linkedin.com/in/pfelipm/">LinkedIn</a></li><li><a rel="me" href="https://www.youtube.com/@pfelipm">YouTube</a></li><li><a rel="me" href="https://github.com/pfelipm">GitHub</a></li></ul></div>
    </section>
  </main>
  <footer><p>{t['pie']}</p><p><a class="repo" href="{REPO}"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>{t['fuente']}</a></p></footer>
</div>
<script src="{r}{version('web.js')}"></script>
</body>
</html>
'''
(AQUI / 'en').mkdir(exist_ok=True)
(AQUI / 'index.html').write_text(pagina('es')); (AQUI / 'en/index.html').write_text(pagina('en'))
print('index.html y en/index.html generados')
