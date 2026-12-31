---
name: la-posta-cine-add-movie
description: Add one or more La Posta Cine movie entries safely from a plain-language request. Use for single loads and explicit batches; research and normalize public ratings into the Cine Posta 1–10 score, automatically exhaust targeted IMDb, Metacritic, Watchmode and media fallbacks before declaring candidates pending, and enforce duplicate-first intake, evidence-led AR availability, verified people, original copy, and content-only validation.
---

# la-posta-cine-add-movie

## Peso de fotos y pósters en GitHub Pages

- Para cada alta o reemplazo medí los bytes locales y publicados. Retratos en `public/people`: si el original optimizado de reparto supera 200 KiB, avisá y aceptalo si la copia publicada cumple el tope. Para biografías el máximo de origen es 250 KiB. En `dist/people` apuntá a 30–60 KiB, máximo 100 KiB por foto de reparto y 250 KiB para las que aparecen en grande en biografías. Revisá también el peso de la foto existente si pasa a ser portada de un perfil. Conservá nitidez a 2×, proporciones, identidad y URLs de Trivia. No agrandes ni recortes para cumplir el peso.
- Usá el optimizador canónico de personas. El `postbuild` de `npm run build` reduce sólo las copias JPEG de reparto que lo permiten, con encuadre de referencia 480×600 sin recorte. Las biografías, PNG y fotos chicas pueden conservar todo su peso. Para pósters usá `npm run posters:localize -- --movie <slug>`: WebP vertical dentro de 480×720, meta 40–80 KiB, máximo 100 KiB. No guardes descargas crudas en `public`.
- Antes del commit, tras el build final del lote, exigí `npm run images:budget` desde la raíz. Incluye cambios preparados, pendientes y archivos nuevos. Si ya hay commits del lote, usá `npm run images:budget -- <SHA-anterior-al-lote>`. Verificá que incluya cada imagen nueva o reemplazada. Los rangos orientativos y avisos no bloquean la carga. Si excede un máximo obligatorio, buscá una fuente más liviana y nítida, repetí el flujo y bloqueá la entrega si persiste. No recomprimas todo el catálogo ni edites `dist` a mano.
- Informá peso de origen y publicado, total de `dist` en MB y alerta si supera 900 MB. Es un margen preventivo local. El tamaño del artefacto de Pages se mide en Actions. Conservá los controles de identidad, resolución y calidad visual.

Create one movie entry or an explicitly requested batch. Work quietly; send one acknowledgement, then report only blockers, changed plans, or a final result.

## Home editions are independent of movie loads

Radar, weekly recommendations and upcoming trailers are frozen scheduled editions. Do not regenerate, edit, stage or revert `src/data/cinemaNews.generated.json`, `src/data/weeklyRecommendations.generated.ts` or `src/data/upcomingReleases.generated.ts` during a movie load/audit. Run the ordinary build using the committed editions. Rebase onto current `main` before publishing so newer bot-generated editions are preserved; `validate:content` rejects a diff mixing movie files with these snapshots. Only a separate explicit home-refresh task may regenerate them. In the repository, see `docs/home-automation.md` for operational details.

## Scope

- For weekly streaming requests, select by arrival on a legal Argentine service in the requested week, regardless of the film's original year. A 2024 film added to Prime in 2026 is eligible unless the user explicitly restricted original years. Read [Streaming arrivals and original release years](references/streaming-arrivals.md) before a platform sweep; apply it to discovery, filtering, the manifest and final reconciliation, not just the API query.

- Cinema intake and weekly theatrical guides use large commercial chains in CABA and Buenos Aires Province: Cinemark/Hoyts (including IMAX), Showcase, Cinépolis, Atlas, Cinemacenter and Multiplex, or a verified comparable large chain. Exclude provincial microcinemas and independent, municipal, INCAA, museum and cineclub screenings as qualifying evidence. IMAX is a format, so identify the exhibitor and venue. Apply the same chain-and-geography gate when revalidating `Cine` and the home carousel; provincial cities remain eligible when served by a large chain. See `la-posta-cine-cartelera-revalidator`.

- Edit only `src/data/movies/**`, `src/data/people.json`, `public/people/**`, `public/assets/posters/**`, and generated catalog references. Never change UI, routes, styles, build config, workflow files, Share, or reaction assets for a movie load. A title-specific meter score explicitly requested by the user is the sole code exception: update only the central `src/lib/*metro.ts` override map and its regression test, never a per-movie meter field.
- Create a `feature/movie-<slug>` branch from an up-to-date `main`; never commit directly to `main`. Do not stash or overwrite unrelated changes.
- A correct slug automatically enables Share, ratings, recommendation blocks, and the score-derived reaction. Do not create per-movie fields or external records for any of them.
- If title/year is ambiguous, ask one question before researching. Otherwise extract feedback and requested platform/premiere intent. For every new or explicitly revalidated movie, research a public rating and calculate its source-normalized candidate using the score protocol below; do not wait for the user to provide a number. Then apply the separate masterpiece eligibility gate: 9 and 10 are reserved for genuinely exceptional works, and this editorial ceiling can only lower the normalized candidate. Never infer a score from a vague adjective, genre, franchise reputation, or platform placement. If no reliable public rating is found after the full source sequence, leave the field unset and record the searches; do not invent a value. Omit it only when the user explicitly asks to leave that title unranked.

