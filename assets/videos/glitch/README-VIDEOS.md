# Vídeos fantasma del fondo

Son los fragmentos que asoman un momento detrás de la web, como una señal perdida.

| Fichero | Sale de | Dura |
|---|---|---|
| `fantasma-3.mp4` | `_raw/video1.mp4` | 77 s |
| `fantasma-4.mp4` | `_raw/video2.mp4` | 56 s |

## Añadir un vídeo

1. Deja el original en `assets/videos/glitch/_raw/`, con el nombre que quieres que tenga
   (`fantasma-5.mp4`, por ejemplo). Esa carpeta no se sube a GitHub ni a la web.
2. Ejecuta `npm run optimize-videos`. Lo deja en esta carpeta sin sonido, en gris, a 640 px y
   oscurecido.
3. Añade el nombre a la lista `VIDEOS` de `assets/js/background.js` y ejecuta `npm run publicar`.

Un vídeo que no pase por el paso 2 se verá en color y con todo su brillo.

## Lo que hay que saber

- **La oscuridad va en el propio vídeo**, no en un filtro de la web: los filtros por fotograma daban
  tirones en el móvil.
- **Delante va texto sin cristal**, así que ninguna escena puede iluminar la pantalla. El script las
  baja todas y aplasta lo que siga saliendo claro. Si un vídeo tiene planos muy luminosos (una pared
  blanca, una ventana), márcalos como `CLARA` en la tabla `MONTAJES` de `optimize-videos.cjs`.
- **Nada de rótulos ni subtítulos incrustados:** es lo que más estorba para leer. En esa misma tabla se
  eligen los trozos buenos y se recorta la franja de los subtítulos.
- **Si cambias un vídeo, cámbiale el nombre.** El navegador guarda un año todo lo de `/assets`, y quien
  ya haya entrado seguiría viendo el de antes.
