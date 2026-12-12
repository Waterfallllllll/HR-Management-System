# Техническое задание: HR Management System

| | |
| --- | --- |
| Продукт | Внутренняя панель HR для вымышленной компании Northwind Labs |
| Код | Существующий проект `my-app` (Next.js 16.5.1). Второй каркас не создавать |
| Документы | [Архитектура](./architecture.md), [стек](./tech-stack.md), [дизайн](./Design.md) |
| Статус | К реализации. Этот документ — источник функциональных и архитектурных решений |
| Дата | 12 декабря 2026 |

Разработчик реализует приложение по этому ТЗ, не выбирая заново статусы, правила отпуска, состав страниц и способ записи данных. Если деталь не описана, она не входит в MVP.

Язык интерфейса — английский. Идентификаторы в коде, маршруты и значения enum — английские. Тексты для человека берутся из раздела 14 и из `docs/Design.md`.

## 1. Описание проекта и цели

HR-специалист уходит в декрет. Повседневные операции сейчас делаются вручную: карточка нового человека, список дел на оформление, заявки на отпуск, чек-лист увольнения. Нужно одно веб-приложение, в котором эти три процесса проходят с проверками и автоматическими следствиями, а необратимый итог подтверждает человек.

Цели MVP:

1. HR заводит сотрудника один раз и сразу получает чек-лист оформления.
2. HR создаёт и решает заявки на отпуск; система сама считает дни, ловит пересечения и двигает остаток.
3. HR запускает увольнение и ведёт чек-лист; система меняет статус сотрудника только после подтверждения.
4. На обзоре видно, что в компании ещё не закрыто.

Приложение не считает зарплату к выплате, не выпускает юридические документы, не отзывает доступы во внешних системах и не ведёт личные кабинеты сотрудников.

Пользователь MVP один: HR-администратор Кира Соколова. Сотрудники в базе — карточки, а не учётные записи.

## 2. Функциональные требования

Идентификаторы `FR-*` используются в плане тестирования и критериях готовности.

### Общее

| ID | Требование |
| --- | --- |
| FR-01 | Вход по почте и паролю единственного пользователя. Регистрации нет |
| FR-02 | Без сессии страницы панели открываются на `/login`, а `GET /api/*` отвечает 401 |
| FR-03 | Оболочка: sidebar, header, рабочая область. Состав и вёрстка — в Design.md |
| FR-04 | Каждая мутация пишет строку в `AuditLog` в той же транзакции |
| FR-05 | Удаления сотрудников, заявок и процедур нет |

### Обзор

| ID | Требование |
| --- | --- |
| FR-10 | Четыре числа: все сотрудники; `ACTIVE`; `ONBOARDING`; заявки `PENDING` |
| FR-11 | До 5 одобренных отпусков с началом от сегодня до сегодня+30 календарных дней |
| FR-12 | Открытые оформления и увольнения с прогрессом обязательных задач |
| FR-13 | Столбцы «активные по отделам» и «одобренные дни отпуска по месяцам текущего года» считаются из базы |
| FR-14 | Последние 8 записей журнала |

«Новые» на обзоре — это статус `ONBOARDING`, а не «создан за 30 дней».

### Сотрудники и оформление

| ID | Требование |
| --- | --- |
| FR-20 | Список с поиском по имени, фамилии, почте и должности, фильтром отдела и статуса, пагинацией по 10 |
| FR-21 | Карточка: профиль, остатки, задачи оформления, заявки, процедура увольнения |
| FR-22 | Создание собирает в одной транзакции карточку, задачи из шаблона, остаток ежегодного отпуска на календарный год даты выхода и запись журнала |
| FR-23 | Редактирование профиля не меняет статус |
| FR-24 | Обязательную задачу оформления нельзя пропустить |
| FR-25 | Статус `ACTIVE` ставится только кнопкой «Finish onboarding», и только когда все обязательные задачи в `DONE` |
| FR-26 | HR может скорректировать остаток целым ненулевым числом с комментарием. Итог доступных дней не уходит ниже нуля |

### Отпуска

| ID | Требование |
| --- | --- |
| FR-30 | HR создаёт заявку за сотрудника в статусе `ACTIVE` |
| FR-31 | Система считает дни по правилам раздела 8 и сохраняет снимок в заявке |
| FR-32 | Пересечение с другой заявкой `PENDING` или `APPROVED` того же сотрудника блокирует создание |
| FR-33 | Для ежегодного отпуска проверяется остаток с учётом других заявок `PENDING` |
| FR-34 | Одобрение в транзакции повторно проверяет остаток и увеличивает `usedDays` только у ежегодного отпуска |
| FR-35 | Отклонение требует причину и остаток не меняет |
| FR-36 | Отмена одобренного ежегодного отпуска возвращает дни в остаток |
| FR-37 | Календарь месяца показывает одобренные и ожидающие заявки и корпоративные нерабочие дни |

### Увольнение

| ID | Требование |
| --- | --- |
| FR-40 | Процедуру можно начать для `ACTIVE` или `ONBOARDING`, если нет другой процедуры в статусе `IN_PROGRESS` |
| FR-41 | Создание в одной транзакции пишет процедуру, переводит сотрудника в `OFFBOARDING`, запоминает прежний статус и создаёт задачи шаблона |
| FR-42 | Будущие одобренные отпуска не отменяются. Они показаны в задаче «Review future leave» |
| FR-43 | Задача про доступы отмечается человеком. Внешние системы приложение не вызывает |
| FR-44 | «Complete offboarding» доступно, когда все обязательные задачи `DONE`, и после подтверждения ставит сотруднику `TERMINATED` и дату увольнения |
| FR-45 | «Cancel offboarding» доступно, пока она `IN_PROGRESS`, и возвращает сотруднику прежний статус |

### Журнал и письма

| ID | Требование |
| --- | --- |
| FR-50 | Журнал только для чтения, 20 строк на страницу, фильтр по типу сущности |
| FR-51 | Письма ставятся в очередь на активацию сотрудника, одобрение отпуска, отклонение отпуска и завершение увольнения |
| FR-52 | Сбой или отсутствие ключа Resend не откатывает операцию HR |

## 3. Нефункциональные требования

| ID | Требование |
| --- | --- |
| NFR-01 | Один процесс Next.js и одна база PostgreSQL. Фоновых воркеров нет |
| NFR-02 | Бизнес-правила живут в `lib/hr` и вызываются и из Server Actions, и из Route Handlers. В компонентах правил нет |
| NFR-03 | Ввод с клиента повторно проверяется Zod на сервере |
| NFR-04 | Многошаговая запись идёт через `prisma.$transaction`. Частичное сохранение карточки без задач недопустимо |
| NFR-05 | Даты отпуска и выхода — календарные даты без сдвига часового пояса. В интерфейсе и API формат `YYYY-MM-DD`. В PostgreSQL — тип `DATE` |
| NFR-06 | Списки на демо-данных открываются без ручной перезагрузки после мутации: Server Action вызывает `revalidatePath` |
| NFR-07 | Светлая тема, клавиатурный фокус, подписи полей, английские тексты ошибок из раздела 14 |
| NFR-08 | Адаптив: от 1024px постоянный sidebar; ниже — sheet. Горизонтальный скролл страницы на 1280px не нужен |
| NFR-09 | Секреты только в `.env`. В репозитории лежит `.env.example` |
| NFR-10 | Модульные тесты на чистые функции дней, пересечений и переходов статусов запускаются командой `npm test` |

Числовые бюджеты производительности, SLA и мультиязычность не задаются. Ориентир приёмки — локальная работа на демо-данных из раздела 15 без ручных правок базы.

## 4. Пользовательские роли

В MVP одна роль: `ADMIN`. В интерфейсе она называется HR.

Кира Соколова может всё, что перечислено в FR. Отдельных прав на отделы нет. Поле «ответственный» у задачи — подпись `HR`, `IT` или `MANAGER`, а не второй пользователь. Отмечает задачи она же.

Вне MVP, и в этой версии не делается:

- роль сотрудника и личный кабинет;
- регистрация, восстановление пароля, приглашения;
- переключение ролей;
- матрица прав и разграничение по отделам.

Проверка доступа в MVP бинарная: сессия HR есть, либо запрос отвергнут. Код `403` зарезервирован и в интерфейсе не используется, потому что второй роли нет.

## 5. Пользовательские сценарии

Во всех сценариях, кроме входа, сессия уже есть. Тексты ошибок — из раздела 14.

### UF-1. Вход

1. HR открывает `/`.
2. Сессии нет, `proxy.ts` отправляет на `/login`.
3. HR вводит почту и пароль демо-пользователя.
4. Сервер сверяет пароль с хешем `scrypt`. При несовпадении поле не указывает, что именно неверно.
5. Сервер ставит cookie `hr_session` и открывает обзор.
6. Повторный заход на `/login` при живой сессии возвращает на `/`.

### UF-2. Оформление нового сотрудника