## Política canónica para retratos locales

Esta política aplica a toda alta o reemplazo bajo `public/people/**`: retratos descargados por `enrich-people`, correcciones manuales del caché `people.json` y retratos que también vayan a usarse como `profileImage` en un perfil extendido.

- `enrich-people` ya invoca el optimizador canónico para cada descarga. No lances otra pasada global sólo porque se ejecutó el enriquecimiento: primero revisá `git status --short -- public/people`. Si hay una alta o reemplazo (`A`, `M` o `??`) corré la pasada canónica para cubrir también copias/manuales y actualizar referencias si cambia una extensión:

  ```bash
  npm run images:people:optimize
  ```

- No reimplementes conversiones, límites, compresión, limpieza de metadata ni actualización de referencias con scripts ad hoc o llamadas directas a `sharp`: `images:people:optimize` es la única fuente de verdad. `npm run images:people:check` se corre siempre al final como hard gate global; un exit code distinto de cero impide dar por terminada la carga, incluso si el auditor de personas pasó.
- Esta regla sólo abarca archivos locales de personas. Todo póster de película es local: una vez verificada la URL fuente y antes del auditor, ejecutá `npm run posters:localize -- --movie <slug>`. El comando descarga, convierte a WebP, conserva la proporción dentro de 480x720, escribe `public/assets/posters/<año>/<slug>.webp` y reemplaza `poster` por la ruta local. Si devuelve código 2 dejó el fallback local por una fuente fallida: no publiques hasta conseguir un arte correcto y volver a ejecutarlo.

## Genre filter: Musical

- For every intake or genre review, explicitly determine whether the exact film/year is a musical. Use a trustworthy film/distributor source and read the premise and editorial copy; do not infer it from the title, a musician in the cast, a soundtrack, an award for a song, or a generic external `Music` genre.
- Add the exact `Musical` value to `genres` when songs, sung dialogue, choreography or an animated musical anthology carry the narrative. This includes live-action, animation and anime musicals, such as *Chicago*, *La La Land*, *Encanto* and *Belle*. Preserve the correct primary `category` and existing secondary genres; do not move an animated musical out of animation or change a lane to activate a meter. Even when `category` is `Musical`, include the canonical tag in `genres`.
- `Música`/`Music` describes a subject and is not interchangeable with `Musical`. Concert documentaries, musician biographies and dramas about performers do not qualify automatically (*Whiplash* and *Casi famosos* are music films). A biographical film may qualify when its musical numbers tell the story; decide from film-specific evidence. A single isolated song or end-credit dance is insufficient.
- Store `Musical` in `genres`, never `subgenres`, with `genre -> source URL -> narrative rationale` in the evidence ledger. If the framing is ambiguous, review the actual musical structure and retain the reason for inclusion or omission. Confirm the title appears under `/?genero=musical`; combine it with another genre to verify the existing OR behavior. Confirm cards and movie details visibly show Musical alongside the primary category, without duplicating it when the primary category is Musical. The filter uses the exact normalized `Musical` token and does not infer membership from review prose or `Música`.

## Editorial filter: Guerra

- The home button is `Guerra`, but its source signal is the exact `Bélica` label in `genres`. Add `Bélica` only when the war, front, military operation or combat experience is central to the film; keep `category` as the primary lane and do not put this broad signal in `subgenres`.
- `Guerra` by itself is an inherited broad/context tag and does not activate the home filter. Never add `Bélica` from a title or a passing mention of conflict. Validate the complete premise and editorial text first.
- Include world wars, Vietnam and other conflicts or operations such as *Black Hawk Down* when the military conflict is the actual subject. Leave the tag out of romances, espionage or political dramas, comedies, science-fiction/superhero stories, and films where war is only the backdrop or historical setting.
- For an existing movie revalidation, preserve an intentional omission and flag the decision in the evidence ledger when the conflict is incidental. For a new true war film, add `Bélica` to `genres`, run the auditor, and confirm that the Guerra result includes the title without pulling in context-only entries.

## Editorial filter: De culto and mandatory sticker

- The `De culto` facet is a curated editorial classification backed by exact slug membership in `CULT_MOVIE_SLUGS` / `isCultMovie` from `src/lib/movies.ts`; do not infer it from a broad genre, a title, or a passing cult reference.
- Every movie included in that curated source must render the transparent `public/DeCulto.png` sticker in both movie cards and the movie detail poster. It must remain the same size as `Absolute Cinema`, stay straight, sit on the right side, and have its base 10% above the `Absolute Cinema` sticker so the two never overlap.
- Never add `sticker`, `cultSticker`, `isCult`, an image path, or an equivalent per-movie field to JSON. Sticker rendering is derived from the shared curated source and must use the readable `De culto` alt label.
- When a requested cult title is not in the curated source, treat it as a taxonomy/site-code gap: do not publish it as a complete cult load until the curated source is explicitly updated, then rerun the auditor and browser route checks. A non-cult title must not receive the sticker.
- For every cult candidate, after the build verify the actual card/detail route in a browser: `/DeCulto.png` loads, `alt="De culto"` is present, the sticker is right-aligned and straight, its readable label is visible, and it does not overlap `Absolute Cinema` at desktop or mobile widths.

