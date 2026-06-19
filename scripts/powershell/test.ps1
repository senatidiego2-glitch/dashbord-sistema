$Session = $null
Invoke-WebRequest -Uri "https://recursos-humanos-erp.shalom.com.pe/api/method/login" -Method Post -Body @{ usr="diegof@overskull.pe"; pwd="73445951" } -SessionVariable Session | Out-Null
$res = Invoke-RestMethod -Uri "https://recursos-humanos-erp.shalom.com.pe/api/resource/Soporte Sistemas?limit_page_length=50&fields=[`"name`",`"asunto`",`"estado`",`"tipo_de_problema`",`"creation`",`"fecha_resuelto`",`"complejidad`",`"sucursal`",`"telefono_de_contacto`",`"tipo_de_cierre`",`"_assign`",`"sin_descarte`", `"detalle_de_incidencia`"]" -Method Get -WebSession $Session
$res.data | ConvertTo-Json -Depth 5 > ../../data/test_output.json
