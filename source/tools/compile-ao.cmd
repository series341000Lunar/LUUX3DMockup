@echo off
setlocal
cd /d "%~dp0.."
if not exist .work mkdir .work
if not defined VSCMD_VER (
 for /f "usebackq tokens=*" %%v in (`"%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath`) do call "%%v\VC\Auxiliary\Build\vcvars64.bat"
)
cl /nologo /EHsc /O2 /fp:fast /std:c++17 /Fo.work\ao.obj /Fe.work\ao.exe tools\ao.cpp
exit /b %errorlevel%
