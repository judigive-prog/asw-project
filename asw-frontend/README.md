# ASW — Client web (React) Instrucciones para arrancar proyecto y eso (si lo mirais desde Git sale guay)


## Requisits

- Node.js 18+

## Instal·lació i execució

```bash
cd asw-frontend
npm install
npm run dev
```

Obre el navegador a `http://localhost:5173`.

```bash
cd asw-entrega1
python manage.py runserver
```

Després **atura i torna a arrencar** `npm run dev` si has canviat el `.env`.

Les API keys del perfil (`users.js`) han de ser les de la **mateixa base de dades** que atén el proxy: local si proxy → local; si vols provar només contra **Render** sense Django local, posa al `.env.development`:

`VITE_API_PROXY_TARGET=https://asw-projecte-c1zk.onrender.com`

i usa l’API key que es mostra al perfil **dins la web desplegada a Render** (no la de la BD local).

## Selector d’usuari i API keys

Els usuaris i les claus estan a `src/config/users.js`. **Has de posar les API keys reals** (copiades del perfil de cada usuari a la web). Hi ha més de dos usuaris al desplegable, com demana l’enunciat.

Opcional: variable d’entorn `VITE_API_BASE_URL` (per defecte apunta a Render).

## Proxy en desenvolupament

`vite.config.js` fa proxy de `/api` cap al destí de `VITE_API_PROXY_TARGET` (per defecte Django local). En **`npm run dev`** el front fa `fetch('/api/...')` sense CORS. En **`npm run build` / preview**, no hi ha proxy: `getApiBaseUrl()` usa `VITE_API_BASE_URL` o Render.

Els avatars (`/media/...`) en dev passen pel proxy **`/media`** (mateix `VITE_API_PROXY_TARGET` que `/api`). Veure `src/lib/mediaUrl.js`.

## Build per producció

```bash
npm run build
npm run preview
```
