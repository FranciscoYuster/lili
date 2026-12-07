@AGENTS.md

# This repo is a fork, not upstream

`FranciscoYuster/lili` is a fork of `stablyai/orca`, rebranded to 信心
(`appId: com.koderspa.xinxin`). It does not send pull requests upstream, and
`main` here is not a release branch for anyone.

AGENTS.md above is upstream's file. Three of its rules belong to a repo that
ships Orca, and do not apply here:

- **"Run `pnpm check:changed` before every push."** Not here. See the green
  signal below.
- **"Ensure main is always releasable" / "Never break the CI."** There is no
  release and no CI contract for this fork.
- The 22 ratchets, the 14 `verify` jobs and the 27 `preflight` checks are
  upstream gates on pull requests this fork does not open.

Everything else in AGENTS.md — the commands, the testing stance, not polling
CI — still holds.

# The green signal for a change here

`pnpm lint` fails on a clean HEAD. The step that breaks is
`verify:localization-extraction`: roughly 1199 "inline defaults differ from
en.json", because `scripts/rebrand-lili.mjs` rewrites the catalogues but not
the inline fallbacks in the code, which still say "Orca". The `koder.*` keys
(canvas, harness, economy) are reported missing for the same reason.

That is rebrand debt, not your change. Fixing it means finishing the whole
rebrand.

So before committing, run instead:

- `pnpm typecheck`
- the five lint-staged checks over the files you touched: `oxlint` base,
  oxlint-js-plugins, ast-grep, oxlint-react-doctor, `oxfmt`

Do not read `pnpm lint` as red/green for your own work.

# Git in this repo

- Do not pass `-c core.hooksPath=.husky` to `git commit`. `.husky/pre-commit`
  is mode 644 and git skips it silently; the real hooks path is `.husky/_`.
- Merge with a merge commit (`--no-ff`). Never squash. Delete the branch after.
- Commits carry no AI attribution: no `Co-Authored-By`, no session links.

# Two things that must not regress

- **The updater must point at the fork.** The `publish` block in
  `config/electron-builder.config.cjs` and `config/dev-app-update.yml` point at
  `FranciscoYuster/lili`. If either is ever set back to `stablyai/orca`, the
  packaged `app-update.yml` makes 信心 offer upstream's release and installing
  it replaces the app and erases the rebrand.
- **`.mcp.json` takes the NAME of an environment variable and writes
  `${NAME}`.** Never paste a connection string or key into it. The file is
  committed, and a secret in git history outlives its own deletion.

# Rebrand still unfinished

The updater fix is done and on `origin/main` (merge `394152e8d7`, 2026-11-20);
`config/electron-builder.config.cjs` and `config/dev-app-update.yml` point at
`FranciscoYuster/lili`. What is still Orca: `devChannelRepo` names
`orca-hourly`, `orca-daily` and `orca-adhoc` (lines 114-118), which feed
`repo: devChannelRepo ?? 'lili'` — a dev-channel build would publish to a repo
that does not exist, which is harmless but wrong. `appImage.artifactName`
(line 719) still says `orca-linux`.
