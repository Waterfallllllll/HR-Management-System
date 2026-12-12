---
version: alpha
name: "Northwind HR"
description: "Светлый плотный интерфейс внутреннего HR-кабинета для одного специалиста."
---

# Northwind HR

Визуальный контракт интерфейса в формате DESIGN.md. Нормативные значения — в YAML-токенах; текст секций объясняет, как их применять. Поведение экранов, данные и бизнес-правила — в [ТЗ](./TZ.md). Модули и потоки — в [архитектуре](./architecture.md). Стек компонентов — в [tech-stack.md](./tech-stack.md).

## Overview

Продукт выглядит как внутренний SaaS для одного HR-специалиста: светлый, плотный, спокойный. Ориентиры по ощущению — Linear и Stripe Dashboard: много воздуха, тонкие границы, акцент только на действии и статусе. Это не маркетинговый лендинг и не таблица на белом фоне без оболочки.

Аудитория — один человек, Кира Соколова, которая ведёт карточки, отпуска и увольнения. Интерфейс должен ощущаться точным и тихим: статус читается сразу, опасное действие выглядит опасным, остальное не кричит.

Только светлая тема. Блок `prefers-color-scheme: dark` из стартового `globals.css` удалить. Переключателя темы нет, тёмной палитры нет.

## Colors

Один акцент, чернила для текста и три тихих семантических тона: успех, предупреждение, опасность. Фон приложения чуть холоднее белых поверхностей, чтобы карточки читались без тяжёлой тени. Цвет не единственный носитель статуса: у бейджа всегда есть текст.

- **Primary (`primary`):** индиго для основной кнопки, активного пункта меню, ссылок, фокуса и заливки прогресса.
- **On primary (`on-primary`):** белый текст и монограмма на акцентном фоне.
- **Primary hover (`primary-hover`):** индиго темнее для наведения на основную кнопку и для текста акцентных бейджей.
- **Primary container (`primary-container`):** тихий фон активного пункта, аватара и одобренной отметки в календаре.
- **Primary chart (`primary-chart`):** второй сиреневый столбец, только для графика отпусков.
- **Secondary (`secondary`):** цвет неактивного пункта меню и вторичной кнопки.
- **Neutral (`neutral`):** фон приложения, hover меню, шапка таблицы.
- **Surface (`surface`):** sidebar, header, карточки, строки таблиц, диалоги.
- **On surface (`on-surface`, `on-surface-variant`, `muted`):** основной текст, подписи, плейсхолдеры.
- **Outline (`outline`):** границы карточек, таблиц, полей и дорожка прогресса.
- **Error, success, warning, info:** опасное действие и ошибки полей, успешный статус, ожидание и просрочка, задача «в работе». У каждого тона есть тихий контейнер и цвет текста на нём. Белый текст на `success` не используется: пара даёт контраст ниже 4.5:1. Тост успеха и бейдж берут `success-container` и `on-success-container`, сплошной `success` остаётся у точки бейджа.
- **Scrim (`scrim`):** затемнение под диалогом.

```yaml
colors:
  primary: "#4F46E5"
  on-primary: "#FFFFFF"
  primary-hover: "#4338CA"
  primary-container: "#EEF2FF"
  primary-chart: "#818CF8"
  secondary: "#334155"
  neutral: "#F8FAFC"
  surface: "#FFFFFF"
  on-surface: "#0F172A"
  on-surface-variant: "#64748B"
  muted: "#94A3B8"
  outline: "#E2E8F0"
  error: "#E11D48"
  on-error: "#FFFFFF"
  error-container: "#FFF1F2"
  on-error-container: "#BE123C"
  success: "#059669"
  success-container: "#ECFDF5"
  on-success-container: "#047857"
  warning: "#D97706"
  warning-container: "#FFFBEB"
  on-warning-container: "#B45309"
  info: "#1D4ED8"
  info-container: "#EFF6FF"
  neutral-container: "#F1F5F9"
  on-neutral-container: "#475569"
  scrim: "rgba(15, 23, 42, 0.4)"
```

Фокус виден с клавиатуры: кольцо 2px цвета `primary` и отступ 2px.

## Typography

Шрифт — Inter через `next/font/google`, subsets `latin` и `cyrillic`. `font-feature-settings` остаются по умолчанию. Моноширинный шрифт в продукте не используется.

