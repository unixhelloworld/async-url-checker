# Сервис асинхронной проверки списка URL

Тестовое задание: Fullstack Node.js / TypeScript. REST API для асинхронной проверки
доступности списка URL (HTTP HEAD) и React-приложение для работы с этим API.

## Стек

- **Бэкенд**: Node.js, TypeScript, Express, in-memory хранилище (без БД)
- **Фронтенд**: React 19, TypeScript, Vite, Zustand (стейт-менеджер)
- **Docker**: Dockerfile для каждого сервиса + docker-compose

## Структура репозитория

```
.
├── server/          # Express + TypeScript REST API
│   └── src/
│       ├── jobs/          # роуты, бизнес-логика, in-memory store, обработчик URL
│       ├── middleware/    # обработка ошибок
│       ├── app.ts
│       └── index.ts
├── client/          # React + TypeScript SPA
│   └── src/
│       ├── api/           # слой работы с API (fetch-обёртки)
│       ├── store/          # глобальное состояние (Zustand)
│       ├── components/     # JobForm, JobList, JobDetail, StatusBadge
│       └── App.tsx
└── docker-compose.yml
```

## Запуск в режиме разработки

Требуется Node.js 20+.

```bash
# 1. Бэкенд (порт 4000)
cd server
npm install
npm run dev

# 2. Фронтенд (порт 5173), в отдельном терминале
cd client
npm install
npm run dev
```

Открыть [http://localhost:5173](http://localhost:5173). Vite проксирует запросы
`/api/*` на `http://localhost:4000` (см. `client/vite.config.ts`), так что для
локальной разработки CORS настраивать не нужно.

## Запуск через Docker

```bash
docker compose up --build
```

- Фронтенд (nginx, отдаёт статику и проксирует `/api` на бэкенд): [http://localhost:8080](http://localhost:8080)
- Бэкенд API напрямую: [http://localhost:4000](http://localhost:4000)

## API

### `POST /api/jobs`
Создаёт задание.

```json
{ "urls": ["https://example.com", "https://another-site.com"] }
```

`urls` должен быть непустым массивом непустых строк, каждая должна быть валидным
`http(s)` URL, иначе ответ `400`. При успехе возвращается `201` и `{ "jobId": "..." }`,
обработка URL стартует в фоне сразу после создания задания.

### `GET /api/jobs`
Список заданий, сначала новые: `id`, `createdAt`, `status`, `total`,
`successCount`, `errorCount`.

### `GET /api/jobs/:id`
Детали задания: список URL со статусами (`pending` / `in_progress` /
`success` / `error` / `cancelled`), HTTP-статусом, сообщением об ошибке,
временем начала/окончания и длительностью обработки, плюс `progress`
(`processed`/`total`). Возвращает `404`, если задания с таким id нет.

### `DELETE /api/jobs/:id`
Отменяет задание. Статус задания и всех ещё не начатых URL становится
`cancelled`, уже запущенные HEAD-запросы доигрывают и сохраняют свой
результат. `404`, если задание не найдено, `409`, если оно уже в конечном
статусе.

## Обработка URL

- HTTP `HEAD`-запрос на каждый URL, таймаут 10 секунд
- Перед сохранением результата случайная задержка 0–10 секунд
- Не более 5 одновременных запросов на одно задание (пул воркеров в
  `server/src/jobs/url-checker.ts`)
- Несколько заданий обрабатываются параллельно и независимо друг от друга
- URL получает статус `success`, если ответ пришёл с кодом < 400, иначе
  `error` (в том числе при сетевых ошибках и таймауте)
