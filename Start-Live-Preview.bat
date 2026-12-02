@echo off
cd /d "%~dp0"
echo Starting Lumina Dental & Implant Centre - Booking & Clinical CRM...
start "" http://localhost:3100
npm.cmd run start -- -p 3100
pause
