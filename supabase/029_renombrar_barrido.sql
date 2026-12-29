-- =====================================================================
-- Plataforma EpE — Renombrar "Barrido" a "Comunicación - Barrido" en el
-- catálogo de actividades.
-- Correr en Supabase → SQL Editor → New query → Run, DESPUÉS de fusionar el
-- Pull Request que cambia el nombre en el sitio (apps-epe/barrido.html y
-- apps-epe/index.html), para que catálogo y sitio digan lo mismo.
--
-- Es idempotente: filtra por tipo y nombre exactos. Si el nombre ya fue
-- cambiado, no toca ninguna fila. Solo cambia "nombre": no cambia el id,
-- la URL, la descripción ni el icono_key ('barrido'). Los casos guardan la
-- actividad por id (caso_actividades.catalogo_id), así que el nombre nuevo
-- se ve en todos los casos a la vez y no se pierde ningún vínculo.
--
-- Seguridad: UPDATE de una sola fila de una tabla de catálogo de lectura
-- pública, sin datos personales. No crea tablas, no toca policies ni
-- funciones ni permisos.
-- =====================================================================

-- 1) RESPALDO: antes de correr el UPDATE, mirá y guardá cómo está la fila.
--    select id, tipo, nombre, url, icono_key
--      from public.catalogo_actividades
--     where tipo = 'app-epe' and url = '../apps-epe/barrido.html';

-- 2) CAMBIO
update public.catalogo_actividades
   set nombre = 'Comunicación - Barrido'
 where tipo = 'app-epe'
   and nombre = 'Barrido'
   and url = '../apps-epe/barrido.html';

-- 3) VUELTA ATRÁS (solo si hace falta deshacerlo):
--    update public.catalogo_actividades
--       set nombre = 'Barrido'
--     where tipo = 'app-epe'
--       and nombre = 'Comunicación - Barrido'
--       and url = '../apps-epe/barrido.html';
