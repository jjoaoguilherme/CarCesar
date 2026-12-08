param(
    [Parameter(Mandatory = $true)][string]$Url,
    [string]$Bind = '0.0.0.0'
)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path $PSScriptRoot -Parent)
$endereco = $null
if (-not [Uri]::TryCreate($Url, [UriKind]::Absolute, [ref]$endereco) -or
    $endereco.Scheme -notin @('http', 'https') -or $endereco.UserInfo -or
    $endereco.AbsolutePath -ne '/' -or $endereco.Query -or $endereco.Fragment) {
    throw 'Use a URL HTTP(S) pela qual os participantes acessam o servidor, sem caminho.'
}
$java = if ($env:JAVA_HOME) { Join-Path $env:JAVA_HOME 'bin/java.exe' } else { 'java' }
if (-not (Test-Path 'target/carcesar-0.1.0.jar')) { throw 'Gere o JAR primeiro com .\mvnw.cmd verify.' }
$env:CARCESAR_URL = $endereco.GetLeftPart([UriPartial]::Authority)
$env:CARCESAR_BIND = $Bind
$env:CARCESAR_COOKIE_SECURE = if ($endereco.Scheme -eq 'https') { 'true' } else { 'false' }
$env:SPRING_PROFILES_ACTIVE = 'prod'
Write-Host "Servidor compartilhado: $env:CARCESAR_URL"
Write-Host 'Mantenha este computador e esta janela ligados. Configure SMTP para novos cadastros.'
& $java -jar target/carcesar-0.1.0.jar
exit $LASTEXITCODE
