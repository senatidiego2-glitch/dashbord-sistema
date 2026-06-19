$port = 3010
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()

Write-Host "Proxy corriendo en http://localhost:$port/"

$ERP_URL = "https://recursos-humanos-erp.shalom.com.pe"
$USER = $env:ERP_USER
if (-not $USER) { $USER = "cristhianj@overskull.pe" }
$PASS = $env:ERP_PASS
if (-not $PASS) { $PASS = "75096346" }

while ($listener.IsListening) {
    try {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response

        $response.AppendHeader("Access-Control-Allow-Origin", "*")
        $response.AppendHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        $response.AppendHeader("Access-Control-Allow-Headers", "Content-Type")

        if ($request.HttpMethod -eq 'OPTIONS') {
            $response.StatusCode = 200
            $response.Close()
            continue
        }

        if ($request.Url.AbsolutePath -eq "/api/tickets") {
            try {
                $loginBody = @{ usr = $USER; pwd = $PASS }
                $Session = $null
                Invoke-WebRequest -Uri "$ERP_URL/api/method/login" -Method Post -Form $loginBody -SessionVariable Session | Out-Null
                
                $fields = '["name","asunto","estado","tipo_de_problema","creation","fecha_resuelto","complejidad","sucursal","telefono_de_contacto","tipo_de_cierre","_assign","sin_descarte","detalle_de_incidencia"]'
                $resourceName = [uri]::EscapeDataString("Soporte Sistemas")
                $url = "$ERP_URL/api/resource/$resourceName?limit_page_length=100&order_by=creation+desc&fields=$fields"
                
                $erpResponse = Invoke-RestMethod -Uri $url -Method Get -WebSession $Session
                $json = @($erpResponse.data) | ConvertTo-Json -Depth 5 -Compress
                
                $buffer = [System.Text.Encoding]::UTF8.GetBytes($json)
                $response.ContentType = "application/json"
                $response.ContentLength64 = $buffer.Length
                $response.OutputStream.Write($buffer, 0, $buffer.Length)
            } catch {
                Write-Host "Error fetching from ERP: $_"
                $_ | Out-File -FilePath "..\..\data\error_log.txt" -Append
                $err = '{"error": "Fallo al conectar con ERP"}'
                $buffer = [System.Text.Encoding]::UTF8.GetBytes($err)
                $response.ContentType = "application/json"
                $response.ContentLength64 = $buffer.Length
                $response.StatusCode = 500
                $response.OutputStream.Write($buffer, 0, $buffer.Length)
            }
        }
        elseif ($request.Url.AbsolutePath -eq "/" -or $request.Url.AbsolutePath -eq "/index.html") {
            $htmlPath = Join-Path $PSScriptRoot "..\..\index.html"
            if (Test-Path $htmlPath) {
                $html = Get-Content $htmlPath -Raw
                $buffer = [System.Text.Encoding]::UTF8.GetBytes($html)
                $response.ContentType = "text/html"
                $response.ContentLength64 = $buffer.Length
                $response.OutputStream.Write($buffer, 0, $buffer.Length)
            } else {
                $response.StatusCode = 404
            }
        }
        elseif ($request.Url.AbsolutePath -match "\.(css|js)$") {
            $filePath = Join-Path $PSScriptRoot "..\..\" $request.Url.AbsolutePath.TrimStart('/')
            if (Test-Path $filePath) {
                $content = Get-Content $filePath -Raw
                $buffer = [System.Text.Encoding]::UTF8.GetBytes($content)
                if ($request.Url.AbsolutePath -match "\.css$") {
                    $response.ContentType = "text/css"
                } elseif ($request.Url.AbsolutePath -match "\.js$") {
                    $response.ContentType = "application/javascript"
                }
                $response.ContentLength64 = $buffer.Length
                $response.OutputStream.Write($buffer, 0, $buffer.Length)
            } else {
                $response.StatusCode = 404
            }
        }
        else {
            $response.StatusCode = 404
        }
        $response.Close()
    } catch {
        Write-Host "Error en el listener: $_"
    }
}
