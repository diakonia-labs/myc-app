# CLAUDE.md — myc-app

Guía para Claude Code en este repositorio. Mantén este archivo actualizado cuando cambien decisiones de arquitectura, comandos o convenciones.

## Qué es Manage Your Church

**Manage Your Church (MYC)** es un ERP open source (AGPL-3.0) para iglesias evangélicas, publicado por `diakonia-labs` en GitHub. Se divide en tres repositorios:

| Repo | Rol | Stack |
|------|-----|-------|
| `myc-web` | Web informativa: tutoriales, redes sociales, info y descargas | Astro |
| `myc-api` | API en la nube: reglas de negocio, auth, recepción de cambios de sincronización | Go, PostgreSQL, Docker |
| **`myc-app`** (este) | App multiplataforma local-first | React Native (Expo) + React Native Web + Electron |

Diseño UX/UI: **Penpot**. Sincronización: **PowerSync**.

## Alcance funcional (módulos iniciales)

- **Miembros y familias**: directorio, familias, visitantes, bautismos, estado de membresía.
- **Ministerios y grupos**: ministerios, células/grupos pequeños, líderes, asistencia.
- **Eventos y calendario**: cultos, eventos, reservas de salas, voluntarios y turnos.
- **Finanzas**: diezmos, ofrendas, gastos, presupuestos, recibos/certificados de donativos.

Modelo **multi-iglesia**: una organización puede tener varias iglesias/sedes (campus); los usuarios tienen roles por iglesia.

## Plataformas

- Móvil y tablet: iOS, iPadOS, Android (Expo, dev builds; **no** Expo Go, PowerSync requiere módulos nativos).
- Escritorio: Windows, macOS, Linux mediante **Electron** cargando el build web (React Native Web).
- La UI debe ser responsive: móvil (una columna), tablet y escritorio (navegación lateral, vistas maestro-detalle).

## Modos de funcionamiento (requisito clave)

En el primer arranque el usuario elige uno de tres modos (debe poder cambiarse después desde Ajustes):

| Modo | Login | Datos | Sincronización |
|------|-------|-------|----------------|
| **Nube** | Sí | SQLite local + nube oficial MYC | PowerSync contra la nube oficial |
| **Solo local** | **No** | Solo SQLite en el dispositivo | Ninguna |
| **Self-hosted** | Sí | SQLite local + servidor propio | PowerSync contra la instancia `myc-api` del usuario |

Reglas:
- El modo **solo local** nunca hace peticiones de red a la API y no requiere cuenta.
- **Self-hosted**: el usuario introduce la URL de su `myc-api`; la app descubre el endpoint de PowerSync a través de la API (p. ej. `GET /v1/instance`) en lugar de pedir dos URLs.
- Nube y self-hosted comparten exactamente el mismo código; sólo cambia la URL base.
- Migrar de **solo local → nube/self-hosted** debe conservar los datos (subir los registros locales tras el login). Ver "Local-only con PowerSync" abajo.

## Arquitectura local-first (PowerSync)

- PowerSync guarda los datos en local en **SQLite**. Toda lectura/escritura de la UI va contra esa base local (`@powersync/react-native` en móvil, `@powersync/web` en web/Electron, con OPFS en Electron). La UI nunca espera a la red. Ver "SQLite local y cifrado en reposo".
- Consultas reactivas con los hooks de `@powersync/react` (`useQuery`, etc.).
- Escrituras: se guardan en local y PowerSync las encola (upload queue). El `PowerSyncBackendConnector` de la app implementa:
  - `fetchCredentials()` → obtiene/renueva el JWT de `myc-api` y devuelve `{ endpoint, token }`.
  - `uploadData()` → envía las operaciones CRUD (PUT/PATCH/DELETE) en lote a `myc-api`, que valida reglas de negocio y permisos y escribe en PostgreSQL.
- Descarga: el servicio PowerSync replica PostgreSQL → clientes según las *sync rules* (buckets por iglesia/rol), definidas en `myc-api`.
- En el servidor, PowerSync usa PostgreSQL tanto como origen (`myc`) como para su almacén interno (`powersync_storage`). Eso es independiente de la SQLite local del dispositivo.
- Si `myc-api` rechaza una operación (regla de negocio/permisos), la app debe manejarlo: no bloquear la cola indefinidamente, informar al usuario y revertir/descartar según el caso.
- `myc-api` aplica las reglas que puede verificar sin descifrar (autenticación, tenant, roles/permisos, estructura, metadatos en claro). Las reglas sobre el **contenido cifrado** sólo pueden aplicarse en el cliente (ver cifrado E2E).

### SQLite local y cifrado en reposo

Decidido en el spike DKLBS-3 (diciembre de 2026). Se prototiparon en Electron `@powersync/web` en el renderer (con IndexedDB y con OPFS) y `@powersync/node` en el proceso main, con 5.000 personas, en desarrollo y empaquetado para macOS. El cifrado se probó además en Linux (Docker, con y sin llavero del sistema), en el simulador de iOS y en el emulador de Android.

La base local se cifra entera en reposo, además del cifrado E2E de la sincronización.

