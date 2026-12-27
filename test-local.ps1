$ErrorActionPreference = 'Stop'
$cluster = Join-Path ([IO.Path]::GetTempPath()) ('vnudocs-' + [guid]::NewGuid())
$port = Get-Random -Minimum 51000 -Maximum 59000
$pw = "$cluster.pw"
$testPassword = [guid]::NewGuid().ToString()
$env:VNU_TEST_URL = "postgresql://vnutest:${testPassword}@127.0.0.1:$port/postgres"
$started = $false
try {
    Set-Content -LiteralPath $pw -Value $testPassword -Encoding ascii
    initdb -D $cluster -U vnutest -A scram-sha-256 --pwfile=$pw -E UTF8 --locale=C
    if ($LASTEXITCODE) { throw 'initdb failed' }
    $ctl = Start-Process pg_ctl -WindowStyle Hidden -PassThru -ArgumentList @(
        '-D', ('"' + $cluster + '"'), '-l', ('"' + $cluster + '/server.log"'),
        '-o', ('"-h 127.0.0.1 -p ' + $port + '"'), '-w', 'start')
    $ctl.WaitForExit()
    if ($ctl.ExitCode) { throw 'pg_ctl failed' }
    $started = $true
    npm test
    if ($LASTEXITCODE) { throw 'Tests failed' }
} finally {
    if ($started) { pg_ctl -D $cluster -m fast -w stop }
    Remove-Item -LiteralPath $pw -ErrorAction SilentlyContinue
    if ($started -and $LASTEXITCODE -eq 0 -and (Split-Path $cluster -Leaf) -match '^vnudocs-[0-9a-f-]{36}$' -and
        (Resolve-Path $cluster).Path -eq [IO.Path]::GetFullPath($cluster)) {
        Remove-Item -LiteralPath $cluster -Recurse -Force
    }
    Remove-Item Env:VNU_TEST_URL -ErrorAction SilentlyContinue
}
