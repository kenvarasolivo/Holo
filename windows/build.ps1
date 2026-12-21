$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$version = '1.0.4402.50'
if (!(Test-Path sdk.zip)) {
    Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile sdk.zip -UseBasicParsing
}
if ((Get-FileHash sdk.zip).Hash -ne 'CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B') { throw 'Unexpected WebView2 package' }
Expand-Archive sdk.zip sdk -Force
New-Item -ItemType Directory -Force bin | Out-Null
Copy-Item sdk/lib/net462/Microsoft.Web.WebView2.Core.dll,sdk/lib/net462/Microsoft.Web.WebView2.WinForms.dll,sdk/build/native/x64/WebView2Loader.dll bin
& "$env:WINDIR/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo /target:winexe /platform:x64 /out:bin/Holo.exe /reference:bin/Microsoft.Web.WebView2.Core.dll /reference:bin/Microsoft.Web.WebView2.WinForms.dll Holo.cs
if ($LASTEXITCODE) { throw 'Holo build failed' }

Copy-Item sdk/LICENSE.txt,sdk/NOTICE.txt bin
