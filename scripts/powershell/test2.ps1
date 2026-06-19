$Session = $null
Invoke-WebRequest -Uri "https://recursos-humanos-erp.shalom.com.pe/api/method/login" -Method Post -Body @{ usr="diegof@overskull.pe"; pwd="73445951" } -SessionVariable Session | Out-Null
$res = Invoke-RestMethod -Uri "https://recursos-humanos-erp.shalom.com.pe/api/resource/Soporte Sistemas?limit_page_length=1" -Method Get -WebSession $Session
$res.data[0] | ConvertTo-Json -Depth 5 > ../../data/test_single.json
