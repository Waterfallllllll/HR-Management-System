# Технологический стек

Документ фиксирует технологии HR Management System и границу того, что устанавливать не нужно. Реализация выполняется в существующем приложении `my-app`. Новый каркас проекта не создаётся.

Связанные документы: [ТЗ](./TZ.md), [архитектура](./architecture.md), [дизайн](./Design.md).

## Уже установлено

Эти версии есть в `my-app/package.json`. Их не понижать и не заменять.

| Пакет | Версия | Роль |
| --- | --- | --- |
| `next` | 16.5.1 | App Router, Route Handlers, Server Actions, `proxy.ts` |
| `react`, `react-dom` | 19.3.1 | UI |
| `typescript` | ^5 | Типизация всего кода |
| `tailwindcss` | 4.3.3 | Утилитарные стили. Конфигурация CSS-first: `@import "tailwindcss"` в `app/globals.css` |
| `@tailwindcss/turbopack` | 4.3.3 | Интеграция Tailwind с Turbopack |
| `eslint`, `eslint-config-next` | ^10 и 16.5.1 | Линт |

Стартовый шаблон сейчас подключает шрифт Geist и тёмную схему `prefers-color-scheme`. При реализации это заменяется на Inter и светлую тему из [Design.md](./Design.md). Отдельный `tailwind.config.js` для Tailwind 4 не добавлять, пока CLI shadcn сам его не создаст.

## Установить для MVP

Ставить только этот список. Версии — актуальные стабильные на момент реализации, без даунгрейда Next.js и React.

### Интерфейс

| Пакет | Зачем |
| --- | --- |
| shadcn/ui (CLI `shadcn`) | Копируемые компоненты в `components/ui`. Инициализация из `my-app`: `npx shadcn@latest init`. CLI сам определяет Tailwind 4 и записывает CSS-переменные в `app/globals.css` |
| `lucide-react` | Иконки. Другой набор иконок не подключать |
| `react-hook-form` | Состояние форм |
| `zod` | Схемы, общие для клиента и сервера |
| `@hookform/resolvers` | Связка React Hook Form и Zod через `zodResolver` |
| `recharts` | Два графика на дашборде. Подключать вместе с компонентом chart из shadcn, если CLI тянет его как обёртку |
| `class-variance-authority`, `clsx`, `tailwind-merge` | Ставятся как зависимости shadcn. Отдельно в бизнес-код не тащить новые утилиты классов |

Компоненты shadcn, которые нужны экранам из ТЗ:

`sidebar`, `button`, `input`, `textarea`, `label`, `select`, `form`, `card`, `badge`, `table`, `dialog`, `alert-dialog`, `dropdown-menu`, `sheet`, `separator`, `skeleton`, `sonner`, `popover`, `calendar`, `tabs`, `avatar`, `tooltip`, `chart`.

Команда добавления — через `npx shadcn@latest add`. Не копировать компоненты вручную из старых примеров под Tailwind 3.

### Данные и сервер

| Пакет | Зачем |
| --- | --- |
| `prisma` (dev) и `@prisma/client` | ORM, миграции, клиент. Мажорная линия — Prisma ORM 7, если её ставит актуальный `prisma init` |
| `@prisma/adapter-pg` и `pg` | Драйвер PostgreSQL. В актуальной документации Prisma клиент создаётся через адаптер `PrismaPg` |
| `dotenv` | Чтение `.env` в seed и конфиге Prisma |
| `tsx` (dev) | Запуск `prisma/seed.ts` |
| `resend` | Письма после активации сотрудника, решения по отпуску и завершения увольнения |

Prisma подключать так, как генерирует установленный CLI:

- модели, поля, связи и индексы из раздела 12 [ТЗ](./TZ.md) не менять;
- если CLI создаёт `prisma.config.ts` и забирает строку подключения туда, в `schema.prisma` остаётся `provider = "postgresql"` без второй, конфликтующей копии URL;
- в `prisma.config.ts` URL — `process.env.DATABASE_URL`, не `env("DATABASE_URL")`. `prisma generate` базу не открывает и должен проходить в CI без `.env`. Миграции по-прежнему требуют переменную;
- если CLI ожидает `url = env("DATABASE_URL")` в блоке `datasource`, использовать этот вариант;
- клиент — один синглтон в `lib/db/prisma.ts`. Для адаптера это `new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) })` и импорт из пути, который указал generator (`output`).

База: PostgreSQL 16 или новее. Локальный сервер или любой совместимый хост. Docker, docker-compose и облачная привязка в состав решения не входят.

### Проверка

Vitest 5 запускает три проекта из `vitest.config.mts`. `npm test` гоняет все. Отдельные команды запускают один слой. Браузерный раннер не ставится: компонентные тесты идут в jsdom.

