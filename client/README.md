# Shortly client

Angular 22 (standalone components) and plain SCSS. Needs Node 24.15 or newer (24.x). Read DESIGN.md before changing how anything looks.

## Setup

```sh
npm install
npm start
```

`npm start` serves the app on http://localhost:4200 and expects the API on http://localhost:3000.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Dev server with the development configuration |
| `npm run build` | Production build in `dist/client` |
| `npm run watch` | Development build, rebuilt on every change |
| `npm test` | Unit tests in watch mode |
| `npx ng test --watch=false --browsers=ChromeHeadless` | Unit tests, once and without a window |

The tests mock every request, they don't need a running API.

## Environments

The API address is set in `src/environment`:

- `environment.development.ts`: local API, used by `npm start`, `npm run watch` and the tests.
- `environment.ts`: **production** API, used by `npm run build`. A production build served locally talks to the live service.

`BASE_URL` is the API root and `BACKEND_URL` the origin of the short links.

## Structure

- `src/app/app.routes.ts`: public pages. `authenticated.routes.ts`: pages behind the login, loaded lazily.
- `src/app/interceptors`: adds the access token to API requests, refreshes it on a 401 and retries.
- `src/app/services`, `src/app/helpers`: API access, session, guards, validators, error messages.
- `src/app/testing.ts`: helpers shared by the specs.