1. HR открывает «Новый сотрудник» и заполняет карточку.
2. Клиент показывает ошибки Zod до отправки.
3. Сервер проверяет те же правила и уникальность почты.
4. В одной транзакции появляются сотрудник в статусе `ONBOARDING`, шесть задач шаблона, остаток ежегодного отпуска и запись журнала.
5. HR попадает на карточку, вкладка «Оформление» показывает «0 из 5 обязательных».
6. HR отмечает обязательные задачи готовыми. Необязательную можно пропустить.
7. Когда обязательные задачи закрыты, появляется «Завершить оформление».
8. HR подтверждает диалог. Статус становится `ACTIVE`. В очередь письма встаёт приветствие на почту сотрудника.
9. До этого подтверждения статус сам не меняется, даже если задачи уже готовы.

### UF-3. Заявка на отпуск, которая не проходит

1. HR создаёт ежегодный отпуск на даты, которые пересекают уже одобренный отпуск того же человека.
2. Система не записывает заявку и показывает ошибку пересечения.
3. HR меняет даты на свободные, но объём больше остатка с учётом других ожидающих ежегодных заявок этого года.
4. Заявка снова не записывается.

### UF-4. Одобрение отпуска

1. HR создаёт корректную ежегодную заявку. Статус `PENDING`, остаток ещё не уменьшен, дни уже посчитаны и сохранены.
2. Календарь показывает эти даты контуром.
3. HR открывает заявку и подтверждает одобрение.
4. Транзакция снова проверяет остаток и пересечения, ставит `APPROVED`, увеличивает `usedDays` на сохранённое число дней, пишет журнал и очередь письма.
5. Календарь рисует даты заливкой. На карточке сотрудника доступный остаток меньше на это число.

### UF-5. Отклонение и отмена

1. HR отклоняет ожидающую заявку и обязан ввести причину. Остаток не меняется.
2. HR отменяет уже одобренный ежегодный отпуск и подтверждает возврат дней. `usedDays` уменьшается на `countedDays` этой заявки.

### UF-6. Увольнение

1. HR выбирает активного сотрудника. Если у него есть одобренный отпуск в будущем, форма показывает этот список и прямо говорит, что система его не снимет.
2. После подтверждения сотрудник в статусе `OFFBOARDING`, процедура `IN_PROGRESS`, в чек-листе шесть задач.
3. Новую заявку на отпуск для него создать нельзя.
4. HR отмечает задачи. Задачу про доступы закрывает сам, приложение никуда не ходит.
5. Пока обязательные задачи не готовы, кнопка завершения неактивна и перечисляет, что осталось.
6. HR подтверждает завершение. Сотрудник `TERMINATED`, на карточку записана дата увольнения из процедуры, письмо поставлено в очередь.
7. Если вместо завершения HR отменяет процедуру, сотрудник возвращается в статус, который был до неё, задачи процедуры становятся `CANCELLED`.

### UF-7. Обзор после операций

1. HR открывает `/`.
2. Числа, ближайшие отпуска, прогресс процессов и последние строки журнала совпадают с только что сохранёнными данными.
3. Графики строятся по этим данным, а не по константам в компоненте.

## 6. Структура страниц и маршрутов

Группа маршрутов `(app)` в URL не входит. Общий layout этой группы — оболочка. `/login` использует корневой layout без sidebar.

| Маршрут | Страница |
| --- | --- |
| `/login` | Вход |
| `/` | Обзор |
| `/employees` | Список сотрудников |
| `/employees/new` | Создание |
| `/employees/[id]` | Карточка. Вкладка в query `?tab=profile\|onboarding\|leave\|offboarding`, по умолчанию `profile` |
| `/employees/[id]/edit` | Редактирование профиля |
| `/onboarding` | Очередь оформления |
| `/leaves` | Список заявок |
| `/leaves/new` | Создание заявки. Необязательный query `employeeId` |
| `/leaves/[id]` | Карточка заявки |
| `/leaves/calendar` | Календарь. Query `month=YYYY-MM`, по умолчанию текущий месяц |
| `/offboarding` | Список процедур |
| `/offboarding/new` | Новая процедура. Необязательный query `employeeId` |
| `/offboarding/[id]` | Карточка процедуры |
| `/audit` | Журнал |

Несуществующий id показывает `not-found` сегмента. Редактирование сотрудника в статусе `OFFBOARDING` или `TERMINATED` не рендерит форму: сервер перенаправляет на карточку.

Query списков:

| Страница | Параметры | Размер страницы | Порядок |
| --- | --- | --- | --- |
| `/employees` | `q`, `status`, `departmentId`, `page` | 10 | `lastName`, `firstName` |
| `/leaves` | `employeeId`, `type`, `status`, `from`, `to`, `page` | 10 | `createdAt` по убыванию |
| `/offboarding` | `status`, `page` | 10 | сначала `IN_PROGRESS` по дате увольнения, затем остальные по `createdAt` |
| `/audit` | `entityType`, `page` | 20 | `createdAt` по убыванию |
| `/onboarding` | — | все открытые | `startDate`, затем фамилия |

Фильтр дат отпуска включает заявку, если её диапазон пересекается с `[from, to]`.

## 7. Интерфейс страниц

Пиксели, цвета, состав оболочки, пустые состояния и диалоги — в [Design.md](./Design.md). Здесь — поведение, чтобы его нельзя было прочитать двумя способами.

### Вход

Форма почты и пароля. Успех ведёт на `/` или на относительный путь из query `next`, если он начинается с `/` и не содержит `//`. Иначе на `/`.

### Обзор

Карточки метрик — ссылки на уже отфильтрованные списки из Design.md. Ближайшие отпуска включают только `APPROVED`. Открытые процессы: процедуры `IN_PROGRESS` и сотрудники `ONBOARDING`. Прогресс — доля обязательных задач в `DONE`. График отделов считает сотрудников `ACTIVE`. График отпусков раскладывает `countedDays` одобренных заявок по месяцам дат, которые вошли в подсчёт, за год сегодняшней даты. Заявка, начавшаяся в декабре и захватившая январь, в MVP невозможна: диапазон внутри одного календарного года.

### Список и форма сотрудника

Поиск уходит на сервер отправкой формы и меняет query. Пустая строка фильтра в query не пишется. Зарплата в таблице и в карточке форматируется как USD без дробной части, если копеек нет.

Форма создания и редактирования:

| Поле | Правило |
| --- | --- |
| Имя, фамилия | 1–50 символов, буквы Unicode, пробел, апостроф, дефис |
| Почта | формат email, до 120 символов, уникальна без учёта регистра, в базе хранится в нижнем регистре |
| Телефон | пусто или 7–20 символов из цифр, пробела, `+`, `-`, скобок |
| Должность | 2–80 символов |
| Отдел | существующий `departmentId` |
| Зарплата | число больше 0 и не больше 10 000 000, не больше 2 знаков после запятой |
| Дата выхода | обязательна, не раньше чем год назад от сегодня и не позже чем через год |

На создании нет поля статуса. На редактировании нет статуса и, если статус уже не `ONBOARDING`, нет смены даты выхода.

### Карточка сотрудника

Кнопки шапки зависят от статуса так, как задано в Design.md. «New request» видна только у `ACTIVE`. «Start offboarding» — у `ACTIVE` и `ONBOARDING`.

Вкладка оформления показывает задачи в `sortOrder`. Команды строки: «Start» (`TODO` или `DONE` → `IN_PROGRESS`), «Done» (→ `DONE`), «Skip» (только необязательная, не из `DONE` → `SKIPPED`). Вернуть `SKIPPED` в `TODO` можно. После `ACTIVE` задачи остаются на экране, команды скрыты. После перехода в `OFFBOARDING` команды оформления тоже скрыты.

Кнопка завершения оформления активна только при статусе `ONBOARDING` и нуле незакрытых обязательных задач. Иначе подпись перечисляет названия оставшихся обязательных задач.

Диалог корректировки остатка: год, для которого строка `LeaveBalance` уже есть; целое число от −365 до 365, кроме нуля; комментарий от 3 до 300 символов.

### Очередь оформления

Только `ONBOARDING`. Бейдж «Ready to activate», если незакрытых обязательных задач нет. Карточка ведёт на `/employees/{id}?tab=onboarding`.

### Отпуска

В селекте сотрудника на форме заявки только `ACTIVE`. Типы: `ANNUAL` «Annual», `SICK` «Sick», `UNPAID` «Unpaid», `OTHER` «Other». Комментарий до 500 символов, для `OTHER` обязателен и не короче 3 символов.

Пока обе даты выбраны, под полями показывается предварительный подсчёт той же функцией `countLeaveDays`. Рядом слово «Estimate». В базу пишется результат сервера.

На карточке заявки кнопки:

| Статус заявки | Действия |
| --- | --- |
| `PENDING` | Одобрить; отклонить с причиной 3–300 символов |
| `APPROVED`, сотрудник не `TERMINATED` | Отменить отпуск |
| `REJECTED`, `CANCELLED` | Только чтение и текст решения |

### Календарь

Сетка с понедельника. Источник — сервис месяца, не набор заявок, отфильтрованный в браузере из полного списка. В ячейке не больше двух имён, дальше «+N». Ссылка имени ведёт на заявку.

