# Customs del grupo

Registro de partidas personalizadas de League of Legends entre amigos, sin equipos fijos, con estadísticas por jugador.

## Qué hace

- **Carga de partidas** a mano o leyendo una captura de la pantalla de resultados con la API de Claude (ganador, duración, campeones, roles, K/D/A, CS, oro, daño y visión). Los datos leídos se revisan antes de guardar.
- **Jugadores guardados**, con sus nombres de invocador para reconocerlos automáticamente en las capturas.
- **Ranking** con podio, ordenable por % de victorias, KDA, partidas o MVPs.
- **Puntuación** de 0 a 100 por jugador (50 = promedio del grupo), que combina victorias, KDA y participación en kills comparados con su rol, y se recalcula con cada partida.
- **Ficha por jugador**: % de victorias, KDA, rachas, MVPs, puntaje, promedios de oro/daño/CS/visión, winrate por campeón y por rol, contra cada rival de línea y con cada compañero.
- **Historial** de partidas con detalle y capturas; se pueden editar y borrar.
- **Acceso**: cualquiera con el link ve las estadísticas; para cargar partidas hay que ingresar con Google y estar en la lista de editores que maneja el dueño.

## Arquitectura

| Pieza | Servicio |
|---|---|
| Página (`index.html`, `config.js`, `vendor/firebase.js`) | Vercel (archivos estáticos) |
| Jugadores, partidas y lista de editores | Firebase Firestore |
| Login | Firebase Authentication (Google) |
| Capturas nuevas | Vercel Blob (`api/upload.js`) |
| Lectura de capturas | API de Claude (`api/read-shot.js`) |
| Capturas de las 22 partidas iniciales | `seed/shots/` (estáticas) |

Las funciones de `api/` verifican el token de Firebase del usuario y que sea el dueño o un editor antes de usar la clave de la API o subir archivos.

`vendor/firebase.js` es el SDK de Firebase 13.5.1 empaquetado con esbuild (`initializeApp`, Auth y Firestore).

## Puesta en marcha

### 1. Firebase

1. Crear un proyecto en <https://console.firebase.google.com> (plan Spark, gratis).
2. **Firestore Database** → Crear base de datos (modo producción).
3. **Firestore → Reglas**: pegar el contenido de `firestore.rules`, reemplazando `tu_email@gmail.com` por el email de Google del dueño (en minúsculas), y publicar.
4. **Authentication** → Comenzar → habilitar el proveedor **Google**.
5. **Configuración del proyecto → Tus apps** → agregar una app web y copiar el objeto `firebaseConfig` en `config.js`.
6. Después del primer deploy: **Authentication → Configuración → Dominios autorizados** → agregar el dominio de Vercel (por ejemplo `customlol.vercel.app`).

### 2. Vercel

1. Importar el repositorio en <https://vercel.com/new> (Framework: Other, sin comando de build).
2. **Storage** → crear un **Blob store** y conectarlo al proyecto (agrega `BLOB_READ_WRITE_TOKEN`).
3. **Settings → Environment Variables**:
   - `FIREBASE_PROJECT_ID`: el ID del proyecto de Firebase.
   - `OWNER_EMAIL`: el email de Google del dueño.
   - `ANTHROPIC_API_KEY`: clave de <https://console.anthropic.com> (para leer capturas).
   - `ANTHROPIC_MODEL` (opcional): por defecto `claude-sonnet-5-6`.
4. Volver a desplegar.

### 3. Primer uso

1. Abrir la app, **Ingresar con Google** con la cuenta del dueño.
2. **Jugadores → Acceso → Configurarme como dueño**.
3. En **Ranking**, tocar **Importar las partidas guardadas** para cargar las 22 partidas iniciales (`data/seed.json`).
4. Agregar los emails de Google de los amigos que van a cargar partidas.

## Modelo de datos (Firestore)

- `players/{id}`: `{ name, ign: [nombres en el juego], at }`
- `matches/{id}`: `{ date: "YYYY-MM-DD", dur: minutos, winner: "blue"|"red", shots: [URLs], at, up, players: [{ pid, team, role, champ, k, d, a, cs, gold, dmg, vis }] }`
- `config/access`: `{ owner, editors: [emails] }`

Las estadísticas se calculan en el navegador. El rival de línea es el jugador del otro equipo con el mismo rol; el MVP de cada partida es el de mejor KDA (en empate, el que hizo más daño).
