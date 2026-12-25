# Customs del grupo

Registro de partidas personalizadas de League of Legends entre amigos, sin equipos fijos, con estadísticas por jugador.

## Qué hace

- **Carga de partidas** a mano o leyendo una captura de la pantalla de resultados (ganador, duración, campeones, roles, K/D/A, CS, oro, daño y visión). Los datos leídos se revisan antes de guardar.
- **Jugadores guardados**, con sus nombres de invocador para reconocerlos automáticamente en las capturas.
- **Ranking** con podio, ordenable por % de victorias, KDA, partidas o MVPs.
- **Puntuación** de 0 a 100 por jugador (50 = promedio del grupo), que combina victorias, KDA y participación en kills comparados con su rol, y se recalcula con cada partida.
- **Ficha por jugador**: % de victorias, KDA, rachas, MVPs, promedios de oro/daño/CS/visión, CS por minuto, winrate por campeón y por rol, contra cada rival de línea y con cada compañero.
- **Historial** de partidas con detalle y capturas; se pueden editar y borrar.

## Cómo funciona

Es una sola página (`index.html`) pensada para correr como artifact de claude.ai. Usa tres capacidades del entorno de artifacts a través de `window.claude.use(...)`:

| Capacidad | Para qué |
|---|---|
| `db` | Guardar jugadores (`players`) y partidas (`matches`), compartidos entre todos los que usan la app |
| `assets` | Guardar las capturas de resultados |
| `sample` (con imágenes) | Leer las capturas con Claude y completar el formulario |

Abierta fuera de claude.ai (por ejemplo, con doble clic o en GitHub Pages) muestra un aviso de que no puede abrir la base de datos. Para usarla en otro lado habría que reemplazar esas tres capacidades por un backend propio (por ejemplo, Firebase/Supabase para datos e imágenes y una API de visión para leer las capturas).

## Modelo de datos

- `players/{id}`: `{ name, ign: [nombres en el juego], at }`
- `matches/{id}`: `{ date: "YYYY-MM-DD", dur: minutos, winner: "blue"|"red", shots: [ids de capturas], at, up, players: [{ pid, team, role, champ, k, d, a, cs, gold, dmg, vis }] }`

Las estadísticas se calculan en el navegador a partir de las partidas. El rival de línea es el jugador del otro equipo con el mismo rol; el MVP de cada partida es el de mejor KDA (en empate, el que hizo más daño).
