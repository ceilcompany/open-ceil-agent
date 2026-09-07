# Maintained fork

This repository became an independently maintained codebase on 2026-09-04.
Its final imported snapshot was `milind-soni/OpenMausBot` commit
`67865979c2ce64e94449ff54afda221e19fbe194`.

The upstream URL is retained here only as source provenance. The checkout has
no Git remote, packaged builds contain no upstream update feed, and the desktop
app does not expose or start the upstream self-updater. Add a team-owned remote
before publishing future work.

## Stable and development data contract

A packaged stable desktop always opens the signed-in operating-system
account's `.openmausbot` fleet. Launcher-provided `HOME` or `USERPROFILE`
values must not split agents, messages, rooms, memories, or workspaces across
stable releases. An explicit `OMB_DATA_DIR` remains available for controlled
packaged verification fixtures.

The `dev:desktop` launcher is intentionally different: it creates a disposable
profile and data root for every run. DEV windows therefore start empty, cannot
mutate the stable fleet, and may be closed without preserving test data.
