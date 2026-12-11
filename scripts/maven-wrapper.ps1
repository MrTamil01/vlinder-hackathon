$MavenArguments = $args
$ErrorActionPreference = 'Stop'
$Version = '3.10.2'
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$ToolsRoot = Join-Path $ProjectRoot '.tools'
$InstallRoot = Join-Path $ToolsRoot "apache-maven-$Version"
$MavenHome = Join-Path $InstallRoot "apache-maven-$Version"
$MavenCommand = Join-Path $MavenHome 'bin\mvn.cmd'

if (-not (Test-Path -LiteralPath $MavenCommand)) {
    New-Item -ItemType Directory -Force -Path $ToolsRoot | Out-Null
    $Archive = Join-Path $ToolsRoot "apache-maven-$Version-bin.zip"
    $ChecksumFile = "$Archive.sha512"
    $BaseUrl = "https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/$Version/apache-maven-$Version-bin.zip"
    & curl.exe --fail --location --silent --show-error --output $Archive $BaseUrl
    if ($LASTEXITCODE -ne 0) { throw 'Maven archive download failed.' }
    & curl.exe --fail --location --silent --show-error --output $ChecksumFile "$BaseUrl.sha512"
    if ($LASTEXITCODE -ne 0) { throw 'Maven checksum download failed.' }
    $ExpectedHash = ((Get-Content -Raw -LiteralPath $ChecksumFile).Trim() -split '\s+')[0].ToLowerInvariant()
    $ActualHash = (Get-FileHash -Algorithm SHA512 -LiteralPath $Archive).Hash.ToLowerInvariant()
    if ($ActualHash -ne $ExpectedHash) {
        Remove-Item -LiteralPath $Archive, $ChecksumFile -Force
        throw 'Maven archive SHA-512 verification failed.'
    }
    Expand-Archive -LiteralPath $Archive -DestinationPath $InstallRoot -Force
    Remove-Item -LiteralPath $Archive, $ChecksumFile -Force
}

& $MavenCommand @MavenArguments
exit $LASTEXITCODE
