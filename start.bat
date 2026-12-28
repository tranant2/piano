@echo off
rem Starts the piano app on Windows and opens it in the browser.
rem   start.bat          on this computer
rem   start.bat --wifi   also for a tablet or phone on the same Wi-Fi
setlocal
pushd "%~dp0"
if not exist serve.py goto nofiles

echo Looking for Python 3. The first time this can take a minute.
rem Each try runs a little Python. The Microsoft Store stand-in for "python" fails here, so it is never mistaken for Python.
set "PY=py -3"
%PY% -c "import sys; sys.exit(sys.version_info < (3, 7))" >nul 2>nul && goto run
set "PY=python"
%PY% -c "import sys; sys.exit(sys.version_info < (3, 7))" >nul 2>nul && goto run

echo.
echo The piano app needs Python 3.7 or newer, and it was not found.
echo Get it from https://www.python.org/downloads/ and then start this again.
echo You can also open index.html in a browser without Python.
echo.
pause
exit /b 1

:nofiles
echo.
echo The other files of the app are missing here.
echo If you opened a ZIP file, choose "Extract all" first. Then open start.bat in the new folder.
echo.
pause
exit /b 1

:run
%PY% serve.py --open %*
if errorlevel 1 pause