## Primary genre semantics

- Treat `category` as the primary editorial lane. It is not automatically the first `genres` value, and it must never be selected only to make Lagrimómetro, Jajámetro, Cagazómetro or Explosiómetro appear.
- Before creating or revalidating a title, record `category`, supporting `genres`, the synopsis/review signals, and one trustworthy source for the film's framing. Use the source plus the film's actual narrative and medium to decide the primary lane.
- Correct high-confidence contradictions such as live action classified as `Animacion`/`Anime`, a documentary or making-of special classified as fiction, or a source-and-copy consensus that clearly identifies another primary lane. Preserve ambiguous but defensible choices; do not mass-fill optional `genres` or normalize every title to the first external genre.
- When a correction is approved, change `category` and supporting `genres` together, preserve intentional `subgenres` blanks, and rerun the full candidate audit. Secondary genres can improve precision but never activate a meter.
- For a request to review the complete catalog, freeze an all-files manifest, run `audit_recent_movies.cjs --all`, and keep a semantic evidence matrix instead of treating the structural auditor's pass as proof of genre correctness.

## Anti-regression gates

- Begin with `npm run new-movie -- --title "<title>" --year <year> --dry-run --json`; do not create a file before the duplicate check passes. For a batch, repeat the check for every title and keep a candidate list instead of trusting memory or a search result.
- Nationality is mandatory movie metadata. During the authoritative-metadata pass, verify the production country or countries, record `country → URL → fact` in the ledger, and store canonical ISO 3166-1 alpha-2 codes in `country` (`MY` for Malasia; `AR, ES` for a coproduction). Do not use a filming location, a performer/director nationality, distributor territory, language, or an inferred studio country. The detail page renders the localized name and a local SVG flag from these codes; never add a flag URL, emoji or presentation-only field to movie JSON. Run `npm run flags:sync` before the audit when the title introduces a country not already represented in the catalog.
- Keep a compact evidence ledger per title: `field -> URL -> verified fact`. For streaming sweeps, check every relevant AR provider (Netflix, HBO Max, Prime Video, Disney Plus, Paramount Plus, Apple TV, Crunchyroll, Mercado Play, Flow, MUBI and `Otras plataformas`) and distinguish subscription from rent/buy. A Spain/US result, a studio brand, or an empty JustWatch result is not AR availability. JustWatch Argentina does not index Flow as a provider: a Flow claim requires title-specific evidence from the official Flow/Personal Argentina catalog or authenticated catalog view, or a current Argentina-specific Flow release communication when the catalog is not publicly accessible. Never infer Flow from a Flow bundle containing HBO, Paramount+, Disney+ or Netflix.
- Lock people only after comparing the exact credited name with `docs/person-profile-catalog-reference.md` and `src/data/people.json`. Verify an `imdbId` with two independent identity signals (name plus title/filmography, country or official profile); never persist the first search suggestion blindly.
- Before finalizing any new movie, compare the full relevant billing in IMDb full credits, TMDb, official cast/production sources and Watchmode when available; use the reliable sources available without blocking on one provider. `new-movie` creates `reports/movie-intake/<slug>.json` in `incomplete` state after its duplicate check; `--dry-run` reports that path/status without creating files. Complete this sidecar before the audit: record the exact movie identity, checked full-billing source and cross-checks, source-relevant credit count, every relevant named director/performer as included or omitted, and the source plus role prominence for each. For broad, well-documented billing, use roughly 5–8 performers or more as a flexible editorial guide when the evidence supports them; this is never a quota, extra floor or maximum. Small and niche films should retain the relevant credits their sources support. Review every omitted relevant name with a concrete reason, and never fill `mainCast` with extras, cameos or unsupported roles. When a broad billing leaves only two or three actors, add `coverageReview` with the reason and the exact omitted relevant credits; a generic `status: reviewed` is insufficient. For an important credit omitted because no safe portrait exists, record the portrait searches and their results in the row.
- For every included credit, verify the exact film participation and public identity with traceable source facts. Use the matching `people.json` display name or an exact source-backed alias, retain a traceable HTTP(S) identity reference, and visually inspect every chosen portrait beside the identity/filmography evidence. A normal retained credit needs an attributable local portrait under `public/people` of at least 200x250 px, sourced and visually confirmed in the sidecar; use the existing download/optimizer/audit chain. Never use a poster, key art, film still, logo, placeholder, generated face, unrelated person or ambiguous group photo. Do not leave a broken or remote image URI when declaring a no-photo exception.
- Keep the existing publication floor unchanged: one full-name director and two distinct full-name principal actors/performers in `mainCast`, each with a verified local portrait, matching public identity and traceable reference. Both the actual billing and catalog display name must contain a first and last name; aliases never turn a mononym into a full-name credit. An exception never counts toward this floor. A stage or mononym credit may remain only with verified identity and portrait, but does not count toward the two-actor floor. A director counts as a performer only when a source confirms an on-screen role; named central documentary participants can count when their role is verified; animation/anime uses original-language voices.
- Nationality is optional person data. Search public sources, enter `nationalityPrimary` only when a source explicitly supports it, and otherwise omit the field; never infer it from birthplace, language, accent, film country, agency location or collaborators. Birth data is also optional and must never be invented.
- A no-photo exception is narrow and applies only to an additional, correctly credited person; the floor still needs its director and two actors with verified portraits. Allowed reasons are a child with an appropriate public image unavailable, a secondary voice role with no reliable individual portrait, an extremely obscure person after reasonable searches, or a concrete safety/appropriateness issue. The sidecar must keep the verified credit/identity, specific reason and attempted sources with results. A known director, lead/co-lead, central marketing face or recognized actor requires the full portrait contingency; a generic exception label cannot replace it. Never omit a source-verified lead/co-lead solely because a portrait is missing: exhaust the contingency, retain the verified credit with a valid narrow exception if appropriate, or leave the title pending. Do not add children or incidental minors merely to fill the floor, and never delete a global person record another movie uses.
- Inspect every portrait selected for a person record beside an independent identity/filmography source. It must visibly depict that individual and match the credited identity; a URL, IMDb ID, existing file, filename, automated enrichment result, or image-search caption alone is not proof. Use an official/authoritative profile or an attributable event portrait, not a poster, logo, film still, placeholder or ambiguous group photo. A cropped event/production photo is acceptable only when the source identifies the person and the crop/order is unambiguous. Store the exact image source URL in `remoteImageUrl`, keep identity/credit sources in `referenceUrls`, and keep the optimized local portrait in `public/people`.
- Run bounded enrichment after freezing the final credit list, then run the people audit with the base used for this change. The new-file audit reads the sidecar automatically; `validate:content` passes its resolved base and applies the same contract. A published new-title sidecar remains active for later edits; historical files without one do not receive this new ledger retroactively. The enrichment process has a 15-second request timeout by default. `--strict` fails on actual processing/network failures; missing nationality or optional birth data remain warnings. Do not wait indefinitely or write a partial person record:

  ```bash
  npm run enrich-people -- --movie <slug> --strict
  npm run audit:movie-people -- --movie <slug> --base-ref origin/main
  ```

