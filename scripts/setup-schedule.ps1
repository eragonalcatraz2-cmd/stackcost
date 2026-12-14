# Register a Windows Scheduled Task to run the StackCost Revenue & Sponsor Mail Monitor
# Default: runs every 2 hours silently under the current user account and updates `reports/latest-digest.md`.

param(
    [int]$IntervalHours = 2
)

$ProjectRoot = Split-Path -Parent $PSScriptRoot
$ScriptPath = Join-Path $PSScriptRoot "check_revenue_and_mail.py"
$TaskName = "StackCostRevenueAndMailMonitor"

$PythonExe = (Get-Command py -ErrorAction SilentlyContinue).Source
if (-not $PythonExe) {
    $PythonExe = (Get-Command python -ErrorAction SilentlyContinue).Source
}
if (-not $PythonExe) {
    Write-Error "Python executable not found in PATH."
    exit 1
}

$Action = New-ScheduledTaskAction -Execute $PythonExe -Argument "`"$ScriptPath`"" -WorkingDirectory $ProjectRoot
$Trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Hours $IntervalHours)
$Settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable

Register-ScheduledTask -TaskName $TaskName -Action $Action -Trigger $Trigger -Settings $Settings -Description "Monitors StackCost BTC revenue, site health, and Gmail sponsor inquiries." -Force | Out-Null

Write-Host "Scheduled Task '$TaskName' registered (every $IntervalHours hour(s))." -ForegroundColor Green
Write-Host "Latest report will always be saved at: $(Join-Path $ProjectRoot 'reports\latest-digest.md')"
