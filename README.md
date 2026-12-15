# IHT Project Management

Internal project management tool for **Ipoh Hydrotech Engineering Sdn Bhd**.

**Live:** https://hydrotech3386.github.io/iht-project-management/

## What it does

Upload a customer **PO / BQ / Quotation** → Claude reads the document and extracts every
scope line item → each item is tracked with a **% complete** → the project's overall
progress is a **weighted roll-up** by item value.

| Section | Purpose |
|---|---|
| Dashboard | Active projects, overdue, average completion, open items |
| Projects | Cards → detail with Overview / Items / Documents |
| Items | Every scope item across all projects, inline % editing |
| Documents | Uploaded POs, BQs, drawings per project |
| Users | Role management (admin only) |

## Progress calculation

Each item's weight is its value (`qty × rate`), falling back to quantity, then 1.

```
project % = Σ(weight × percent) / Σ(weight)
```

So a RM34,000 item at 100% moves the needle far more than a RM1,500 item at 100%.
Set a project to *Manual %* in its form to override this.

## Adding items

1. **Extract items with AI** — reads the uploaded PO/BQ (PDF or photo/scan)
2. **Paste items** — one per line: `Description | Qty | Unit | Rate`
3. **+ Item** — manual entry

AI extraction always shows a **review screen** first: edit or drop rows before they commit.

## Architecture

Single-file vanilla-JS app (`index.html`) — no build step. Backed by Firebase:

- **Auth** — email/password, roles `admin` / `editor` / `view`
- **Realtime Database** — live sync across devices
- **Storage** — uploaded documents (PDF/images, 25MB cap)
- **Cloud Function `extractItems`** — `asia-southeast1`, reads the document from
  Storage and calls Claude. The Anthropic API key lives in Google Secret Manager
  and **never reaches the browser**.
- **Cloud Function `readNameplate`** — `asia-southeast1`. Energy Check sends
  `{ kind: "pump" | "motor", images }` with 1 to 3 base64 JPEGs. The caller must
  be signed in, and `pm/users/{uid}/roles/0` must exist. Returns the nameplate
  fields for a person to check.
- **Cloud Function `readPumpCurve`** — `asia-southeast1`, same sign-in and
  approval check as `readNameplate`. The Pump Tests app reads one performance
  curve and gets back points it can use to recommend 5 test flowrates. Contract
  below.

This app shares the `iht-project-schedule` Firebase project, so all of its data is
namespaced under **`pm/`** (`pm/projects`, `pm/items`, `pm/documents`, `pm/photos`,
`pm/claims`, `pm/users`, and Storage under `pm/projects/{id}/`). Nothing is ever
written outside `pm/`.

## Access

There is **no public or anonymous mode** — every user signs in, and an admin must
assign them a role before they can use the app.

| Role | Can do |
|---|---|
| **Admin** | Everything, including rates, values, progress claims and user management |
| **Project Engineer** | Create/edit projects, items and photos, update % complete. Never sees rates, values or claims |
| **No access** | Default for a new sign-in. Blocked until an admin assigns a role |

Database rules require `auth != null` for every read and write under `pm/`.

## readPumpCurve

Callable used by [Pump Tests](https://github.com/hydrotech3386/iht-pump-test).
It reads a manufacturer performance curve, usually a data-sheet PDF or a photo
of the curve. Region `asia-southeast1`, secret `ANTHROPIC_API_KEY`. The caller
must be signed in and approved (`pm/users/{uid}/roles/0`), the same check as
`readNameplate`.

Send one of these as the callable `data`. Do not send both.

| Input | Meaning |
|---|---|
| `{ storagePath }` | A file already in the default Storage bucket. The path must start with `pm/projects/` or `pm/tests/` and must not contain a `..` segment. |
| `{ images }` | 1 to 3 base64 JPEGs, the same photo input as `readNameplate`. |

Project documents are uploaded from `index.html` as
`pm/projects/{projectId}/{timestamp}_{fileName}` and recorded under
`pm/documents` with that `storagePath`. `pm/tests/` is for a file uploaded by
the pump test app. A storage file must be `application/pdf`, `image/jpeg`,
`image/png` or `image/webp` (`image/jpg` is read as JPEG), and at most 20 MB.
A PDF is sent to Claude as a document block. An image is sent as an image block.

Optional hints, on either input: `pumpModel` (string) and `ratedFlow` (number,
m3/h). They only choose which curve to read when a sheet shows several pumps
or impeller sizes.

The result is JSON. Every value except `curve` and `notes` may be null.

| Field | Meaning |
|---|---|
| `pumpModel` | Model as printed |
| `ratedFlow` | Duty-point flow, m3/h |
| `ratedHead` | Duty-point head, m |
| `speedRpm` | Curve speed, rpm |
| `minFlow`, `maxFlow` | Allowable operating range, or the curve's own span, m3/h |
| `notes` | Which curve was read, any unit conversion, anything to check |
| `curve` | 8 to 15 points from shut-off to the end of the Q-H curve, ascending flow |

Each point is `{ flow, head, eff, powerKw }`. `flow` is m3/h and `head` is
metres. `eff` is percent, or null. `powerKw` is pump shaft power P2 in kW, or
null. The reader converts units before returning them (l/s x 3.6, US gpm x
0.2271, ft x 0.3048) and names the conversion in `notes`. When several curves
are shown, it uses the one matching the hints or the marked duty point, and
says so in `notes`. A missing or unclear figure is null.

## Deploying

The app itself is served by GitHub Pages — just push to `main`.

Backend changes need the Firebase CLI:

```bash
npm install firebase-tools --prefix ./tooling

# security rules (these also cover the Energy Check app, under pm/energyCheck)
./tooling/node_modules/.bin/firebase deploy --only database,storage --project iht-project-schedule

# the extraction function
./tooling/node_modules/.bin/firebase deploy --only functions --project iht-project-schedule

# Pump Tests curve reader — this function only
./tooling/node_modules/.bin/firebase deploy --only functions:readPumpCurve --project iht-project-schedule

# rotate the Anthropic key
./tooling/node_modules/.bin/firebase functions:secrets:set ANTHROPIC_API_KEY --project iht-project-schedule
```
