<p align="center"><a href="https://persona-lore-ru.vercel.app/"><img src="docs/cover.jpg" alt="P5X: лор на русском" width="100%"></a></p>

<h1 align="center">P5X: лор на русском</h1>

<p align="center">
Фанатский сайт о героях <b>Persona 5: The Phantom X</b>.<br>
Кто они, с кем дружат, с кем враждуют и чем живут между вылазками в Мементос.<br><br>
<a href="https://persona-lore-ru.vercel.app/"><b>Открыть сайт: persona-lore-ru.vercel.app</b></a>
</p>

<p align="center">
<img alt="Героев: 41" src="https://img.shields.io/badge/героев-41-d9000d?style=for-the-badge&labelColor=0a0a0a">
<img alt="Романов: 17" src="https://img.shields.io/badge/романов-17-d9000d?style=for-the-badge&labelColor=0a0a0a">
<img alt="Связей: 105" src="https://img.shields.io/badge/связей-105-d9000d?style=for-the-badge&labelColor=0a0a0a">
<img alt="Картинок в альбомах: 492" src="https://img.shields.io/badge/картинок_в_альбомах-492-d9000d?style=for-the-badge&labelColor=0a0a0a">
</p>

> **Спойлеры скрыты.** Сюжетные повороты спрятаны под кнопками, пока вы сами их не откроете. Исключение — страницы романов: там линия героини пересказана до финала.

## Что внутри

| Раздел | О чём он |
| --- | --- |
| **Карта связей** | 41 персонаж в одном круге. Нажмите на героя и увидите, кто ему друг, родня или враг. |
| **Персонажи** | Биография, возраст, день рождения, персона, отношения и фотоальбом каждого героя. |
| **Сюжет** | Лента от пролога до 6-й главы: место, злодей, кто вступил в команду. |
| **Пары** | Что двое думают друг о друге и в какой главе это было. |
| **Романы** | 17 героинь: гайд по рангам, ответы, подарки с ценами и магазинами, отметки прогресса. |
| **Развлечения** | Тест «Кто ты из воров», письмо-вызов из вырезанных букв и календарь дней рождения. |

## Как это выглядит

| | |
| --- | --- |
| ![Карта связей](docs/screens/02-karta-svyazey.jpg) | ![Персонажи](docs/screens/03-personazhi.jpg) |
| ![Страница героя](docs/screens/04-stranica-geroya.jpg) | ![Сюжет по главам](docs/screens/06-syuzhet.jpg) |
| ![Страница пары](docs/screens/07-para.jpg) | ![Письмо-вызов](docs/screens/09-pismo-vyzov.jpg) |

<details>
<summary><b>На телефоне</b></summary>
<br>
<p align="center">
<img src="docs/screens/telefon-1-karta.jpg" width="24%" alt="Карта связей на телефоне">
<img src="docs/screens/telefon-2-geroy.jpg" width="24%" alt="Страница героя на телефоне">
<img src="docs/screens/telefon-3-syuzhet.jpg" width="24%" alt="Сюжет на телефоне">
<img src="docs/screens/telefon-5-pismo.jpg" width="24%" alt="Письмо-вызов на телефоне">
</p>
</details>

## Как запустить

Проще всего открыть [persona-lore-ru.vercel.app](https://persona-lore-ru.vercel.app/). Чтобы запустить у себя, скачайте папку и откройте `index.html` двойным щелчком. Устанавливать и собирать ничего не нужно.

## Как устроено

Обычные HTML, CSS и JavaScript без фреймворков.

```text
index.html     каркас страницы и меню
css/           оформление и анимация
js/            разделы сайта: карта, герои, сюжет, пары, романы, развлечения
data/          тексты: по файлу на героя, сюжет, пары, магазины
img/           портреты и альбомы
fonts/         шрифты
docs/          скриншоты для этой страницы
```

- **Анимация и звук** включаются значками в шапке. Звуки меню созданы кодом сайта, файлов из игры среди них нет.
- **Отметки и избранное** хранятся только в браузере посетителя и никуда не отправляются.

## Откуда сведения

Факты сверены по вики и гайдам: [Megami Tensei Wiki на Fandom](https://megamitensei.fandom.com/wiki/), [megatenwiki.com](https://megatenwiki.com/), [Lufelnet](https://lufel.net/), Hardcore Gamer. У каждого героя список источников свой, он внизу его страницы. Тексты — собственный пересказ, а не перевод диалогов игры. Где данных нет, так и написано.

Нашли ошибку? Напишите в Issues, лучше сразу со ссылкой на источник.

## Права

Это некоммерческий фанатский проект, не связанный с правообладателями. Persona 5: The Phantom X, её персонажи и изображения принадлежат **Atlus, Sega и Perfect World**. По просьбе правообладателя материалы будут убраны.

Сторонние части: библиотека [Motion](https://motion.dev) ([лицензия](js/lib/motion-LICENSE.md)), шрифты [Dela Gothic One](https://fonts.google.com/specimen/Dela+Gothic+One), [Golos Text](https://fonts.google.com/specimen/Golos+Text) и [Sofia Sans Extra Condensed](https://fonts.google.com/specimen/Sofia+Sans+Extra+Condensed) по лицензии [SIL Open Font License](https://openfontlicense.org).
