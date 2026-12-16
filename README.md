# LAB1_Skosar_WebAPI

Учебный Web API и Angular-клиент для учёта шкафов управления, кабельных линий и результатов осмотра.

## Запуск

Нужны .NET 8 SDK, Node.js 26 и npm. Запустите API из корня проекта:

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
dotnet run --project .\LAB1_Skosar_WebAPI.csproj --no-launch-profile -- --urls http://localhost:5087
```

В другом терминале запустите клиент:

```powershell
Set-Location .\frontend
npm start
```

Откройте http://localhost:4200. Angular dev-server перенаправляет запросы `/api` на API по адресу `http://localhost:5087`. Для production-сборки из папки `frontend` выполните `npm run build`.

## Клиентская часть

Подробные инструкции приведены в [frontend/README.md](./frontend/README.md). Клиент поддерживает маршрутизацию, вход в демонстрационный режим, списки шкафов/кабелей/осмотров, CRUD, валидацию форм, поиск, сортировку, табличный и карточный вид, загрузку фотографии и все пять API-отчётов.

Форма входа является демонстрационной: серверная авторизация в API не настроена. Все данные API находятся в памяти и сбрасываются после перезапуска backend.
