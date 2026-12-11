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

- PowerSync guarda los datos en local en **SQLite**. Toda lectura/escritura de la UI va contra esa base local (`@powersync/react-native` en móvil, `@powersync/web` en web/Electron). La UI nunca espera a la red.
- Consultas reactivas con los hooks de `@powersync/react` (`useQuery`, etc.).
- Escrituras: se guardan en local y PowerSync las encola (upload queue). El `PowerSyncBackendConnector` de la app implementa:
  - `fetchCredentials()` → obtiene/renueva el JWT de `myc-api` y devuelve `{ endpoint, token }`.
  - `uploadData()` → envía las operaciones CRUD (PUT/PATCH/DELETE) en lote a `myc-api`, que valida reglas de negocio y permisos y escribe en PostgreSQL.
- Descarga: el servicio PowerSync replica PostgreSQL → clientes según las *sync rules* (buckets por iglesia/rol), definidas en `myc-api`.
- En el servidor, PowerSync usa PostgreSQL tanto como origen (`myc`) como para su almacén interno (`powersync_storage`). Eso es independiente de la SQLite local del dispositivo.
- Si `myc-api` rechaza una operación (regla de negocio/permisos), la app debe manejarlo: no bloquear la cola indefinidamente, informar al usuario y revertir/descartar según el caso.
- `myc-api` aplica las reglas que puede verificar sin descifrar (autenticación, tenant, roles/permisos, estructura, metadatos en claro). Las reglas sobre el **contenido cifrado** sólo pueden aplicarse en el cliente (ver cifrado E2E).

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

El modo solo local usa la misma base PowerSync sin llamar nunca a `connect()`. Para permitir el paso posterior a nube, usar el patrón de PowerSync de tablas `localOnly` / vistas intercambiables (o copiar a las tablas sincronizadas al hacer login) y documentar la solución elegida aquí cuando se implemente.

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

## Privacidad y seguridad

- Se manejan datos personales y de **creencias religiosas** (categoría especial en el RGPD) y datos financieros; de ahí el cifrado E2E. Minimizar datos, no registrar (log) información personal, y guardar tokens y claves en almacenamiento seguro (`expo-secure-store` en móvil, `safeStorage` en Electron).
- No sincronizar a un dispositivo datos que el rol del usuario no deba ver (esto lo garantizan las sync rules en `myc-api`, no la app).

## Estructura (propuesta, ajustar al crear el proyecto)

```
app/              # rutas Expo Router
src/
  features/       # members, groups, events, finance, settings, onboarding (selección de modo)
  db/             # AppSchema de PowerSync, conector, tablas locales descifradas
  crypto/         # gestión de claves, cifrado/descifrado de payloads
  api/            # cliente HTTP de myc-api (auth, instance discovery)
  i18n/           # es, en
  ui/             # componentes base del design system
electron/         # main, preload, empaquetado
```

## Comandos

> Pendiente: el proyecto aún no está inicializado. Al crearlo, documentar aquí los comandos reales (`pnpm install`, arranque en iOS/Android/web, Electron, tests, lint, typecheck, build/release).

## Decisiones pendientes

- Estrategia concreta para migrar datos de modo solo local a nube/self-hosted (incluye cifrarlos al subirlos).
- Diseño final del cifrado E2E: granularidad de claves (iglesia, ámbito, registro), flujo de aprobación tras recuperar por email, rotación al revocar usuarios, y si la SQLite local se cifra además en reposo (p. ej. SQLCipher).
- SQLite en Electron: `@powersync/web` en el renderer vs `@powersync/node` en el proceso main vía IPC.
- Librería de UI/estilos (p. ej. Tamagui, NativeWind, Unistyles) y librería de i18n.
- Empaquetado y actualizaciones de Electron (electron-builder / Electron Forge) y distribución en tiendas.
- Estrategia de tests (unitarios, E2E móvil y escritorio).