Шкала короткая: страница, секция, крупное число метрики, основной текст и подпись. Кнопки и ячейки берут основной текст.

```yaml
typography:
  display-sm:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: 600
    lineHeight: 36px
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
  headline-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
  title-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
  label-xs:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: 400
    lineHeight: 16px
```

- **display-sm** — число на карточке метрики.
- **headline-lg** — заголовок страницы в шапке и имя на карточке сотрудника.
- **headline-md** — заголовок секции и карточки.
- **title-sm** — марка «Northwind HR».
- **body-md** — текст, поля, ячейки, описания страниц.
- **label-sm** — подпись, бейдж, колонка таблицы, текст ошибки поля.
- **label-xs** — подпись корпоративного нерабочего дня в ячейке календаря.

## Layout

Шаг сетки — 4px. Поля страницы 24px на ширине от 1024px и 16px ниже. Расстояние между карточками 16px. Внутренний отступ карточки 20px. Высота поля и кнопки 36px. Высота строки таблицы 52px. Sidebar 256px. Header 56px. Максимальная ширина контента 1200px. Форма 720px. Карточка входа 400px. Область графика 260px.

Ширина от 1024px: sidebar закреплён, контент занимает остаток и выравнивается по центру колонки в пределах 1200px. Ниже 1024px sidebar скрыт, в шапке слева кнопка `Menu` открывает тот же состав в `Sheet` слева. Таблицы на узкой ширине прокручиваются по горизонтали. Формы становятся одной колонкой. Ниже 640px метрики дашборда складываются в столбец. Отдельной вёрстки под телефон, кроме этой стопки и sheet, нет.

На ширине 1280px основной сценарий (список, карточка, форма, календарь) умещается без горизонтального скролла страницы. Горизонтальный скролл допустим только у таблицы ниже 1024px.

```yaml
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  card: 20px
  page: 24px
  focus: 2px
  dot: 6px
  progress: 6px
  icon: 16px
  icon-lg: 20px
  brand: 28px
  control: 36px
  icon-well: 40px
  row: 52px
  header: 56px
  select: 180px
  chart: 260px
  sidebar: 256px
  login: 400px
  compact: 640px
  form: 720px
  laptop: 1024px
  content: 1200px
  desktop: 1280px
```

Оболочка:

```
+------------------+----------------------------------------------+
| Northwind HR     |  Заголовок страницы              Кира  Выйти |
|                  |----------------------------------------------|
| Обзор            |                                              |
| Сотрудники       |              рабочая область                 |
| Онбординг        |              фон neutral                     |
| Отпуска          |                                              |
| Календарь        |                                              |
| Увольнения       |                                              |
| Журнал           |                                              |
+------------------+----------------------------------------------+
```

Sidebar — `surface`, справа граница `outline`. Сверху марка: квадрат 28px `primary` со скруглением `rounded.sm` и белой монограммой `N`, рядом «Northwind HR». Ниже группа без заголовка.

Пункты меню, сверху вниз:

| Подпись | Иконка Lucide | Маршрут | Активен, когда |
| --- | --- | --- | --- |
| Обзор | `LayoutDashboard` | `/` | путь ровно `/` |
| Сотрудники | `Users` | `/employees` | путь начинается с `/employees` |
| Онбординг | `UserPlus` | `/onboarding` | путь начинается с `/onboarding` |
| Отпуска | `CalendarDays` | `/leaves` | `/leaves`, `/leaves/new`, `/leaves/{id}` |
| Календарь | `CalendarRange` | `/leaves/calendar` | путь начинается с `/leaves/calendar` |
| Увольнения | `UserMinus` | `/offboarding` | путь начинается с `/offboarding` |
| Журнал | `ScrollText` | `/audit` | путь начинается с `/audit` |

Активный пункт: фон `primary-container`, текст и иконка `primary`, скругление `rounded.sm`. Остальные: текст `secondary`, hover фон `neutral`. Высота пункта 36px, горизонтальный отступ пункта 8px от края sidebar.