| Plataforma | Motor | Cifrado en reposo | Dónde se guarda la clave |
|---|---|---|---|
| Escritorio (Electron) | `@powersync/web` en el renderer, VFS `OPFSCoopSyncVFS` | SQLite3MultipleCiphers (ChaCha20), opción `database.encryptionKey` | `safeStorage` en el proceso main; el renderer la pide por IPC al arrancar. En Linux sin llavero, no se guarda: se deriva de una contraseña (ver abajo) |
| Móvil (iOS/Android) | `@powersync/react-native` + `@op-engineering/op-sqlite` (versión `>=17.1 <19`) | SQLCipher: `"op-sqlite": { "sqlcipher": true }` en `package.json` y `database.sqliteOptions.encryptionKey`. Verificado en el simulador de iOS y en el emulador de Android | `expo-secure-store` con `AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY` |

**Por qué `@powersync/web` con OPFS:** cifra bien (sin la clave o con una clave incorrecta no se abre, y no queda texto en claro en disco), comparte código con la versión web, no lleva código nativo ni necesita un puente IPC para las consultas. OPFS es más rápido que IndexedDB: insertar 5.000 filas tarda 156 ms frente a 283 ms, y una búsqueda, 6,4 ms frente a 9,6 ms. `@powersync/node` es entre 2 y 4 veces más rápido, pero en búsquedas y actualización de la UI la diferencia es de pocos milisegundos, y en la versión 1.4.1 su método de cifrado documentado no permite reabrir la base.

Reglas:

- La clave es aleatoria (256 bits) y se genera en el primer arranque. No depende de la contraseña: el usuario no escribe nada al abrir la app, salvo en Linux sin llavero del sistema (ver abajo).
- `encryptionKey` va dentro de `database`. Si se pone fuera, se ignora y la base se crea **sin cifrar**.
- Usar la API asíncrona de `safeStorage` (`isAsyncEncryptionAvailable`, `encryptStringAsync`, `decryptStringAsync`). La síncrona está obsoleta desde Electron 45.
- Servir el renderer desde un esquema propio con privilegios (`app://`, `standard` y `secure`), no desde `file://`, para que funcionen los workers, WASM y OPFS.
- SQL portable entre motores: parámetros posicionales `?`, nunca numerados (`?1`).
- Nunca registrar (log) la clave ni enviarla fuera del dispositivo.

**Cómo se abre la base** (`src/db/open-database.ts` en móvil y `open-database.web.ts` en escritorio, DKLBS-9):

- La clave se pasa en bruto (`x'…'` en SQLCipher, `raw:…` en SQLite3MultipleCiphers), no como contraseña, para que el motor no tenga que derivarla en cada conexión. **No cambiar el formato**: las bases ya creadas dejarían de abrirse.
- **Si existe la base pero falta la clave, no se crea otra.** Se lanza `DatabaseKeyError` (`missing` o `invalid`), y el `ErrorBoundary` de `_layout.tsx` muestra `KeyErrorScreen`, con la opción de reintentar. Nunca se borra nada.
- La clave se guarda antes de crear la base, para que nunca haya una base sin su clave.
- En móvil, la clave la gestiona `src/db/database-key.ts`. Si la app se compila sin SQLCipher, no abre la base: op-sqlite ignoraría la clave y guardaría los datos en claro.
- El plugin de `expo-secure-store` deja la base fuera de las copias de Android. Restaurada sin su clave, no se podría abrir.
- En escritorio, la gestiona el proceso main (`electron/database-key.ts`): la guarda cifrada con `safeStorage` en `database-key.bin`, dentro de la carpeta de datos. El renderer la pide con `window.mycDesktop.getDatabaseKey({ create, password })`, y solo pide crearla si no hay base en OPFS.
- En un navegador (`pnpm web`) no hay dónde guardar la clave: la base se abre sin cifrar, y solo en desarrollo.
- Las bases sin cifrar de versiones de desarrollo no se convierten: hay que borrar los datos de la app.

**Linux sin llavero del sistema** (`electron/keychain.ts` y `electron/password-key.ts`, DKLBS-9). Si no hay llavero, Chromium envuelve la clave con una contraseña fija y cualquiera con acceso al archivo puede recuperarla. En ese caso, la app pide una contraseña:

- Detectarlo al crear la clave: el llavero es débil si `getSelectedStorageBackend()` devuelve `basic_text` o `unknown`, **o** si el blob de `encryptStringAsync` empieza por `v10`. Hay que mirar el prefijo porque `getSelectedStorageBackend()` puede decir `gnome_libsecret` aunque no haya servicio de llavero. Con llavero, el prefijo es `v11`.
- En ese caso no se guarda ninguna clave. La clave de la base se deriva de la contraseña con Argon2id (`crypto_pwhash` de libsodium; `crypto.argon2` de Node no funciona en Electron porque usa BoringSSL). En disco sólo se guardan la sal aleatoria y los parámetros.
- La app pide la contraseña en cada arranque (al crearla, dos veces). Una contraseña incorrecta se detecta porque SQLite no abre la base (`file is not a database`).
- Avisar al crearla de que, si se olvida, se pierden los datos guardados en ese equipo. En los modos nube y self-hosted se pueden volver a descargar tras iniciar sesión; en el modo solo local no se pueden recuperar.
- La decisión se toma una vez, al crear la base. Si después se instala un llavero, se sigue usando la contraseña.
- La sal y los parámetros de Argon2id están en `database-password.json`. Como se guardan con cada base, se pueden subir para las nuevas sin afectar a las que ya existen.
- La contraseña se normaliza (NFKC) antes de derivar la clave, porque una misma letra con tilde se puede escribir de varias formas. **No cambiarlo**: las contraseñas con tildes dejarían de funcionar.
- Si la app se cierra entre elegir la contraseña y crear la base, se vuelve a elegir. Así siempre se escribe dos veces y una errata no se convierte en la contraseña.
- Una contraseña incorrecta tarda unos 2,4 s en dar el error, porque PowerSync reintenta abrir la base antes de rendirse.
- El renderer recibe `passwordNeeded` (`create` o `enter`) y `DatabaseProvider` muestra `PasswordScreen`.
- `--keychain=weak` y `--keychain=strong` sustituyen la detección en desarrollo y en los tests; la app empaquetada los ignora. En Linux, `e2e/password.spec.ts` usa la detección real.

## Cifrado de extremo a extremo (E2E)

Los datos de dominio viajan y se almacenan **cifrados en el servidor**; sólo los dispositivos de usuarios autorizados tienen las claves. Ni la nube oficial ni un servidor self-hosted pueden leer el contenido.

- **Qué va en claro** (lo mínimo para sincronizar y autorizar): `id`, `organization_id`, `church_id`, tipo de registro, timestamps, `created_by`/`updated_by` y relaciones necesarias para las sync rules. **Todo lo demás** (nombres, contactos, notas, importes, etc.) va en un campo cifrado (p. ej. `encrypted_data`).
- **Tablas sincronizadas** = metadatos en claro + payload cifrado. La app mantiene **tablas locales descifradas** (local-only, no sincronizadas) para que la UI pueda consultar, ordenar y buscar con SQL. Al descargar cambios se descifran hacia las tablas locales; al escribir se cifra el payload y se guarda en la tabla sincronizada (que es la que sube PowerSync).
- **Claves (propuesta)**: una clave simétrica por iglesia (o por ámbito sensible, p. ej. finanzas) cifra los datos. Esa clave se guarda en el servidor **envuelta** con la clave pública de cada usuario autorizado. La clave privada del usuario se protege con una clave derivada de su contraseña (Argon2id) y una **clave de recuperación**. Candidato de librería: libsodium (XChaCha20-Poly1305, X25519).
- **Login sin revelar la clave**: el cliente deriva de la contraseña una clave de autenticación (la que recibe la API) y otra de cifrado distinta que nunca sale del dispositivo.
- Revocar a un usuario implica **rotar la clave** de la iglesia/ámbito y re-envolverla para los usuarios restantes.
- **Recuperación de cuenta** (dos vías):
  - **Clave de recuperación**: descifra la clave privada del usuario; se recupera todo sin depender de nadie.
  - **Email** (restablecimiento clásico): devuelve el acceso a la cuenta, pero el servidor no puede devolver las claves. Tras el restablecimiento, el usuario genera un par de claves nuevo y recupera el acceso a los datos cuando **otro dispositivo suyo con sesión activa o un administrador de la iglesia** vuelve a envolver la clave de la iglesia para él (aprobación desde la app). Si es el único usuario y no tiene otro dispositivo ni clave de recuperación, los datos cifrados no se pueden recuperar: la app debe avisarlo con claridad al crear la cuenta e insistir en guardar la clave de recuperación.
- Todo lo que el servidor no puede hacer por el cifrado lo hace la app: validación del contenido, búsquedas, informes y agregados (p. ej. totales de finanzas).
- El modo **solo local** no necesita cifrado de sincronización (no sale nada del dispositivo).
- Nunca registrar (log), enviar a analítica ni incluir en errores datos descifrados o claves.

### Local-only con PowerSync

El modo solo local usa la misma base PowerSync sin llamar nunca a `connect()`. Decidido en DKLBS-5:

- Las tablas que lee y escribe la UI (`organizations`, `churches`…) son **`localOnly`** en `src/db/schema.ts`. PowerSync no sube sus filas ni guarda sus cambios en la cola de subida, que en este modo crecería sin fin. Un test comprueba que todas lo son.
- Son las mismas **tablas locales descifradas** del cifrado E2E, así que la UI no cambia entre modos. Las tablas sincronizadas se añadirán aparte, con el payload cifrado.
- Al pasar a nube o self-hosted, tras el login, habrá que cifrar las filas locales y copiarlas a las tablas sincronizadas. El detalle sigue pendiente.
- Al crear la iglesia se crea también su organización, con el mismo nombre y sin mostrarla (`src/features/church/create-church.ts`).
- La base se abre cifrada en móvil y escritorio (ver "Cómo se abre la base").
- En web y escritorio, `src/db/open-database.web.ts` abre la base con `@powersync/web`. Metro no empaqueta workers, así que `pnpm web:assets` copia el de PowerSync a `public/@powersync/` (no se sube a git), y `metro.config.js` añade la condición `react-native-web` para usar la versión del paquete sin `import.meta`.
- La app pide almacenamiento persistente (`navigator.storage.persist()`). Sin él, Chromium puede borrar los datos si el disco se llena.

