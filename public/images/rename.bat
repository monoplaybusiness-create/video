@echo off
for %%F in (*_*.*) do (
    for /f "tokens=1 delims=_" %%A in ("%%~nF") do (
        ren "%%F" "%%A%%~xF"
    )
)
pause