### Увольнение

Селект сотрудника: `ACTIVE` и `ONBOARDING` без открытой процедуры. Дата увольнения не раньше даты выхода и не позже чем через год от сегодня. Причина `RESIGNATION` «Resignation», `MUTUAL` «Mutual agreement», `CONTRACT_END` «Contract end», `OTHER` «Other». Комментарий обязателен для `OTHER`, длина 3–500.

На карточке процедуры команды задач такие же, как у оформления, пока статус `IN_PROGRESS`. В `COMPLETED` и `CANCELLED` меню команд нет. Кнопка завершения активна только если все обязательные задачи `DONE`. Кнопка отмены процедуры видна только в `IN_PROGRESS`.

### Журнал

Фильтр `entityType`: пусто, `Employee`, `LeaveRequest`, `OffboardingRecord`. Событие показывается английской подписью из раздела 14, не именем enum.

## 8. Бизнес-логика трёх процессов

### 8.1. Статусы сотрудника

```mermaid
stateDiagram-v2
  [*] --> ONBOARDING: карточка создана
  ONBOARDING --> ACTIVE: HR подтвердил завершение оформления
  ONBOARDING --> OFFBOARDING: HR начал увольнение
  ACTIVE --> OFFBOARDING: HR начал увольнение
  OFFBOARDING --> ACTIVE: HR отменил процедуру, прежний статус был ACTIVE
  OFFBOARDING --> ONBOARDING: HR отменил процедуру, прежний статус был ONBOARDING
  OFFBOARDING --> TERMINATED: HR подтвердил завершение
```

Прямого редактирования статуса нет. `TERMINATED` обратно не переводится.

### 8.2. Оформление

Шаблон `ONBOARDING_TEMPLATE` в `lib/hr/templates.ts`. При создании задачи копируются в строки. Позднейшее изменение файла не переписывает старые задачи.

| sortOrder | key | Название | Ответственный | Обязательна | Срок: дата выхода + N дней |
| --- | --- | --- | --- | --- | --- |
| 1 | contract | Prepare the employment contract | HR | да | 0 |
| 2 | workspace | Add to work channels and the org chart | HR | да | 0 |
| 3 | equipment | Issue equipment | IT | да | 1 |
| 4 | access | Grant access to company systems | IT | да | 1 |
| 5 | intro | Run the intro briefing | MANAGER | да | 2 |
| 6 | buddy | Assign a buddy | MANAGER | нет | 5 |

Описание у задачи `access`: «Mark this when access has been granted. The app does not create accounts.»

Срок считается календарным сдвигом даты выхода, включая выходные. Если срок раньше сегодня и задача не `DONE` и не `SKIPPED`, в интерфейсе она просрочена. На переход статуса просрочка не влияет.

Переходы задачи: `TODO` ↔ `IN_PROGRESS` ↔ `DONE`, и `TODO` → `DONE` сразу. `SKIPPED` только если `required = false`. `CANCELLED` у задач оформления в MVP не используется.

Остаток при создании: одна строка `LeaveBalance` на календарный год `startDate`, `leaveType = ANNUAL`, `entitledDays = 20`, `usedDays = 0`, `adjustmentDays = 0`.

Доступно = `entitledDays + adjustmentDays - usedDays`. Поле в базе не хранится.

Допущение MVP, не норма закона: год найма даёт все 20 дней, без пропорции от даты выхода. Переноса остатка на следующий год нет. Строка следующего года создаётся лениво, когда первая заявка или корректировка обращается к этому году, с теми же 20 днями.

### 8.3. Отпуска

Политика компании Northwind Labs лежит в `lib/hr/policy.ts` и может быть изменена в коде без миграции правил по отделам. Это внутренние правила вымышленной компании для демо, а не модель трудового кодекса.

| Параметр | Значение MVP |
| --- | --- |
| Валюта зарплаты | USD, годовая сумма |
| Выходные | суббота и воскресенье |
| Ежегодный отпуск | 20 рабочих дней на календарный год |
| Перенос | 0 |
| Доли дня | нет |
| Типы, которые тратят остаток | только `ANNUAL` |
| Типы, из которых вычитаются выходные и корпоративные нерабочие дни | `ANNUAL`, `UNPAID`, `OTHER` |
| Больничный | каждый календарный день диапазона, включая выходные и корпоративные нерабочие дни |
| Диапазон | внутри одного календарного года. Иначе ошибка, две заявки отдельно |
| Ожидающая заявка | остаток не уменьшает, но резервирует дни при проверке новой ежегодной заявки |

Корпоративные нерабочие дни — таблица `Holiday`. В MVP их три, они задаются seed-скриптом, экрана редактирования нет:

| Дата | Название |
| --- | --- |
| 2026-12-25 | Company winter day off |
| 2026-12-26 | Company winter day off |
| 2027-01-01 | Company New Year day off |

Функция `countLeaveDays(start, end, type, holidays)`:

1. Берёт каждую дату от `start` до `end` включительно.
2. Для `SICK` возвращает число этих дат.
3. Для остальных возвращает число дат, которые не выходные и не лежат в `Holiday`.
4. Если результат 0, заявка не создаётся.

Пример, на котором принимается функция. Одобренный отпуск Джона Хейла с 2026-12-21 по 2026-12-30. 21–24 декабря рабочие, 25-е корпоративный нерабочий, 26–27 выходные, 28–30 рабочие. В `countedDays` записывается 7. День 26 декабря и выходной, и корпоративный, в ежегодный отпуск не входит один раз.

Проверки создания, по порядку. Первая неудача возвращает одну ошибку:

1. Сессия HR.
2. Zod.
3. Сотрудник существует и `ACTIVE`.
4. `endDate >= startDate`.
5. Год начала равен году конца.
6. `startDate >= employee.startDate`.
7. `countedDays >= 1`.
8. Нет другой заявки этого сотрудника в `PENDING` или `APPROVED`, у которой диапазоны пересекаются. Пересечение: `startA <= endB` и `startB <= endA`. Тип второй заявки любой. `REJECTED` и `CANCELLED` не мешают.
9. Для `ANNUAL`: `countedDays <= available - pendingDays`, где `pendingDays` — сумма `countedDays` других заявок `ANNUAL` + `PENDING` того же сотрудника и того же года.

Одобрение, одна транзакция:

1. Заявка существует и всё ещё `PENDING`.
2. Сотрудник всё ещё `ACTIVE`.
3. Повторить проверку пересечения, не считая эту заявку.
4. Для `ANNUAL` снова прочитать остаток: `countedDays <= available`. Чужие `PENDING` на этом шаге уже не вычитаются: в остаток попадает только одобряемая заявка.
5. Для `ANNUAL` увеличить `usedDays` на `countedDays`.
6. Поставить `APPROVED`, `decidedById`, `decidedAt`.

Отклонение меняет только статус, причину, автора и время решения.

Отмена `APPROVED`:

1. Сотрудник не `TERMINATED`.
2. Для `ANNUAL` уменьшить `usedDays` на `countedDays`, но не ниже нуля. Если снимок больше `usedDays`, операция отвергается кодом `BALANCE_CORRUPT` и ничего не пишет.
3. Статус `CANCELLED`.

Отмена `PENDING` остаток не трогает. Редактирования дат у созданной заявки нет: ошибочную отменяют и создают заново.

Корректировка остатка меняет `adjustmentDays` на введённую дельту. Отклоняется, если после неё доступные дни стали бы отрицательными.

### 8.4. Увольнение

Шаблон `OFFBOARDING_TEMPLATE`:

| sortOrder | key | Название | Ответственный | Обязательна |
| --- | --- | --- | --- | --- |
| 1 | equipment-return | Collect company equipment | IT | да |
| 2 | handover | Hand over responsibilities | MANAGER | да |
| 3 | revoke-access | Revoke access to company systems | IT | да |
| 4 | documents | Prepare HR documents | HR | да |
| 5 | future-leave | Review future leave | HR | да |
| 6 | exit-interview | Hold an exit interview | HR | нет |

Описание `revoke-access`: «Mark this when access has been revoked. The app does not turn anything off.»

Описание `future-leave` при создании дополняется числом одобренных заявок этого сотрудника с `startDate >= сегодня`. Число может быть нулём. Задача всё равно обязательна: HR подтверждает, что список просмотрен.

Создание:

1. Сотрудник в `ACTIVE` или `ONBOARDING`.
2. Нет процедуры этого сотрудника в `IN_PROGRESS`.
3. Дата увольнения не раньше даты выхода.
4. Транзакция: процедура `IN_PROGRESS`, `previousEmployeeStatus` = текущий статус, сотрудник становится `OFFBOARDING`, задачи из шаблона, журнал.

Завершение после подтверждения, одна транзакция:

1. Процедура `IN_PROGRESS`, все обязательные задачи `DONE`.
2. Сотрудник `TERMINATED`, `terminationDate` = дата из процедуры.
3. Процедура `COMPLETED`, `completedAt = now()`.
4. Открытые заявки `PENDING` этого сотрудника становятся `CANCELLED` с причиной «Employee was terminated before the request was decided». Одобренные заявки не меняются и дни не возвращаются.

