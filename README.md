# Developer Inbox

Private inbox for contact-form messages on a personal site. One signed-in operator reads new messages in real time, filters them, and replies by email. It is a single-operator tool, not a multi-tenant product.

![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%7C%20Firestore%20%7C%20FCM-ffca28?logo=firebase&logoColor=black)

## For hiring managers

This repository is the operator app behind a portfolio contact form.

A visitor sends a message on the public site. This app shows it live, lets the owner search and file it, and sends the email reply through a separate backend. Optional phone and browser notifications use Firebase Cloud Messaging. The same UI also runs as an installable app and inside Telegram.

| Area | What it shows |
| --- | --- |
| Product | Realtime inbox, search, filters, archive, star, undo-delete, email reply |
| Interface | Desktop, tablet, and phone layouts, including a Telegram Mini App |
| Platform | Installable PWA, offline shell, push with an in-app fallback |
| Security | Sign-in required, Firestore limited to an operator record, CSP and related HTTP headers |
| Quality | TypeScript, ESLint, Vitest, and GitHub Actions (typecheck, lint, test, production build) |

Stack in short: React 19, TypeScript 6, Vite 8, Tailwind CSS 4, Firebase (Auth, Firestore, Cloud Messaging), Zustand.

## For developers

### Features

- Firestore inbox with search, filters, and sorting
- Desktop, tablet, and phone layouts
- Email replies through a companion HTTP API
- Optional FCM push, with an in-app toast when push is off
- Installable PWA and offline shell (one service worker at `/sw.js`: Workbox plus FCM)
- Telegram Mini App: same inbox, browser push disabled inside Telegram

### Tech stack

React 19 (React Compiler, `useActionState`, `useFormStatus`), React Router 7, Tailwind CSS 4, Radix UI, Zustand, Firebase Auth / Firestore / FCM, Vite 8, Vitest.

### Project structure

```
src/           Application code
tests/         Vitest specs, fixtures, setup, and test config (isolated from src/)
public/        Static assets and generated messaging service worker
.github/       CI — typecheck, lint, tests, and build on push and pull request
.githooks/     Optional local pre-push hook (see Tests)
```

Path aliases: `@/` → `src/`, `@tests/` → `tests/`, `@security/headers` → `security-headers.ts` (see `alias.config.ts`).

### Setup

**Prerequisites:** Node.js `>=24.12.0` (see `engines` in `package.json`; CI uses Node 24), a Firebase project, and a companion HTTP API for replies and optional server-sent FCM. The client calls `POST /api/inbox/reply` and `POST /api/inbox/test-push` with a Firebase ID token.

```bash
npm install
cp .env.example .env
# fill in .env — see .env.example
npm run dev
```

Default dev URL: [http://localhost:5173](http://localhost:5173)

| Variable | Role |
| --- | --- |
| `VITE_FIREBASE_*` | Web app config from Firebase Console |
| `VITE_FIREBASE_VAPID_KEY` | Web push certificate. Background FCM stays limited without it |
| `VITE_ZUSTAND_STORAGE_KEY` | Encrypts persisted client state. Required for a production build |
| `VITE_PORTFOLIO_API_URL` | Backend origin. Leave empty in dev to use the Vite `/api` proxy |

Local API (optional): run the backend on port 3000 and set `VITE_PORTFOLIO_API_URL=http://localhost:3000`. Vite proxies `/api` to avoid CORS.

Before deploying rules, create a Firestore document at `operators/{uid}` for the inbox account (Firebase console or Admin SDK). Client writes to that collection are denied. Then:

```bash
firebase deploy --only firestore:rules
```

Without that document, message reads and deletes are denied.

FCM tokens are stored per device at `fcmTokens/{uid}/devices/{deviceId}` so push can reach every phone and browser. The portfolio API should send to every device token for that user.

Production registers a **single** service worker at `/sw.js` (Workbox precache plus FCM via `importScripts` of generated `firebase-messaging-sw.js`). Older standalone messaging-worker registrations are removed on load so tokens stay tied to one worker.

### Telegram Mini App

Point the bot menu button Web App URL at this deployment (`https://…`). Sign-in stays Firebase email and password. Browser push is disabled inside Telegram. Use portfolio Telegram notifications, or the installed PWA, for FCM.

### Security (public deployment)

Before going public:

- Restrict Firebase Authentication (no open sign-up; one or a few allowed accounts).
- Create `operators/{uid}`, then deploy `firestore.rules`. Keep an allowlist such as `INBOX_ALLOWED_UIDS` on the API as well.
- Set `VITE_ZUSTAND_STORAGE_KEY` in production. Persist is skipped without it. The key ships in the client bundle, so this is obfuscation of local state, not a server-side secret.
- Client state uses **IndexedDB** with [`navigator.storage.persist()`](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist) on iOS and Android (legacy `localStorage` keys migrate on first read). Offline Firestore cache is capped at **48 MiB** on desktop and **24 MiB** on phones. Workbox image cache is up to **100** entries / **30** days (`src/pwa/storageBudgets.ts`). `sessionStorage` is only used for ephemeral UI dismiss flags.
- Set `VITE_PORTFOLIO_API_URL` before `npm run sync:security-headers` so production `connect-src` lists that HTTPS origin. Same-origin `/api` stays covered by `'self'`.
- Firebase web config in `.env` is visible in the client bundle. Restrict API keys by domain in Firebase Console.
- Do not commit `.env`. Only `.env.example` belongs in git.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Checks required env, then production build |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |
| `npm run test:run` | Vitest once (CI) |
| `npm run test` | Vitest watch |
| `npm run test:coverage` | Vitest with coverage |
| `npm run sync:security-headers` | Writes production CSP headers into `vercel.json` |

### Tests

Specs live under `tests/` and mirror the `src/` layout. Application code in `src/` has no `*.test.*` files.

```bash
npm run test:run
```

**On push (GitHub):** `.github/workflows/ci.yml` runs typecheck, lint, tests, and build on `main`, `dev`, and `secure-headers`.

**Local pre-push hook (optional):**

```bash
chmod +x .githooks/pre-push
git config core.hooksPath .githooks
```

After that, `git push` runs `npm run test:run` locally before the push completes.

### UI

Dark glassmorphism theme. Form and layout primitives follow [shadcn/ui](https://ui.shadcn.com/) patterns. See [ATTRIBUTIONS.md](./ATTRIBUTIONS.md).

## License

Add a `LICENSE` file (for example MIT) if others should use or fork this code. Without it, a public repository is not clearly open source.
