# Retiro de votos y seguridad del sitio

## Publicación por etapas

1. Ejecutar `npm run test:movie-ratings`, `npm run check`, `npm run build` y Playwright sobre la compilación. Revisar fichas, compartir, navegación, buscador, juegos, videos y preferencias de estadísticas. La prueba de Analytics simula el origen canónico y el script de Google.
2. Publicar primero la interfaz. Verificar que la versión sin votos se sirva en el dominio y que haya vencido la caché de las fichas viejas antes de cerrar las funciones. Una pestaña vieja puede mostrar un error de votación hasta recargar.
3. En el proyecto correcto de Supabase, guardar la lista de permisos anterior y aplicar en una transacción la migración [20261229214500](../supabase/migrations/20261229214500_retire_movie_ratings.sql). Requiere el esquema histórico de votos y la migración de vistas de diciembre. No instalar ese esquema en proyectos nuevos. No se borran filas. El identificador de cada navegador se elimina en la siguiente visita con JavaScript y almacenamiento habilitados. No se puede recuperar desde la web.
4. Confirmar que las dos consultas siguientes no devuelvan filas. Comparar el total de registros con el anterior y verificar que sigan funcionando los rankings de juegos. No emitir votos de prueba en producción.

```sql
select r.rolname, p.oid::regprocedure
from pg_proc p cross join pg_roles r
where p.pronamespace = 'public'::regnamespace
  and p.proname like '%movie_rating%'
  and r.rolname in ('anon', 'authenticated')
  and has_function_privilege(r.oid, p.oid, 'EXECUTE');

select r.rolname, c.oid::regclass
from pg_class c cross join pg_roles r
where c.oid in ('public.movie_ratings'::regclass,
                'public.movie_rating_stats'::regclass,
                'public.movie_rating_stats_v2'::regclass,
                'cineposta_ratings_private.summary'::regclass)
  and r.rolname in ('anon', 'authenticated')
  and has_table_privilege(r.oid, c.oid, 'SELECT,INSERT,UPDATE,DELETE');
```

Ante un problema de interfaz, corregir o revertir el cambio afectado. Restaurar permisos solo si se decide reabrir las votaciones y solo desde la lista guardada. Los instaladores históricos pueden modificar datos.

## Política de contenido

En producción Astro sirve scripts externos. Los bloques de datos JSON y JSON-LD siguen en el HTML. La política permite scripts propios y de Google Tag Manager, con Analytics condicionado al consentimiento y al origen canónico. Los estilos en línea y las imágenes HTTPS siguen admitidos. El servidor de desarrollo requiere permisos extra para la recarga en caliente.

## Cloudflare pendiente de aplicar

- Registrar la configuración previa y verificar los certificados del origen y del borde para el dominio raíz y www. Revisar el resto de los hosts antes de modificar ajustes de zona. Usar [Full (strict)](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/) con certificados válidos. Probar el proxy solo en los registros web. Preservar correo, verificaciones DNS y redirección al dominio canónico.
- Para ambos hosts usar [reglas de cabeceras de respuesta](https://developers.cloudflare.com/rules/transform/response-header-modification/) con los siguientes valores. La directiva de marcos complementa la política del HTML. Verificar primero que no se reemplace otra política HTTP.

| Cabecera | Valor |
| --- | --- |
| Content-Security-Policy | `frame-ancestors 'none'` |
| X-Frame-Options | `DENY` |
| X-Content-Type-Options | `nosniff` |
| Referrer-Policy | `strict-origin-when-cross-origin` |
| Permissions-Policy | `camera=(), microphone=(), geolocation=(), payment=()` |

- Comprobar redirecciones, MIME de módulos, trailers, buscador, imágenes, juegos y consentimiento. Desactivar la regla ante regresiones. No habilitar transformaciones de JavaScript ni desafíos generales sin probar su impacto en buscadores y automatizaciones.
- Una vez estable HTTPS, ensayar HSTS con duración corta, sin subdominios ni precarga. Mantener HTTPS durante todo el plazo incluso al revertir. Ver [requisitos de HSTS](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/http-strict-transport-security/).
- Configurar security.txt con el contacto público de CinePosta y una fecha de renovación. Validar remitentes, SPF y DKIM antes de definir DMARC. Las reglas del dominio no cubren llamadas directas a Supabase.
