param([ValidateSet("init","start","stop")]$Action="start")
$ErrorActionPreference = "Stop"
$dir = Join-Path $env:LOCALAPPDATA "BusinessOS\pg16"
$port = 55432
if ($Action -eq "stop") {
  pg_ctl -D $dir stop
  exit $LASTEXITCODE
}
if ($Action -eq "init") {
  if ((Test-Path $dir) -or (Test-Path .env.local)) { throw "Existing cluster or .env.local, refusing to overwrite" }
  $secret = [guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")
  $owner = [guid]::NewGuid().ToString("N")
  New-Item -ItemType Directory -Force (Split-Path $dir) | Out-Null
  $pwfile = Join-Path (Split-Path $dir) "admin-password.txt"
  Set-Content $pwfile $owner -Encoding ascii
  initdb -D $dir -U cluster_admin --auth=scram-sha-256 --pwfile=$pwfile -E UTF8 --locale=C
  if ($LASTEXITCODE) { throw "initdb failed" }
}
pg_ctl -D $dir -l "$dir\postgres.log" -o "-p $port -h 127.0.0.1" -w start
if ($LASTEXITCODE) { throw "Startup failed" }
if ($Action -eq "init") {
  $env:PGPASSWORD=$owner
  try {
    "CREATE ROLE business_os LOGIN PASSWORD '$secret'; CREATE DATABASE business_os OWNER business_os;" | psql -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -p $port -U cluster_admin -d postgres
    if ($LASTEXITCODE) { throw "Database setup failed" }
    Set-Content .env.local "DATABASE_URL=postgresql://business_os:$secret@127.0.0.1:$port/business_os" -Encoding ascii
  } finally { Remove-Item Env:PGPASSWORD }
}