Отмена процедуры, одна транзакция:

1. Статус `IN_PROGRESS`.
2. Сотрудник возвращается в `previousEmployeeStatus`. `terminationDate` сотрудника не заполнялся и остаётся пустым.
3. Задачи, которые ещё не `DONE`, становятся `CANCELLED`. Уже `DONE` остаются `DONE`: факт выполнения не стирается.
4. Процедура `CANCELLED`, `cancelledAt = now()`.

Повторное увольнение после отмены разрешено новой процедурой. После `TERMINATED` — нет.

## 9. Автоматизация

Ручное действие в последней колонке — то, без чего система сама процесс не закрывает.

| Бизнес-процесс | Действие пользователя | Автоматическое действие системы | Ручное действие |
| --- | --- | --- | --- |
| Оформление | Отправляет карточку нового сотрудника | Проверяет поля и уникальность почты; в одной транзакции создаёт карточку `ONBOARDING`, 6 задач, остаток 20 дней и журнал | Подтверждать создание отдельным шагом не нужно |
| Оформление | Отмечает задачу | Проверяет допустимый переход; обязательную не даёт пропустить; обновляет прогресс на обзоре и в очереди | Выбрать статус задачи |
| Оформление | Нажимает «Завершить оформление» | Проверяет, что обязательных незакрытых задач нет; ставит `ACTIVE`; пишет журнал; ставит письмо в очередь и пытается отправить его после коммита | Подтвердить диалог. Пока диалога нет, статус остаётся `ONBOARDING` |
| Отпуск | Отправляет заявку | Считает дни, отсекает чужой год, нулевую длину, пересечение и нехватку остатка; сохраняет `PENDING` и `countedDays` | Выбрать сотрудника, тип и даты |
| Отпуск | Одобряет заявку | В транзакции заново проверяет статус, пересечение и остаток; для ежегодного увеличивает `usedDays`; переводит в `APPROVED`; обновляет календарь; ставит письмо | Подтвердить диалог |
| Отпуск | Отклоняет заявку | Требует причину; ставит `REJECTED`; остаток не меняет; ставит письмо | Ввести причину и подтвердить |
| Отпуск | Отменяет одобренный ежегодный отпуск | Возвращает `countedDays` в остаток и ставит `CANCELLED` | Подтвердить возврат дней |
| Увольнение | Начинает процедуру | Проверяет статус человека и отсутствие другой открытой процедуры; переводит в `OFFBOARDING`; создаёт 6 задач; показывает будущие одобренные отпуска, не отменяя их | Подтвердить старт |
| Увольнение | Отмечает задачу про доступы или оборудование | Сохраняет только отметку и прогресс | Фактически забрать оборудование и отозвать доступы вне системы |
| Увольнение | Завершает процедуру | Проверяет обязательные задачи; ставит `TERMINATED` и дату; отменяет нерешённые заявки; пишет журнал и письмо | Подтвердить диалог с предупреждением, что доступы система не отзывает |
| Увольнение | Отменяет процедуру | Возвращает прежний статус сотрудника и отменяет незакрытые задачи | Подтвердить отмену |

Письмо отправляется только после успешного коммита. Порядок: транзакция создаёт `Notification` со статусом `PENDING` и фиксирует бизнес-данные; затем сервис отправки либо ставит `SENT` и `sentAt`, либо `FAILED` и текст ошибки, либо `SKIPPED`, если `RESEND_API_KEY` пуст. Исключение Resend наружу, в форму, не пробрасывается.

| Событие | Кому | Тема письма |
| --- | --- | --- |
| Активация | `employee.email` | Доступ к оформлению в Northwind Labs завершён |
| Одобрение отпуска | `employee.email` | Отпуск одобрен |
| Отклонение отпуска | `employee.email` | Отпуск не одобрен |
| Завершение увольнения | `employee.email` | Оформление увольнения завершено |

Тело письма — три-пять предложений обычным текстом: что произошло, даты, и фраза, что письмо информационное. В письме об увольнении прямо сказано, что это не отключение учётных записей. Ссылок на личный кабинет нет.

На создание карточки, смену задачи, создание заявки, отмену отпуска и старт увольнения писем нет.

## 10. Архитектура приложения

Монолит Next.js в каталоге `my-app`.

```
браузер
  → proxy.ts                проверка наличия cookie, редирект или 401
  → Server Component        чтение через lib/hr
  → Client Component        формы, графики, календарная сетка
  → Server Action           мутация, Zod, сервис, revalidatePath
  → Route Handler GET       тот же сервис, JSON
lib/hr                      правила, транзакции, журнал, очередь письма
lib/db/prisma.ts            один PrismaClient
PostgreSQL
Resend                      после коммита, необязателен для успеха операции
```

Слои:

| Слой | Можно | Нельзя |
| --- | --- | --- |
| `components/` | Разметка, вызов действий, локальный state формы | Prisma, правила остатка, смена статуса |
| `app/**/page.tsx` | Разобрать query, вызвать сервис, передать props | Считать дни отпуска заново |
| `lib/actions/` | Сессия, Zod, вызов сервиса, `revalidatePath` или `redirect` | Дублировать проверку пересечения, если она уже в сервисе |
| `lib/hr/` | Все правила раздела 8, транзакции | `redirect`, toast, компоненты |
| `app/api/` | Сессия, query, вызов сервиса, JSON | Собственные правила |

Чтение страниц идёт в сервис напрямую, без HTTP-запроса приложения к самому себе. `GET /api/*` нужен как явный контракт и для ручной проверки. Графики получают массив с сервера props-ами и сами сеть не вызывают.

Инвалидация после мутаций:

| Действие | `revalidatePath` |
| --- | --- |
| Создание сотрудника | `/`, `/employees`, `/onboarding`, `/audit` |
| Правка профиля, корректировка остатка, задачи оформления, активация | `/`, `/employees`, `/employees/{id}`, `/onboarding`, `/audit` |
| Заявка и любое решение по ней | `/`, `/leaves`, `/leaves/{id}`, `/leaves/calendar`, `/employees/{id}`, `/audit` |
| Процедура и её задачи | `/`, `/offboarding`, `/offboarding/{id}`, `/employees`, `/employees/{id}`, `/audit` |

`redirect` после создания сотрудника ведёт на карточку, после создания заявки — на заявку, после создания процедуры — на процедуру. `revalidatePath` вызывается до `redirect`.

Состояние сервера на клиенте (React Query, SWR) не подключать.

## 11. Структура проекта

Корень реализации — `my-app`. Пути ниже даны от него.

```
app/
  layout.tsx                      Inter, lang=en, metadata
  globals.css                     токены светлой темы
  login/page.tsx
  (app)/
    layout.tsx                    оболочка
    loading.tsx
    error.tsx
    not-found.tsx
    page.tsx                      обзор
    employees/page.tsx
    employees/new/page.tsx
    employees/[id]/page.tsx
    employees/[id]/edit/page.tsx
    onboarding/page.tsx
    leaves/page.tsx
    leaves/new/page.tsx
    leaves/[id]/page.tsx
    leaves/calendar/page.tsx
    offboarding/page.tsx
    offboarding/new/page.tsx
    offboarding/[id]/page.tsx
    audit/page.tsx
  api/
    dashboard/route.ts
    departments/route.ts
    employees/route.ts
    employees/[id]/route.ts
    onboarding/route.ts
    leaves/route.ts
    leaves/[id]/route.ts
    leaves/calendar/route.ts
    offboarding/route.ts
    offboarding/[id]/route.ts
    audit/route.ts
    holidays/route.ts
components/
  ui/                             shadcn
  layout/                         sidebar, header, оболочка
  employees/
  onboarding/
  leaves/
  offboarding/
  dashboard/
  shared/                         бейдж, пустое состояние, пагинация, шапка страницы
lib/
  db/prisma.ts
  auth/session.ts                 cookie, scrypt
  auth/current-user.ts
  actions/auth.ts
  actions/employees.ts
  actions/leaves.ts
  actions/offboarding.ts
  hr/policy.ts
  hr/templates.ts
  hr/dates.ts
  hr/leave-days.ts
  hr/employees.ts
  hr/onboarding.ts
  hr/leaves.ts
  hr/offboarding.ts
  hr/dashboard.ts
  hr/audit.ts
  hr/notifications.ts
  hr/errors.ts
  validators/employee.ts
  validators/leave.ts
  validators/offboarding.ts
  labels.ts                       английские подписи enum
prisma/
  schema.prisma
  seed.ts
  migrations/
proxy.ts
.env.example
```

Файл `middleware.ts` не создавать. Общие типы результата действия:

```ts
type ActionError = {
  code: string;
  message: string;
  fieldErrors?: Record<string, string[]>;
};

type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ActionError };
```

Бизнес-отказ — это `ok: false`. Исключение оставлять для неожиданной поломки, её ловит `error.tsx`.

