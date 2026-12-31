---
name: la-posta-cine-add-person-profile
description: Add or update a Cine Posta person profile with identity-safe sourcing, a verified portrait, an original Rioplatense editorial biography, and the repository publication safeguards. Use for dedicated actor, director, or filmmaker profile work.
---

# la-posta-cine-add-person-profile

## Peso de fotos y pósters en GitHub Pages

- Para cada alta o reemplazo medí los bytes locales y publicados. Retratos en `public/people`: si el original optimizado de reparto supera 200 KiB, avisá y aceptalo si la copia publicada cumple el tope. Para biografías el máximo de origen es 250 KiB. En `dist/people` apuntá a 30–60 KiB, máximo 100 KiB por foto de reparto y 250 KiB para las que aparecen en grande en biografías. Revisá también el peso de la foto existente si pasa a ser portada de un perfil. Conservá nitidez a 2×, proporciones, identidad y URLs de Trivia. No agrandes ni recortes para cumplir el peso.
- Usá el optimizador canónico de personas. El `postbuild` de `npm run build` reduce sólo las copias JPEG de reparto que lo permiten, con encuadre de referencia 480×600 sin recorte. Las biografías, PNG y fotos chicas pueden conservar todo su peso. Para pósters usá `npm run posters:localize -- --movie <slug>`: WebP vertical dentro de 480×720, meta 40–80 KiB, máximo 100 KiB. No guardes descargas crudas en `public`.
- Antes del commit, tras el build final del lote, exigí `npm run images:budget` desde la raíz. Incluye cambios preparados, pendientes y archivos nuevos. Si ya hay commits del lote, usá `npm run images:budget -- <SHA-anterior-al-lote>`. Verificá que incluya cada imagen nueva o reemplazada. Los rangos orientativos y avisos no bloquean la carga. Si excede un máximo obligatorio, buscá una fuente más liviana y nítida, repetí el flujo y bloqueá la entrega si persiste. No recomprimas todo el catálogo ni edites `dist` a mano.
- Informá peso de origen y publicado, total de `dist` en MB y alerta si supera 900 MB. Es un margen preventivo local. El tamaño del artefacto de Pages se mide en Actions. Conservá los controles de identidad, resolución y calidad visual.

Use `src/data/people.json` for factual cache and `src/data/personProfiles.ts` for extended profiles. Read only the target profile and its row in `docs/person-profile-catalog-reference.md`; do not scan unrelated filmography or movie files.

- Para todo retrato local nuevo o reemplazado en `public/people/**` —tanto el compacto de `people.json` como `profileImage` de un perfil extendido, o una corrección manual posterior a `enrich-people`— usá exclusivamente el flujo canónico. `enrich-people` ya optimiza cada descarga: no hagas una pasada global sólo por haberlo ejecutado. Revisá `git status --short -- public/people` y, únicamente si hay una alta o reemplazo (`A`, `M` o `??`), corré:

  ```bash
  npm run images:people:optimize
  ```

  La pasada completa absorbe además reemplazos manuales y actualiza referencias si una conversión cambia la extensión. No reproduzcas la lógica con conversiones ad hoc o llamadas directas a `sharp`. `npm run images:people:check` se ejecuta siempre al final como hard gate global: si falla, el perfil o la carga no está terminada. Esto no modifica ni cubre posters externos de películas.
- Preserve `biography` only as contamination evidence. Public text is exclusively `editorialBiography`; never render, search, summarize, translate, paraphrase, or use legacy biography text as a draft.
- Research with a compact evidence ledger from official biographies, award bodies, reputable references, or direct interviews. Write exactly two original paragraphs of 70–150 words total in Rioplatense Spanish. It must be AI-written from scratch for that person, factual, specific, and not template-shaped or source-derived.
- Verify identity with at least two independent signals before saving an IMDb/Wikidata/TMDb identifier: exact name plus filmography, nationality, date, official agency/production credit, or another disambiguator. Do not trust the first search result for a homonymous person.
- Inspect every new portrait visually. It must show the credited person clearly; reject posters, logos, stills, placeholders and ambiguous group photos. A cropped event/production portrait is allowed only when the source identifies the person and the crop is unambiguous. Do not create a dedicated public profile for an incidental minor merely because the person appears in a movie credit.
- Keep roles vocabulary stable; connect `knownFor` to existing movie slugs; preserve sourced nationality when available, verified dates, local compact portrait, profile hero, awards, and visible `referenceUrls`. Nationality is optional: enter it only when an explicit public source supports it; otherwise leave the field absent. Also omit the entire nationality/origin row and label from every public person surface when this value is unknown; never store or render `Nacionalidad no disponible`, `No disponible`, `No cargado` or an empty nationality row. A verified birthplace may still appear as origin without implying nationality. Report the gap internally and browser-check the unknown case plus a sourced nationality after build. Do not hand-build directory cards, filters, counts, credits, or URLs.
- Treat missing public birth data as an explicit factual gap, never as a reason to invent a date. When birth data is absent, omit the birth and age facts from every public person card/profile surface; never save or render a generic missing-birth placeholder. Missing exact identity, a traceable reference or a verifiable portrait blocks creation of a dedicated profile; missing nationality alone does not. If public evidence is insufficient for an identity-safe profile, do not create a partial profile.
- Start new/uncertain profiles as `pending`; only complete, source-reviewed original work can be `approved`. Pending/informational remains navigable but must stay noindex, out of sitemap, and ad-free.

The legacy `biography` array must remain at least three paragraphs and 2508 normalized characters when a profile is approved; it is historical contamination evidence, not public copy. Before closing, run the source audit first so a short or contaminated profile fails before an expensive build.

Run the canonical full-corpus checks because originality is comparative:

```bash
npm run audit:profiles --all
npm run audit:profile-originality
npm run images:people:check
npm run build
npm run images:budget
npm run audit:profiles --all -- --require-dist
npm run audit:profile-originality -- --require-dist
npm run validate:public-output
npm run validate:sitemap-indexability
```

When directory data changed, also run `npx playwright test tests/e2e/person-index.spec.ts --project=desktop-chromium`. If a movie load introduced the person, run the candidate movie auditor and `npm run audit:movie-people` too. Report slug, status, compact source URLs, validations, and unresolved factual gaps; do not call a profile complete while any hard identity/portrait gate remains open.