### Esquema

- El esquema cliente de PowerSync (`AppSchema`) debe reflejar las tablas sincronizadas definidas por las migraciones y sync rules de `myc-api`. Cualquier cambio de modelo implica tocar **ambos repos**.
- Todas las tablas tienen `id` TEXT con **UUID generado en el cliente**.
- Las tablas sincronizadas sólo exponen en claro las columnas de metadatos; el resto va cifrado (ver cifrado E2E).
- Multi-tenant: las filas de dominio llevan `organization_id` y `church_id`.

## Convenciones

- TypeScript en modo `strict`. Gestor de paquetes: **pnpm**.
- Expo + **Expo Router** para navegación (rutas compartidas entre móvil, web y Electron).
- **i18n**: español (por defecto) e inglés. Nada de textos hardcodeados en componentes; todo pasa por las claves de traducción.
- **Dinero**: enteros en la unidad mínima (céntimos) + código de moneda ISO 4217. Nunca `float`.
- **Fechas**: ISO 8601 en UTC en la base de datos; formatear a zona horaria/idioma del usuario sólo en la UI.
- Componentes accesibles (labels, roles, tamaño de toque mínimo) y funcionales con teclado/ratón en escritorio.
- Seguir el sistema de diseño definido en Penpot (tokens de color, tipografía, espaciado). No inventar estilos fuera de los tokens.
- Código específico de plataforma con extensiones `.native.tsx` / `.web.tsx`; mantenerlo al mínimo.
- Electron: `contextIsolation` activado, sin `nodeIntegration` en el renderer; exponer lo necesario por `preload` + IPC.

### Navegación

- Las secciones están en `src/app/(tabs)/`. El menú (`src/features/navigation/nav-bar.tsx`) es un lateral desde 768 px de ancho (`useWideLayout`, en `src/theme/use-layout.ts`) y una barra inferior por debajo. La bienvenida muestra el panel de marca desde 1024 px. Penpot solo define 390 y 1280 px; estos dos cortes son nuestros.
- Las secciones usan `<Screen layout="page">` con `ScreenTitle`; los formularios sueltos, como la bienvenida, `layout="form"`.
- **Solo se enlazan las secciones que ya existen** (de momento, Inicio y Ajustes). Al construir una nueva, se añade su pantalla y su entrada en `SECTIONS`, en `(tabs)/_layout.tsx`.
- Las pantallas que se abren desde una sección y no muestran el menú, como Idioma, van en `src/app/`, fuera de `(tabs)`, y usan `ScreenHeader`. Hay que añadirlas a `Stack.Protected` en `src/app/_layout.tsx`.
- En Ajustes, cada opción es un `SettingsRow` (`src/features/settings/`). En ventanas anchas se cambia en la propia fila; en estrechas puede abrir otra pantalla.
- En web, los enlaces necesitan `href`: sin él, React Native Web no responde a la tecla Intro.
- Las secciones no activas siguen montadas. En web se ocultan con `invisible`, para que no las alcancen el teclado ni los lectores de pantalla.

### Electron

- `electron/main.ts` sirve `dist/` desde `app://bundle`, con una CSP que no permite conexiones a otros orígenes (`electron/app-protocol.ts`). Cuando lleguen los modos nube y self-hosted, habrá que ampliar `connect-src`.
- Una ruta sin extensión devuelve `index.html`, para que funcionen las rutas de Expo Router.
- El único permiso concedido es `persistent-storage`. No se abren ventanas nuevas ni se navega fuera de la app.
- Solo puede haber una copia abierta, porque dos no pueden compartir la base.
- El nombre fijado con `app.setName()` decide la carpeta de datos: no se puede cambiar una vez publicada la app. En desarrollo es `Manage Your Church Dev`, separada de la instalada.
- `preload.ts` expone `window.mycDesktop`, cuyo tipo está en `src/db/desktop-bridge.ts`. De momento solo sirve para pedir la clave de la base. El proceso main rechaza las peticiones que no vengan de la página de la app.
- `electron/` se compila con esbuild a `dist-electron/`.

## UI, estilos e i18n

Decidido en el spike DKLBS-1 (diciembre de 2026). Se prototiparon Tamagui 3 y NativeWind con el mismo formulario y la misma lista de 1.000 personas, en web/Electron y en el simulador de iPhone.

| Qué | Elección |
|-----|----------|
| Estilos | **NativeWind 4** (Tailwind CSS 3) |
| Componentes | **React Native Reusables** (estilo shadcn sobre `@rn-primitives`): se copian a `src/ui/` y se adaptan a Penpot |
| Iconos | `lucide-react-native`, envueltos en un componente `Icon` con `cssInterop` |
| i18n | **i18next** + `react-i18next` + `expo-localization` |

