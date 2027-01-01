# Shortly API

Express and MongoDB backend of Shortly. Needs Node.js 20.19 or later.

## Setup

```
npm install
npm run dev:memory
```

`dev:memory` starts the API on http://localhost:3000 with an in-memory MongoDB and prints emails to the
console. It never reads a `.env` file, and its data is lost when it stops. The first start downloads
MongoDB (several hundred MB). Two verified users are ready, with the password `Password123`:

- `free@example.com`
- `premium@example.com`, with a few links and 60 days of clicks

To use a real database, copy `.env.example` to `.env.local`, fill it in and run `npm run dev`.

## Scripts

| Script | What it does |
| --- | --- |
| `npm start` | Production, reads `.env.production` if it exists |
| `npm run dev` | Development with reload, reads `.env.local` |
| `npm run dev:memory` | In-memory database and sample data, reads no `.env` file |
| `npm test` | Test suite, on an in-memory database and without sending emails |

Variables set in the environment win over the `.env` files.

## Environment variables

| Name | Required | Purpose |
| --- | --- | --- |
| `JWT_SECRET` | always | Signs the access and refresh tokens. Changing it signs everybody out |
| `ATLAS_URI` | in production | MongoDB connection string |
| `CLIENT_URL` | in production | Address of the website, for CORS and the links in emails |
| `RESEND_API_KEY` | in production | [Resend](https://resend.com) key with sending access. When empty elsewhere, emails are printed |
| `EMAIL_FROM` | in production | Sender, for example `Shortly <no-reply@shortly.azizjb.tn>`. Its domain must be verified in Resend |
| `PUBLIC_URL` | no | Address of the short links in QR codes. Taken from the request when empty |
| `TRUST_PROXY_HOPS` | no | Number of reverse proxies in front of the server, 1 by default. If it is too high, clients can fake their IP address. If it is too low, all clients share one rate limit |
| `PORT` | no | 3000 by default |

The server refuses to start when a required variable is missing or the database is unreachable.
`GET /api/v1/health` answers 200 when the database is connected and 503 otherwise.

## Structure

- `index.js` starts and stops the process, `server.js` builds the Express app.
- `src/auth`, `src/controllers`: request handlers. They throw an `HttpError` for an expected failure, and
  `src/middlewares/errors.js` turns it into JSON.
- `src/models`: Mongoose models. Missing indexes are created when the server starts.
- `tests`: one file per area, run with `node --test`.

Rate limit counters are kept in memory, so they restart with the server and are per instance.
