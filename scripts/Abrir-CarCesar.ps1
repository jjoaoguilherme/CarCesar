$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $raiz
$porta = if ($env:CARCESAR_PORT) { [int]$env:CARCESAR_PORT } else { 4174 }
$url = "http://127.0.0.1:$porta/"
$jar = Join-Path $raiz 'target\carcesar-0.1.0.jar'

function Test-CarCesar {
    try {
        $pagina = Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 2
        return $pagina.StatusCode -eq 200 -and $pagina.Content.Contains('<title>CarCesar') -and $pagina.Content.Contains('id="access-page"')
    } catch { return $false }
}

function Find-Java {
    $opcoes = @(
        if ($env:JAVA_HOME) { Join-Path $env:JAVA_HOME 'bin\java.exe' }
        (Get-Command java.exe -ErrorAction SilentlyContinue).Source
        Get-ChildItem "$env:ProgramFiles\JetBrains\*\jbr\bin\java.exe" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -ExpandProperty FullName
    )
    foreach ($opcao in $opcoes) {
        if ($opcao -and (Test-Path -LiteralPath $opcao)) {
            $versao = [Diagnostics.FileVersionInfo]::GetVersionInfo($opcao).ProductMajorPart
            if ($versao -ge 21) { return $opcao }
        }
    }
    throw 'Instale Java 21 ou superior e configure JAVA_HOME.'
}

try {
    # Clientes abrem o servidor central; nao iniciam Java nem criam banco local.
    $urlServidor = $env:CARCESAR_SERVIDOR_URL
    $arquivoServidor = Join-Path $raiz 'servidor.txt'
    if (-not $urlServidor -and (Test-Path -LiteralPath $arquivoServidor)) {
        $urlServidor = (Get-Content -LiteralPath $arquivoServidor -Raw).Trim()
    }
    if ($urlServidor) {
        $destino = $null
        if (-not [Uri]::TryCreate($urlServidor, [UriKind]::Absolute, [ref]$destino) -or
            $destino.Scheme -notin @('http', 'https') -or $destino.UserInfo -or
            $destino.AbsolutePath -ne '/' -or $destino.Query -or $destino.Fragment) {
            throw 'Informe em servidor.txt a URL HTTP(S) do servidor, sem caminho ou credenciais.'
        }
        Start-Process $destino.AbsoluteUri
        Write-Host "Abrindo o servidor compartilhado: $($destino.AbsoluteUri)"
        exit 0
    }
    if (Test-CarCesar) { Start-Process $url; exit 0 }
    if (-not (Test-Path -LiteralPath $jar)) { throw "Pacote ausente: $jar" }
    $java = Find-Java
    $config = Join-Path $env:LOCALAPPDATA 'CarCesar'
    $arquivo = Join-Path $config 'gmail.dpapi'
    $env:SPRING_PROFILES_ACTIVE = 'prod'
    if (-not $env:CARCESAR_SMTP_HOST) { $env:CARCESAR_SMTP_HOST = 'smtp.gmail.com' }
    $remetenteLocal = Join-Path $raiz 'data\gmail-remetente.txt'
    if (-not $env:CARCESAR_SMTP_USER -and (Test-Path -LiteralPath $remetenteLocal)) {
        $env:CARCESAR_SMTP_USER = (Get-Content -LiteralPath $remetenteLocal -Raw).Trim()
    }
    if (-not $env:CARCESAR_REMETENTE) { $env:CARCESAR_REMETENTE = $env:CARCESAR_SMTP_USER }
    if (-not $env:CARCESAR_SMTP_PASSWORD -and (Test-Path -LiteralPath $arquivo)) {
        $segredo = Get-Content -LiteralPath $arquivo -Raw | ConvertTo-SecureString
        $env:CARCESAR_SMTP_PASSWORD = [Net.NetworkCredential]::new('', $segredo).Password
    }
    $precisaSenha = -not $env:CARCESAR_SMTP_PASSWORD -or -not $env:CARCESAR_SMTP_USER
    if ($precisaSenha) {
        Write-Host 'Para enviar os codigos por e-mail, informe a senha de app do Gmail.'
        $senha = Read-Host 'Senha de app (Enter abre o site sem envio de e-mail)' -AsSecureString
        if ($senha.Length) {
            $texto = ([Net.NetworkCredential]::new('', $senha).Password).Replace(' ','')
            if ($texto.Length -eq 16) {
                if (-not $env:CARCESAR_SMTP_USER) {
                    $gmail = (Read-Host 'Gmail completo do remetente').Trim()
                    if ($gmail -notmatch '^[^@\s]+@gmail\.com$') { throw 'Confira o Gmail do remetente.' }
                    New-Item -ItemType Directory -Path (Split-Path $remetenteLocal) -Force | Out-Null
                    $env:CARCESAR_SMTP_USER = $gmail
                    Set-Content -LiteralPath $remetenteLocal -Value $gmail -Encoding UTF8
                }
                $protegida = ConvertTo-SecureString $texto -AsPlainText -Force
                New-Item -ItemType Directory -Path $config -Force | Out-Null
                ConvertFrom-SecureString $protegida | Set-Content -LiteralPath $arquivo -NoNewline
                $env:CARCESAR_SMTP_PASSWORD = $texto
                if (-not $env:CARCESAR_REMETENTE) { $env:CARCESAR_REMETENTE = $env:CARCESAR_SMTP_USER }
                Write-Host 'Senha protegida pelo Windows.'
            } else { throw 'O Google fornece 16 caracteres. Abra novamente e confira a senha.' }
            Remove-Variable texto
        }
    }
    Write-Host 'Iniciando o CarCesar. Mantenha esta janela aberta enquanto estiver usando o site.'
    $servidor = Start-Process -FilePath $java -ArgumentList '-jar','target/carcesar-0.1.0.jar' -WorkingDirectory $raiz -NoNewWindow -PassThru
    Remove-Item Env:CARCESAR_SMTP_PASSWORD -ErrorAction SilentlyContinue
    $limite = (Get-Date).AddSeconds(90)
    while (-not (Test-CarCesar)) {
        if ($servidor.HasExited) { throw 'O servidor encerrou durante a abertura. Confira a mensagem acima.' }
        if ((Get-Date) -gt $limite) { throw "O servidor ainda nao respondeu em $url." }
        Start-Sleep -Milliseconds 400
    }
    Start-Process $url
    Write-Host "CarCesar aberto em $url"
    $servidor.WaitForExit()
    exit $servidor.ExitCode
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
