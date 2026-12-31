@echo off
chcp 65001 >nul
rem Přetáhněte sem složku projektu, otevře se v prohlížeči.
node "%~dp0src\open.ts" %1
if errorlevel 1 pause
