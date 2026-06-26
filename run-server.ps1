# Nebula Academy - Local HTTP Web Server
# Allows testing the VR experience on localhost and over local Wi-Fi (e.g. for Oculus Quest or mobile).
# No dependencies (no Node.js, no Python required). Runs natively in PowerShell.

$port = 8080
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Prefixes.Add("http://127.0.0.1:$port/")

# Get Local IP Address to help connect external VR Headsets
$localIp = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike "127.*" -and $_.InterfaceAlias -notlike "*Loopback*" } | Select-Object -First 1).IPAddress
$localIpBound = $false

if ($localIp) {
    try {
        $listener.Prefixes.Add("http://$($localIp):$port/")
        $localIpBound = $true
    } catch {
        # Safe to ignore, we will fall back
    }
}

try {
    $listener.Start()
} catch {
    # If starting fails (usually due to IP binding permissions), clear prefixes and run on localhost only
    if ($localIpBound) {
        $listener.Close()
        $listener = New-Object System.Net.HttpListener
        $listener.Prefixes.Add("http://localhost:$port/")
        $listener.Prefixes.Add("http://127.0.0.1:$port/")
        try {
            $listener.Start()
            $localIpBound = $false
            Write-Warning "Running in localhost-only mode. Binding to external IP ($localIp) requires running PowerShell as Administrator."
        } catch {
            Write-Error "Failed to start server on port ${port}: $_"
            exit
        }
    } else {
        Write-Error "Failed to start server on port ${port}: $_"
        exit
    }
}

Clear-Host
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "    NEBULA ACADEMY VR SERVER IS RUNNING!" -ForegroundColor Green -Bold
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  -> Local Access:   http://localhost:$port/" -ForegroundColor White
if ($localIpBound) {
    Write-Host "  -> VR Headset/HP:  http://$($localIp):$port/   (Must be on same Wi-Fi)" -ForegroundColor Yellow
} else {
    Write-Host "  -> VR Headset/HP:  [Jalankan PowerShell sebagai Admin untuk akses headset/HP]" -ForegroundColor Gray
}
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Press [Ctrl + C] to stop the server." -ForegroundColor Red
Write-Host ""

$currentDir = Get-Location

try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response
        
        $urlPath = $request.Url.LocalPath
        if ($urlPath -eq "/") {
            $urlPath = "/index.html"
        }
        
        # Build file path
        $filePath = Join-Path $currentDir $urlPath
        
        if (Test-Path $filePath -PathType Leaf) {
            $extension = [System.IO.Path]::GetExtension($filePath).ToLower()
            
            # Determine Content Type
            switch ($extension) {
                ".html" { $contentType = "text/html; charset=utf-8" }
                ".css"  { $contentType = "text/css; charset=utf-8" }
                ".js"   { $contentType = "application/javascript; charset=utf-8" }
                ".png"  { $contentType = "image/png" }
                ".jpg"  { $contentType = "image/jpeg" }
                ".jpeg" { $contentType = "image/jpeg" }
                ".json" { $contentType = "application/json" }
                default { $contentType = "application/octet-stream" }
            }
            
            $response.ContentType = $contentType
            $response.Headers.Add("Access-Control-Allow-Origin", "*")
            
            # Read and write file
            [byte[]]$buffer = [System.IO.File]::ReadAllBytes($filePath)
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
        } else {
            $response.StatusCode = 404
            [byte[]]$buffer = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
        }
        
        $response.Close()
    }
} catch {
    Write-Host "Server stopped." -ForegroundColor Yellow
} finally {
    $listener.Stop()
    $listener.Close()
}
