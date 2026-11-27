@echo off
setlocal
cd /d "%~dp0"

REM Verificação do Node.js: Verifica se o Node.js está instalado.
where node.exe >nul 2>nul
if errorlevel 1 goto sem_node

REM Verificação das bibliotecas: Testa se as bibliotecas necessárias funcionam nesta máquina.
node.exe -e "const DB=require('better-sqlite3');new DB(':memory:').close();require('express')" >nul 2>nul
if errorlevel 1 goto verificar_dependencias
goto iniciar

REM Correção do SQLite: Tenta corrigir a biblioteca SQLite quando há incompatibilidade.
:verificar_dependencias
where npm.cmd >nul 2>nul
if errorlevel 1 goto sem_npm
if not exist "node_modules\better-sqlite3\package.json" goto instalar_dependencias
echo Ajustando o SQLite nativo para esta versao do Node.js...
call npm.cmd rebuild better-sqlite3
node.exe -e "const DB=require('better-sqlite3');new DB(':memory:').close();require('express')" >nul 2>nul
if not errorlevel 1 goto iniciar

REM Instalação das dependências: Instala as dependências nas versões registradas no projeto.
:instalar_dependencias
echo Preparando dependencias para esta versao do Node.js...
call npm.cmd ci
if errorlevel 1 goto falha

REM Abertura do sistema: Executa o inicializador que abre o sistema no navegador.
:iniciar
node.exe launch.js
if errorlevel 1 pause
exit /b %errorlevel%

:sem_node
echo Node.js nao foi encontrado. Instale o Node.js LTS (20 ou mais recente).
pause
exit /b 1

:sem_npm
echo npm nao foi encontrado. Reinstale o Node.js com npm.
pause
exit /b 1

:falha
echo Nao foi possivel preparar as dependencias. Verifique a conexao com a internet.
pause
exit /b 1
