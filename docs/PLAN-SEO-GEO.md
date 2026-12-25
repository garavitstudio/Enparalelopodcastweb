# Buscadores y chats de IA

Cómo está montada la web para que Google, Bing y los chats de IA la encuentren, la entiendan y la
citen. Reescrito el 2026-12-25; la investigación de agosto está en el historial de Git.

## La idea

**Una página por episodio que conteste, no que anuncie.** Un buscador no lee un audio: lee texto. Y un
chat solo puede citar una frase que diga algo. «Por qué compraron Air Europa» no contesta nada; «porque
ya habían cobrado los billetes y quedársela era lo menos malo», sí.

## Qué lleva cada ficha

Todo sale de `contenido/episodios.json` con `npm run publicar`. Ningún dato se escribe en el HTML.

| Campo | En la página | En el marcado |
|---|---|---|
| `resumen` | Primer párrafo, y la descripción para buscadores | `description` |
| `respuestas` | «En corto»: preguntas con respuesta, cita y minuto | — |
| `bio`, `enlaces` | Quién es, y su web o Instagram | `Person`; `sameAs` solo con lo que sea de la persona |
| `capitulos` | Índice; cada línea pone el vídeo en su minuto | `Clip` dentro de `VideoObject` |
| `indicePropio` | El índice publicado no cuadraba y aquí está corregido: `npm run episodios` no lo pisa | — |
| `tituloSeo` | Título de la pestaña, con « \| Podcast En Paralelo» | — |

Además, en todas: quién lo hace, dónde y desde cuándo, con la misma frase. **Hay otros podcasts
llamados «En Paralelo»**, y sin eso no hay forma de saber cuál es este.

## Reglas

- **Nada que no se diga en el episodio.** Cada respuesta se escribe con la transcripción delante y lleva
  su minuto. Lo que va entre comillas es literal.
- **La opinión es de quien la da:** «según Fulano». Sobre todo en dinero, impuestos y derecho, y con la
  fecha si el dato caduca.
- **Fuera:** consejos de salud, dosis y tratamientos, intimidades, terceros reconocibles, menores,
  teléfonos y correos.
- **La pregunta, como la escribiría alguien en el buscador;** la respuesta, en la primera frase.
- **Una dirección publicada no se cambia.** Si hay que hacerlo, con redirección en `vercel.json`.
- Un solo nombre por persona en toda la web.

## Con cada episodio nuevo

1. `npm run episodios`, repasar lo que trae y quitar la marca de `borrador`.
2. Comprobar que cada línea del índice cae donde se habla de eso:
   `node ~/.claude/herramientas/indices/comprobar.mjs rss <nombre>`. En diciembre de 2026, 39 de 55 tenían
   alguna mal.
3. Escribir la biografía y las respuestas.
4. `npm run publicar`, subirlo y esperar a que esté en línea.
5. `npm run avisar`: avisa a Bing y a los demás (IndexNow) solo de lo que ha cambiado.
   `npm run avisar -- --ensayo` enseña qué mandaría, sin mandar nada.

La portada («Lo último»), el sitemap, `llms.txt` y la página 404 se ponen al día solos.

## Lo que no merece la pena

- **`llms.txt`:** se mantiene porque sale gratis, pero ninguna de las grandes se ha comprometido a leerlo.
- **Marcado de preguntas frecuentes:** Google retiró esos resultados en mayo de 2026 y dice que no hace
  falta ningún marcado especial para salir en sus respuestas con IA. Por eso las respuestas van en
  texto normal.
- Comprar enlaces, repetir palabras clave o partir un episodio en varias páginas parecidas.

## Cómo saber si funciona

- **Search Console** (Google) y **Bing Webmaster Tools:** páginas indexadas, búsquedas que traen gente y,
  en los dos, el informe de apariciones en respuestas de IA.
- Preguntar lo mismo cada mes a un chat con búsqueda y apuntar si sale la web. Por ejemplo: «por qué se
  quedó Globalia con Air Europa», «podcast hecho en Salamanca sobre emprendimiento y espiritualidad»,
  «merece la pena un retiro de pareja», «podcast sobre el síndrome de Char». El 25 de diciembre de
  2026 no salía en ninguna.

## Fuentes

- Google: [contenido y respuestas con IA](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
  · [textos escritos con ayuda de IA](https://developers.google.com/search/docs/fundamentals/using-gen-ai-content)
- Microsoft: [contenido para respuestas de IA](https://about.ads.microsoft.com/en/blog/post/october-2025/optimizing-your-content-for-inclusion-in-ai-search-answers)
- [IndexNow](https://www.indexnow.org/faq) · [schema.org, `sameAs`](https://schema.org/sameAs)
