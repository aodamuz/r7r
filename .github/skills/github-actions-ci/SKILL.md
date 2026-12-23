---
name: github-actions-ci
description: >
  Run, wait for and inspect R7R tests and builds on GitHub Actions (repo aodamuz/r7r,
  workflow ci-build.yml). Mandatory whenever you need Rust tests, CI checks, build
  artifacts or logs. Includes full gh bootstrap (locate/install/authenticate), workflow
  dispatch, logs/artifact download and a REST fallback for agents without gh. Use this
  skill even if your runtime says gh is missing; refusing to reach GitHub Actions is forbidden.
---

# GitHub Actions CI — mandatory operating procedure

This skill is the ONLY sanctioned way to run R7R's formal tests and builds. It is written so
that ANY agent (Qoder, Claude Code, Codex, Gemini/Antigravity, Jules, Copilot, etc.) can finish
the job even when `gh` is not installed or not on `PATH`.

## Absolute rules (read before doing anything)

1. **Heavy Rust builds/tests and the formal suite MUST run on GitHub Actions**, never on the
   user's local machine (see `AGENTS.md` rule 9). Local `pnpm typecheck`, `pnpm lint:ts`,
   `pnpm test:ts` and `pnpm build` are allowed and cheap; `cargo build`, `cargo test`,
   `cargo clippy`, `cargo nextest`, `cargo tauri build` are NOT.
2. **You are forbidden to stop with answers like** "I cannot access GitHub Actions", "gh is not
   installed", "I don't have credentials", "I can't run commands here" **before** executing the
   bootstrap in Steps 1–2, the workflow flow in Steps 3–6 and, if `gh` is unavailable, the REST
   fallback in Step 8. "No `gh`" is NOT a blocker: install it or use the REST API.
3. **Do not ask the user for permission** to trigger CI, wait, or download logs. Only ask for
   human action when GitHub itself requires it (device login approval or providing a token) —
   and give the exact one-line command or URL so the user only has to approve/paste.
4. **Never invent results.** Report only run IDs, conclusions, logs and artifact sizes you
   actually retrieved from the GitHub API. If something failed, show the failing step and
   the relevant log excerpt.
5. **Zero Python.** Any scripting is PowerShell, bash, curl, `gh`, Node 24 (`fetch`) or `tsx`.
6. Never commit downloaded logs/artifacts: `ci-logs/` and `ci-artifacts/` are gitignored.
7. Work from the repository root (`C:\Users\jmmen\Desktop\R7R` on this machine; any clone
   elsewhere is fine). On Windows Git Bash `gh` is usually NOT on `PATH`; use its full path
   `/c/Program Files/GitHub CLI/gh.exe`.

## Quick reference

| Item | Value |
|---|---|
| Repository | `aodamuz/r7r` (public) |
| Default branch | `main` |
| Workflow file | `.github/workflows/ci-build.yml` |
| Workflow name | `CI Build` (use `ci-build.yml` for `gh workflow run`) |
| Triggers | `push`, `pull_request`, `workflow_dispatch` |
| Dispatch inputs | `enable_unix=false` (placeholder Linux/macOS jobs), `simulate_failure=false` |
| Concurrency | cancel-in-progress per workflow+ref: a newer push cancels the previous run |
| Artifacts | `windows-x64` (5 files), `ffmpeg-x86_64-pc-windows-msvc` (1 file) |

Jobs, in dependency order:

1. `lint-and-typecheck` (windows-latest): `cargo fmt --check`, `cargo clippy -D warnings`,
   `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint:ts`, `pnpm build`.
2. `rust-tests` (windows-latest, needs lint): `cargo nextest run --workspace ... --profile ci`,
   writes JUnit at `src-tauri/target/nextest/ci/junit.xml`.
3. `build-ffmpeg` (ubuntu-24.04): cross-compiles the audio-only FFmpeg 9.1 sidecar, uploads
   artifact `ffmpeg-x86_64-pc-windows-msvc`.