- Missing public nationality or birth data is a reported gap, not a movie-level audit failure; omit unsupported fields and never use placeholders. In person cards and profiles, omit the birth/age line when birth data is absent and the complete nationality/origin row when nationality is unverified. Keep those gaps internal. For a new title, identity mismatch, missing credit evidence, invalid portrait, unreviewed roster entry or unsupported exception blocks the load; `audit:movie-people` and `validate:content` enforce the ledger and floor for new files, and reuse an existing new-title ledger on later edits. Existing movies without a new-title ledger retain the prior validation contract.
- If the load also creates/updates a person profile, chain `la-posta-cine-add-person-profile` and apply its two-paragraph/originality/build gates before signing off the movie.

## Batch mode contract

Activate this section whenever the request says `batch`, `bulk`, `mínimo N`, `al menos N`, or asks for several movies.

- Freeze an explicit candidate manifest before writing. For every title, record `title`, `year`, `slug`, duplicate-check result, and the source URLs for AR availability, poster, trailer, awards, and people identity. Do not rely on a generated list, memory, or a search result as the final candidate set.
- Run `npm run new-movie -- --title "…" --original-title "…" --year YYYY --dry-run --json` for every candidate before creating any JSON; pass `--original-title` whenever the Argentine title differs from the source title. Stop the whole batch if any slug or normalized title/original-title + year already exists in the catalog or source files. A same title with a different year is not a duplicate, but record it explicitly for review.
- Create each starter with `npm run new-movie`; do not use an ad-hoc bulk generator that bypasses the repository template. If automation is used for repetitive fields, it must still leave every candidate auditable individually and must not invent metadata or copy editorial text.
- Resolve each title's complete relevant billing and fill the `reports/movie-intake/<slug>.json` sidecar created by `new-movie`. Every row must state source participation, identity signals, inclusion/omission and portrait source or a narrow, searched exception; broad-cast reductions need explicit `coverageReview` and named omissions. Follow the flexible broad-billing guide above without turning it into a quota, floor or cap. The floor remains one full-name director and two distinct full-name principal performers with matching identities and verified local portraits; no exception counts toward it.
- Run bounded portrait enrichment and `npm run audit:movie-people -- --movie <slug> --base-ref origin/main` for each candidate. The auditor applies the same ledger only to new files or titles with an existing intake ledger, so historic entries without a ledger are not re-reviewed under the new policy. Missing `birthDate`/`birthYear` and `nationalityPrimary` remain optional warnings.
- Run the candidate auditor **without** `--skip-youtube` before the build and again after every trailer change. A `youtube-title-mismatch`, `youtube-year-mismatch`, `youtube-search-mismatch`, or oEmbed error is a hard stop: replace the ID with a verified official/authoritative trailer and rerun. Use `--skip-youtube` only for the post-build route/reaction check, never as the first or only trailer validation.
- Distinguish external YouTube 3xx/timeouts from content errors: retry with the bounded auditor, keep the exact warning and source evidence in the ledger, and never convert a title/year mismatch into a warning just because search is blocked.
- Después de verificar visualmente e identitariamente la URL fuente, localizá el póster con `npm run posters:localize -- --movie <slug>`. La ficha debe conservar sólo `assets/posters/<año>/<slug>.webp`; nunca guardes una URL externa. La fuente debe medir al menos 720x1000 para evitar ampliar miniaturas. El archivo final debe ser WebP vertical, quedar dentro de 480x720, pesar como máximo 100 KiB y apuntar a la ruta canónica; 40–80 KiB es la meta.
- Poster identity and visual quality are separate editorial gates: a filename, slug, first image-search result, or successful HTTP response does not prove the film, year, language, market, or image quality. Prefer official distributor/studio key art or a reputable high-resolution poster archive, then inspect the full-size source and the localized WebP. Reject blur, heavy compression, pixelation, upscales, watermarks, third-party logos, country flags/maps, promotional badges, backdrops, stills, cropped title cards, wrong films, and unsupported Spain/LatAm art. The result must remain sharp and readable at the site's 480px poster width, with no baked-in overlay in any corner. Keep neutral/original art when Argentine localization is uncertain.
- Never use `cinesargentinos.com.ar` or any of its subdomains as a poster image source. Its `/poster/` and `/static/archivos/` assets have introduced a baked-in Argentine flag/map in the lower-right corner. The localizer blocks that host deterministically. Cines Argentinos remains valid for Argentine theatrical evidence and title/date facts, never for artwork.
- Run the editorial audit over the complete manifest and perform a sentence-level duplicate pass across all reviews and synopses. A short, generic, recycled, or structurally interchangeable entry blocks the batch.
- Before commit, compare the manifest count with the number of files actually added, run the duplicate scan again against both `docs/movie-catalog-reference.md` and `src/data/movies`, and retain the exact candidate paths for the final auditor command.

