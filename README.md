# Assemble

**Find your hackathon team.** Assemble helps students discover hackathons, find teammates whose skills fill their team's gaps, form balanced teams through requests and invitations, track how ready a team is, and rate teammates after the event.

Built with the MERN stack: MongoDB, Express, React and Node.js.

![Find teammates ranked for a team](docs/screenshots/find-teammates.png)

| Dashboard | Team readiness |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Team page](docs/screenshots/team.png) |
| **Profile with ratings** | **Admin console** |
| ![Profile](docs/screenshots/profile.png) | ![Admin console](docs/screenshots/admin.png) |

*Screenshots use fictional demo data.*

## Features
- **Smart matching:** every student gets a match score out of 100, with the reasons shown. Leaders can match **for their team**, so people who fill its missing roles and skills rank first.
- **Team readiness:** shows which positions and skills a team still needs: *Ready*, *Almost Ready* or *Not Ready*.
- **Requests and invitations:** students ask to join, and leaders invite. The server enforces one team per hackathon, team-size limits and registration deadlines, and tidies up leftover requests automatically.
- **Ratings and reviews:** after a hackathon ends, teammates rate each other (1–5). Averages come from a MongoDB aggregation and are shown on profiles, cards and join requests.
- **Hackathon pages:** status worked out from the dates, the teams already formed, and recommendations based on your interests.
- **Admin console:** overview charts, block/unblock users, manage teams and hackathons, and moderate reviews.
- **Material You themes:** light, dark or system mode, with a colour palette generated from a preset, a custom colour or an image.
- **Validated on the server:** every rule is checked by the API as well as the UI. It also has rate-limited login, JWT auth, bcrypt passwords and 37 automated tests.

Assemble doesn't host hackathons. Teams register on the organiser's site (Devfolio, Unstop, Devpost and so on).

## Quick start

**Requirements:** Node.js 18+ and MongoDB (local Community Server or a free MongoDB Atlas cluster).

```bash
git clone https://github.com/<your-username>/assemble.git
cd assemble

# 1. Backend
cd server
cp .env.example .env          # Windows: copy .env.example .env  – then edit the values
npm install
npm run create-admin          # creates the admin from ADMIN_EMAIL / ADMIN_PASSWORD in .env
npm run dev                   # API on http://localhost:5000

# 2. Frontend (new terminal)
cd client
npm install
npm run dev                   # http://localhost:5173
```

The app starts empty, like a real deployment. Sign in as the admin to add the first hackathons, and students create their own accounts.

### Try it with demo data (optional)
```bash
cd server
npm run seed:demo             # REPLACES all data with 40 fictional students, 15 teams and reviews
```
To show one-click demo accounts on the login page, create `client/.env` with `VITE_DEMO_LOGINS=true`. Every demo account uses the password `demo1234`, and the admin is `admin@example.com`. `seed:demo` refuses to run when `NODE_ENV=production`.

## Configuration

**server/.env**

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 5000) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random secret for login tokens. In production the server won't start with a weak one. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `CLIENT_URL` | Allowed website origin(s), comma-separated. Empty = any origin (development only) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Used by `npm run create-admin` |

**client/.env**

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend URL (default `http://localhost:5000/api`) |
| `VITE_DEMO_LOGINS` | `true` shows demo account buttons on the login page |

## Scripts
| Where | Command | What it does |
|---|---|---|
| server | `npm run dev` / `npm start` | Start the API (with or without auto-reload) |
| server | `npm run create-admin` | Create the admin account, or promote an existing account (`npm run create-admin -- email password "Name"`) |
| server | `npm run seed:demo` | Load fictional demo data (wipes existing data) |
| server | `npm test` | 37 tests: logic, demo data and API (the API tests use a separate `assemble_test` database) |
| client | `npm run dev` / `npm run build` | Start the dev server / build for production |

## Project structure
```
server/
  app.js              Express app, routes, error handler
  server.js           Env checks, MongoDB connection, start
  models/             User, Hackathon, Team, JoinRequest, Review (Mongoose, with validation)
  routes/             auth, users, hackathons, teams, requests, reviews
  middleware/         auth (JWT + admin), rateLimit
  utils/              match, readiness, ratings (aggregation), membership rules, hackathon status
  test/               node:test suites
client/src/
  pages/              one file per screen
  admin/              admin console
  components/         cards, dialogs, skill input, theme panel, …
  theme/              Material You colour engine + ThemeContext
  api.js              Axios instance (JWT, sign-out on 401/blocked)
```

## How the scoring works
**Match % (`server/utils/match.js`):** skills 40, role 20, shared domains 20, experience 10, availability 10.
In team mode, the skill and role points go to people who cover the team's *missing* skills and positions.
Ratings are shown next to the score but never change it, so new students aren't pushed down the list.

**Readiness (`server/utils/readiness.js`):** filled positions ÷ total positions × 100. *Ready* means 100% with no missing skills; *Almost Ready* means 50% or more.

**Ratings (`server/utils/ratings.js`):** a `$match` → `$group` aggregation with `$avg` and `$sum`. An average is shown once someone has at least 2 ratings. Reviews are anonymous to students, and admins can hide unfair ones.

## API overview
All routes are under `/api`. Errors always return `{ "message": "..." }` with status 400, 401, 403, 404 or 429.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Users | `GET /users?team=&skill=&role=…`, `GET /users/skills`, `GET /users/:id`, `PUT /users/me` |
| Hackathons | `GET /hackathons`, `GET /hackathons/recommended`, `GET /hackathons/:id`, `POST`, `PUT /:id`, `DELETE /:id` |
| Teams | `GET /teams`, `GET /teams/mine`, `GET /teams/:id`, `POST`, `PUT /:id`, `DELETE /:id`, `DELETE /:id/leave`, `DELETE /:id/members/:userId` |
| Requests | `POST /requests`, `POST /requests/invite`, `GET /requests/mine \| received \| invites \| invites-sent`, `PUT /requests/:id/accept \| reject \| cancel \| accept-invite \| decline-invite \| cancel-invite` |
| Reviews | `GET /reviews/pending`, `POST /reviews`, `GET /reviews/user/:id` |
| Admin | `GET /users/admin/all`, `PUT /users/admin/:id/block`, `GET /teams/admin/all`, `GET /reviews/admin/all`, `PUT /reviews/admin/:id/hide` |

## Deployment
- **Database:** MongoDB Atlas (free tier). Put its connection string in `MONGO_URI`.
- **API:** Render, Railway or any Node host. Set `NODE_ENV=production`, `MONGO_URI`, a strong `JWT_SECRET` and `CLIENT_URL` (your website's URL), then run `npm run create-admin` once.
- **Website:** Vercel or Netlify. Build `client` with `VITE_API_URL=https://your-api.example.com/api`, and point every route to `index.html` so links such as `/teams/123` work.

The login rate limiter keeps its counts in memory, which is fine for a single server. If you run several instances, switch it to a shared store such as Redis.

## Roadmap
- Team chat and email/push notifications
- Importing hackathons from organiser platforms
- Pagination for large communities
- Suggested full teams for a hackathon

## Contributing
Issues and pull requests are welcome. Please run `npm test` in `server` before opening a PR.

## License
[MIT](LICENSE)

*Assemble started as a MERN-stack mini project for a Web Technology lab.*