## 12. Модели Prisma и ER-диаграмма

Идентификаторы — `cuid`. Деньги — `Decimal(12, 2)`. Календарные даты — `DateTime @db.Date`. Время событий — `DateTime @db.Timestamptz(3)` (`timestamptz` на PostgreSQL). Доступные дни отдельным полем не хранятся.

`onDelete` у связей на сотрудника и пользователя — `Restrict`. Каскадного удаления нет.

```prisma
generator client {
  provider = "prisma-client"
  output   = "../generated/prisma"
}

datasource db {
  provider = "postgresql"
}

enum UserRole {
  ADMIN
}

enum EmployeeStatus {
  ONBOARDING
  ACTIVE
  OFFBOARDING
  TERMINATED
}

enum TaskAssignee {
  HR
  IT
  MANAGER
}

enum TaskStatus {
  TODO
  IN_PROGRESS
  DONE
  SKIPPED
  CANCELLED
}

enum LeaveType {
  ANNUAL
  SICK
  UNPAID
  OTHER
}

enum LeaveStatus {
  PENDING
  APPROVED
  REJECTED
  CANCELLED
}

enum OffboardingReason {
  RESIGNATION
  MUTUAL
  CONTRACT_END
  OTHER
}

enum OffboardingStatus {
  IN_PROGRESS
  COMPLETED
  CANCELLED
}

enum NotificationType {
  EMPLOYEE_ACTIVATED
  LEAVE_APPROVED
  LEAVE_REJECTED
  OFFBOARDING_COMPLETED
}

enum NotificationStatus {
  PENDING
  SENT
  SKIPPED
  FAILED
}

enum AuditAction {
  LOGIN
  CREATE_EMPLOYEE
  UPDATE_EMPLOYEE
  ADJUST_LEAVE_BALANCE
  UPDATE_ONBOARDING_TASK
  ACTIVATE_EMPLOYEE
  CREATE_LEAVE
  APPROVE_LEAVE
  REJECT_LEAVE
  CANCEL_LEAVE
  CREATE_OFFBOARDING
  UPDATE_OFFBOARDING_TASK
  COMPLETE_OFFBOARDING
  CANCEL_OFFBOARDING
}

model User {
  id           String   @id @default(cuid())
  email        String   @unique
  name         String
  passwordHash String
  role         UserRole @default(ADMIN)
  createdAt    DateTime @default(now()) @db.Timestamptz(3)

  auditLogs            AuditLog[]
  leaveDecisions       LeaveRequest[]      @relation("LeaveDecider")
  offboardingsStarted  OffboardingRecord[] @relation("OffboardingInitiator")
  onboardingTasksDone  OnboardingTask[]    @relation("OnboardingCompleter")
  offboardingTasksDone OffboardingTask[]   @relation("OffboardingCompleter")
}

model Department {
  id        String     @id @default(cuid())
  name      String     @unique
  code      String     @unique
  employees Employee[]
}

model Employee {
  id              String         @id @default(cuid())
  firstName       String
  lastName        String
  email           String         @unique
  phone           String?
  jobTitle        String
  departmentId    String
  department      Department     @relation(fields: [departmentId], references: [id], onDelete: Restrict)
  salary          Decimal        @db.Decimal(12, 2)
  startDate       DateTime       @db.Date
  status          EmployeeStatus @default(ONBOARDING)
  terminationDate DateTime?      @db.Date
  createdAt       DateTime       @default(now()) @db.Timestamptz(3)
  updatedAt       DateTime       @updatedAt @db.Timestamptz(3)

  leaveRequests    LeaveRequest[]
  leaveBalances    LeaveBalance[]
  onboardingTasks  OnboardingTask[]
  offboardings     OffboardingRecord[]
  notifications    Notification[]

  @@index([status])
  @@index([departmentId])
  @@index([lastName, firstName])
  @@index([startDate])
}

model LeaveBalance {
  id             String    @id @default(cuid())
  employeeId     String
  employee       Employee  @relation(fields: [employeeId], references: [id], onDelete: Restrict)
  year           Int
  leaveType      LeaveType @default(ANNUAL)
  entitledDays   Int
  usedDays       Int       @default(0)
  adjustmentDays Int       @default(0)
  createdAt      DateTime  @default(now()) @db.Timestamptz(3)
  updatedAt      DateTime  @updatedAt @db.Timestamptz(3)

  @@unique([employeeId, year, leaveType])
}

model LeaveRequest {
  id           String      @id @default(cuid())
  employeeId   String
  employee     Employee    @relation(fields: [employeeId], references: [id], onDelete: Restrict)
  type         LeaveType
  startDate    DateTime    @db.Date
  endDate      DateTime    @db.Date
  countedDays  Int
  comment      String?
  status       LeaveStatus @default(PENDING)
  decisionNote String?
  decidedById  String?
  decidedBy    User?       @relation("LeaveDecider", fields: [decidedById], references: [id], onDelete: Restrict)
  decidedAt    DateTime?   @db.Timestamptz(3)
  createdAt    DateTime    @default(now()) @db.Timestamptz(3)
  updatedAt    DateTime    @updatedAt @db.Timestamptz(3)

  @@index([employeeId, status])
  @@index([status, startDate])
  @@index([startDate, endDate])
}

model OnboardingTask {
  id            String       @id @default(cuid())
  employeeId    String
  employee      Employee     @relation(fields: [employeeId], references: [id], onDelete: Restrict)
  templateKey   String
  title         String
  description   String
  assignee      TaskAssignee
  required      Boolean
  status        TaskStatus   @default(TODO)
  dueDate       DateTime     @db.Date
  sortOrder     Int
  completedAt   DateTime?    @db.Timestamptz(3)
  completedById String?
  completedBy   User?        @relation("OnboardingCompleter", fields: [completedById], references: [id], onDelete: Restrict)
  createdAt     DateTime     @default(now()) @db.Timestamptz(3)
  updatedAt     DateTime     @updatedAt @db.Timestamptz(3)

  @@unique([employeeId, templateKey])
  @@index([employeeId, status])
}

model OffboardingRecord {
  id                     String             @id @default(cuid())
  employeeId             String
  employee               Employee           @relation(fields: [employeeId], references: [id], onDelete: Restrict)
  initiatedById          String
  initiatedBy            User               @relation("OffboardingInitiator", fields: [initiatedById], references: [id], onDelete: Restrict)
  terminationDate        DateTime           @db.Date
  reason                 OffboardingReason
  reasonNote             String?
  previousEmployeeStatus EmployeeStatus
  status                 OffboardingStatus  @default(IN_PROGRESS)
  completedAt            DateTime?         @db.Timestamptz(3)
  cancelledAt            DateTime?         @db.Timestamptz(3)
  createdAt              DateTime           @default(now()) @db.Timestamptz(3)
  updatedAt              DateTime           @updatedAt @db.Timestamptz(3)
  tasks                  OffboardingTask[]

  @@index([employeeId, status])
  @@index([status, terminationDate])
}

model OffboardingTask {
  id            String            @id @default(cuid())
  offboardingId String
  offboarding   OffboardingRecord @relation(fields: [offboardingId], references: [id], onDelete: Restrict)
  templateKey   String
  title         String
  description   String
  assignee      TaskAssignee
  required      Boolean
  status        TaskStatus        @default(TODO)
  sortOrder     Int
  completedAt   DateTime?    @db.Timestamptz(3)
  completedById String?
  completedBy   User?             @relation("OffboardingCompleter", fields: [completedById], references: [id], onDelete: Restrict)
  createdAt     DateTime          @default(now()) @db.Timestamptz(3)
  updatedAt     DateTime          @updatedAt @db.Timestamptz(3)

  @@unique([offboardingId, templateKey])
  @@index([offboardingId, status])
}

model Holiday {
  id   String   @id @default(cuid())
  date DateTime @unique @db.Date
  name String
}

model Notification {
  id          String             @id @default(cuid())
  type        NotificationType
  status      NotificationStatus @default(PENDING)
  toEmail     String
  subject     String
  body        String
  employeeId  String?
  employee    Employee?          @relation(fields: [employeeId], references: [id], onDelete: Restrict)
  relatedType String?
  relatedId   String?
  error       String?
  sentAt      DateTime?          @db.Timestamptz(3)
  createdAt   DateTime           @default(now()) @db.Timestamptz(3)

  @@index([status, createdAt])
  @@index([employeeId])
}

model AuditLog {
  id         String      @id @default(cuid())
  actorId    String
  actor      User        @relation(fields: [actorId], references: [id], onDelete: Restrict)
  action     AuditAction
  entityType String
  entityId   String
  summary    String
  metadata   Json?
  createdAt  DateTime    @default(now()) @db.Timestamptz(3)

  @@index([createdAt])
  @@index([entityType, entityId])
  @@index([actorId])
}
```

Если установленный Prisma CLI требует `url` в `datasource`, добавляется только строка подключения. Поля и связи не переименовывать. Один открытый offboarding на сотрудника база уникальным индексом не гарантирует: это проверка транзакции создания, потому что частичный уникальный индекс в MVP через raw SQL не вводится.