| Пакет | Версия | Зачем |
| --- | --- | --- |
| `vitest` (dev) | ^5.1.2 | Запуск тестов. Уже был в проекте |
| `@vitejs/plugin-react` (dev) | ^6.3.1 | JSX в компонентных тестах |
| `jsdom` (dev) | ^31.2.0 | DOM для компонентов. Нужен Node.js 24.15 или новее |
| `@testing-library/react` (dev) | ^16.3.3 | Рендер компонентов так, как их находит пользователь |
| `@testing-library/dom` (dev) | ^10.4.2 | Запросы к DOM. Зависимость Testing Library |
| `@testing-library/user-event` (dev) | ^14.6.15 | Клик и ввод в компонентных тестах |

| Команда | Что запускает |
| --- | --- |
| `npm test` | Все три проекта. Эту команду требует NFR-10 |
| `npm run test:unit` | Чистые функции в `lib/**/*.test.ts`: дни отпуска, пересечения, статусы |
| `npm run test:integration` | Сервисы отпуска, оформления и увольнения на памяти транзакции, `proxy` и GET обзора и журнала |
| `npm run test:component` | Форма заявки, кнопки решения, форма входа и бейдж статуса |

Интеграционные тесты не поднимают PostgreSQL и не читают `.env`. Компонентные тесты не открывают браузер. Сценарии раздела 16 ТЗ по экранам остаются ручными. Отдельный e2e-раннер (Playwright, Cypress) не ставить.

## Как используется Next.js 16

Опора — документация установленного пакета (`my-app/node_modules/next/dist/docs`) и контракт ТЗ.

| Механизм | Решение для этого проекта |
| --- | --- |
| App Router | Все страницы в `app/`. Pages Router не использовать |
| Server Components | Страницы читают сервисы `lib/hr` на сервере и передают в клиентские графики уже готовые данные |
| Server Actions | Все мутации из форм. Файл с директивой `"use server"` в начале. После записи — `revalidatePath` по списку из ТЗ. Бизнес-ошибки возвращаются объектом `{ ok: false }`, а не исключением |
| Route Handlers | Только `GET` в `app/api/**/route.ts`. Тонкие обёртки над теми же сервисами. `params` в обработчике — `Promise` |
| `proxy.ts` | Файл в корне `my-app`, рядом с `app`. В Next.js 16 это преемник Middleware. Файл `middleware.ts` не создавать. Proxy только редиректит по cookie и не считается проверкой прав: каждое действие и каждый GET повторно проверяют сессию |
| `loading.tsx`, `error.tsx`, `not-found.tsx` | Состояния загрузки и ошибки сегмента `(app)` |
| Шрифт | `next/font/google`, семейство Inter, subsets `latin` и `cyrillic` |

Кэш `use cache` и Cache Components в MVP не включать: данные HR должны быть свежими после каждого действия. Инвалидация — точечный `revalidatePath`.

## Переменные окружения

Файл `my-app/.env.example` коммитится. `my-app/.env` не коммитится.

| Переменная | Назначение |
| --- | --- |
| `DATABASE_URL` | Строка PostgreSQL |
| `SESSION_SECRET` | Секрет HMAC сессии, не короче 32 символов |
| `DEMO_HR_EMAIL` | Почта единственного пользователя, по умолчанию `kira.sokolova@northwind.example` |
| `DEMO_HR_PASSWORD` | Пароль демо-входа. Seed хеширует его и падает, если переменной нет |
| `RESEND_API_KEY` | Ключ Resend. Пустое значение — штатный режим: письмо не отправляется, операция HR сохраняется |
| `HR_FROM_EMAIL` | Адрес отправителя, по умолчанию `Northwind HR <hr@northwind.example>` |

## Что не добавлять

Для MVP нет задачи, которую эти инструменты решают:

- Redis, Kafka, очереди, фоновые воркеры;
- микросервисы, отдельный Express-сервер, tRPC, GraphQL;
- NextAuth, Clerk, Auth.js и любой другой пакет аутентификации: одна демо-сессия на `crypto.scrypt` и HMAC из стандартной библиотеки Node;
- bcrypt и другие пакеты хеширования;
- `date-fns`, Day.js, Luxon: календарные даты считаются в `lib/hr/dates.ts`;
- UI-кит помимо shadcn, вторая библиотека графиков, тёмная тема, i18n-фреймворк;
- хранение файлов, S3, генерация PDF, платёжные и кадровые интеграции;
- Elasticsearch, Prisma Accelerate, Prisma Studio как часть продукта.

Журнал аудита пишется в PostgreSQL в том же запросе, что и изменение. Письмо уходит после коммита транзакции, в том же HTTP-запросе. Отдельная очередь для этого не нужна.
