<#
.SYNOPSIS
  Compiles the engine of the Lab to WebAssembly and puts it into the site.
.DESCRIPTION
  Needs the .NET 10 SDK and its workload wasm-tools (dotnet workload install wasm-tools).
  It replaces the files in the folder engine, and offline/engine.js, which holds the same files
  packed in a script so that index.html also works when it is opened from disk.
#>
$ErrorActionPreference = 'Stop'
$site = Split-Path $PSScriptRoot
$publish = Join-Path $PSScriptRoot 'bin' 'publish'
if (Test-Path $publish) { Remove-Item $publish -Recurse -Force }
dotnet publish $PSScriptRoot -c Release -o $publish --nologo -v quiet
if ($LASTEXITCODE) { throw 'The engine did not compile.' }

$files = Get-ChildItem (Join-Path $publish 'wwwroot' '_framework') -File
$engine = Join-Path $site 'engine'
Get-ChildItem $engine -File | Where-Object Extension -in '.js', '.wasm' | Remove-Item
$files | Copy-Item -Destination $engine
$packed = foreach ($f in $files) { "'$($f.Name)':'$([Convert]::ToBase64String([IO.File]::ReadAllBytes($f.FullName)))'" }
[IO.File]::WriteAllText((Join-Path $site 'offline' 'engine.js'), "// The engine, packed so that a page opened from disk can start it.`nwindow.packedEngine = {`n$($packed -join ",`n")`n};`n")