```mermaid
erDiagram
  Department ||--o{ Employee : employs
  Employee ||--o{ LeaveBalance : has
  Employee ||--o{ LeaveRequest : files
  Employee ||--o{ OnboardingTask : onboarding
  Employee ||--o{ OffboardingRecord : offboarding
  Employee ||--o{ Notification : notified
  OffboardingRecord ||--o{ OffboardingTask : tasks
  User ||--o{ AuditLog : writes
  User ||--o{ LeaveRequest : decides
  User ||--o{ OffboardingRecord : starts
  User ||--o{ OnboardingTask : completes
  User ||--o{ OffboardingTask : completes
  Holiday
```

`User` не связан с `Employee`. HR — учётная запись, сотрудники — карточки.

## 13. API и серверные действия

### Где какая точка входа

| Операция | Куда |
| --- | --- |
| Чтение страницы | Server Component вызывает `lib/hr` |
| Мутация из интерфейса | Server Action |
| JSON для проверки контракта | `GET` Route Handler |
| Запись через REST | Не делать. Второй путь мутации разойдётся с формами |

У каждого вызова одна и та же проверка сессии. Отсутствие сессии: действие возвращает `UNAUTHORIZED`, route handler — HTTP 401 и то же тело ошибки.

Тело успеха route handler:

```json
{ "data": {}, "meta": { "page": 1, "pageSize": 10, "total": 16 } }
```

`meta` есть только у списков. Тело ошибки:

```json
{ "error": { "code": "LEAVE_OVERLAP", "message": "This employee already has leave on these dates." } }
```

### Route Handlers

Все методы `GET`. Другие методы на этих URL не объявлять: Next.js ответит 405.

| URL | Назначение | Query | `data` |
| --- | --- | --- | --- |
| `/api/dashboard` | Сводка обзора | — | четыре числа, массивы ближайших отпусков, открытых процессов, 8 событий журнала, точки обоих графиков |
| `/api/departments` | Селекты | — | `{ id, name, code }[]` |
| `/api/employees` | Список | `q`, `status`, `departmentId`, `page` | карточка списка и `meta` |
| `/api/employees/:id` | Карточка | — | профиль, остатки, задачи оформления, заявки, процедуры |
| `/api/onboarding` | Очередь | — | сотрудники `ONBOARDING` и прогресс |
| `/api/leaves` | Список | `employeeId`, `type`, `status`, `from`, `to`, `page` | заявки и `meta` |
| `/api/leaves/:id` | Заявка | — | заявка, сотрудник, решение |
| `/api/leaves/calendar` | Месяц | `month=YYYY-MM` | дни месяца: дата, праздник, заявки `{ id, employeeName, status, type }` |
| `/api/offboarding` | Список | `status`, `page` | процедуры и `meta` |
| `/api/offboarding/:id` | Процедура | — | процедура, задачи, будущие одобренные отпуска |
| `/api/audit` | Журнал | `entityType`, `page` | записи и `meta` |
| `/api/holidays` | Нерабочие дни | `year` необязателен | `{ date, name }[]` |

Ошибки чтения: `UNAUTHORIZED` 401, `NOT_FOUND` 404, `VALIDATION_ERROR` 400 на плохом query, `INTERNAL` 500 на неожиданном сбое. Бизнес-коды раздела отпусков на GET не возвращаются.

Элемент сотрудника в списке: `id`, `firstName`, `lastName`, `email`, `jobTitle`, `departmentName`, `status`, `startDate`, `salary`. Паролей и хешей в JSON нет нигде.

### Server Actions

Файл начинается с `"use server"`. Аргумент — объект, который сервер заново пропускает через Zod. Результат — `ActionResult<T>`.

| Действие | Вход | Успех | Ошибки |
| --- | --- | --- | --- |
| `login` | `email`, `password` | ставит cookie | `INVALID_CREDENTIALS` |
| `logout` | — | снимает cookie | — |
| `createEmployee` | поля формы создания | `{ id }` и redirect на карточку | `VALIDATION_ERROR`, `EMAIL_TAKEN` |
| `updateEmployee` | `id` и поля профиля | `{ id }` | `VALIDATION_ERROR`, `EMAIL_TAKEN`, `NOT_FOUND`, `INVALID_STATUS` |
| `adjustLeaveBalance` | `employeeId`, `year`, `deltaDays`, `comment` | новый остаток | `VALIDATION_ERROR`, `NOT_FOUND`, `ADJUSTMENT_INVALID` |
| `updateOnboardingTask` | `taskId`, `status` | задача | `NOT_FOUND`, `INVALID_STATUS`, `TASK_REQUIRED` |
| `completeOnboarding` | `employeeId` | сотрудник `ACTIVE` | `ONBOARDING_INCOMPLETE`, `INVALID_STATUS` |
| `createLeaveRequest` | `employeeId`, `type`, `startDate`, `endDate`, `comment` | `{ id }` и redirect | `VALIDATION_ERROR`, `EMPLOYEE_NOT_ACTIVE`, `INVALID_DATE_RANGE`, `LEAVE_CROSSES_YEAR`, `ZERO_LEAVE_DAYS`, `LEAVE_OVERLAP`, `INSUFFICIENT_BALANCE` |
| `approveLeaveRequest` | `leaveRequestId` | заявка | `NOT_FOUND`, `INVALID_STATUS`, `EMPLOYEE_NOT_ACTIVE`, `LEAVE_OVERLAP`, `INSUFFICIENT_BALANCE` |
| `rejectLeaveRequest` | `leaveRequestId`, `decisionNote` | заявка | `VALIDATION_ERROR`, `INVALID_STATUS` |
| `cancelLeaveRequest` | `leaveRequestId` | заявка | `INVALID_STATUS`, `BALANCE_CORRUPT` |
| `createOffboarding` | `employeeId`, `terminationDate`, `reason`, `reasonNote` | `{ id }` и redirect | `VALIDATION_ERROR`, `INVALID_STATUS`, `OFFBOARDING_ALREADY_OPEN` |
| `updateOffboardingTask` | `taskId`, `status` | задача | `NOT_FOUND`, `INVALID_STATUS`, `TASK_REQUIRED` |
| `completeOffboarding` | `offboardingId` | процедура | `OFFBOARDING_INCOMPLETE`, `INVALID_STATUS` |
| `cancelOffboarding` | `offboardingId` | процедура | `INVALID_STATUS` |

`INVALID_STATUS` означает, что текущий статус не допускает этот переход. Текст для человека берётся из таблицы ниже, код остаётся машинным.

## 14. Обработка ошибок и безопасность

### Сообщения

Пользователь видит `message`. Код остаётся для тестов и JSON.

| Код | Сообщение |
| --- | --- |
| `UNAUTHORIZED` | Sign in to continue. |
| `INVALID_CREDENTIALS` | Incorrect email or password. |
| `VALIDATION_ERROR` | Check the form fields. Details are in `fieldErrors`. |
| `NOT_FOUND` | Record not found. |
| `EMAIL_TAKEN` | An employee with this email already exists. |
| `INVALID_STATUS` | This action is not available right now. |
| `TASK_REQUIRED` | A required task cannot be skipped. |
| `ONBOARDING_INCOMPLETE` | Finish the required onboarding tasks first. |
| `EMPLOYEE_NOT_ACTIVE` | A request can be created only for an active employee. |
| `INVALID_DATE_RANGE` | The end date is before the start date. |
| `LEAVE_CROSSES_YEAR` | A request must start and end in the same calendar year. |
| `ZERO_LEAVE_DAYS` | No leave days remain in the selected range. |
| `LEAVE_OVERLAP` | This employee already has leave on these dates. |
| `INSUFFICIENT_BALANCE` | Not enough annual leave days. |
| `ADJUSTMENT_INVALID` | The balance would become negative after this adjustment. |
| `BALANCE_CORRUPT` | The balance does not match the request. The operation stopped. |
| `OFFBOARDING_ALREADY_OPEN` | This employee already has an open offboarding. |
| `OFFBOARDING_INCOMPLETE` | Finish the required offboarding tasks first. |
| `INTERNAL` | The operation could not be completed. |

### Сессия

- Пароль хранится как `scrypt` со случайной солью. Параметры: N = 16384, r = 8, p = 1, длина ключа 64 байта, соль 16 байт. В базе строка `scrypt$16384$8$1$<saltHex>$<hashHex>`.
- Сравнение пароля и подписи cookie — через `crypto.timingSafeEqual`.
- Cookie `hr_session`: HttpOnly, SameSite=Lax, Path=/, срок 7 дней, флаг Secure при `NODE_ENV=production`.
- Значение cookie: `<payload>.<signature>`, payload — base64url JSON `{ userId, exp }`, подпись — HMAC-SHA256 от payload ключом `SESSION_SECRET`.
- `proxy.ts` смотрит только на наличие и подпись cookie. Истёкший `exp` и отсутствие пользователя в базе отсекают `current-user` на сервере действия и в route handler.
- Публичный путь один: `/login`. Статика Next и файлы из `public` в matcher не входят.