**Por qué NativeWind y no Tamagui:** los dos reproducen fielmente Penpot (claro y oscuro, foco con teclado, accesibilidad). NativeWind funciona con Expo SDK 58 sin ajustes, pesa menos (387 KB de JS comprimido en web, frente a 651 KB) y fue más fluido en la prueba de scroll en iOS. Además, tiene más comunidad y documentación. El compilador de Tamagui 3.3.3 no admite el Metro 0.88 de SDK 58 (tamagui#4482), y Tamagui 3 tiene comportamientos sin documentar. Su única ventaja clara es que TypeScript detecta los tokens mal escritos.

**Pendiente:** migrar a NativeWind 5 (Tailwind 4) cuando sea estable; en diciembre de 2026 está en RC.

### Tokens de Penpot → Tailwind

- Fuente: archivo "Design System" de Penpot, con tokens `core`, `modo/claro` y `modo/oscuro`. Están copiados en `design/penpot-tokens.json`, sin el conjunto `paleta-a/claro`, que está aparcado. Si cambian en Penpot, actualizar ese archivo y ejecutar `pnpm tokens`.
- `pnpm tokens` ejecuta `scripts/penpot-to-tailwind.mjs`, que genera:
  - `src/global.css`: variables por tema, con `:root` para el claro y `.dark:root` para el oscuro. Los valores son canales RGB (`47 86 64`), para que funcione la opacidad (`bg-action-primary/50`).
  - `tailwind.tokens.cjs`: colores, espacios, radios, fuentes y estilos tipográficos.
  - `src/theme/typography.generated.ts`: la clase completa de cada estilo tipográfico.
  - Los archivos generados no se editan a mano. El CI falla si no coinciden con los tokens (`pnpm tokens:check`).
- Las variables tienen que ir **dentro de `@layer base` en `global.css`**. Si se importan desde otro archivo, en iOS se ignora `.dark:root` y el modo oscuro no funciona (en web sí).
- `tailwind.config.js` **sustituye** (sin `extend`) `colors`, `spacing`, `borderRadius`, `borderWidth`, `fontFamily`, `fontWeight` y `boxShadow`, para que solo existan los valores de Penpot. Las clases semánticas son del tipo `bg-bg-page`, `text-text-primary`, `border-border-strong`, `bg-action-primary` o `p-md`.
- Tipografía: clases `type-h1`, `type-label`… (tamaño e interlineado) más la familia y el peso por plataforma: `web:font-body web:font-normal` en web y `native:font-lato-700` en iOS/Android, donde cada peso es un archivo (`Lato_700Bold`). Usar el componente `Text` con `variant`, o `type.<estilo>` de `typography.generated.ts` si no es posible. `platformSelect` no funciona dentro de un plugin de Tailwind en web.
- Fuentes: Lato (texto) y Newsreader (títulos), de `@expo-google-fonts/lato` y `@expo-google-fonts/newsreader`. Son las del sistema de diseño de Penpot (`font.family.body` y `font.family.heading`); Inter y Fraunces se descartaron porque no cargaban en Penpot. Lato sólo tiene los pesos 100, 300, 400, 700 y 900, así que no hay 500 ni 600: en Penpot, `type.caption` usa 400 y `type.label`, 700. En móvil se cargan con `expo-font` (`src/theme/fonts.ts`). En web/Electron se registran con la API `FontFace` desde los archivos del bundle (`fonts.web.ts`), para que funcionen sin red.
- Tema: en móvil, NativeWind sigue el del sistema. En web solo reacciona a la clase `dark`, así que la sincroniza `use-system-color-scheme.web.ts`.

### Reglas al escribir componentes

- TypeScript no comprueba las clases: una clase mal escrita se ignora sin avisar. Lo detecta ESLint (`tailwindcss/no-custom-classname`) en `className`, `cn()` y `cva()`; Prettier ordena las clases. No usar valores arbitrarios de color (`bg-[#…]`).
- Las clases tienen que aparecer **literalmente** en el código. Nada de `` `font-${x}` ``, porque Tailwind no las genera.
- Para combinar clases, usar `cn()` (`clsx` + `tailwind-merge`, extendido en `src/lib/cn.ts` con los nombres de Penpot) y `cva` para las variantes.
- Accesibilidad: usar `role` y `aria-*` (`aria-label`, `aria-invalid`, `aria-describedby`, `aria-labelledby`), no las props `accessibility*`. La etiqueta de un campo va con `@rn-primitives/label` (`nativeID` y `htmlFor` en `Label.Text`).
- Foco visible en web con `focus-visible:outline-2 focus-visible:outline-border-focus`. Sobre el menú, que es oscuro, `outline-nav-text-active`.
- En Android, un elemento redondeado cuyo fondo cambia entre transparente y un color pierde las esquinas al volver al color (RN 0.88). Usar un color opaco en los dos estados.
- Para elegir una opción entre varias, `RadioGroup` y `Radio` (`src/ui/radio-group.tsx`): añaden en web las flechas y la barra espaciadora, que React Native Web no incluye.
- Un campo deshabilitado necesita `editable={false}` y, en web, también `disabled`. Si no, se puede enfocar con Tab.
- Iconos: importar cada uno por separado (`lucide-react-native/icons/check`). El import de la raíz añade unos 2 MB al bundle web.

### i18n

- Textos en `src/i18n/locales/{es,en}.json`. TypeScript rechaza las claves que no existen, un test comprueba que los dos idiomas tienen las mismas, y ESLint no deja escribir textos sueltos en los componentes (`react/jsx-no-literals`).
- La app usa el idioma elegido en Ajustes. Si no se ha elegido ninguno, el primero del dispositivo que esté disponible y, si no hay, español. Para cambiarlo, `setLanguage()` (`src/i18n/index.ts`), que lo aplica al momento y lo guarda.
- El idioma elegido es del dispositivo, no de la iglesia, y **no está en la base de datos**: las pantallas de contraseña y de error de la clave se ven antes de abrirla. Está en `language.txt` (móvil) y en `localStorage` (web y escritorio). Se lee de forma síncrona al arrancar, para que la app no aparezca primero en otro idioma.
- El plural usa claves `_one` / `_other` y las fechas, el formateador `datetime` de i18next (`{{date, datetime(dateStyle: long)}}`), al que se le pasa un `Date`, no un string.
- Hermes (iOS) **no tiene `Intl.PluralRules`**. La regla de reserva de i18next da plurales correctos en español e inglés, pero si se añade otro idioma hay que cargar `@formatjs/intl-pluralrules`. `Intl.DateTimeFormat` sí funciona.

## Tests

Decidido en el spike DKLBS-2 (diciembre de 2026). El CI de los PR y el nocturno se montaron en DKLBS-5; Playwright, en DKLBS-6 (`e2e/`).

| Tipo | Móvil (iOS/Android) | Escritorio (Electron) |
|------|---------------------|-----------------------|
| Unitarios | **Jest** (preset `jest-expo`) | **Jest** |
| Componentes | **Jest** + **React Native Testing Library** | **Jest** + **React Native Testing Library** |
| Recorrido completo (E2E) | **Maestro** sobre una versión compilada de la app (no Expo Go) | **Playwright** con su API `_electron` |

**Por qué:** Jest es el estándar de Expo y React Native; Vitest aún funciona mal con RN. Playwright solo prueba web y Electron, no la app nativa, así que el móvil necesita Maestro. Maestro necesita la app compilada porque PowerSync requiere módulos nativos. Se usa la variante `release`: lleva el JavaScript dentro, así que no depende de Metro y se puede probar sin conexión.

### Qué tests lleva cada historia

- **Unitarios** para toda la lógica sin UI: reglas de negocio, cálculos de dinero, fechas, cifrado y descifrado, transformaciones entre tablas sincronizadas y locales.
- **Componentes** para cada pantalla o componente nuevo: que se pinta, que responde a la interacción y que expone `role`/`aria-*` correctos.
- **E2E** para el recorrido principal de los criterios de aceptación de la historia: un flujo en Playwright (Electron) y otro en Maestro (móvil).
- Los tests usan siempre datos ficticios. Nunca datos personales reales.

### Cuándo se ejecuta cada suite

| Cuándo | Qué | Runner | Tiempo estimado |
|--------|-----|--------|-----------------|
| Cada PR | Unitarios + componentes | Linux | 2–4 min |
| Cada PR | Playwright sobre Electron (con xvfb) | Linux | 4–6 min |
| Cada noche | Maestro en emulador Android | Linux | 15–25 min (unos 5 con el build en caché) |
| Cada versión | Todos los E2E, incluido Maestro en simulador iOS | Linux + macOS | 25–40 min |

`myc-app` es un repositorio público: los runners estándar de GitHub Actions, incluidos los de macOS, son gratuitos. No usar Maestro Cloud (es de pago).

### Reglas del CI

- **Cifrado en reposo:** tras los recorridos de Maestro, `scripts/check-encrypted-database.sh` comprueba que la base del emulador no se puede leer. En escritorio lo comprueba `e2e/encryption.spec.ts`. Los tests de Playwright usan `--use-mock-keychain` para no tocar el llavero real de macOS.
- **Avisar de los fallos nocturnos:** si falla la ejecución de cada noche, el workflow abre una issue o envía una notificación. Si no, nadie se entera.
- **No repetir noches sin cambios:** si `main` no ha cambiado desde la última ejecución correcta, se salta. GitHub desactiva los workflows programados de un repo público tras 60 días sin actividad; reactivarlo si pasa.
- **Cachear la app compilada** con `@expo/fingerprint`: mientras no cambien las dependencias nativas, se reutiliza y `@expo/repack-app` solo reemplaza el JavaScript.
- La ejecución nocturna está en `nightly.yml`. Los horarios de GitHub solo funcionan en `main`. También se ejecuta en los PR que cambian `.maestro/` o el propio workflow.
- **Playwright estable en los PR**, porque es un check obligatorio: `retries: 1` en CI y `trace: 'on-first-retry'` para depurar los fallos.
- **Antes de lanzar una versión**, comprobar que la última ejecución nocturna de Android está en verde.

## Distribución y actualizaciones

Decidido en el spike DKLBS-4 (diciembre de 2026). Todavía no se ha publicado ni firmado nada: los formatos y las actualizaciones se probarán en DKLBS-11, DKLBS-12 y DKLBS-14.

| Plataforma | Formato | Canal | Cómo se actualiza |
|---|---|---|---|
| Windows | AppX | Microsoft Store | La tienda |
| macOS | DMG (y ZIP para el actualizador), firmado con Developer ID y notarizado | Web de MYC | `electron-updater` |
| Linux | AppImage | Web de MYC | `electron-updater` |
| Android | AAB | Google Play | La tienda |
| iOS y iPadOS | IPA | App Store | La tienda |

- La web (`myc-web`) enlaza a los archivos de macOS y Linux, que se alojan en **GitHub Releases**.
- **Empaquetado de escritorio:** electron-builder, que ya se usó en el spike DKLBS-3. Cubre AppX, DMG y AppImage, y `electron-updater` actualiza los dos últimos. Su formato MSIX está en alfa (v27); cambiar a él cuando sea estable.

**Por qué estos canales:**

- **macOS fuera de la App Store:** si se deja de pagar la cuota de Apple, las apps firmadas con Developer ID se pueden seguir descargando y abriendo, mientras que las de la App Store desaparecen de la tienda. Se podría añadir la App Store más adelante, pero su versión va en un sandbox, guarda los datos en otra carpeta y no puede usar `electron-updater`.
- **Linux sin Flathub:** pide compilar desde el código fuente sin red, no suele aceptar apps con poco historial y prohíbe la IA en el manifiesto y en la PR.
- **Windows solo por la Store:** Microsoft firma el paquete gratis. Más adelante se valorará un `.exe` firmado con SignPath Foundation, que es gratis para open source pero exige que la app ya esté publicada.

### Cuentas, costes y firma

Las cuentas van a nombre personal del mantenedor. La nube oficial es gratuita y la app no vende nada.

| Cuenta | Coste (diciembre de 2026) | Requisitos | Sin firma, el usuario ve |
|---|---|---|---|
| Microsoft Store (individual) | Gratis | Cuenta personal de Microsoft, documento de identidad y selfie | Aviso de SmartScreen al abrir un `.exe`. Un AppX sin firma no se instala con normalidad |
| Apple Developer Program | 99 USD al año (cubre iOS y macOS) | Cuenta individual | En macOS, un bloqueo: hay que ir a Ajustes > Privacidad y seguridad > «Abrir igualmente» y poner la contraseña. En iOS no se puede instalar |
| Google Play (personal) | 25 USD, pago único | Prueba cerrada con 12 testers durante 14 días seguidos antes de publicar | Android no instala un APK sin firma |
| Linux | Gratis | Ninguno | Ningún aviso; hay que dar permiso de ejecución al AppImage |

- **Si se deja de pagar a Apple:** la app de iOS desaparece de la App Store, aunque sigue funcionando donde ya esté instalada. En macOS siguen valiendo las versiones ya firmadas, pero no hay que contar con poder firmar y notarizar versiones nuevas. Sin firma tampoco funciona `electron-updater` en macOS.
- La exención de la cuota de Apple es solo para entidades (p. ej. una asociación sin ánimo de lucro registrada), no para particulares. Revisarlo si algún día se crea una.
- Los secretos de firma van solo en el CI. Guardar una copia segura de la clave de Android y del certificado Developer ID.

### Cómo se entera el usuario

- **Tiendas:** actualizan solas según los ajustes del dispositivo.
- **macOS y Linux:** la app busca versiones nuevas al arrancar, las descarga en segundo plano y muestra un aviso con «Reiniciar y actualizar». Nunca se reinicia sola. Si no hay red, no muestra ningún error.
- Buscar actualizaciones no envía datos de la iglesia, y se puede desactivar en Ajustes porque en el modo solo local la app no debería conectarse sin permiso.
- **Versión mínima:** `myc-api` indica la versión mínima compatible. Si la app es más antigua, deja de sincronizar y pide actualizar, pero los datos locales se siguen pudiendo usar.
- Actualizar nunca borra datos: las migraciones locales tienen que funcionar desde cualquier versión publicada.

### Numeración de versiones

- **SemVer** (`X.Y.Z`), con el mismo número en todas las plataformas. La fuente es `version` en `package.json`, y cada versión se publica desde una etiqueta `vX.Y.Z`. Se muestra en Ajustes.
  - `X`: cambio incompatible (p. ej. obliga a actualizar para sincronizar). `Y`: funciones nuevas. `Z`: correcciones.
- **iOS (`buildNumber`) y Android (`versionCode`):** un entero que crece en cada envío y nunca se repite.
- **AppX:** `X.Y.Z.0`. La Store reserva el cuarto número y no admite que el primero sea 0, así que la primera versión pública es la **1.0.0**.
- Las versiones previas (`1.0.0-beta.1`) solo se publican en GitHub Releases. En las tiendas se usan sus canales de prueba.

### Licencia AGPL-3.0 y tiendas

Las condiciones de la App Store chocan con la AGPL. La solución habitual es un permiso adicional (sección 7) para distribuir la app en tiendas, que solo pueden dar los titulares del código. Por eso hay que añadirlo **antes de aceptar contribuciones externas** y antes de publicar en la App Store. Ver "Decisiones pendientes".

## Privacidad y seguridad

- Se manejan datos personales y de **creencias religiosas** (categoría especial en el RGPD) y datos financieros; de ahí el cifrado E2E. Minimizar datos, no registrar (log) información personal, y guardar tokens y claves en almacenamiento seguro (`expo-secure-store` en móvil, `safeStorage` en Electron).
- No sincronizar a un dispositivo datos que el rol del usuario no deba ver (esto lo garantizan las sync rules en `myc-api`, no la app).

## Estructura

`crypto/` y `api/` aún no existen: son la propuesta para las siguientes historias.

```
app.config.ts     # configuración de Expo; la versión sale de package.json
.github/workflows/ # ci.yml (cada PR) y nightly.yml (Maestro)
.maestro/         # recorridos completos en móvil
e2e/              # recorridos completos en escritorio (Playwright)
src/
  app/            # rutas Expo Router: cada archivo es una pantalla, así que aquí no van tests ni componentes
  __tests__/      # tests de las rutas; los demás tests van junto a su código
  features/       # church, navigation, onboarding, unlock (abrir la base); más adelante members, groups, events, finance, settings, onboarding (selección de modo)
  db/             # AppSchema de PowerSync, apertura y clave de la base, conector, tablas locales descifradas
  crypto/         # gestión de claves, cifrado/descifrado de payloads
  api/            # cliente HTTP de myc-api (auth, instance discovery)
  i18n/           # es, en
  ui/             # componentes base del design system (Reusables adaptados a Penpot)
  theme/          # tipografía generada, carga de fuentes y tema del sistema
  lib/            # utils (cn)
  global.css      # GENERADO: variables de tema de Penpot
design/           # penpot-tokens.json, copia de los tokens de Penpot
scripts/          # penpot-to-tailwind.mjs y check-encrypted-database.sh
electron/         # main, preload, protocolo app:// y clave de la base; el empaquetado llega en DKLBS-14
```

## Comandos

| Comando | Qué hace |
|---|---|
| `pnpm install` | Instala las dependencias |
| `pnpm android` / `pnpm ios` | Genera el proyecto nativo si falta, compila el dev build, lo instala y arranca Metro |
| `pnpm start` | Solo Metro, si el dev build ya está instalado |
| `pnpm web` / `pnpm build:web` | Versión web en desarrollo / exportada a `dist/` (SPA, para Electron) |
| `pnpm desktop` | Compila la web y Electron, y abre la app de escritorio |
| `pnpm desktop:dev` | Escritorio con recarga en vivo; necesita `pnpm web` en otra terminal |
| `pnpm build:electron` | Compila `electron/` a `dist-electron/` |
| `pnpm lint` / `pnpm lint:fix` | ESLint, sin admitir avisos |
| `pnpm format` / `pnpm format:check` | Prettier (no toca los `.md`) |
| `pnpm tokens` / `pnpm tokens:check` | Regenera el tema de Tailwind desde los tokens de Penpot / comprueba que está al día |
| `pnpm typecheck` | Genera los tipos de las rutas y ejecuta `tsc` |
| `pnpm test` / `pnpm test:watch` | Jest |
| `pnpm e2e:android` | Recorridos de Maestro en el emulador abierto. Antes hay que instalar la variante release: `pnpm android --variant release` |
| `pnpm e2e:desktop` | Recorridos de Playwright en Electron. Antes: `pnpm build:web && pnpm build:electron`. Usan una carpeta de datos temporal |

Pendiente de documentar cuando exista: build de versiones.

- **Android en macOS:** hacen falta `ANDROID_HOME=~/Library/Android/sdk` y `JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"`.
- **Maestro:** `brew install mobile-dev-inc/tap/maestro` (el `maestro` de Homebrew sin prefijo es otro programa). Los recorridos **borran los datos de la app** en el emulador.
- **iOS:** si `xcode-select -p` no apunta a Xcode, añadir `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer`.
- `android/` e `ios/` se generan y no se suben a git: los cambios nativos van en `app.config.ts`.
- Añadir dependencias de Expo o nativas con `pnpm exec expo install <paquete>`, que elige la versión compatible con el SDK. `pnpm exec expo install --check` las revisa.
- pnpm bloquea los scripts de instalación de las dependencias; se permiten uno a uno en `pnpm-workspace.yaml`. Ahí también se fija `@react-native/metro-config`, que debe cambiar a la vez que `react-native`.
- ESLint se queda en la 9, porque `eslint-plugin-react` y `eslint-plugin-import` (de `eslint-config-expo`) aún no admiten la 10.

El CI (`ci.yml`) ejecuta en cada PR, en paralelo, lint (con formato y tokens), tipos, tests y escritorio (build web y Playwright en Linux con xvfb).

## Decisiones pendientes

- Estrategia concreta para migrar datos de modo solo local a nube/self-hosted (incluye cifrarlos al subirlos).
- Diseño final del cifrado E2E: granularidad de claves (iglesia, ámbito, registro), flujo de aprobación tras recuperar por email, rotación al revocar usuarios.
- Texto del permiso adicional a la AGPL-3.0 para distribuir en tiendas. Antes de redactarlo, revisar las licencias de las dependencias y las condiciones actuales de Microsoft Store y Google Play.
- Identificador de la app. De momento se usa `org.diakonialabs.myc`, provisional. Es definitivo una vez publicada, así que hay que confirmarlo antes de la primera versión.