## Low-token intake

Do not read catalog tables or batches of JSON into chat. Start with the dry run, which checks the source-of-truth files and returns a compact result:

```bash
npm run new-movie -- --title "<title>" --year <year> --dry-run --json
```

Stop with `La pelicula ya existe` if it reports a duplicate. When it passes, research in two bounded passes:

1. Open one official/distributor or authoritative metadata page and the official original-language trailer. Capture all film facts possible from those pages.
2. Open JustWatch AR for title + year. Open one official Argentina platform page only if the AR offer is unclear or conflicts. Open one specialized review source for editorial support.

If any required field remains unresolved after these passes, enrichment or audit, automatically execute the targeted contingency below. Watchmode is a supporting source to attempt when a local key is configured; its absence or failure means continue with the other sources, never stop research or replace already verified evidence.

Do not reopen sources merely to reconfirm facts. Keep an evidence ledger of compact `field → URL → fact` notes; pass only that ledger to chained skills. Read [movie-load-contract.md](references/movie-load-contract.md) only for the relevant unresolved area (platform, people, taxonomy, or editorial rules), not wholesale.

For a poster, the ledger must contain `source URL → final HTTP status/content-type/dimensions → canonical identity/year source → visual identity and Argentina-market decision → local assets/posters/<year>/<slug>.webp`. Do not use a platform page, an image filename, or a search-result thumbnail as the only identity evidence.

## Automatic contingency before declaring a candidate pending

- Before reporting a title as pending, blocked or omitted for missing score, identity, portraits, trailer, poster or required metadata, read and execute [intake-contingency.md](references/intake-contingency.md) for each missing field. This is mandatory for single loads and batches; do not wait for another user prompt to search IMDb, Metacritic, Watchmode or complementary primary sources.
- For missing cast or character credits, use the IMDb localized and indexed-credit fallback in that reference, then cross-check the exact film, performer and role with a second reliable source before deciding whether the credit remains pending.
- Keep the same candidate manifest and branch. Search only unresolved fields, reuse verified IDs and same-run responses, and record `field -> attempted source/query -> result -> decision`. Do not rerun an exhausted contingency without a new lead or changed evidence.
- A recovered field returns the candidate to the normal load and audit gates. A genuinely unresolved field remains a publication blocker with the attempted sources and exact missing evidence in the final report; unavailable access is different from an absent rating or asset. Never invent scores, weaken portrait/credit floors or substitute a different film's media to clear the batch.

## Create and enrich

Create the starter only after the intake passes:

```bash
npm run new-movie -- --title "<title>" --year <year> --slug <slug> --country <ISO[, ISO]>
npm run flags:sync
```