### Данные

- Zod на сервере обязателен даже после клиентской проверки.
- Запросы к базе только через Prisma, без склейки SQL.
- В журнал можно писать прежнюю и новую зарплату и статусы. В логи приложения пароль, cookie и `RESEND_API_KEY` не попадают.
- Сотрудников не удаляют, поэтому ссылки журнала остаются живыми.
- Демо-пароль задаётся через `DEMO_HR_PASSWORD` и в исходники не вписывается.

Ограничение MVP: отдельного ограничения частоты запросов нет. Его закрывает один пользователь и сессия, а не Redis.

## 15. Демонстрационные данные

Seed идемпотентен относительно пустой базы: `npx prisma migrate reset` локально поднимает миграции и seed. Повторный запуск seed на непустой базе сначала удаляет строки в порядке зависимостей и создаёт набор заново. На боевой базе эту команду не запускают.

Исторические заявки и журнал seed вставляет готовыми строками и правила сервиса не вызывает. После вставки seed проверяет инвариант и падает, если он нарушен:

`LeaveBalance.usedDays` за год = сумма `countedDays` заявок `ANNUAL` + `APPROVED` этого сотрудника за этот год.

Письма исторических событий пишутся как `SENT` и в Resend не отправляются. Живая отправка проверяется новой операцией в интерфейсе.

Пользователь: имя «Kira Sokolova», почта из `DEMO_HR_EMAIL` или `kira.sokolova@northwind.example`, роль `ADMIN`, пароль из `DEMO_HR_PASSWORD`.

Отделы: Engineering `ENG`, Product `PRD`, Design `DES`, Sales `SAL`, Finance `FIN`, People `PPL`. На экране те же английские названия.

Зарплаты — целые USD в год. Телефоны вымышленные, вида `+1-555-0101`.

| Почта | Имя | Должность | Отдел | Зарплата | Выход | Статус |
| --- | --- | --- | --- | --- | --- | --- |
| elena.varga@northwind.example | Елена Варга | Руководитель разработки | ENG | 145000 | 2024-03-01 | ACTIVE |
| jonah.hale@northwind.example | Джон Хейл | Старший фронтенд-инженер | ENG | 128000 | 2024-06-15 | ACTIVE |
| priya.nandakumar@northwind.example | Прия Нандакумар | Бэкенд-инженер | ENG | 122000 | 2025-01-20 | ACTIVE |
| mateo.alvarez@northwind.example | Матео Альварес | Менеджер продукта | PRD | 132000 | 2023-11-01 | ACTIVE |
| sofia.berg@northwind.example | София Берг | Продуктовый дизайнер | DES | 110000 | 2025-04-07 | ACTIVE |
| liam.okonkwo@northwind.example | Лиам Оконкво | Менеджер по продажам | SAL | 98000 | 2024-09-01 | ACTIVE |
| hannah.vogel@northwind.example | Ханна Фогель | Финансовый партнёр | FIN | 115000 | 2022-08-15 | ACTIVE |
| noah.kim@northwind.example | Ноа Ким | Аналитик данных | FIN | 104000 | 2025-02-10 | ACTIVE |
| amira.haddad@northwind.example | Амира Хаддад | HR-партнёр | PPL | 108000 | 2023-05-12 | ACTIVE |
| oliver.grant@northwind.example | Оливер Грант | Инженер по качеству | ENG | 99000 | 2025-09-01 | ACTIVE |
| chloe.dubois@northwind.example | Хлоя Дюбуа | Инженер поддержки | ENG | 86000 | 2026-12-15 | ONBOARDING |
| kenji.sato@northwind.example | Кендзи Сато | Продуктовый дизайнер | DES | 105000 | 2026-12-28 | ONBOARDING |
| nora.petrov@northwind.example | Нора Петрова | Менеджер по продажам | SAL | 92000 | 2027-01-11 | ONBOARDING |
| felix.moreau@northwind.example | Феликс Моро | Бэкенд-инженер | ENG | 119000 | 2024-01-08 | OFFBOARDING |
| isla.bennett@northwind.example | Айла Беннетт | Менеджер продукта | PRD | 130000 | 2023-02-01 | OFFBOARDING |
| victor.lang@northwind.example | Виктор Лэнг | Менеджер по продажам | SAL | 90000 | 2024-04-01 | TERMINATED |

Остатки `ANNUAL`. Где строки нет, год ещё не открыт. `adjustmentDays` везде 0. `entitledDays` везде 20.

| Сотрудник | 2026 used | 2027 used |
| --- | --- | --- |
| Елена | 5 | — |
| Джон | 8 | — |
| Прия | 5 | 5 |
| Матео | 10 | — |
| София | 4 | 0, строка есть |
| Лиам | 5 | — |
| Ханна | 20 | — |
| Ноа | 4 | — |
| Амира | 11 | — |
| Оливер | 0, строка есть | — |
| Хлоя | 0 | — |
| Кендзи | 0 | — |
| Нора | строки 2026 нет | 0 |
| Феликс | 5 | 5 |
| Айла | 8 | — |
| Виктор | 5 | — |

Заявки. `countedDays` уже посчитаны по правилам раздела 8.

| Сотрудник | Тип | Статус | Начало | Конец | Дней | Примечание |
| --- | --- | --- | --- | --- | --- | --- |
| Джон | ANNUAL | APPROVED | 2026-08-03 | 2026-08-03 | 1 | понедельник |
| Джон | ANNUAL | APPROVED | 2026-12-21 | 2026-12-30 | 7 | пример из раздела 8 |
| Елена | ANNUAL | APPROVED | 2026-07-06 | 2026-07-10 | 5 | |
| Елена | ANNUAL | PENDING | 2026-12-28 | 2026-12-30 | 3 | можно одобрить в демо |
| Елена | ANNUAL | CANCELLED | 2026-05-18 | 2026-05-18 | 1 | в used не входит |
| Прия | ANNUAL | APPROVED | 2026-09-14 | 2026-09-18 | 5 | |
| Прия | ANNUAL | APPROVED | 2027-01-04 | 2027-01-08 | 5 | |
| Матео | ANNUAL | APPROVED | 2026-03-02 | 2026-03-13 | 10 | |
| София | ANNUAL | APPROVED | 2026-10-05 | 2026-10-08 | 4 | |
| София | ANNUAL | PENDING | 2027-01-11 | 2027-01-15 | 5 | |
| Лиам | ANNUAL | APPROVED | 2026-11-02 | 2026-11-06 | 5 | |
| Ханна | ANNUAL | APPROVED | 2026-06-01 | 2026-06-26 | 20 | остаток 2026 исчерпан |
| Ханна | ANNUAL | REJECTED | 2026-12-14 | 2026-12-16 | 3 | причина: остаток на 2026 год исчерпан |
| Ноа | ANNUAL | APPROVED | 2026-04-06 | 2026-04-09 | 4 | |
| Ноа | SICK | APPROVED | 2026-12-08 | 2026-12-09 | 2 | календарные дни, остаток не трогают |
| Амира | ANNUAL | APPROVED | 2026-05-04 | 2026-05-15 | 10 | |
| Амира | ANNUAL | APPROVED | 2026-08-10 | 2026-08-10 | 1 | |
| Амира | ANNUAL | REJECTED | 2026-12-01 | 2026-12-02 | 2 | причина: пересечение с закрытием квартала |
| Оливер | UNPAID | PENDING | 2027-01-18 | 2027-01-20 | 3 | остаток не резервирует |
| Феликс | ANNUAL | APPROVED | 2026-02-02 | 2026-02-06 | 5 | |
| Феликс | ANNUAL | APPROVED | 2027-01-04 | 2027-01-08 | 5 | будущий отпуск при открытом увольнении |
| Айла | ANNUAL | APPROVED | 2026-08-10 | 2026-08-19 | 8 | |
| Виктор | ANNUAL | APPROVED | 2026-09-07 | 2026-09-11 | 5 | |

Задачи оформления:

| Сотрудник | Состояние |
| --- | --- |
| Хлоя | contract и workspace `DONE`, equipment `IN_PROGRESS`, остальные `TODO`. Прогресс 2 из 5 |
| Кендзи | все `TODO`. Прогресс 0 из 5 |
| Нора | четыре обязательные, кроме intro, в `DONE`; buddy `SKIPPED`. Прогресс 4 из 5, кнопка активации неактивна |

Процедуры:

| Сотрудник | Статус | Дата | Причина | Задачи |
| --- | --- | --- | --- | --- |
| Феликс | IN_PROGRESS | 2026-12-31 | RESIGNATION | equipment-return и handover `DONE`, остальные обязательные `TODO`, exit `TODO`. Кнопка завершения неактивна. У future-leave в описании 1 будущий отпуск |
| Айла | IN_PROGRESS | 2026-12-19 | MUTUAL | все 5 обязательных `DONE`, exit `TODO`. Завершение доступно. Будущих одобренных отпусков 0 |
| Виктор | COMPLETED | 2026-11-15 | RESIGNATION | все обязательные `DONE`, `previousEmployeeStatus = ACTIVE`, `employee.terminationDate = 2026-11-15` |

