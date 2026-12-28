param(
  [Parameter(Mandatory=$true)][string]$CaseId,
  [Parameter(Mandatory=$true)][string]$FarmId,
  [string]$BaseUrl = "http://localhost:3000/api/v1"
)

Write-Host "1) Restarting agrocommand-backend container..."
docker compose -f "c:\Users\USER\OneDrive\Desktop\مشروع منه\docker-compose.yml" restart backend

Write-Host "2) Waiting for backend health endpoint..."
$healthy = $false
for ($i = 0; $i -lt 30; $i++) {
  try {
    $h = Invoke-RestMethod -Uri "$BaseUrl/health" -Method Get -TimeoutSec 3
    if ($h.database -eq "connected") { $healthy = $true; break }
  } catch {}
  Start-Sleep -Seconds 2
}
if (-not $healthy) { throw "Backend did not recover health after restart." }
Write-Host "  [PASS] Backend recovered and reconnected to PostgreSQL."

Write-Host "3) Verifying persistence after restart as North Owner..."
$ownerNorth = Invoke-RestMethod -Uri "$BaseUrl/auth/login" -Method Post -ContentType "application/json" -Body '{"email":"owner.north@agrocommand.local","password":"Owner@123"}'
$headersNorth = @{ Authorization = "Bearer $($ownerNorth.accessToken)" }

$caseAfterRestart = Invoke-RestMethod -Uri "$BaseUrl/cases/$CaseId" -Method Get -Headers $headersNorth
if (-not ($caseAfterRestart.inspection.observationText -like "*اصفرار*")) {
  throw "Observation text missing after server restart!"
}
Write-Host "  [PASS] Case $($caseAfterRestart.caseCode) and observation persisted across backend restart! Tasks=$($caseAfterRestart.tasks.Count), FollowUps=$($caseAfterRestart.followUps.Count)"

Write-Host "4) Verifying cross-farm isolation (403) after restart as Valley Owner..."
$ownerValley = Invoke-RestMethod -Uri "$BaseUrl/auth/login" -Method Post -ContentType "application/json" -Body '{"email":"owner.valley@agrocommand.local","password":"Owner@123"}'
$headersValley = @{ Authorization = "Bearer $($ownerValley.accessToken)" }
$blocked403 = $false
try {
  Invoke-RestMethod -Uri "$BaseUrl/cases/$CaseId" -Method Get -Headers $headersValley | Out-Null
} catch {
  if ($_.Exception.Response.StatusCode.value__ -eq 403) { $blocked403 = $true }
}
if (-not $blocked403) { throw "Expected 403 Forbidden for other-farm owner!" }
Write-Host "  [PASS] Other-farm Owner blocked with 403 Forbidden after restart."

Write-Host "5) Verifying closing the case updates Open Cases count while preserving follow-up history..."
$dashBefore = Invoke-RestMethod -Uri "$BaseUrl/dashboard/summary?farmId=$FarmId" -Method Get -Headers $headersNorth
$openBefore = $dashBefore.metrics.openCasesCount

$sup = Invoke-RestMethod -Uri "$BaseUrl/auth/login" -Method Post -ContentType "application/json" -Body '{"email":"supervisor.north@agrocommand.local","password":"Super@123"}'
$headersSup = @{ Authorization = "Bearer $($sup.accessToken)" }
$closeBody = '{"closeReason":"تم التحقق من التحسن وإغلاق الحالة بنجاح","finalHealthStatus":"HEALTHY"}'
Invoke-RestMethod -Uri "$BaseUrl/cases/$CaseId/close" -Method Post -Headers $headersSup -ContentType "application/json; charset=utf-8" -Body ([System.Text.Encoding]::UTF8.GetBytes($closeBody)) | Out-Null

$dashAfter = Invoke-RestMethod -Uri "$BaseUrl/dashboard/summary?farmId=$FarmId" -Method Get -Headers $headersNorth
$openAfter = $dashAfter.metrics.openCasesCount
$closedCase = Invoke-RestMethod -Uri "$BaseUrl/cases/$CaseId" -Method Get -Headers $headersNorth

if ($openAfter -ne ($openBefore - 1)) {
  throw "Expected openCasesCount to drop from $openBefore to $($openBefore - 1), got $openAfter"
}
if ($closedCase.followUps.Count -lt 1) {
  throw "Expected followUp history to remain preserved after closing case!"
}
Write-Host "  [PASS] Open cases dropped ($openBefore -> $openAfter) and FollowUp history preserved (count=$($closedCase.followUps.Count))."
Write-Host "ALL RESTART PERSISTENCE & CLOSE-CASE CHECKS PASSED!"