Si ya está verificada la fuente del arte, pasá `--poster-url "https://…"` al crear el starter: `new-movie` descarga y localiza el WebP antes de devolver el control. Si la fuente se conoce después, cargala y corré el localizador explícito antes del auditor.

Fill the template with verified data. Follow the contract for field semantics, Argentine naming/platforms, taxonomy, people, awards, recommendations, posters, trailers, and meters.

Cuando la URL fuente del póster ya fue verificada, corré `npm run posters:localize -- --movie <slug>` antes de cualquier auditoría. No cierres una carga con `assets/posters/poster-fallback.webp`: eso señala una fuente que no pudo convertirse y debe resolverse.

Mandatory editorial rule: write `synopsis` and `review` 100% from scratch with AI for this exact movie. Sources may establish facts and reception but are never draft material: do not copy, translate, close-paraphrase, synonym-swap, or reshape source copy. Do not use reusable scaffolds, sentence skeletons, verdict-led openings/closings, or recycled paragraphs. If it could fit another title after changing a name, rewrite it.

`editorial.tenSecondTake` is mandatory for every new or edited candidate. Write all seven fields specifically for that movie: `verdict`, `whatToExpect`, `pace`, `intensity`, `practicalContext`, `forFansOf`, and `notForYouIf`. This is a compact editorial guide, not metadata: never derive it from genre, runtime, platform, rating, `cinepostaScore`, or its label; do not use templates, parameterized phrases, generic “plan” advice, or recycled field text. The verdict must explain this film's conclusion in original prose, and the practical field must add viewing context rather than repeat a technical-facts row. A historical file without the block is a documented migration gap, never a license to auto-fill it.

### Public score protocol

For every new or explicitly revalidated candidate, search for a current, title-and-year-matched public rating and record `source URL → exact displayed value → rating type and vote count → retrieval date → conversion → cinepostaScore` in the task evidence ledger. Apply audience ratings before critic ratings across all services:

1. Rotten Tomatoes Popcornmeter/Audience Score.
2. If RT has no usable numeric audience score, continue searching public audience aggregates such as IMDb, TMDb, Letterboxd, Filmweb and Metacritic User Score. If these do not resolve the score, automatically run the score contingency, including Watchmode audience ratings when configured. Check these before selecting any critics' metric, even when RT already shows a Tomatometer. Attribute Watchmode ratings to Watchmode, never to IMDb; its response does not provide a vote count or guarantee a minimum audience size.
3. Only when no title-matched public audience aggregate has a numeric score, use Rotten Tomatoes Tomatometer, then Metacritic Metascore or another public critic aggregate.
4. If no public aggregate publishes a numeric score, a named professional critic's explicit numerical review rating may be the final fallback; identify it as one critic's rating, not an audience consensus, and never calculate an average from a handful of visible reviews.

A title match must identify the same film and release year; do not use a franchise page, another adaptation, a series, a different country's movie, or a binary Fresh/Rotten label as a numeric rating. Treat an RT audience status such as “Fewer than 50 Verified Ratings” without a displayed percentage as unavailable. If a source is unavailable or has no numeric audience score, continue down the audience list before checking critics.

Normalize a percentage or 0–100 aggregate with `clamp(1, 10, round(value / 10))`, a 0–5 rating with `clamp(1, 10, round(value × 2))`, and a 0–10 rating with `clamp(1, 10, round(value))`. Apply the confidence ceiling below, then the masterpiece eligibility gate, before storing the final integer in `cinepostaScore`; the label remains derived by the site. Do not average sources, choose whichever number looks better, or derive a score from review adjectives. The masterpiece gate is an explicit editorial ceiling, separate from source confidence, and may lower a well-supported public score. Keep the raw value, rating type, vote count, URL, access date, conversion, each applicable ceiling/reason and final calculation in the report so the audit can reproduce it. If no numeric public rating can be verified after this sequence, leave `cinepostaScore` unset and report the unresolved score as a publication blocker wherever the content gate requires a score. Never fabricate a score to make validation pass.

### Confidence ceiling: at most 8 for uncertain evidence

- A hard-to-obtain score supported only by a lesser-known service, an indirect/API aggregate such as Watchmode without a verifiable sample size, a single critic, or a very small/unknown voting sample cannot justify 9 (`Obra maestra`) or 10 (`Absolute Cinema`). Apply `min(normalizedScore, 8)` automatically, including when the raw fallback rating rounds to 9 or 10. Values below 8 stay below 8; this is a ceiling, never a default score.
- A missing Rotten Tomatoes entry alone does not trigger the ceiling if another recognized source, such as IMDb or Metacritic, directly verifies a clearly established aggregate and its sample. Conversely, a known brand alone is insufficient: for example, IMDb 8.6/10 from 14 votes gives `min(round(8.6), 8) = 8`. Before allowing 9/10, document the recognized source, exact film/year, metric and visible established sample (audience votes or critic-review count). If that confidence cannot be substantiated, cap at 8; do not infer consensus, invent a sample threshold or average sources to evade the ceiling.
- Preserve the verified raw evidence and record why each ceiling applies. For a user-requested lower ceiling on specific `cinepostaScore` values, record that explicit editorial decision separately from source confidence and apply it after normalization. Do not mislabel a well-supported source as unreliable to justify the user's requested reduction. Store no provenance, ceiling or custom-label fields in movie JSON and do not change meter overrides or review prose merely to match the new integer.

