# Plataformas AR · 21–27 diciembre 2026

Semana del lunes 21 al domingo 27/12. Corte argentino del jueves 24/12. Se excluyeron las salas.

## Disponibilidad de todo el catálogo

El [CSV por ficha](plataformas-ar-2026-12-24.csv) incluye las 2745 películas, la oferta consultada, el enlace regional, la modalidad, las diferencias y la identidad utilizada. La búsqueda directa por título en JustWatch devolvió HTTP 403. Usé las ofertas de JustWatch distribuidas por TMDB para Argentina y el barrido semanal directo por proveedor. Comparten origen. Las etiquetas coincidentes indican que se encontró respaldo para cada servicio cargado, sin certificar que la lista agote el mercado. Cine se excluyó del cotejo y en las fichas mixtas sólo se examinó el servicio digital.

|Resultado|Fichas|
|---|---:|
|Coincide|1675|
|Revisar modalidad|322|
|Etiqueta genérica sin resolver|545|
|Verificar con operador|39|
|Diferencia de servicio|94|
|Solo cine|12|
|Sin oferta AR informada|48|
|Hay servicio identificado|8|
|Identidad pendiente|2|

Se compararon título local u original y año, con revisión por dirección, reparto y versiones cuando difieren los datos. Dos fichas mezclan versiones: Spider-Man (2002) contiene datos de la película de 2012 y Super Mario Bros. (1993) contiene título original y dirección de la animación de 2023. No se trasladaron ofertas entre versiones. Hay posibles duplicados previos de El increíble castillo vagabundo (4935) y Demon Slayer (1311031).

El sitio prioriza releasePlatforms sobre releasePlatform y limita la vista a dos servicios. En 218 de las coincidencias se detectó otra opción directa con espacio para mostrarla. Los códigos de plataformas se interpretaron por el nombre del paquete. MovistarTV es independiente de Mercado Play. Se separan alquiler, compra y canales adicionales. En Apple TV Store y Amazon Video, una transacción documentada por sí sola no acredita el abono. Las etiquetas genéricas pueden incluir proveedores fuera de los filtros del sitio. La ausencia de datos regionales no acredita una baja. Flow, CINE.AR y DGO quedan para confirmación directa.

