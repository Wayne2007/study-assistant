param([string]$Manifest,[switch]$Uninstall)
$ErrorActionPreference='Stop'
$bridgeKeys=@('HKCU:\Software\Google\Chrome\NativeMessagingHosts\cn.studyassistant.bridge','HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\cn.studyassistant.bridge')
if($Uninstall){foreach($bridgeKey in $bridgeKeys){if(Test-Path -LiteralPath $bridgeKey){Remove-Item -LiteralPath $bridgeKey}};exit 0}
$resolvedManifest=(Resolve-Path -LiteralPath $Manifest).Path
$bridgeSpec=[System.IO.File]::ReadAllText($resolvedManifest,[System.Text.Encoding]::UTF8)|ConvertFrom-Json
if($bridgeSpec.name -ne 'cn.studyassistant.bridge' -or -not (Test-Path -LiteralPath $bridgeSpec.path -PathType Leaf)){throw 'Invalid bridge manifest'}
foreach($bridgeKey in $bridgeKeys){New-Item -Path $bridgeKey -Force|Out-Null;Set-Item -LiteralPath $bridgeKey -Value $resolvedManifest}