### Masterpiece eligibility gate for scores 9 and 10

- A normalized source score of 9 or 10 is necessary but not sufficient. `9 · Obra maestra` requires an exceptional, title-specific artistic or formal achievement plus durable recognition in film history, critical canons, preservation, or lasting cultural influence. A high audience score, awards run, franchise reputation, popularity, or positive review alone does not establish masterpiece status.
- `10 · Absolute Cinema` is reserved for a very small top tier of masterpieces: works with extraordinary execution and landmark standing across film history or their form/genre. If a film is a genuine masterpiece but does not reach that highest tier, use 9. If it does not pass the masterpiece gate, cap it at 8 even when public normalization yields 9 or 10.
- For every candidate that could receive 9 or 10, record the exact film/year, title-specific cinematic achievement, durable recognition or influence, source URLs for that context, normalized public score, sample/confidence evidence, and final decision in the task report. Lists such as BFI/Sight and Sound, AFI, and national film-preservation canons are useful evidence, not automatic inclusion/exclusion rules.
- A new release can qualify only when durable recognition is already supported; first-week enthusiasm, a small voting sample, or current awards attention alone is not enough. If the evidence is not established, cap at 8 and revisit after its reputation has had time to settle.
- When the user gives a title-specific lower ceiling, such as the requested maximum of 8 for *Colony: Zona Cero*, record it separately and honor it after normalization. Never put the ceiling or its rationale in movie JSON.

Treat `cinepostaScore` and its canonical label as UI metadata, never as prose. Every scored movie must use the integer 1–10 scale and public-source method above; never persist `verdict`, `verdictLabel`, `absoluteCinema`, or a custom score label. A review must not open or close with a mechanical label such as `MUY BUENA:`, `EXCELENTE:`, `OBRA MAESTRA:` or `<score label> porque`; it must arrive at its judgement through a film-specific argument. Before drafting, choose a fresh critical angle grounded in this title's particular direction, performances, structure, imagery, sound, genre use or cultural context. Write in natural Argentine Rioplatense Spanish, with varied rhythm and vocabulary; do not finish with a generic consumption recommendation. Run the editorial auditor against the explicit candidate and rewrite every marker finding before proceeding. There is no authorized automatic review generator: each review must be drafted uniquely for its film.

Before person research, consult the compact person-profile catalog and `people.json`; preserve existing canonical names and data. Then run:

```bash
npm run enrich-people -- --movie <slug> --strict
npm run audit:movie-people -- --movie <slug>
```

If enrichment cannot safely resolve a portrait, follow the documented exception policy for an additional verified credit or omit it with the specific evidence and reason in the intake ledger. Do not remove an otherwise important verified credit merely to avoid reasonable portrait research, and do not weaken the director-plus-two-portrait floor. Leave the global people pool untouched when identity is not verified. The strict commands validate the ledger, floor and every retained credit under this policy.

If the final label is `Cine`, invoke `la-posta-cine-cartelera-revalidator` before the audit. The theatrical scope is exclusively CABA plus the entire Province of Buenos Aires, including cities outside AMBA. Record an eligible venue, locality/jurisdiction, run date and URL; a national title list or a function only in another province does not qualify. Streaming offers remain Argentina-wide. For any final platform, invoke `la-posta-cine-auditor` with the candidate path and compact evidence ledger.

## Character credits

Treat verified character information as a near-required publication gate for every new movie load. After freezing the final `mainCast` and person identities, first query TMDB with the existing ID-safe enricher. For one title, run:

```bash
npm run enrich:characters -- --slug <slug> --apply
```

After reviewing each batch cast, run `npm run enrich:characters -- --changed --apply` once. The command processes the full selected set; it has no implicit pilot or batch cap. It skips a movie only when every actor in `mainCast` already has a verified character entry. For partial entries, it rechecks the exact movie and actor IDs, preserves every stored credit exactly, and appends only newly verified credits. Check coverage against the final `mainCast`: a successful run is not proof that every principal actor has a character value.

Accept TMDB data only when the exact movie and year, director, cast member, and person identity match. If TMDB has no role or omits a principal character, search the open web for the exact film/year plus actor and role. Prefer primary or authoritative evidence such as the film's official materials, distributor/studio, national film institutions, or a recognized film reference. The source must explicitly connect this actor, role, and exact movie; a search snippet, fan theory, another adaptation, or an unsourced character page is not enough. Record `field -> URL -> verified fact` in the title's evidence ledger. Keep TMDB's original value in `character`; when a source-backed full form expands an abbreviated TMDB value, retain the API value and put the verified full form in `displayCharacter`. When the role exists only in a verified web source, store that exact name and retain the supporting URL in the evidence ledger. Even for a web-sourced role, resolve `tmdbMovieId` from the exact film and `tmdbPersonId` from the independently verified actor identity; web evidence never supplies or guesses TMDB IDs. If either ID cannot be verified, leave it pending. Never infer, translate, or expand a name from memory.

