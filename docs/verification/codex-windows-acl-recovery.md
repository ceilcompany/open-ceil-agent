# Codex Windows ACL-state recovery

Symptom: every sandboxed shell command fails before starting with
`helper_unknown_error: apply deny-read ACLs`. Inspect the helper's sandbox log
for the nested cause before using this utility. This is separate from the
real-Electron closed-shadow fixture failure.

On 2026-09-04, the log reported a JSON parse failure for
`C:\Users\koii\.codex\.sandbox\deny_read_acl_state.json`; the file contained
22 NUL bytes. The shared Codex helper failed across bot workspaces. The source
of the corruption was not established; this utility recovers that state, not
the external helper's persistence implementation.

From the repository, diagnose without changing anything:

```powershell
node scripts/repair-codex-sandbox.mjs --codex-home C:\Users\koii\.codex
```

Use the Codex directory named by the helper log. A harness may set CODEX_HOME
to a different temporary directory. Without --codex-home, the utility uses
CODEX_HOME or the current user's .codex directory.

After reviewing the diagnosis and obtaining approval to repair shared host
state, let other sandbox operations finish and run from an approved host shell:

```powershell
node scripts/repair-codex-sandbox.mjs --codex-home C:\Users\koii\.codex --repair-null-state
```

The utility only renames empty/NUL-only state to a unique adjacent .bak file.
It preserves the original bytes and does not modify ACLs, credentials, sandbox
mode, or approval policy. It refuses linked files/directories, valid JSON,
and partial/non-NUL corruption. It must never run automatically at app startup.
The inspection/recheck is not a lock against external Codex writers.

Retry a normal sandboxed command and verify workspace file write/read-back and
an actual MEMORY.md update. Re-run diagnosis to confirm regenerated JSON. If
it fails, retain the backup and inspect the new helper error; do not switch to
full access or repeatedly reset state. Lost ACL bookkeeping cannot be recovered
from NUL bytes; older deny entries might need separate diagnosis if access
problems persist. Do not blindly restore the corrupt backup over healthy state.

Regression checks (isolated temporary directories, no live app data):

```powershell
node --test scripts/repair-codex-sandbox.node-test.mjs
```

Verified in this session: six fixture tests; normal sandboxed shell startup;
workspace file write/read-back; regenerated state parsed as JSON. No server or
renderer code changed, so no app restart or release build is needed.