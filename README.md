# Northwind HR

Internal HR panel for Northwind Labs. There is one account, Kira Sokolova. Employees in the database are profiles, not users: they cannot sign in.

The app handles onboarding, leave, and offboarding. It does not calculate pay, issue documents, revoke access, or give employees a personal account. The interface is in English.

| Route | Screen |
| --- | --- |
| `/` | Overview |
| `/employees` | Employees |
| `/onboarding` | Onboarding queue |
| `/leaves` | Leave requests |
| `/leaves/calendar` | Calendar |
| `/offboarding` | Offboarding |
| `/audit` | Audit log, read only |

Rules, data, and acceptance criteria are in `docs/TZ.md`.

## Requirements

- Node.js 24.15 or newer
- npm
- A running PostgreSQL 16 or newer database

Docker is not part of this project. Use a local PostgreSQL install, any compatible host, or the local server from `npx prisma dev` below.

## Local database with `npx prisma dev`

If you do not already have PostgreSQL, Prisma can start a local server in this project. Keep that process running while you develop.

```bash
npm install
npx prisma dev
```

The command prints a `DATABASE_URL`. Copy the whole value into `.env`. The port is often not `5432`. Leave this terminal open, or free it with:

```bash
npx prisma dev --detach
```

List and stop a detached server:

```bash
npx prisma dev ls
npx prisma dev stop default
```

Then finish the Setup section: fill the other `.env` variables, run `npx prisma migrate reset`, and start the app with `npm run dev`.

## Setup

```bash
npm install
```

Copy the environment template and fill it in. `.env` is not committed.

```powershell
Copy-Item .env.example .env
```

| Variable | What to set |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. From a normal install, for example `postgresql://USER:PASSWORD@localhost:5432/northwind_hr`. From `npx prisma dev`, paste the URL that command prints |
| `SESSION_SECRET` | Session secret, at least 32 characters. Choose your own |
| `DEMO_HR_EMAIL` | Sign-in email. Leave the template value to use `kira.sokolova@northwind.example` |
| `DEMO_HR_PASSWORD` | Sign-in password. Choose your own. Seed stops if this variable is missing |
| `RESEND_API_KEY` | May be empty. The HR operation is still saved, and the email is marked skipped |
| `HR_FROM_EMAIL` | Sender address. The template already has a demo address |

PostgreSQL must be running. The command below drops the database in `DATABASE_URL`, applies migrations, and loads demo data. Do not run it against a production database. Prisma asks for confirmation.

```bash
npx prisma migrate reset
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without a session the panel redirects to `/login`.

## Sign in

On **Sign in** / **Sign in for HR**:

1. **Email** is the value of `DEMO_HR_EMAIL`. The default is `kira.sokolova@northwind.example`.
2. **Password** is the `DEMO_HR_PASSWORD` that was in `.env` when seed ran.
3. Click **Sign in**. The overview opens.

A wrong email and password shows one error: `Incorrect email or password.` **Log out** is in the header. The session lasts 7 days.

The password is not stored in the repository: seed keeps only a hash. If you change `DEMO_HR_PASSWORD` after seed, the old password still works until the demo set is created again:

```bash
npm run db:seed
```

Running seed again deletes the current rows and rebuilds the demo set with the new password. Do not run it against a production database.

## When the database port changes

The app and Prisma read the database only from `DATABASE_URL` in `.env`. If PostgreSQL, or a local tool such as `npx prisma dev`, starts on a different port, update that port in `.env` and leave the rest of the string as it is:

```text
postgresql://USER:PASSWORD@localhost:NEW_PORT/northwind_hr
```

`.env.example` is only a template. Do not commit `.env`.

A process that is already running keeps the old URL. Stop `npm run dev` and start it again. Restart `npx prisma dev` as well if that is the server you are using, then copy the port it prints into `DATABASE_URL`.

What to do next depends on the database behind the new port:

- The same database, with the schema and demo rows already there: restarting the app is enough.
- An empty server: load the schema and demo data again with `npx prisma migrate reset`. That command deletes the database named in `DATABASE_URL`. On a database you need to keep, use the migrations that are already applied and run `npm run db:seed` only when you intend to replace the demo rows.