Header — `surface`, нижняя граница, липкий к верху контентной колонки. Слева заголовок текущей страницы (`headline-lg`). Справа аватар-инициалы «КС» на `primary-container` цветом `primary`, имя «Кира Соколова», текстовая кнопка «Выйти». Глобального поиска в шапке нет: поиск живёт на страницах списков.

Страница входа стоит вне оболочки: без sidebar и header приложения.

## Elevation & Depth

Глубина тональная, не за счёт тяжёлых теней. Фон приложения — `neutral`, содержимое сидит на `surface` и отделяется границей `outline`.

У карточки тень `shadow-sm` и граница. Вторую, более тяжёлую тень не добавлять. Диалог — та же поверхность плюс затемнение `scrim`. Выпадающие поверхности (календарь в popover, sheet) используют ту же границу и `rounded.md`, без отдельной шкалы высот.

## Shapes

Два радиуса и пилюля. Поля, кнопки, пункты меню и марка мягче карточек, но не круглые. Бейдж всегда полностью скруглён.

```yaml
rounded:
  sm: 8px
  md: 12px
  full: 999px
```

- **sm** — поле, кнопка, пункт меню, марка.
- **md** — карточка, диалог, выпадающий календарь.
- **full** — бейдж и дорожка прогресса.

## Motion & Micro-interaction

Движение короткое и служебное. Цвет и трансформ интерактивных элементов меняются за 150ms с кривой Tailwind (`cubic-bezier(0.4, 0, 0.2, 1)`), потому что в реализации это `transition-colors` и `transition-transform`. Появление диалога и sheet — такое же короткое, без пружин: вход замедляется, выход ускоряется. Отдельной библиотеки анимаций нет. Ничего не крутится для украшения.

Кнопка отправки на время запроса неактивна и показывает `Loader2` с `animate-spin`. Это единственное непрерывное движение, и оно привязано к запросу.

При `prefers-reduced-motion: reduce` переходы отключаются: длительность `reduced` равна 0ms.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: "cubic-bezier(0.4, 0, 0.2, 1)"
  surface-enter:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-in
  reduced:
    duration: 0ms
    delay: 0ms
    timingFunction: linear
