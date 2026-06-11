# Jujutsu Survivors 呪術廻戦

Un *Vampire Survivors* estilizado de **Jujutsu Kaisen**, hecho en HTML5 Canvas + JavaScript puro (sin dependencias, sin build, sin servidor).

## Cómo jugar
Abre **`index.html`** con doble clic (Chrome / Edge / Firefox). ¡Ya está!

- **Mover:** WASD o flechas
- **Atacar:** automático (cada personaje usa su técnica)
- **Habilidad especial:** Espacio
- **Pausa:** Esc o P

Sobrevive 10 minutos exorcizando maldiciones. Subes de nivel recogiendo gemas de
energía maldita y eliges mejoras. Las maldiciones sueltan **Yenes (¥)** que se
acumulan entre partidas.

## Personajes
| Personaje | Coste | Técnica (auto) | Especial (Espacio) |
|---|---|---|---|
| **Satoru Gojo** ⭐ | **inicial** | Rojo / Azul alternados (orbes reales) | Morado → Dominio: Vacío Infinito |
| **Yuji Itadori** | 1000 ¥ | Puñetazo frontal (Divergent Fist) | Black Flash |
| **Nobara Kugisaki** | 1000 ¥ | Clavos a distancia (marca enemigos) | Resonancia |
| **Megumi Fushiguro** | 1000 ¥ | Sombra + Perros Divinos (shikigami) | Nue |

**Gojo es el protagonista** y la cara del proyecto: usa el **spritesheet real**
(idle / walk / attack / hurt recortados con precisión) y sus técnicas disparan los
**orbes reales** Azul y Morado del sheet. Tiene la pasiva **Infinito** (25% de anular
golpes), mejor velocidad, vida y daño. Los demás se desbloquean con Yenes.

## Guardado
- **Automático** al desbloquear, terminar partida o desde el botón **"Guardar progreso"**.
- Guarda en `localStorage` del navegador (yenes, personajes, récords).
- Botón **"Borrar datos"** para reiniciar.

## Assets
- Sprites de Yuji / Nobara / Megumi: **generados proceduralmente** (pixel-art) en `js/assets.js`.
- **Gojo:** se integra y **trocea (slicing fino)** el spritesheet real `gojo-sheet.png`
  (*"Satoru Gojo Shinjuku Arc" by FinhJ — créditos al autor original*).
  Las coordenadas exactas de cada frame se obtuvieron analizando el PNG píxel a
  píxel (ver `tools/`): se detectó el fondo, se segmentaron las filas por proyección
  y los orbes de efecto por color. Resultado en `Assets.GOJO` (assets.js):
  - **Animaciones:** idle, walk (8 frames), attack (empuje, 5 frames), hurt.
  - **Efectos reales:** orbe Azul, ráfaga Morada, domo del Dominio, círculos Rojo+Azul.

### Reanalizar el sheet (tools/)
Si cambias `gojo-sheet.png` puedes regenerar las coordenadas:
```
powershell tools/dump-pixels.ps1   # vuelca píxeles crudos a tools/gojo.bin
node tools/analyze.js              # detecta filas/frames -> tools/bands.json
node tools/detect-fx.js            # detecta orbes por color -> tools/fx.json
```

## Estructura
```
index.html        · estructura + pantallas
styles.css        · estilos del menú/HUD
assets/           · spritesheet de Gojo
js/assets.js      · generación de sprites + slicing de Gojo
js/input.js       · teclado
js/save.js        · persistencia (localStorage)
js/characters.js  · personajes y sus técnicas
js/entities.js    · jugador, enemigos, proyectiles, shikigami...
js/game.js        · bucle, oleadas, niveles, cámara, efectos
js/ui.js          · menús, tienda, HUD, arranque
```
