# Run the PK/FK enforcement migration. Use from project root (E:\WMS).
# PowerShell does not support < for stdin redirection, so we use cmd.exe.
$sqlPath = Join-Path $PSScriptRoot "migrate-enforce-keys-and-fks.sql"
if (-not (Test-Path $sqlPath)) {
  Write-Error "File not found: $sqlPath"
  exit 1
}
cmd /c "mysql -u root -p wms_db < `"$sqlPath`""