```

## Voice & Content Strategy

- **Тон:** спокойный, точный, деловой. Без восклицательных знаков, рекламных оборотов и разговорных вставок. Язык документа и интерфейса — `ru`.
- **Регистр:** с заглавной буквы, как обычное предложение. Не набирать кнопки и меню прописными.
- **Термины:** «сотрудник», «заявка», «оформление», «увольнение», «журнал». В меню раздел называется «Онбординг», статус человека — «Оформляется». Не подменять их словами «пользователь», «реквест», «тикет».
- **Кнопки:** глагол и результат: «Создать сотрудника», «Одобрить», «Сбросить фильтры». Не «OK» и не «Submit». Отмена — вторичная кнопка «Отмена».
- **Числа, даты, единицы:** журнал — `12 дек, 14:30`, без относительного «5 минут назад». Месяц календаря — «Декабрь 2026». Снимок месяца в query — `?month=2026-12`. Пагинация — «1–10 из 16». Зарплата — «USD в год». Прогресс — «2 из 5 обязательных». Подсчёт отпуска — «Рабочих дней: 7» или «Календарных дней: 2», рядом слово «Предварительно».

**Загрузка.** У сегмента `(app)` есть `loading.tsx`: серые блоки `Skeleton` той же сетки, что и готовый экран (ряд карточек, затем прямоугольник таблицы). Спиннер на всю страницу не использовать.

**Пусто.** По центру карточки: иконка, заголовок, одна строка пояснения, одна основная кнопка, если действие существует. Тексты ниже точные.

| Экран | Заголовок | Пояснение | Кнопка |
| --- | --- | --- | --- |
| Сотрудники, фильтр ничего не нашёл | Никого не нашли | Измените запрос или сбросьте фильтры | Сбросить фильтры |
| Сотрудники, база пуста | Сотрудников пока нет | Создайте карточку, и система соберёт задачи оформления | Новый сотрудник |
| Онбординг | Нет открытых оформлений | Все новые сотрудники уже переведены в статус «Активен» | К сотрудникам |
| Отпуска | Заявок пока нет | Создайте заявку от имени сотрудника | Новая заявка |
| Календарь | В этом месяце нет отпусков | Одобренные и ожидающие заявки появятся на сетке | К заявкам |
| Увольнения | Нет процедур увольнения | Процедура создаёт чек-лист и не меняет доступы сама | Новая процедура |
| Журнал | Действий пока нет | Здесь появятся создания карточек, решения по отпускам и увольнения | — |
| Дашборд при пустой базе | карточки с числом 0, графики с подписью «Недостаточно данных» | — | — |

**Ошибка.** `error.tsx` сегмента: карточка «Не удалось загрузить раздел», текст ошибки не показываем пользователю дословно, кнопка «Повторить». Ошибка поля — `label-sm` цвета `error` под полем. Ошибка бизнес-правила, не привязанная к полю, — полоса `Alert` над формой. Ошибка входа: «Неверная почта или пароль». Неожиданный сбой сервера не откатывает уже показанный toast успеха.

**Успех.** Toast Sonner справа сверху, 4 секунды, заголовок без восклицательных знаков. Примеры: «Сотрудник создан», «Заявка одобрена», «Увольнение завершено». Если письмо не ушло, второй toast нейтрального тона: «Операция сохранена. Письмо не отправлено.»

**Подтверждение.** `AlertDialog`, не `window.confirm`. Заголовок, одно предложение о последствии, кнопки «Отмена» и подтверждающая. Подтверждение увольнения и отклонения заявки — опасная кнопка. Остальные подтверждения — акцентная кнопка.

| Действие | Заголовок | Подтверждение |
| --- | --- | --- |
| Активировать сотрудника | Завершить оформление? | Сделать активным |
| Одобрить отпуск | Одобрить заявку? | Одобрить |
| Отклонить отпуск | Отклонить заявку? | Отклонить |
| Отменить одобренный отпуск | Вернуть дни в остаток? | Отменить отпуск |
| Изменить остаток | Сохранить корректировку? | Сохранить |
| Начать увольнение | Начать увольнение? | Начать |
| Завершить увольнение | Завершить увольнение? | Завершить |
| Отменить процедуру увольнения | Вернуть прежний статус сотрудника? | Отменить процедуру |

Диалог завершения увольнения дополнительно содержит фразу: «Система отметит сотрудника уволенным и не будет отзывать доступы во внешних сервисах.»

## Components

Иконки Lucide: 16px в кнопках и меню, 20px в пустых состояниях внутри круга 40px с фоном `neutral-container`. Обводка 1.75. Иконка без текста в кнопке имеет `aria-label`.

У каждого поля видимый `label`, не только placeholder. Ошибка связана с полем. Диалог подтверждения переносит фокус на заголовок и возвращает фокус на кнопку, которая его открыла.

```yaml
components:
  canvas:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: "{spacing.card}"
  divider:
    backgroundColor: "{colors.outline}"
    height: 1px
  skeleton:
    backgroundColor: "{colors.neutral-container}"
    rounded: "{rounded.sm}"
  sidebar:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.secondary}"
    width: "{spacing.sidebar}"
  nav-item:
    textColor: "{colors.secondary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    height: "{spacing.control}"
  nav-item-hover:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.secondary}"
  nav-item-active:
    backgroundColor: "{colors.primary-container}"
    textColor: "{colors.primary}"
  header:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.headline-lg}"
    height: "{spacing.header}"
  brand-mark:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.title-sm}"
    rounded: "{rounded.sm}"
    size: "{spacing.brand}"
  avatar:
    backgroundColor: "{colors.primary-container}"
    textColor: "{colors.primary}"
    typography: "{typography.label-sm}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    height: "{spacing.control}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.secondary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    height: "{spacing.control}"
  button-secondary-hover:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.secondary}"
  button-danger:
    backgroundColor: "{colors.error}"
    textColor: "{colors.on-error}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    height: "{spacing.control}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    height: "{spacing.control}"
  placeholder:
    textColor: "{colors.muted}"
    typography: "{typography.body-md}"
  field-error:
    textColor: "{colors.error}"
    typography: "{typography.label-sm}"
  page-description:
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.body-md}"
  section-title:
    textColor: "{colors.on-surface}"
    typography: "{typography.headline-md}"
  metric-value:
    textColor: "{colors.on-surface}"
    typography: "{typography.display-sm}"
  link:
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
  link-hover:
    textColor: "{colors.primary}"
  badge-warning:
    backgroundColor: "{colors.warning-container}"
    textColor: "{colors.on-warning-container}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
  badge-success:
    backgroundColor: "{colors.success-container}"
    textColor: "{colors.on-success-container}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
  badge-danger:
    backgroundColor: "{colors.error-container}"
    textColor: "{colors.on-error-container}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
  badge-neutral:
    backgroundColor: "{colors.neutral-container}"
    textColor: "{colors.on-neutral-container}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
  badge-accent:
    backgroundColor: "{colors.primary-container}"
    textColor: "{colors.primary-hover}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
  badge-info:
    backgroundColor: "{colors.info-container}"
    textColor: "{colors.info}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
  badge-muted:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
  badge-todo:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-neutral-container}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
  progress:
    backgroundColor: "{colors.outline}"
    rounded: "{rounded.full}"
    height: "{spacing.progress}"
  progress-fill:
    backgroundColor: "{colors.primary}"
    rounded: "{rounded.full}"
    height: "{spacing.progress}"
  table-header:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.label-sm}"
  table-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    height: "{spacing.row}"
  alert:
    backgroundColor: "{colors.error-container}"
    textColor: "{colors.on-error-container}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
  alert-accent:
    backgroundColor: "{colors.primary-container}"
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
  dialog:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
  scrim:
    backgroundColor: "{colors.scrim}"
  toast:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
  toast-success:
    backgroundColor: "{colors.success-container}"
    textColor: "{colors.on-success-container}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
  badge-dot-success:
    backgroundColor: "{colors.success}"
    size: "{spacing.dot}"
  overdue:
    textColor: "{colors.warning}"
    typography: "{typography.body-md}"
  calendar-day-off:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.label-xs}"
  calendar-approved:
    backgroundColor: "{colors.primary-container}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.sm}"
  calendar-pending:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
  chart-bar:
    backgroundColor: "{colors.primary}"
  chart-bar-secondary:
    backgroundColor: "{colors.primary-chart}"
  icon-well:
    backgroundColor: "{colors.neutral-container}"
    size: "{spacing.icon-well}"
    rounded: "{rounded.full}"
