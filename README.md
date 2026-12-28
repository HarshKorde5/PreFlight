# PreFlight

**Every past failure becomes a safeguard for the next release.**

PreFlight is a MERN application backed by MongoDB Atlas that turns resolved incidents into checks for the next release of the same component. A developer records what failed, how it was fixed and what to verify next time. PreFlight saves the checklist and an advisory risk level with each release.

[Run with Atlas](#run-with-atlas) · [Deploy on Render](#deploy-on-render) · [Try the workflow](#try-the-workflow) · [Architecture](#architecture) · [Tests](#tests) · [Limitations](#limitations) · [Code0](#code0-development-activities)

## Problem statement

Service dependencies and incident knowledge are often scattered across code, logs and postmortems. A developer preparing a release can miss a check that would have caught a repeat failure. PreFlight keeps that check alongside the release decision. It uses the component and incident history entered by the developer.

## Demo

The screenshots show a local run. In this fictional ticketing app, a customer retries a booking after a timeout and receives two tickets. The first release was created while the incident was under investigation. The next release includes a fourth check to catch the same failure.

| 1. Resolve the incident | 2. Verify the fix on the next release |
| --- | --- |
| [![Booking API incident with the root cause, fix and retry check](docs/screenshots/incident.png)](docs/screenshots/incident.png) | [![Three of four checks complete with Mark ready disabled until the retry check passes](docs/screenshots/checklist.png)](docs/screenshots/checklist.png) |

**Release history.** The older version retains High risk and its original three checks. The newer version shows Low risk and four completed checks after the developer records a successful outcome.

![Willow Tickets release history comparing versions v1.3.1 and v1.3.0](docs/screenshots/history.png)

## Features

- **Projects and components** — Group components by project, assign a type and criticality, and see counts for components, unresolved incidents and releases. Only empty projects and unreferenced components can be deleted.
- **Incident resolution** — Move an Open incident to Investigating or resolve it directly. Resolution requires a root cause, a fix and a prevention check. Corrections keep the original resolution time.
- **Release readiness** — Review the risk and tick individual checks while Pending. Completing the last item enables **Mark ready**. Choosing it locks the checklist. A Ready release accepts one final outcome, Successful or Failed.
- **System health** — Check the Express API and a live MongoDB ping from the home page.

## Run with Atlas

React and Express run on your computer. Mongoose connects from Express to MongoDB Atlas. The browser never receives the database URI. You do not need a local MongoDB service.

### Prerequisites

Use Node.js 22.12 or newer with npm, a modern browser, internet access and a running Atlas cluster. The commands use Bash. Start each terminal in the repository root containing `client/` and `server/`.

### Set up MongoDB Atlas

1. In [MongoDB Atlas](https://cloud.mongodb.com/), create or select a cluster. A Free cluster is sufficient for this demo.
2. Add the public IP of the machine running Express to the project's IP access list. Update the entry if your network changes.
3. Create a password-based **database user** with `readWrite` on the `preflight` database. For the full server tests, create a second user with `readWrite` on `preflight_test` only. Use database-specific privileges. Neither user needs project administration rights.
4. Choose **Connect → Drivers → Node.js**. Copy the SRV connection string. Use the database user's credentials and percent-encode reserved characters in the username and password. Keep the cluster hostname and options Atlas provides. See [Atlas driver instructions](https://www.mongodb.com/docs/atlas/driver-connection/).

### Install and configure

```bash
node --version
npm --version
(cd server && npm ci)
(cd client && npm ci)
test -f server/.env || cp server/.env.example server/.env
chmod 600 server/.env
nano server/.env
```

In `server/.env`, replace the placeholders in the [example](server/.env.example) with your own connection strings. Insert the database name between the host slash and the question mark. If you have an older local configuration, replace the old `MONGODB_URI` line and add the test variable. Keep one line per variable.

```dotenv
MONGODB_URI="mongodb+srv://<app-user>:<encoded-password>@<cluster-host>/preflight?retryWrites=true&w=majority&appName=PreFlight"
PORT=5000
MONGODB_TEST_URI="mongodb+srv://<test-user>:<encoded-password>@<cluster-host>/preflight_test?retryWrites=true&w=majority&appName=PreFlightTests"
```

Only `MONGODB_URI` is required to run the application. Keep credentials in the ignored server file and never in client variables or Git. The [Vite proxy](client/vite.config.js) expects port 5000. Restart Express after editing the file. Existing shell variables take precedence over the file.

### Start the application

**Terminal 1** — Start Express and wait for `MongoDB connected` and `PreFlight API listening at http://127.0.0.1:5000`.

```bash
cd server
npm start
```

**Terminal 2** — Start Vite.

```bash
cd client
npm run dev
```

Open [PreFlight](http://127.0.0.1:5173/) and look for **All systems operational**. A new database starts with an empty Projects page. Use Ctrl+C in each terminal to stop the processes.

**Terminal 3** — Check the API directly and through the frontend proxy.

```bash
curl -fsS http://127.0.0.1:5000/api/health
curl -fsS http://127.0.0.1:5173/api/health
```

Both should return `{"status":"ok","database":"connected"}`. If the first request fails, check the API terminal, Atlas cluster status, database credentials and IP access list. If only the second fails, check Vite and the proxy port.

**Confirm persistence in Atlas.** Create a fictional project, then open the cluster’s data explorer and find its document in `preflight.projects`. Restart Express and refresh the page. A healthy ping alone cannot tell you which database contains the records. Changing the URI leaves existing local records on your computer.

## Deploy on Render

The [Render Blueprint](render.yaml) runs one Free Node.js web service. It builds the Vite client and starts Express. Express serves the compiled React files and the API on the same origin. The browser keeps using relative `/api` paths. Direct visits to project and release pages load the React Router entry point.

**Use fictional data only.** A public PreFlight instance has no sign-in. Anyone with access to it can read and change shared records. Use a dedicated demo database and an Atlas user with `readWrite` limited to `preflight`.

1. Push your repository with `render.yaml` at its root. In the [Render dashboard](https://dashboard.render.com/), click **New → Blueprint**. Connect the repository and select the branch containing the file.
2. Check that the plan shows one Free web service. Enter the Atlas application URI for `MONGODB_URI` in the secret field. Include `/preflight` before the query string. Leave out the test URI and any local port setting. Deploy the Blueprint.
3. Open the new service and select **Connect → Outbound**. Copy all the listed IP ranges into the Atlas project's [IP access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/). If the first deploy failed while the network rules were pending, retry it once those entries are active.
4. Open the HTTPS URL shown by Render. The home page should show **All systems operational**. Visit `/api/health` on that same host and expect HTTP 200 with `{"status":"ok","database":"connected"}`. Create a fictional project, refresh its page and verify the record in Atlas.

Render supplies `PORT`, enables production mode and identifies the runtime through `RENDER=true`. Express binds to `0.0.0.0` on Render and stays on loopback for local development. The [free service](https://render.com/docs/free) sleeps after 15 minutes without incoming traffic. Allow about a minute for the first visit after inactivity.

## Try the workflow

Use a new project and fictional data to reproduce the screenshots.

1. Under **Projects**, create **Willow Tickets**. Open it and add **Booking API** under **Components** with type **Backend** and **Low** criticality.
2. Under **Incidents**, record **A retry issued two tickets for one booking** with **High** severity. Select **Investigate**.
3. Under **Releases**, create `v1.3.0` for Booking API with the summary “Update booking confirmation emails.” Expect **High** risk, **Pending** and three unchecked items.
4. Return to **Incidents** and select **Resolve**. Enter “The API treated a retried request as a new booking” as the cause and “Return the existing ticket when a booking ID is reused” as the fix. Try saving without a prevention check. The form should retain both entries and flag the missing check. Add “Replay the same booking request twice and verify that only one ticket is issued.” Save.
5. Create `v1.3.1` for Booking API with the summary “Reuse the original ticket when a customer retries a booking.” Expect **Low** risk and four unchecked items. Tick the first three, refresh and confirm that **Mark ready** is still disabled.
6. Complete the fourth check. The release stays **Pending** until you select **Mark ready**. Confirm that the checklist locks, then select **Mark successful** and confirm. Refresh and open **Release history**. The two versions should match the demo above.

## Architecture

| Layer | Responsibility |
| --- | --- |
| [React client](client/src/main.jsx) | React Router selects the page. Forms use local state and [fetch helpers](client/src/projects.js) to call project-scoped endpoints. Vite proxies requests during development. Express serves the built client on Render. Styling uses plain CSS. |
| [Express API](server/src/app.js) | [Startup](server/src/server.js) connects to MongoDB before listening. [Routes](server/src/routes/projects.js) check ID formats. Controllers validate allowed fields, parent relationships and transitions. |
| [Release rules](server/src/releaseRules.js) | Two pure JavaScript functions calculate risk and assemble a checklist. The [release controller](server/src/controllers/releases.js) applies them when a release is created. |
| [Mongoose models](server/src/models) | MongoDB Atlas stores four application collections. Projects own components. Incidents and releases reference both the project and the component. Each release embeds its checklist with a stable ID per item. |

### How a release is created

The client posts only `componentId`, `version` and `changeSummary` to `/api/projects/:projectId/releases`. The server verifies that the component belongs to the project and reads incidents for that exact pair. Open and Investigating incidents count as unresolved.

| First matching rule | Risk |
| --- | --- |
| High component criticality or any unresolved High incident | High |
| Medium component criticality or any unresolved incident | Medium |
| Otherwise | Low |

Risk is advisory. Every release starts with **Run relevant tests**, **Verify environment configuration** and **Confirm rollback plan**. The server appends prevention checks from resolved incidents, oldest first. It ignores case and extra whitespace when removing duplicates and keeps the first wording.

**Why store a snapshot?** A developer may correct or delete an incident later. Keeping the risk and check descriptions on the release preserves what the developer saw at decision time. MongoDB checks the current status and checklist in the same update that marks a release Ready, so a concurrent untick cannot leave an incomplete Ready release.

## Tests

Run these commands from the repository root. The server integration tests require `MONGODB_TEST_URI` with an explicit `/preflight_test` path. They never fall back to the application URI. The [test helper](server/test-support/database.js) gives each suite its own temporary collection names and removes only those collections on normal teardown. No database is dropped. The client tests, build and pure release rule tests need no connection.

```bash
(cd server && npm test)
(cd client && node --test)
(cd client && npm run build)
```

| Check | Expected result |
| --- | --- |
| [Server tests](server/test) | 34 pass, including the database ping, validation, project isolation, release rules, snapshots, competing updates and persistence after reconnecting. |
| [Client tests](client/test/overview.test.js) | 4 pass, covering overview counts, missing lists and project changes. |
| Vite build | Generates `client/dist/`. Use the development server above for the local API proxy. |

For a quick rule check without MongoDB, run `(cd server && node --test test/releaseRules.test.js)`. Those four cases are included in the server total. The browser workflow above covers the UI separately.

## Limitations

- The UI and API run locally or together on Render. Database access requires an internet connection to Atlas. There are no user accounts or access controls. A hosted demo has shared, writable data.
- Developers enter incidents and deployment outcomes manually. Repository URLs are metadata. PreFlight does not inspect source code, infer dependencies, parse logs or run deployments.
- A failed outcome does not create an incident automatically. Final outcomes cannot be edited, and releases cannot be deleted.
- The overview loads whole lists. Project write coordination is local to one API process.

## Code0 development activities

I used Code0 in VS Code to trace requests, inspect dependencies and review edge cases. The screenshots show the extension during development. The checks below compare its observations with the submitted implementation.

### 1. Distinguishing API and database failures

[Code0 health trace](docs/code0/pf_cz_1.webp) · [Health tests](server/test/health.test.js)

Code0 followed the request from React through Vite and Express to MongoDB. This explained why the page shows **Unknown** for MongoDB when Express is unreachable. The browser has no direct connection to the database.

**Verification and outcome.** The health tests returned 200 after a real MongoDB ping and 503 with the database disconnected. The [client](client/src/health.js) treats a failed fetch separately, so a stopped API does not imply a database outage.

### 2. Rejecting blank project names

[Code0 validation trace](docs/code0/pf_cz_2.webp) · [Project tests](server/test/projects.test.js)

Code0 pointed out that the form uses `noValidate`. The [submit handler](client/src/ProjectForm.jsx) trims the name and checks it before sending the request. The API must also protect writes from clients that bypass the form.

**Verification and outcome.** A direct POST with a spaces-only name returned 400. Reading the initially empty project list again returned `[]`. The server rejected the request before a record was saved.

### 3. Checking component updates across projects

[Code0 lookup review](docs/code0/pf_cz_3.webp) · [Component tests](server/test/components.test.js)

Code0 raised an ownership concern. Its example still used Alpha’s project ID in the URL. To check project isolation, the request must use Beta’s project ID with a component belonging to Alpha.

**Verification and outcome.** Both PATCH and DELETE through Beta returned 404. Alpha’s component retained its original name. The controller checks both IDs. User authentication remains outside the scope of this demo.

### 4. Understanding why a project deletion can fail

[Component collection graph](docs/code0/pf_cz_4.webp) · [Client and server graph](docs/code0/pf_cz_5.webp)

The graph showed the project controller referencing the components collection. That connection helped explain why deleting a project requires a lookup outside the projects collection. These diagrams show earlier development snapshots.

**Verification and outcome.** The [project controller](server/src/controllers/projects.js) checks for dependent records. The component suite confirmed that deleting a populated project returns 409 and that deleting an empty project succeeds with 204. This preserves the parent while its children exist.

### 5. Switching projects with slow requests

[Code0 navigation review](docs/code0/pf_cz_6.webp) · [Project workspace](client/src/ProjectsPage.jsx) · [Overview tests](client/test/overview.test.js)

Code0 suggested that Alpha’s counts could remain visible while Beta loaded. Its response described a code trace and explicitly said it had not run the timing scenario. The current implementation keys `ProjectView` by project ID, which resets the nested workspace and list state on a switch.

**Verification and outcome.** In Chromium, Alpha had one component and Beta had none. With Beta’s three list requests delayed, all three counts showed **Loading…**. Interrupting the component request produced **Unavailable**. Retrying showed zero. The reported stale count did not appear in this scenario, so no navigation change was needed.