Ejemplo de etiqueta genérica con oferta identificada: [Terrifier, 2016](https://www.justwatch.com/ar/pelicula/terrifier), Prime Video incluido. TMDB 420634 la fecha en 2018. Se cotejaron Damien Leone, David Howard Thornton, Jenna Kanell y Samantha Scaffidi. La web de JustWatch AR indica actualización el 14/12. El cruce del catálogo completo es diagnóstico. Además del lote semanal se corrigieron cuatro fichas documentadas al final.

## Novedades de esta semana

El [manifiesto semanal](semana-ar-2026-12-21.csv) conserva 870 IDs de JustWatch Argentina sin corte de año. Barrido general por fecha y por proveedor, con paginación y 588 combinaciones por combinación de fecha y filtro. El 23/12 se detectaron 600 títulos en la consulta de Prime. La detección puede ser un reingreso o una modificación de la oferta. Las fechas de detección por paquete no se atribuyen a todas las ofertas de la ficha. El 25, 26 y 27 todavía son futuros. La cobertura semanal sigue abierta, incluidas la validación de los títulos pendientes y la oferta de Flow. Se descartó la falsa coincidencia entre Héroes de guerra y Parásitos.

## Puntuaciones y fuentes del 24/12/2026

Se tomó el porcentaje del público de Rotten Tomatoes y se redondeó sobre 10. Para Karate Kid, Hobbs & Shaw y Cliff Booth el porcentaje alcanzaba 9, pero faltan antecedentes de influencia duradera que ameriten esa distinción. Se aplicó el tope editorial de 8. Los dos títulos nuevos tienen el tope de confianza de 8 por sus muestras pequeñas. Ninguna valoración usa la crítica.

- [Bee Movie: La historia de una abeja](https://www.justwatch.com/ar/pelicula/bee-movie) 22/12 general, 22/12 Amazon Prime Video · Prime Video + Netflix FLATRATE · [público](https://www.rottentomatoes.com/m/bee_movie) 53% (250000+) → 5 → 5 · src/data/movies/bee-movie-la-historia-de-una-abeja-2007.json
- [Crash: Extraños placeres](https://www.justwatch.com/ar/pelicula/crash) 23/12 general, 23/12 Amazon Prime Video · Prime Video FLATRATE · [público](https://www.rottentomatoes.com/m/crash_1996) 61% (50000+) → 6 → 6 · src/data/movies/crash-extranos-placeres-1996.json
- [Fast & Furious Presents: Hobbs & Shaw](https://www.justwatch.com/ar/pelicula/fast-y-furious-hobbs-y-shaw) 23/12 general, 23/12 HBO Max · Prime Video + HBO Max FLATRATE · [público](https://www.rottentomatoes.com/m/fast_and_furious_presents_hobbs_and_shaw) 88% (25000+) → 9 → 8 · src/data/movies/fast-and-furious-presents-hobbs-and-shaw-2019.json
- [Harry Potter y la piedra filosofal](https://www.justwatch.com/ar/pelicula/harry-potter-y-la-piedra-filosofal) 23/12 general, 23/12 HBO Max · HBO Max + Prime Video FLATRATE · [público](https://www.rottentomatoes.com/m/harry_potter_and_the_sorcerers_stone) 82% (250000+) → 8 → 8 · src/data/movies/harry-potter-and-the-sorcerers-stone-2001.json
- [Karate Kid: Legends](https://www.justwatch.com/ar/pelicula/karate-kid) 24/12 general, 24/12 Amazon Prime Video · Prime Video FLATRATE · [público](https://www.rottentomatoes.com/m/karate_kid_legends) 89% (2500+) → 9 → 8 · src/data/movies/karate-kid-legends-2025.json
- [La momia](https://www.justwatch.com/ar/pelicula/the-mummy-la-momia) 22/12 general, 22/12 MovistarTV · Prime Video + Netflix FLATRATE · [público](https://www.rottentomatoes.com/m/the_mummy) 75% (250000+) → 8 → 8 · src/data/movies/la-momia-1999.json
- [Las nuevas desventuras de Cliff Booth](https://www.justwatch.com/ar/pelicula/the-adventures-of-cliff-booth) 23/12 general, 23/12 Netflix · Netflix FLATRATE · [público](https://www.rottentomatoes.com/m/the_further_mis_adventures_of_cliff_booth) 90% (500+) → 9 → 8 · src/data/movies/las-nuevas-desventuras-de-cliff-booth-2026.json
- [The Brutalist](https://www.justwatch.com/ar/pelicula/the-brutalist) 22/12 general, 22/12 Amazon Video, 22/12 Apple TV Store, 23/12 general, 23/12 Amazon Prime Video · Prime Video FLATRATE · [público](https://www.rottentomatoes.com/m/the_brutalist) 80% (1000+) → 8 → 8 · src/data/movies/the-brutalist-2024.json
- [El dolor más grande](https://www.justwatch.com/ar/pelicula/the-good-half) 21/12 general, 21/12 Netflix · Netflix FLATRATE · [público](https://www.rottentomatoes.com/m/the_good_half) 96% (50+ verificadas) → 10 → 8 · src/data/movies/el-dolor-mas-grande-2023.json
- [Poker Face](https://www.justwatch.com/ar/pelicula/poker-face) 21/12 general, 21/12 Amazon Prime Video · Prime Video FLATRATE · [público](https://www.rottentomatoes.com/m/poker_face_2022) 35% (250+) → 4 → 4 · src/data/movies/poker-face-2022.json

## Evidencia de las dos altas

El 21/12 figura tanto en la consulta general como en la del paquete exacto para ambas películas, con oferta FLATRATE. Se usó ese evento argentino para la novedad. El corte de disponibilidad del 24/12 respalda las dos ofertas. Se preservó el año de cada obra y el alta local del 24. Los resultados de tiendas de compra y alquiler se registran aparte.

- **El dolor más grande**. [Ficha argentina](https://www.themoviedb.org/movie/1114926-the-good-half/watch?locale=AR) · [Fuente de argumento y reparto](https://www.netflix.com/ar/title/82022337) · [Créditos](https://www.themoviedb.org/movie/1114926/cast) · [Tráiler](https://www.youtube.com/watch?v=nBoKlnaf_Bc) identificado por oEmbed y TMDB · [Revisión de personas](movie-intake/el-dolor-mas-grande-2023.json). 7 intérpretes con personaje, sin pendientes. Drama de duelo familiar. Netflix AR confirma título, año 2023 y público 16+. JustWatch registra el estreno comercial de 2024 como La parte buena. Se cotejaron director y cuatro intérpretes. País US. La acción se desarrolla sin números musicales. Póster assets/posters/2023/el-dolor-mas-grande-2023.webp de https://image.tmdb.org/t/p/original/iLkefl9aLo29ALVBbViRVyLo3WF.jpg.
- **Poker Face**. [Ficha argentina](https://www.themoviedb.org/movie/842934-poker-face/watch?locale=AR) · [Fuente de argumento y reparto](https://www.stan.com.au/watch/poker-face-2022) · [Créditos](https://www.themoviedb.org/movie/842934/cast) · [Tráiler](https://www.youtube.com/watch?v=JAZV5DxV3Gw) identificado por oEmbed y TMDB · [Revisión de personas](movie-intake/poker-face-2022.json). 13 intérpretes con personaje, sin pendientes. Thriller de asalto y chantaje. La búsqueda automática de YouTube respondió 302. El enlace directo corresponde al tráiler de Screen Media Films. País AU, US. La acción se desarrolla sin números musicales. Póster assets/posters/2022/poker-face-2022.webp de https://image.tmdb.org/t/p/original/8a2MIBV9LuPYbF5rOEAohjjMz9P.jpg.

## Portada

Streaming muestra hasta 12 títulos. El dolor más grande y Poker Face ocupan los primeros dos lugares. Cambio de pantalla usa los últimos 14 días de revisiones Git confirmadas. La compilación posterior al commit toma los cambios de servicio de las fichas históricas. Las altas no cuentan como pases. La ventana de 42 días de la auditoría abarca más títulos que los 12 lugares. Se comprobó la selección por fecha y cupo, manteniendo el 25/11 para las salas y el 23/12 para la llegada de Cliff Booth a Netflix.

## Validación local

Los catorce archivos de películas pasaron la auditoría de fuentes y redacción con observaciones. Ambos ingresos cuentan con su manifiesto, retratos e identificación de personajes. Se validaron 14 de 14 afiches en sus fichas con Chromium. La validación de contenido incluyó compilación, salida pública y 3.739 páginas canónicas. La comprobación del sitio generó tres sugerencias. El control extra de presencia en portada informa el caso Cliff Booth detallado arriba.

### Cómo interpretar las diferencias

En las 322 fichas que requieren revisar la modalidad, 285 incluyen Apple TV y 99 Prime Video. Se superponen cuando una ficha contiene ambas. Un canal adicional y una tienda requieren una indicación distinta de la suscripción. Entre las fichas genéricas, [Terrifier](https://www.justwatch.com/ar/pelicula/terrifier) tiene Prime Video y MovistarTV según la consulta web argentina. Para El demonio vestido de azul, TMDB lista Netflix pero la [página argentina](https://www.justwatch.com/ar/pelicula/el-demonio-vestido-de-azul) consultada sólo indica MovistarTV como suscripción. Se deja para revisión.

El evento del 22/12 de La momia corresponde a MovistarTV. La misma consulta permitió cotejar las suscripciones vigentes de Prime Video y Netflix. Se registra como actualización de catálogo, sin adjudicarles fecha de llegada. Los códigos de alquiler y compra del manifiesto corresponden a ofertas transaccionales. Los canales de pago extra se detallan por separado. Las fuentes no cubren todos los catálogos cerrados.

## Correcciones adicionales del 24/12

Las cuatro ofertas argentinas se verificaron por título, año y proveedor. No hay fecha de incorporación semanal comprobada. En Jigsaw el 9 redondeado queda en 8 por el criterio editorial: el retorno de la saga no acredita una innovación formal de influencia histórica. Los puntajes usaron el público de Rotten Tomatoes, sin promediar con la crítica.

- [Terrifier](https://www.justwatch.com/ar/pelicula/terrifier) · Prime Video por suscripción · [público](https://www.rottentomatoes.com/m/terrifier) 51% (2.500+) → 5 · src/data/movies/terrifier-2016.json
- [Hope: El primer impacto](https://www.justwatch.com/ar/pelicula/hope-2026) · MUBI por suscripción · [público](https://www.rottentomatoes.com/m/hope_2026) 77% (1.000+ verificadas) → 8 · src/data/movies/hope-el-primer-impacto-2026.json
- [Gosford Park: Crimen de medianoche](https://play.mercadolibre.com.ar/ver/gosford-park-muerte-a-la-medianoche/4fba8ed8be7b4eae854853e4ceae91f4) · Mercado Play gratis con publicidad · [público](https://www.rottentomatoes.com/m/gosford_park) 78% (25.000+) → 8 · src/data/movies/gosford-park-crimen-de-medianoche-2001.json
- [Jigsaw](https://play.mercadolibre.com.ar/ver/jigsaw-el-juego-continua/a841595ccd91453e9f5dcc33c700c3d4) · Mercado Play gratis con publicidad · [público](https://www.rottentomatoes.com/m/jigsaw_2017) 88% (25.000+) → 9 → 8 · src/data/movies/jigsaw-2017.json

### Evidencia adicional y seguimiento

- [Hope en MUBI Argentina](https://mubi.com/es/ar/films/hope-2026) coincide con el abono directo de la consulta regional. Mercado Play indica acceso gratuito en sus dos páginas argentinas.
- La [ficha de George Harrison en formato serie](https://www.justwatch.com/ar/serie/george-harrison-living-in-the-material-world) y la [versión como película](https://www.justwatch.com/ar/pelicula/george-harrison) difieren en disponibilidad. Queda pendiente confirmar la edición exacta.
- El catálogo conserva 94 diferencias de servicio y 8 etiquetas genéricas con alternativa por verificar. Las 322 fichas con ofertas transaccionales, 39 consultas a operadores, 48 casos sin oferta informada, 545 etiquetas genéricas sin resolver y dos conflictos de identidad están individualizados en el CSV. Las doce fichas exclusivamente en salas quedan fuera del análisis digital.
- Los retratos de Joshua Jackson, Adrien Brody, Felicity Jones y Brady Corbet se reemplazaron tras cotejar perfil TMDB, identificador IMDb y foto. Las 7.424 imágenes locales cumplen las reglas del proyecto. Se conservan avisos por biografías incompletas, dominios de procedencia y tres afiches válidos por debajo del peso preferido.
- Se revisaron los 20 personajes de las altas. Los dos textos de cada alta son originales y se escribieron para esta carga. Crash de Cronenberg (1996) y la de Haggis (2005) corresponden a obras distintas. Se respetaron las fechas históricas y las ediciones automáticas.