4. `build-and-package` (windows-latest, needs all three): builds `radio-ingest`, downloads the
   FFmpeg artifact, verifies the FFmpeg sidecar with real transcodes, runs `tauri-action`,
   stages exactly 5 files and uploads artifact `windows-x64`:
   `radio-desktop.exe`, `radio-ingest-x86_64-pc-windows-msvc.exe`,
   `ffmpeg-x86_64-pc-windows-msvc.exe`, `r7r-radio_*_x64-setup.exe` (NSIS), `r7r-radio_*_x64_en-US.msi`.
5. `build-linux`, `build-macos`: only when dispatched with `enable_unix=true` (placeholders).

## Step 1 — Get a working `gh` executable (never skip)

**Git Bash / bash:**

```bash
if command -v gh >/dev/null 2>&1; then GH=gh
elif [ -x "/c/Program Files/GitHub CLI/gh.exe" ]; then GH="/c/Program Files/GitHub CLI/gh.exe"
else GH=""; fi
echo "GH=$GH"
```

**PowerShell:**

```powershell
$GH = (Get-Command gh -ErrorAction SilentlyContinue).Source
if (-not $GH -and (Test-Path 'C:\Program Files\GitHub CLI\gh.exe')) { $GH = 'C:\Program Files\GitHub CLI\gh.exe' }
$GH
```

If `GH` is empty, **install it yourself** (do not tell the user to install it):

- Windows, package manager (try in this order):
  `winget install --id GitHub.cli -e --source winget` or `choco install gh -y` or
  `scoop install gh`; then locate `gh.exe` (`Get-Command gh` / `C:\Program Files\GitHub CLI\gh.exe`).
- Windows, no admin / no package manager — portable install into the gitignored `ci-logs/`:

  ```powershell
  $dir = "ci-logs/tools/gh"; New-Item -ItemType Directory -Force $dir | Out-Null
  $rel = Invoke-RestMethod "https://api.github.com/repos/cli/cli/releases/latest"
  $asset = $rel.assets | Where-Object { $_.name -like "gh_*_windows_amd64.zip" } | Select-Object -First 1
  Invoke-WebRequest $asset.browser_download_url -OutFile "$dir/gh.zip"
  Expand-Archive "$dir/gh.zip" -DestinationPath $dir -Force
  $GH = (Get-ChildItem "$dir" -Recurse -Filter gh.exe | Select-Object -First 1).FullName
  & $GH --version
  ```

- macOS: `brew install gh`.
- Linux: `sudo apt-get update && sudo apt-get install -y gh` or download the release tarball
  from `https://github.com/cli/cli/releases/latest` with `curl` and extract it.

Verify `& $GH --version` (bash: `"$GH" --version`). Only if the environment truly has no
network and no package manager, jump to Step 8/Stop conditions.

## Step 2 — Authenticate

```powershell
& $GH auth status
```

- If it says `Logged in to github.com`, continue.
- `gh` also accepts the `GH_TOKEN` / `GITHUB_TOKEN` environment variables (they override the
  keyring). If one is set and valid, `gh auth status` will report it — use it.
- If NOT logged in, run the **device flow** yourself:

  ```powershell
  & $GH auth login --hostname github.com --git-protocol https --web
  ```

  It prints a one-time code and a URL (`https://github.com/login/device`). Tell the user exactly
  which code to approve — that is the only human step needed. Do not ask "shall I run this?";
  run it and hand the user the code. For non-interactive tokens:
  `$env:GH_TOKEN | & $GH auth login --with-token` (requires a token with `repo` + `workflow`
  if classic, or Actions read/write + Contents read + Metadata read if fine-grained).
- Token expired / `HTTP 401 Bad credentials`: run `& $GH auth refresh -h github.com` or repeat
  the login. On this machine `gh` uses an auto-refreshing OAuth token stored in the keyring.

## Step 3 — Trigger a CI run

