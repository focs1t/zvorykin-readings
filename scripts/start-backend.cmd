@echo off
cd /d "%~dp0.."
echo Запуск Spring Boot на http://localhost:8080
echo Остановка: Ctrl+C
mvn spring-boot:run
