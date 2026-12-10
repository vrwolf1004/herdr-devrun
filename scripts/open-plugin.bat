@echo off
rem Pick where the plugin runs, then run it.
rem   1) tui here       : run the dashboard (src/extend/panel.py) in this cmd window, for the project in the current folder
rem   2) app window     : open this plugin's mod as a draggable window (mod.open)
rem   3) app here       : under verification. Shows a warning, then opens the app in a pane (right or down)
rem The plugin name is taken from this script's folder (the plugin repo), so the script works in any plugin.

echo   1) tui here
echo   2) app window
echo   3) app here (under verification)
for %%I in ("%~dp0..") do set "PLUGIN=%%~nxI"
set "CHOICE="
set /p "CHOICE=Choose (number): "

if "%CHOICE%"=="1" goto here
if "%CHOICE%"=="2" goto window
if "%CHOICE%"=="3" goto apphere
echo unknown choice: %CHOICE%
exit /b 1

:here
rem devrun has no tui = line in herdr-plugin.toml, so run the dashboard script directly
set "DEVRUN_PROJECT=%CD%"
python -X utf8 "%~dp0..\src\extend\panel.py"
exit /b

:window
herdr-app do mod.open --name "%PLUGIN%"
exit /b

:apphere
echo WARNING: app here is under verification. It may not work as expected.
echo   1) right
echo   2) down
set "SIDE="
set /p "SIDE=Place (number): "
if "%SIDE%"=="1" set "DIRECTION=right"
if "%SIDE%"=="2" set "DIRECTION=down"
if not defined DIRECTION (
    echo unknown place: %SIDE%
    exit /b 1
)
herdr-app do pane.split --direction %DIRECTION% --mod "%PLUGIN%"
exit /b
