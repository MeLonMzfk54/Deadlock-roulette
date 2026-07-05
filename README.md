# Deadlock Roulette

Веб-приложение на Vue 3 + TypeScript + Vite + Tailwind CSS — колесо фортуны для предметов из игры [Deadlock](https://www.playdeadlock.com/).

## Возможности

- Загрузка предметов из [Deadlock Assets API](https://assets.deadlock-api.com)
- Категории как в игре: **Weapon**, **Vitality**, **Spirit**
- Добавление/удаление предметов в колесо по клику
- Анимированное колесо (Canvas) с плавным замедлением
- История выпадений (сохраняется в `localStorage`)

## Запуск

```bash
npm install
npm run dev
```

Сборка:

```bash
npm run build
npm run preview
```

## API

Используется эндпоинт `GET /v2/items/by-slot-type/{weapon|vitality|spirit}` — только улучшения из магазина (`shopable`).
