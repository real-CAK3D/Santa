# Starts Santa's Workshop. Open http://localhost:8765 once it says "Uvicorn running".
Set-Location $PSScriptRoot
& .\.venv\Scripts\python.exe -m uvicorn server:app --host 127.0.0.1 --port 8765
