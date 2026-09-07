param(
  [Parameter(Mandatory = $true)]
  [string]$SourceDataRoot,
  [Parameter(Mandatory = $true)]
  [string]$TargetDataRoot,
  [string]$SourceUserData,
  [string]$TargetUserData,
  [switch]$SkipProcessCheckForTests
)

$ErrorActionPreference = "Stop"

function Resolve-FullPath([string]$Value) {
  return [System.IO.Path]::GetFullPath($Value).TrimEnd([System.IO.Path]::DirectorySeparatorChar)
}

$source = Resolve-FullPath $SourceDataRoot
$target = Resolve-FullPath $TargetDataRoot
if ($source -eq $target) {
  throw "Source and target data roots must be different."
}
if (-not (Test-Path -LiteralPath $source -PathType Container)) {
  throw "Source data root does not exist: $source"
}
foreach ($required in @("bots.json", "groups.json", "messages.db", "workspaces")) {
  if (-not (Test-Path -LiteralPath (Join-Path $source $required))) {
    throw "Source data root is incomplete; missing $required"
  }
}

if ($SkipProcessCheckForTests) {
  if ($env:OMB_MIGRATION_TEST_MODE -ne "1") {
    throw "The process check may only be skipped by the isolated migration test."
  }
} else {
  $running = @(Get-Process -Name "OpenMausBot" -ErrorAction SilentlyContinue)
  if ($running.Count -gt 0) {
    $ids = ($running | Select-Object -ExpandProperty Id | Sort-Object) -join ", "
    throw "Close every stable and DEV OpenMausBot window before promoting data (running PIDs: $ids)."
  }
}

$targetParent = Split-Path -Parent $target
if (-not (Test-Path -LiteralPath $targetParent -PathType Container)) {
  New-Item -ItemType Directory -Path $targetParent -Force | Out-Null
}
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$leaf = Split-Path -Leaf $target
$incoming = Join-Path $targetParent "$leaf.incoming-$stamp-$PID"
$backup = Join-Path $targetParent "$leaf.backup-$stamp-$PID"
if ((Test-Path -LiteralPath $incoming) -or (Test-Path -LiteralPath $backup)) {
  throw "A migration staging path already exists; retry after inspecting $incoming and $backup"
}

Copy-Item -LiteralPath $source -Destination $incoming -Recurse -Force
foreach ($required in @("bots.json", "groups.json", "messages.db", "workspaces")) {
  if (-not (Test-Path -LiteralPath (Join-Path $incoming $required))) {
    throw "Staged data is incomplete; missing $required"
  }
}

$sourceBots = @(Get-Content -Raw -LiteralPath (Join-Path $source "bots.json") | ConvertFrom-Json).Count
$stagedBots = @(Get-Content -Raw -LiteralPath (Join-Path $incoming "bots.json") | ConvertFrom-Json).Count
if ($sourceBots -ne $stagedBots) {
  throw "Staged bot count does not match the source."
}
$sourceDbHash = (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $source "messages.db")).Hash
$stagedDbHash = (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $incoming "messages.db")).Hash
if ($sourceDbHash -ne $stagedDbHash) {
  throw "Staged message database does not match the source."
}

$hadTarget = Test-Path -LiteralPath $target
if ($hadTarget) {
  Move-Item -LiteralPath $target -Destination $backup
}
try {
  Move-Item -LiteralPath $incoming -Destination $target
} catch {
  if ($hadTarget -and -not (Test-Path -LiteralPath $target) -and (Test-Path -LiteralPath $backup)) {
    Move-Item -LiteralPath $backup -Destination $target
  }
  throw
}

$copiedUserData = @()
if ($SourceUserData -and $TargetUserData) {
  $sourceProfile = Resolve-FullPath $SourceUserData
  $targetProfile = Resolve-FullPath $TargetUserData
  New-Item -ItemType Directory -Path $targetProfile -Force | Out-Null
  $profileBackup = if ($hadTarget) { Join-Path $backup "desktop-user-data" } else { Join-Path $targetParent "$leaf.profile-backup-$stamp-$PID" }
  foreach ($name in @("credentials.bin", "companion-settings.json", "environments.json")) {
    $from = Join-Path $sourceProfile $name
    if (-not (Test-Path -LiteralPath $from -PathType Leaf)) { continue }
    $to = Join-Path $targetProfile $name
    if (Test-Path -LiteralPath $to -PathType Leaf) {
      New-Item -ItemType Directory -Path $profileBackup -Force | Out-Null
      Copy-Item -LiteralPath $to -Destination (Join-Path $profileBackup $name) -Force
    }
    Copy-Item -LiteralPath $from -Destination $to -Force
    $copiedUserData += $name
  }
}

$receipt = [ordered]@{
  ok = $true
  source = $source
  target = $target
  backup = if ($hadTarget) { $backup } else { $null }
  bots = $stagedBots
  messagesDbSha256 = $stagedDbHash
  copiedUserData = $copiedUserData
}
$receipt | ConvertTo-Json -Depth 3