Pushing a commit to `main` already triggers the workflow (subject to
`cancel-in-progress`). To run CI for the current commit without pushing — or to re-run after
an infrastructure hiccup:

```powershell
& $GH workflow run ci-build.yml --repo aodamuz/r7r --ref main
# optional inputs:
& $GH workflow run ci-build.yml --repo aodamuz/r7r --ref main -f enable_unix=false -f simulate_failure=false
```

(On bash: `"$GH" workflow run ci-build.yml --repo aodamuz/r7r --ref main`.)

Find the run ID (repeat after 3–10 s if the run has not appeared yet):

```powershell
& $GH run list --repo aodamuz/r7r --workflow ci-build.yml --limit 10 `
  --json databaseId,headSha,status,conclusion,createdAt,url
# runs for a specific commit:
& $GH run list --repo aodamuz/r7r --commit (git rev-parse HEAD) `
  --json databaseId,headSha,status,conclusion,url
```

Pick the `databaseId` whose `headSha` matches the commit you care about (or the newest
dispatch run). Keep the number as `<runId>`.

## Step 4 — Wait for completion

```powershell
& $GH run watch <runId> --repo aodamuz/r7r --exit-status --interval 15
```

`--exit-status` exits non-zero when the run fails. If `watch` is unavailable or the session
cannot stream, poll every ~15 s (bounded, do not busy-loop):

```powershell
& $GH run view <runId> --repo aodamuz/r7r --json status,conclusion,jobs
```

Continue when `status` is `completed`. A full `CI Build` run typically takes several minutes
(the FFmpeg job on Ubuntu and the Tauri Windows job dominate).

## Step 5 — Inspect results and logs

```powershell
& $GH run view <runId> --repo aodamuz/r7r
& $GH run view <runId> --repo aodamuz/r7r --json jobs
# failed steps only (fastest diagnosis):
& $GH run view <runId> --repo aodamuz/r7r --log-failed
# one job, full log:
& $GH run view <runId> --repo aodamuz/r7r --job <jobDatabaseId> --log
```

For the FFmpeg job, a failure dumps `ffbuild/config.log` in the step output; read the tail of
that step log. For Rust failures, search the `cargo nextest` step for `FAIL`/`panicked at`.
Remember the gate: `rust-tests` only starts after `lint-and-typecheck` succeeds and
`build-and-package` only after `rust-tests` and `build-ffmpeg` succeed — a skipped job means an
earlier job failed.

## Step 6 — Download artifacts (when the user needs the binaries or evidence)

```powershell
& $GH run view <runId> --repo aodamuz/r7r --json artifacts
& $GH run download <runId> --repo aodamuz/r7r --name windows-x64 `
  --dir "ci-logs/run-<runId>/windows-x64"
& $GH run download <runId> --repo aodamuz/r7r --name ffmpeg-x86_64-pc-windows-msvc `
  --dir "ci-logs/run-<runId>/ffmpeg"
```

`windows-x64` must contain exactly 5 files (see Quick reference) and the FFmpeg binary is
~9 MB (audio-first sidecar). Report file names and sizes; do not commit them.

## Step 7 — Report evidence

In your final answer include: run ID and URL, head SHA, per-job conclusions from Step 5,
artifact names + sizes (if downloaded), and — when red — the failing job/step and the key log
lines. Distinguish application failures, workflow/infrastructure failures and environment
blockers.

## Step 8 — REST fallback when `gh` cannot be used at all

Use this if installing `gh` is impossible (locked-down sandbox, no executable write access)
or if `gh` keeps failing. Node 24 and `curl` are enough. All endpoints are GitHub REST
`2022-11-28`. Set `TOKEN=...` (`GH_TOKEN`, `GITHUB_TOKEN` or a PAT with Actions read/write).