```

**Кнопки.** Основная — заливка `primary`, текст `on-primary`, hover `primary-hover`. Вторичная — фон `surface`, текст `secondary`, hover `neutral`: «Отмена», «Выйти». На белой шапке и карточке заливка совпадает с подложкой, читается как текстовая кнопка. Опасная — заливка `error`, текст `on-error`: отклонение заявки и подтверждения увольнения. На ширине ниже 1024px кнопки в строке описания уходят под текст.

**Поля.** Высота 36px, граница `outline`, радиус `sm`. Плейсхолдер — `muted`. Ошибка поля не перекрашивает подпись в единственный сигнал: под полем есть текст.

**PageHeader.** Заголовок страницы живёт в Header оболочки и в контенте не повторяется. В контенте сверху — описание `page-description` и кнопки действий справа.

**StatusBadge.** Текст на русском, точка 6px слева. У успешных статусов точка залита `success`. Подпись зависит от сущности, фон и текст бейджа берутся из варианта.

| Статус в данных | Подпись | Вариант |
| --- | --- | --- |
| `ONBOARDING` | Оформляется | `badge-warning` |
| `ACTIVE` | Активен | `badge-success` |
| `OFFBOARDING` | Увольняется | `badge-accent` |
| `TERMINATED` | Уволен | `badge-neutral` |
| `PENDING` | На рассмотрении | `badge-warning` |
| `APPROVED` | Одобрен | `badge-success` |
| `REJECTED` | Отклонён | `badge-danger` |
| `CANCELLED` | Отменён | `badge-neutral` |
| `TODO` | К выполнению | `badge-todo` |
| `IN_PROGRESS` задачи | В работе | `badge-info` |
| `DONE` | Готово | `badge-success` |
| `SKIPPED` | Пропущено | `badge-muted` |
| `IN_PROGRESS` процесса увольнения | В процессе | `badge-accent` |
| `COMPLETED` | Завершено | `badge-success` |

**TaskRow.** Чек-лист, не таблица. Слева статус, по центру название и подпись «Ответственный: HR / IT / Руководитель», справа срок. Просрочка (срок раньше сегодня и статус не `DONE` и не `SKIPPED`) — дата цветом `warning` и текст «Просрочено». Обязательная задача помечена словом «Обязательно» вторичным цветом. У строки меню: «В работу», «Готово», «Пропустить». «Пропустить» скрыто у обязательных задач.

**DataTable.** Шапка `label-sm` цветом `on-surface-variant`, фон шапки `neutral`, разделители только горизонтальные. Сортировка в MVP одна, заданная ТЗ, кликабельные заголовки не делать. Имя сотрудника — ссылка цвета текста с hover `primary`. Пагинация под таблицей: «1–10 из 16», кнопки «Назад» и «Далее».

**Фильтры.** Одна строка над таблицей: поле поиска на всю доступную ширину, селекты 180px, кнопка «Найти». Поиск срабатывает по отправке формы, без живого фильтра на каждый символ.

**Progress.** Полоса 6px, фон `outline`, заполнение `primary`, скругление полное. Подпись «2 из 5 обязательных» слева от полосы. Доля считается только по обязательным задачам.

**Календарные метки.** Одобренный отпуск — метка с фоном `primary-container`. Ожидающий — метка без своей заливки, с границей `primary`; подпись цветом `on-surface` по `surface` ячейки. Отклонённые и отменённые на сетку не выводятся.

## Do's and Don'ts

- Делать только светлую тему и удалить тёмный блок из стартового `globals.css`.
- Не добавлять переключатель темы и тёмные токены.
- Держать один акцент: `primary` для главного действия на экране, `error` только для разрушительного подтверждения и ошибок.
- Не писать белым по `success`. Текст успеха — `on-success-container` на `success-container`.
- Не передавать статус одним цветом: у бейджа есть текст, у просрочки есть слово «Просрочено».
- Показывать кольцо фокуса 2px цвета `primary` с отступом 2px.
- Не ставить на карточку вторую, более тяжёлую тень поверх `shadow-sm` и границы.
- Не закрывать загрузку раздела спиннером на всю страницу: скелет повторяет сетку экрана.
- Не использовать `window.confirm`.
- Не показывать пользователю сырой текст серверной ошибки.
- Не откатывать уже показанный toast успеха, если следом упал неожиданный сбой.
- Не фильтровать список на каждый символ и не делать сортировку кликом по заголовку в MVP.
- Не подключать моноширинный шрифт и отдельную библиотеку анимаций.
- При `prefers-reduced-motion: reduce` выключать переходы.
- Не рисовать отдельный телефонный макет ниже 640px, кроме столбца и sheet.
- Не давать странице горизонтальный скролл на 1280px. Скролл таблицы допустим только ниже 1024px.
- Не ставить на экран входа ссылку на регистрацию.
- Не подписывать графики выдуманными числами. Пустые графики говорят «Недостаточно данных».

## Экраны

Состав и тексты экранов. Состояния загрузки, пустоты, ошибки и подтверждений — в Voice & Content Strategy. Токены не дублируются: цвета и отступы берутся из секций выше.

### Вход `/login`

Экран по центру окна, карточка 400px на фоне `neutral`. Сверху марка и «Northwind HR». Заголовок «Вход для HR». Поля «Почта» и «Пароль». Кнопка «Войти» на всю ширину. Под кнопкой нет ссылки на регистрацию. Ошибка входа — Alert над кнопкой.

### Обзор `/`

Описание под шапкой: «Состояние компании на сегодня».

1. Четыре карточки в ряд (ниже 1024px — сетка 2×2, ниже 640px — столбец). У каждой подпись, число и текстовая ссылка.
   - «Всего сотрудников» — все записи, ссылка на `/employees`.
   - «Активные» — статус `ACTIVE`, ссылка `/employees?status=ACTIVE`.
   - «Новые» — статус `ONBOARDING`, ссылка `/onboarding`.
   - «Ждут решения» — заявки `PENDING`, ссылка `/leaves?status=PENDING`.
2. Две колонки 1.4fr и 1fr.
   - Слева карточка «Ближайшие отпуска»: до 5 одобренных отпусков с датой начала от сегодня до +30 дней. Строка: имя, тип, диапазон дат. Пустое состояние внутри карточки: «В ближайший месяц одобренных отпусков нет».
   - Справа карточка «Открытые процессы»: сначала незакрытые увольнения, затем оформление. У строки имя, полоса прогресса, ссылка на карточку. Не больше 6 строк суммарно, далее ссылка «Все процессы».
3. Две карточки графиков в ряд, высота области графика 260px.
   - «Активные по отделам» — столбцы Recharts, ось Y с целыми числами, цвет `primary`.
   - «Одобренные дни отпуска по месяцам» — столбцы за текущий календарный год, цвет `primary-chart`. Месяц без данных — столбец 0, а не пропуск.
4. Карточка «Последние действия»: 8 записей журнала, формат `12 дек, 14:30`.

Графики — клиентские компоненты, данные приходят с сервера готовым массивом. Подписей-заглушек с выдуманными числами нет.

### Сотрудники `/employees`

Описание: «Карточки, статусы и поиск». Кнопка «Новый сотрудник».

Фильтры: поиск (имя, фамилия, почта, должность), отдел, статус. Таблица: Сотрудник (имя и почта второй строкой), Должность, Отдел, Статус, Дата выхода, Зарплата. Порядок — фамилия, затем имя. 10 строк на страницу. Клик по строке ведёт на `/employees/{id}`.

### Новый сотрудник `/employees/new`

Описание: «После сохранения система создаст задачи оформления». Форма в карточке шириной 720px, поля в две колонки.

| Поле | Компонент |
| --- | --- |
| Имя, Фамилия | Input |
| Почта, Телефон | Input, телефон с подписью «Необязательно» |
| Должность | Input |
| Отдел | Select по отделам из базы |
| Зарплата | Input number, подпись «USD в год» |
| Дата выхода | кнопка с датой открывает Calendar в Popover |

Снизу справа «Отмена» (ссылка на список) и «Создать сотрудника». Статус на форме не выбирается: текст под кнопками «Статус после создания — „Оформляется“».

### Карточка `/employees/{id}`

Слева в шапке контента имя `headline-lg`, под ним должность и отдел, справа `StatusBadge` и кнопки по статусу:

| Статус | Кнопки |
| --- | --- |
| `ONBOARDING` | «Изменить», «К задачам оформления» (скролл к вкладке) |
| `ACTIVE` | «Изменить», «Новая заявка», «Начать увольнение» |
| `OFFBOARDING` | «К процедуре увольнения» |
| `TERMINATED` | кнопок изменения нет |

Вкладки под шапкой: «Профиль», «Оформление», «Отпуска», «Увольнение».

- Профиль — сетка определений: почта, телефон, зарплата, дата выхода, дата увольнения если есть. Блок остатка ежегодного отпуска на текущий и следующий календарный год: «Доступно 12 из 20». Ссылка «Скорректировать остаток» видна для `ACTIVE` и `ONBOARDING` и открывает диалог: год, число со знаком (целое, не ноль), комментарий от 3 символов.
- Оформление — полоса прогресса и список `TaskRow`. Если все обязательные задачи готовы и статус ещё `ONBOARDING`, над списком полоса `alert-accent` и кнопка «Завершить оформление».
- Отпуска — таблица заявок этого сотрудника и кнопка «Новая заявка», если статус `ACTIVE`.
- Увольнение — пустое пояснение и кнопка «Начать увольнение» для `ACTIVE` и `ONBOARDING`. Если процедура есть, краткая сводка и ссылка на `/offboarding/{id}`.

### Редактирование `/employees/{id}/edit`

Та же форма, что при создании, заполненная данными. Дата выхода доступна только в статусе `ONBOARDING`. В `OFFBOARDING` и `TERMINATED` маршрута редактирования нет: сервер возвращает на карточку. Статус в форме отсутствует.

### Онбординг `/onboarding`

Описание: «Сотрудники, которых ещё не перевели в активные». Список карточек, не таблица. Карточка: имя, должность, отдел, дата выхода, полоса «N из M обязательных», две ближайшие незакрытые задачи. Вся карточка — ссылка на вкладку оформления сотрудника. Сортировка: раньше дата выхода, затем фамилия. Сотрудник, у которого обязательные задачи уже закрыты, остаётся в списке до подтверждения и помечается бейджем «Готово к активации».

### Отпуска `/leaves`

Описание: «Заявки, которые HR создаёт и решает сам». Кнопка «Новая заявка».

Фильтры: сотрудник, тип, статус, дата «с», дата «по». Таблица: Сотрудник, Тип, Даты, Дней, Статус, Создана. «Дней» — сохранённый снимок расчёта. Строка ведёт на `/leaves/{id}`. 10 строк, сортировка по дате создания, новые сверху.

Типы на экране: «Ежегодный», «Больничный», «Без сохранения», «Другое».

### Новая заявка `/leaves/new`

Карточка 720px. Если открыто с `?employeeId=`, сотрудник выбран. Поля: сотрудник (только `ACTIVE`), тип, начало, конец, комментарий. Комментарий обязателен только для типа «Другое» — подпись меняется на «Комментарий». Справа от дат, после того как обе выбраны, сервер на следующей отрисовке не требуется: клиент показывает предварительный подсчёт той же функцией, что и сервер, а подпись гласит «Рабочих дней: 7» или «Календарных дней: 2» для больничного. Подпись «Предварительно» стоит рядом, итог в базе всё равно считает сервер. Кнопка «Создать заявку».

### Заявка `/leaves/{id}`

Карточка-сводка: сотрудник, тип, даты, число дней, комментарий, статус, кто и когда решил. Блок «Как посчитаны дни»: одна строка правила, например «Вычтены выходные и корпоративные нерабочие дни. Праздничные и выходные в диапазон входят, в число дней — нет.»

Кнопки по статусу `PENDING`: «Одобрить», «Отклонить». Отклонение открывает диалог с обязательным полем «Причина». Для `APPROVED` кнопка «Отменить отпуск», если сотрудник не в статусе `TERMINATED`. Для `REJECTED` и `CANCELLED` только просмотр и причина решения.

### Календарь `/leaves/calendar`

Описание: «Одобренные отпуска залиты, ожидающие показаны контуром». Навигация месяца ссылками «Назад» и «Далее», заголовок «Декабрь 2026». Сетка понедельник–воскресенье. В ячейке число, а ниже до двух имён. Если людей больше, текст «+N». Корпоративный нерабочий день — подпись `label-xs` под числом, фон ячейки `neutral`. Клик по имени ведёт на заявку. Данные месяца приходят с сервера по query `?month=2026-12`.

### Увольнения `/offboarding`

Описание: «Чек-лист увольнения. Доступы система только учитывает.» Кнопка «Новая процедура».

Таблица: Сотрудник, Дата увольнения, Причина, Прогресс, Статус. Причины на экране: «Собственное желание», «Соглашение сторон», «Окончание контракта», «Другое». Статусы процедуры: «В процессе», «Завершено», «Отменено». Сортировка: открытые сверху, среди них ближайшая дата увольнения.

### Новая процедура `/offboarding/new`

Карточка 720px. Сотрудник — селект людей в статусе `ACTIVE` и `ONBOARDING`. Дата увольнения не раньше даты выхода. Причина. Комментарий обязателен для «Другое». Если у человека есть одобренные отпуска с датой начала сегодня или позже, под формой список этих отпусков и текст «Система их не отменит. В чек-листе будет задача пересмотреть их вручную.» Кнопка «Начать увольнение» открывает диалог подтверждения.

### Процедура `/offboarding/{id}`

Шапка: имя, дата, причина, бейдж статуса. Полоса прогресса. Список `TaskRow`. У задачи про доступы описание под заголовком: «Отметьте, когда доступы отозваны. Приложение само ничего не отключает.» У задачи про отпуска — число будущих одобренных заявок.

Когда все обязательные задачи в статусе `DONE` и процедура «В процессе», кнопка «Завершить увольнение». Пока процедура «В процессе», вторичная кнопка «Отменить процедуру». В статусах «Завершено» и «Отменено» задач не менять: строки без меню.

### Журнал `/audit`

Описание: «Кто и что изменил». Фильтр по типу сущности: Все, Сотрудники, Отпуска, Увольнения. Таблица: Время, Событие, Объект, Сотрудник HR. Объект — ссылка на карточку сотрудника, заявку или процедуру. 20 строк на страницу. Записи только для чтения.