Before approval, resolve character information for every principal `mainCast` credit that has an identifiable screen role. A missing key, API error, ambiguous match, or empty TMDB field is a pending issue, not an exception: try the web fallback and record the searched sources. The auditor may approve a load without character data only for a demonstrably very niche, little-known film after targeted TMDB and web searches are exhausted. The ledger must name the searches/sources tried, show that no reliable role information was available, and explain the film's niche status. Do not use this exception for a mainstream, widely documented, franchise, or merely difficult-to-match title. If a film has no character roles by nature (for example, a documentary participant credit), verify and record the relevant participant role where one is documented; otherwise explain the case to the auditor. An unresolved non-niche load is not ready for approval.

The API key belongs in `.env.local` or the process environment and must never enter tracked files. The automatic enricher records pending items without inventing data; its technical ability to continue does not waive the publication gate.

`castCharacters` is stored in the movie JSON and flows into the movie detail page and MiniSearch index during the normal build. The automated enricher never rewrites or deletes a stored credit. A correction must be explicitly requested, match the exact movie and person IDs, and include verifiable source evidence in the title's evidence ledger. `validate:content` blocks removal or rewriting unless that title is explicitly allowed with `--allow-character-correction <slug>=<https://verified-source>`. After a character change, run `npm run validate:content`; after the build, run `npm run audit:character-build`.
## Gate

Run the candidate checks; they enforce schema, originality, people, taxonomy, generated route/reaction, carousel eligibility, and forbidden content fields:

```bash
node skills/la-posta-cine-auditor/scripts/audit_recent_movies.cjs --candidate src/data/movies/<slug>.json
npm run posters:localize -- --movie <slug>
npm run test:poster-source-policy
node skills/la-posta-cine-auditor/scripts/verify_posters.cjs --candidate src/data/movies/<slug>.json
npm run catalog:movies
npm run catalog:movies:check
npm run check
npm run test:editorial-meters
npm run audit:movie-people -- --movie <slug>
npm run images:people:check
npm run validate:content
npm run build
npm run images:budget
node skills/la-posta-cine-auditor/scripts/audit_recent_movies.cjs --candidate src/data/movies/<slug>.json --skip-youtube --verify-reaction-build --verify-cinema-carousel-build --verify-streaming-carousel-build
npm run validate:public-output
npm run validate:sitemap-indexability
git diff --check
git diff --name-only
```

After the build, use Playwright against the actual movie route(s), not only the source JSON or an HTTP `HEAD`: scroll the poster into view and assert `complete === true`, `currentSrc` equals the stored URL (or its expected redirect), and `naturalWidth > 0` / `naturalHeight > naturalWidth`. For a bulk, keep the same explicit manifest and report `total`, `loaded`, and `bad` counts.

When the candidate files are still uncommitted, pass them explicitly. `npm run validate:content` compares `origin/main...HEAD` and can report zero changed movie files while the working tree contains the real candidate set; never use that base diff as the only batch-count check. If a full auditor exposes pre-existing trailer/content errors, compare the baseline findings with the candidate findings and block only new regressions for a poster-only revalidation while reporting inherited defects unchanged.

Abort rather than repair site code when a check fails. Confirm every changed file is in scope, inspect the focused diff, then stage only the allowed change set. Commit/push only if the user requested publishing; otherwise leave the validated branch ready for review.

If the user explicitly supplies a score for a named movie during a revalidation, verify the primary category first. Keep the score bounded and slug-specific in the central meter override map, add a regression assertion to `scripts/editorial-meters.test.mjs`, and rerun `npm run test:editorial-meters`; never put `lagrimometroScore` or an equivalent field in the movie JSON.

## Final response

Include the per-title score evidence ledger with source URL, exact raw rating, retrieval date and conversion alongside the platform and editorial evidence.

Report the branch, file or batch count, explicit candidate paths, validation results, the per-title platform evidence ledger with AR offer type, editorial source URLs, trailer oEmbed/search status, retained people/catalog changes, intentionally omitted optional credits with the reason/evidence, meter applicability, and warnings that remain. State explicitly that both editorial texts were written from scratch by AI and that no site-code/Share/reaction files changed. For a batch, distinguish files added in this run from inherited files and report any same-title/different-year neighbor. When publishing is explicitly requested, apply the early handoff in `la-posta-cine-github-mcp` (repository: `skills/la-posta-cine-github-mcp/SKILL.md`): successful local validations/build, SHA confirmed on `origin/main`, and the matching Pages `build` job started. Finish on clean synchronized `main` without discarding unrelated work.

Treat that evidenced handoff as task success, using the message for Leo and the run link from the publication skill. Do not wait for remote build/deploy completion or check live slugs/home/assets unless the user explicitly requests follow-up. Keep the route and poster browser checks above local, before publishing.
