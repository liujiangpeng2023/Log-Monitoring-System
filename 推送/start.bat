@echo off
chcp 65001 >nul
echo 🚀 启动日志监控系统 (开发模式)
echo ================================

REM 检查Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ 请先安装Node.js
    pause
    exit /b 1
)

REM 安装依赖
if not exist "node_modules" (
    echo 📦 安装依赖包...
    npm install
)

REM 启动服务器
echo 🌐 启动服务器...
echo 访问地址: http://localhost:5555
echo 按 Ctrl+C 停止服务
echo ================================

node simple_server.js