Журнал: не меньше 12 записей от Киры по созданиям, решениям и Виктору, с `createdAt` в прошлом. Этого хватает, чтобы обзор и `/audit` не выглядели пустыми до первого клика.

`npx prisma db seed` после настройки `prisma.config.ts` выполняет `tsx prisma/seed.ts`. Команда описана в документации установленной версии Prisma и дублируется скриптом `npm run db:seed`.

## 16. План тестирования

### Модульные тесты

Файл `lib/hr/leave-days.test.ts`:

| Кейс | Ожидание |
| --- | --- |
| 2026-12-21 … 2026-12-30, ANNUAL, праздник 25-го | 7 |
| тот же диапазон, SICK | 10 |
| суббота–воскресенье, ANNUAL | 0 |
| 2026-12-25, один праздник, ANNUAL | 0 |
| 2027-01-01, UNPAID | 0 |
| 2027-01-04 … 2027-01-08, ANNUAL | 5 |

Файл `lib/hr/overlap.test.ts`: касание границей (`end` одной равен `start` другой) — пересечение. Соседние дни без общего дня — нет. `REJECTED` в выборку не входит.

Файл `lib/hr/status.test.ts`: обязательную задачу нельзя перевести в `SKIPPED`; активация отвергается при одной обязательной не в `DONE`; завершение увольнения отвергается в том же случае; отмена увольнения из `COMPLETED` отвергается.

### Ручные сценарии

Предусловие: миграция и seed прошли, сервер `npm run dev` открыт, пользователь вышел из сессии.

| ID | Шаги | Ожидание |
| --- | --- | --- |
| TC-01 | Открыть `/employees` без входа | редирект на `/login` |
| TC-02 | Неверный пароль, затем верный | одна и та же ошибка; затем обзор |
| TC-03 | `GET /api/employees` без cookie | 401 и `UNAUTHORIZED` |
| TC-04 | Создать сотрудника с пустым именем и чужой почтой Хлои | ошибки полей, записи нет |
| TC-05 | Создать «Марк Ивенс», инженер поддержки, ENG, 88000, выход через 14 дней, уникальная почта `@northwind.example` | статус «Onboarding», 6 задач, остаток 20, строка журнала |
| TC-06 | Закрыть 5 обязательных задач Марка и подтвердить завершение | статус «Active»; без подтверждения статус не менялся |
| TC-07 | Пропустить задачу «договор» у Кендзи | команда недоступна, ответ `TASK_REQUIRED` |
| TC-08 | Заявка Джону на 2026-12-22 … 2026-12-23, ежегодный | `LEAVE_OVERLAP`, новой строки нет |
| TC-09 | Заявка Ханне на один рабочий день декабря 2026, ежегодный | `INSUFFICIENT_BALANCE` |
| TC-10 | Заявка Елене на 2026-12-14 … 2026-12-16, ежегодный | `PENDING`, 3 дня, остаток used не вырос |
| TC-11 | Одобрить заявку из TC-10 | used Елены 8, календарь залит, письмо `SENT` или `SKIPPED` |
| TC-12 | Отклонить ожидающую заявку Софии без причины, затем с причиной | сначала ошибка поля; затем `REJECTED`, остаток 2027 не изменился |
| TC-13 | Отменить одобренный однодневный отпуск Джона от 2026-08-03 | used Джона уменьшился на 1 |
| TC-14 | Начать увольнение активного Оливера | статус «Offboarding», 6 задач, новая заявка на отпуск для него не создаётся |
| TC-15 | Завершить процедуру Айлы подтверждением | «Terminated», дата 2026-12-19, кнопка была неактивна, пока задачи не закрыты — проверить на Феликсе |
| TC-16 | Отменить процедуру, созданную в TC-14, до завершения | Оливер снова «Active» |
| TC-17 | Обзор | числа совпадают с фильтрами списков; в графике отделов нет уволенного Виктора |
| TC-18 | Журнал | видны активация Марка, одобрение Елены, завершение Айлы |

Автоматических браузерных тестов в MVP нет.

## 17. Этапы реализации

Каждый этап заканчивается работающим куском, а не заготовкой. Следующий этап не начинается, если приёмка текущего не выполнена.

### Этап 1. Каркас

Prisma, миграция, синглтон клиента, `proxy.ts`, вход и выход, оболочка, пустые страницы маршрутов, `.env.example`.

Приёмка: неверный пароль не пускает, верный открывает оболочку, прямой заход на `/employees` без cookie уходит на вход.

### Этап 2. Сотрудники и оформление

Сервисы, формы, список, карточка, очередь, seed отделов и сотрудников с задачами.

Приёмка: TC-04 … TC-07.

### Этап 3. Отпуска и календарь

Подсчёт дней, остатки, решения, календарь, тесты `leave-days` и `overlap`.

Приёмка: TC-08 … TC-13 и модульные тесты дней.

### Этап 4. Увольнение

Шаблоны, предупреждение о будущих отпусках, завершение и отмена.

Приёмка: TC-14 … TC-16.

### Этап 5. Сводка

Обзор из реальных агрегатов, журнал, письма, полный seed, `npm test`.

Приёмка: TC-01 … TC-18 и сценарий демо-видео без ручных правок базы.

## Функции MVP

- Вход единственного HR и защита страниц и GET API.
- Оболочка и все маршруты раздела 6.
- Список, создание, редактирование и карточка сотрудника.
- Автоматический чек-лист оформления, прогресс, активация только после подтверждения.
- Заявки четырёх типов, подсчёт дней, пересечения, остаток, одобрение, отклонение, отмена, календарь.
- Корректировка остатка с защитой от отрицательного итога.
- Процедура увольнения, чек-лист, завершение и отмена, отмена нерешённых заявок при завершении.
- Обзор с числами, списками и двумя графиками.
- Журнал.
- Письма Resend с безопасным пропуском, если ключа нет.
- Seed из раздела 15 и модульные тесты правил.

## Функции, которые откладываются

- Кабинеты сотрудников, роли, приглашения, восстановление пароля.
- Редактор шаблонов задач и корпоративных выходных в интерфейсе.
- Пропорция отпуска от даты найма, перенос остатка, половины дня, заявка через границу года.
- Вложения, PDF, электронная подпись, расчёт выплат.
- Реальные интеграции с почтовым каталогом, бухгалтерией и системами доступов.
- Удаление записей, импорт CSV, уведомления в мессенджеры.
- Тёмная тема, ограничение частоты запросов, e2e-раннер.
- Очередь задач и повторная отправка писем отдельным воркером. `FAILED` остаётся в таблице, кнопки «повторить» нет.

## Критерии готовности

Проект готов, когда одновременно верно всё:

1. `npm run lint` и `npm test` проходят, `npm run build` собирает `my-app`.
2. На пустой базе `migrate` и seed поднимают набор раздела 15, инвариант остатков выполняется.
3. Ручные TC-01 … TC-18 проходят без правок данных через Prisma Studio.
4. Необратимые итоги — активация, одобрение, отклонение, отмена одобренного отпуска, старт, завершение и отмена увольнения — не случаются без диалога.
5. Завершение увольнения не отправляет запросов никуда, кроме базы, журнала и необязательного Resend.
6. Обзор, списки и календарь показывают данные PostgreSQL после seed.
7. Подписи кнопок, статусов, меню и ошибок на экране — английские, как в `docs/Design.md` и разделе 14. Названия отделов на экране: Engineering, Product, Design, Sales, Finance, People Ops.
8. В репозитории нет `.env`, пароля и ключа Resend.

## Сценарий демонстрационного видео

До 2 минут, один дубль, база сразу после seed, ключ Resend может быть пустым. Говорить не обязательно: достаточно курсора и экрана.

| Время | Кадр |
| --- | --- |
| 0:00–0:08 | Вход Киры. Обзор: числа, ближайший отпуск Джона, прогресс Хлои и Феликса |
| 0:08–0:28 | Новый сотрудник Марк Ивенс. На карточке сразу шесть задач и статус «Onboarding» |
| 0:28–0:42 | Нора Петрова: четыре из пяти, кнопка завершения неактивна. Закрыть «intro briefing», подтвердить диалог, статус «Active» |
| 0:42–1:02 | Заявка Джону на 22–23 декабря 2026 не сохраняется, на экране текст про пересечение. Заявка Елене на 14–16 декабря сохраняется |
| 1:02–1:18 | Одобрить заявку Елены. На карточке остаток меньше на 3. Календарь декабря показывает заливку |
| 1:18–1:28 | Попытка ежегодного отпуска Ханны на декабрь 2026: текст про нехватку дней |
| 1:28–1:48 | Процедура Айлы: задача про доступы с текстом, что система ничего не отключает. Подтвердить завершение. Статус «Terminated» |
| 1:48–2:00 | Обзор: журнал содержит активацию и увольнение, число активных сотрудников изменилось |

Видео считается удачным, если эти кадры сняты без переключения в базу и без заранее кликнутых шагов, которых не видно зрителю.
