# MediaFire — Пакетная загрузка выбранных файлов

[🇧🇷 Português](README.md) · [🇬🇧 English](README.en.md) · [🇷🇺 Русский](README.ru.md)

[![Tampermonkey](https://img.shields.io/badge/Tampermonkey-userscript-2b6cb0?logo=tampermonkey)](https://www.tampermonkey.net/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/xkhalahari/mediafire-batch-download?style=social)](https://github.com/xkhalahari/mediafire-batch-download/stargazers)

Userscript для [Tampermonkey](https://www.tampermonkey.net/) (также работает в Violentmonkey): получает список **всех файлов папки MediaFire**, позволяет отметить нужные и скачивать их по очереди с настраиваемой задержкой, фильтром и журналом прогресса.

## Возможности

- Список загружается через внутренний API MediaFire с постраничной подгрузкой (прокручивать папку не нужно)
- Чекбоксы, кнопки **Все / Ничего / Инвертировать** и фильтр по имени файла
- Для каждого выбранного файла находится прямая ссылка и запускается скачивание по очереди
- Настраиваемая задержка между загрузками (по умолчанию 2,5 с)
- Опция **Включать подпапки** (до 4 уровней вглубь)
- Кнопка **Стоп**, сворачиваемая панель и журнал результатов по каждому файлу

## Установка

**[👉 Установка в один клик через Tampermonkey](https://raw.githubusercontent.com/xkhalahari/mediafire-batch-download/main/mediafire-baixar-selecionados.user.js)** (Tampermonkey распознает ссылку на `.user.js` и откроет экран установки; или выполните шаги вручную ниже)

1. Установите [Tampermonkey](https://www.tampermonkey.net/) в браузер
2. Откройте Tampermonkey → **Панель управления → Создать новый скрипт**
3. Вставьте содержимое [`mediafire-baixar-selecionados.user.js`](mediafire-baixar-selecionados.user.js) и сохраните (`Ctrl+S`)
4. Откройте папку на MediaFire (`https://www.mediafire.com/folder/...`)

## Использование

1. В правом нижнем углу появится панель со списком файлов папки
2. Отметьте нужные файлы и нажмите **⬇ Baixar selecionados** («Скачать выбранные»)
3. Прогресс и ошибки отображаются в журнале панели

## ⚠️ Разрешения браузера (важно)

Браузеры на базе Chromium (Chrome, Edge, Brave) по умолчанию блокируют множественные автоматические загрузки. Разрешите их для MediaFire:

- **Настройки → Конфиденциальность и безопасность → Настройки сайтов → Автоматические загрузки → Разрешить** (добавьте `www.mediafire.com`)
- Также разрешите **Всплывающие окна** для `www.mediafire.com` (используются только как резервный вариант, если прямая ссылка не найдена в HTML страницы файла)

## Ограничения

- ZIP-архив из выбранных файлов не создаётся: файлы скачиваются по одному, последовательно
- Файлы с паролем или приватные ссылки без авторизации могут не скачаться
- Не злоупотребляйте, чтобы не получить ограничение запросов со стороны MediaFire

## Лицензия

MIT — свободное использование и изменение.
