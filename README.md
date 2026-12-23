# RESYNQ

**Reading record backup and recovery for students**  
Internship prototype · Pejabat Pendidikan Daerah Besut, Terengganu · Nor Syazwani Rosdi

A student finishes writing a book summary, the reading form resets, and the draft disappears. I built RESYNQ to let students recover that work and continue entering reading records when the AINS platform is temporarily unavailable.

## Two ways to recover work

| Situation | What the student does | What RESYNQ does |
| --- | --- | --- |
| The form refreshes while the student is typing | Reopen the form and restore the draft | The browser extension saves supported fields as the student types and restores them on request. |
| AINS is unavailable | Save a reading record in the RESYNQ portal and return later | The portal keeps a backup. When the form is available again, the extension can fill supported fields from the selected record. |

The student reviews and submits the final entry in AINS. A saved RESYNQ backup does not confirm submission. The extension works with the browser form without direct access to a Ministry of Education database or an official AINS API.

## What I built

- **Student portal** — registration, school selection and a personal collection of reading records, including book details, summaries and lessons learned.
- **Browser companion** — draft capture, recovery after a page refresh and assisted form filling.
- **AI reading assistant** — suggests book details and reading notes for the student to review. When the available evidence is incomplete, the student can fill in missing information manually.
- **Administration** — student and school management, backup review and activity summaries.

## Technical design

| Component | Technology | Responsibility |
| --- | --- | --- |
| Web client | React, Vite | Student and administrator interfaces |
| Browser extension | JavaScript, browser APIs | Read and restore supported form fields |
| API | Node.js, Express | Handle account requests and reading records |
| Database | PostgreSQL | Relate students, schools and backups |
| Authentication | JWT, bcrypt | Manage authenticated requests and password hashes |

I kept draft recovery separate from final submission. This lets a student check details such as the edition, page count and summary before submitting a reading record.

## What I tested

During development I tested draft recovery on a practice form and on the live AINS form. In one observed session the form cleared after about three minutes. The extension retained the entered values for recovery. This was a manual observation, not a platform-wide timeout measurement.

[Walk through the recovery scenario with fictional data](docs/demo.md)

## Project status

I developed RESYNQ during my industrial training at PPD Besut. This portfolio describes a prototype and its development tests. Deployment and adoption by the district are unconfirmed.

## Run a local demo

Use Node.js 24, npm and PostgreSQL with a new empty database. The sample school is fictional. Use only test accounts and synthetic reading records.

### 1. Install the app

Run from the repository root in PowerShell.

```powershell
npm --prefix client ci
npm --prefix server ci
Copy-Item server/.env.example server/.env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Set JWT_SECRET in server/.env to the generated value. Fill in your local database credentials and keep the file private. Optional provider keys belong only on the server. AI research needs an OpenAI API key and can incur charges. External lookups send queries to the relevant providers.

### 2. Initialise a fresh database

Create resynq_demo in pgAdmin. Use its Query Tool to run each file in order, or use these commands with PostgreSQL tools available on your PATH. Adjust the username if needed.

```powershell
psql -U postgres -d resynq_demo -v ON_ERROR_STOP=1 -f database/schema.sql
Get-ChildItem server/migrations/*.sql | Sort-Object Name | ForEach-Object {
  psql -U postgres -d resynq_demo -v ON_ERROR_STOP=1 -f $_.FullName
  if ($LASTEXITCODE -ne 0) { throw "Migration failed" }
}
psql -U postgres -d resynq_demo -v ON_ERROR_STOP=1 -f database/seed_demo.sql
```

Use school code **DEMO001** for the sample school. For a local admin, run `node scripts/createAdmin.js` once from the server directory. Keep the generated credentials private.

### 3. Start the API and web client

Run these commands from the project root in separate terminals.

```powershell
npm --prefix server start
```

```powershell
npm --prefix client run dev
```

Open [the portal](http://localhost:5173) and check [API health](http://localhost:5000/api/health). The browser companion is optional. Its Manifest V3 source is in the extension directory. The supplied manifest targets the local portal and the live AINS domain. For an isolated demo, change the AINS match pattern in a separate copy to your local practice form before loading it unpacked in a test browser profile. The practice form is not included.

## Verification and scope

- Run `npm test` from the root for the Node test suite. It includes simulated provider responses and admin routing checks.
- Run `npm run build` for the production frontend bundle.
- The API uses server/services/bookResearchService.js. The separate server/bookResearchService.js contains an alternative implementation with cover lookups covered by additional tests.
- The student profile editing API in client/optional-backend is an optional example. It is not mounted by default. The legacy userRoutes module is also unmounted.
- Automated checks do not cover live AINS submission, paid API calls or a complete browser session. The prototype has not been validated for production use.
