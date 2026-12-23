# Builds the distributable executable in dist/ without local paths inside it.
# Use -Publish to also create the GitHub release for the version in Cargo.toml.
param([switch]$Publish)
$root = Split-Path $PSScriptRoot
Push-Location $root
try {
  if (-not (Test-Path .env.local)) { throw 'Crie o .env.local a partir do .env.example antes de gerar o release.' }
  $version = [regex]::Match([IO.File]::ReadAllText("$root\Cargo.toml"), '(?m)^version\s*=\s*"(\d+\.\d+\.\d+)"').Groups[1].Value
  if (-not $version) { throw 'Versao nao encontrada no Cargo.toml.' }
  if ($Publish) {
    if (git status --porcelain) { throw 'Faca o commit das alteracoes antes de publicar.' }
    git fetch --quiet origin
    if ((git rev-parse HEAD) -ne (git rev-parse origin/main)) { throw 'Envie o commit para origin/main antes de publicar.' }
  }
  $cargoHome = if ($env:CARGO_HOME) { $env:CARGO_HOME } else { "$env:USERPROFILE\.cargo" }
  # The last matching prefix wins, so the most specific ones come last.
  $env:CARGO_ENCODED_RUSTFLAGS = @(
    "--remap-path-prefix=$env:USERPROFILE=home", "--remap-path-prefix=$root=app", "--remap-path-prefix=$cargoHome=cargo",
    '-Clink-arg=/PDBALTPATH:ps2_hub.pdb') -join [char]0x1f
  $target = if ($env:CARGO_TARGET_DIR) { $env:CARGO_TARGET_DIR } else { "$root\target\dist" }
  cargo build --release --locked --target-dir $target
  if ($LASTEXITCODE) { throw 'A compilacao falhou.' }
  New-Item -ItemType Directory -Force dist | Out-Null
  $exe = "$root\dist\PS2-HUB.exe"
  Copy-Item "$target\release\ps2-hub.exe" $exe -Force
  $text = [Text.Encoding]::GetEncoding(28591).GetString([IO.File]::ReadAllBytes($exe))
  if ($text.IndexOf($env:USERPROFILE, [StringComparison]::OrdinalIgnoreCase) -ge 0) { throw 'O executavel ainda contem caminhos locais.' }
  $hash = (Get-FileHash $exe -Algorithm SHA256).Hash.ToLower()
  [IO.File]::WriteAllText("$exe.sha256", "$hash  PS2-HUB.exe`n")
  "PS2 HUB $version pronto: $exe"
  if ($Publish) {
    gh release create "v$version" $exe "$exe.sha256" --target main --title "PS2 HUB $version" --generate-notes
    if ($LASTEXITCODE) { throw 'A publicacao falhou.' }
  }
} finally {
  Remove-Item Env:CARGO_ENCODED_RUSTFLAGS -ErrorAction SilentlyContinue
  Pop-Location
}
