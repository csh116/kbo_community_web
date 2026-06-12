# KBO Fanboard

KBO fan community MVP with team boards, popular posts, game schedules, login, reports, blocks, and an admin page.

## Run

This project has a portable local Node.js runtime at `.tools/node-v24.16.0-win-x64`, so it can run even when `npm` is not available on your system PATH.

```bat
run-dev.cmd
```

Then open:

```text
http://127.0.0.1:3000
```

## Manual Commands

PowerShell:

```powershell
$env:PATH = "$PWD\.tools\node-v24.16.0-win-x64;$env:PATH"
.\.tools\node-v24.16.0-win-x64\npm.cmd install
.\.tools\node-v24.16.0-win-x64\npm.cmd run db:push
.\.tools\node-v24.16.0-win-x64\npm.cmd run db:seed
.\.tools\node-v24.16.0-win-x64\npm.cmd run dev -- -H 127.0.0.1 -p 3000
```

## Sample Accounts

- User: `fan@kbo.local` / `fan1234!`
- Admin: `admin@kbo.local` / `admin1234!`

## Checks

```powershell
.\.tools\node-v24.16.0-win-x64\npm.cmd run typecheck
.\.tools\node-v24.16.0-win-x64\npm.cmd test
.\.tools\node-v24.16.0-win-x64\npm.cmd run build
```