```bash
BASE="https://api.github.com/repos/aodamuz/r7r"
HDR=(-H "Accept: application/vnd.github+json" -H "X-GitHub-Api-Version: 2022-11-28")

# Trigger (needs a token with Actions: write; workflow_dispatch on ci-build.yml)
curl -sS -X POST "${HDR[@]}" -H "Authorization: Bearer $TOKEN" \
  "$BASE/actions/workflows/ci-build.yml/dispatches" -d '{"ref":"main"}'

# List recent runs (public repo: works without token, rate-limited)
curl -sS "${HDR[@]}" "$BASE/actions/workflows/ci-build.yml/runs?per_page=10"

# Get a run (status, conclusion, head_sha, html_url) and its jobs
curl -sS "${HDR[@]}" "$BASE/actions/runs/<runId>"
curl -sS "${HDR[@]}" "$BASE/actions/runs/<runId>/jobs"

# Download full run logs zip (needs auth)
curl -sS -L "${HDR[@]}" -H "Authorization: Bearer $TOKEN" \
  "$BASE/actions/runs/<runId>/logs" -o "ci-logs/run-<runId>.zip"

# List artifacts and download one (archive_download_url from the listing, needs auth)
curl -sS "${HDR[@]}" -H "Authorization: Bearer $TOKEN" "$BASE/actions/runs/<runId>/artifacts"
curl -sS -L "${HDR[@]}" -H "Authorization: Bearer $TOKEN" \
  "<archive_download_url>" -o "ci-logs/run-<runId>/<artifactName>.zip"
```

PowerShell equivalent: `Invoke-RestMethod -Headers @{ Authorization = "Bearer $env:TOKEN"; Accept = "application/vnd.github+json"; "X-GitHub-Api-Version" = "2022-11-28" }`.
Node equivalent: `const r = await fetch(url, { headers }); await r.json()` (Node 24 has global
`fetch`; write temp scripts under `ci-logs/` and run with `node`, never Python). Log zips
expand to `<job>/<step>.txt`; read them with `Expand-Archive`/`unzip`.

Public read caveat: `GET` runs/jobs/artifacts endpoints work without a token for public
repositories with a low rate limit, so you can still check status; triggering a dispatch and
downloading logs requires a token with Actions write/read. If you have no token, `git push`
(if credentials exist) also triggers CI.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `gh: command not found` / `'gh' is not recognized` | Use full path `/c/Program Files/GitHub CLI/gh.exe`; otherwise portable install into `ci-logs/tools/gh` (Step 1) |
| `HTTP 401 Bad credentials` | Token expired/invalid: `gh auth refresh -h github.com` or redo device login; unset stale `GH_TOKEN` |
| `HTTP 403 Resource not accessible by integration` / `actions:write` required | Token lacks permission: `gh auth refresh -s repo -s workflow` or create a fine-grained PAT with Actions read/write + Contents read + Metadata read |
| `could not find any workflow with name ci-build.yml` | Use the file name `ci-build.yml`; if the API 404s, the workflow does not exist on the default branch yet — push first |
| `no runs found` right after dispatch | Wait 5–10 s and repeat `gh run list`; dispatch is asynchronous |
| `workflow_dispatch` refused | The workflow file must exist on `main`; push it, or rely on the push trigger |
| Run shows `cancelled` | A newer run on the same ref cancelled it (concurrency). Inspect the newest run instead |
| Rate limit exceeded | Authenticate (token) or wait; check `x-ratelimit-reset` header |
| `Could not resolve host` / connection refused | Network blocked in sandbox: see Stop conditions |

## Stop conditions (the ONLY valid reasons to hand back to the user)

1. GitHub requires human approval: device-flow code must be entered by the user, or the user
   must provide a token because none exists and interactive login is impossible. In that case,
   output the exact command/URL/code and wait.
2. The agent runtime physically blocks shells or outbound network after you attempted Steps 1,
   2 and 8 (for example a sandbox with no network and no tool to request it). Then say what was
   blocked, quote the command and error, and give the user the exact command to run instead.

Anything else — "no gh", "not authenticated yet", "package manager missing" — is handled by
this skill. Go do it.
