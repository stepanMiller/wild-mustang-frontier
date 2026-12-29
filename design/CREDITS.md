# Wild Mustang · Frontier

Проект Степана Миллера для Луки. Долина Медного Брода, её планировка, названия, оформление, игровой код и системы движения разработаны для Frontier.

## Модели

Основой скелетной модели Янтаря и Ивы послужила [пегая серая арабская лошадь Grab3D](https://grab3d.com/models/animals/arabian-horse/) (CC0). Игровой образ мустанга художественный. Модель принадлежит к другой породе. Изменены профиль, пропорции, масти, рисунок шерсти и глаз, длина хвоста, движения ушей, аллюры и контакт копыт с землёй.

Люди, животные и дилижанс из бесплатной коллекции [Mint](https://mint.gg/free-3d-models). Указание CC0 на страницах моделей и в метаданных исходных GLB. Список исходников приведён ниже.

- [cowboy-character](https://mint.gg/free-3d-models/cowboy-character)
- [cowgirl-character](https://mint.gg/free-3d-models/cowgirl-character)
- [mustang-horse](https://mint.gg/free-3d-models/mustang-horse)
- [bay-horse](https://mint.gg/free-3d-models/bay-horse)
- [black-stallion-horse](https://mint.gg/free-3d-models/black-stallion-horse)
- [american-bison](https://mint.gg/free-3d-models/american-bison)
- [mule-deer-buck](https://mint.gg/free-3d-models/mule-deer-buck)
- [golden-eagle](https://mint.gg/free-3d-models/golden-eagle)
- [bartender-character](https://mint.gg/free-3d-models/bartender-character)
- [western-cowboy-character](https://mint.gg/free-3d-models/western-cowboy-character)
- [female-farmer-character](https://mint.gg/free-3d-models/female-farmer-character)
- [farmer-in-overalls](https://mint.gg/free-3d-models/farmer-in-overalls)
- [western-stagecoach](https://mint.gg/free-3d-models/western-stagecoach)

Обработка моделей включает сокращение числа полигонов, отбор мирных анимаций, фильтрацию треков, настройку шероховатости, сжатие карт, квантование координат и Meshopt. Данные о файлах находятся в [assets.json](assets.json).

## Поверхности, растительность, реквизит и свет

Все перечисленные ниже материалы взяты из [Poly Haven](https://polyhaven.com/license) по [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Использованы карты цвета, нормалей и шероховатости, фрагменты текстур растительности с прозрачностью, модели и верхние полусферы HDR-панорам. Для браузера исходники преобразованы в атласы WebP и GLB.

- [withered_grass](https://polyhaven.com/a/withered_grass) — Charlotte Baglioni
- [forest_ground_04](https://polyhaven.com/a/forest_ground_04) — Rob Tuytel, Rico Cilliers
- [dry_river_pebbles](https://polyhaven.com/a/dry_river_pebbles) — Amal Kumar
- [gravel_road](https://polyhaven.com/a/gravel_road) — Amal Kumar
- [rough_wood](https://polyhaven.com/a/rough_wood) — Rob Tuytel
- [brown_planks_03](https://polyhaven.com/a/brown_planks_03) — Rob Tuytel
- [weathered_brown_planks](https://polyhaven.com/a/weathered_brown_planks) — Dimitrios Savva, Rico Cilliers
- [weathered_plank_siding](https://polyhaven.com/a/weathered_plank_siding) — Dimitrios Savva
- [weathered_peeling_timber](https://polyhaven.com/a/weathered_peeling_timber) — Dimitrios Savva
- [rusty_corrugated_iron](https://polyhaven.com/a/rusty_corrugated_iron) — Charlotte Baglioni
- [red_plaster_weathered](https://polyhaven.com/a/red_plaster_weathered) — Amal Kumar
- [bark_brown_01](https://polyhaven.com/a/bark_brown_01) — Rob Tuytel
- [dark_wooden_planks](https://polyhaven.com/a/dark_wooden_planks) — Amal Kumar
- [red_sand](https://polyhaven.com/a/red_sand) — Rohit Seervi
- [sparse_grass](https://polyhaven.com/a/sparse_grass) — Amal Kumar
- [dry_ground_01](https://polyhaven.com/a/dry_ground_01) — Rob Tuytel
- [kloofendal_48d_partly_cloudy_puresky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) — Greg Zaal, Jarod Guest
- [qwantani_sunset_puresky](https://polyhaven.com/a/qwantani_sunset_puresky) — Greg Zaal, Jarod Guest
- [qwantani_night_puresky](https://polyhaven.com/a/qwantani_night_puresky) — Greg Zaal, Jarod Guest
- [kloofendal_overcast_puresky](https://polyhaven.com/a/kloofendal_overcast_puresky) — Greg Zaal
- [fir_tree_01](https://polyhaven.com/a/fir_tree_01) — Rob Tuytel, Rico Cilliers
- [jacaranda_tree](https://polyhaven.com/a/jacaranda_tree) — Rob Tuytel, Rico Cilliers
- [grass_medium_01](https://polyhaven.com/a/grass_medium_01) — Rob Tuytel, Rico Cilliers
- [boulder_01](https://polyhaven.com/a/boulder_01) — Rico Cilliers
- [namaqualand_boulder_04](https://polyhaven.com/a/namaqualand_boulder_04) — Jenelle van Heerden
- [barrel_03](https://polyhaven.com/a/barrel_03) — Serhii Khromov
- [shrub_01](https://polyhaven.com/a/shrub_01) — Rico Cilliers

## Типографика

[Oswald](https://fontsource.org/fonts/oswald), [Rye](https://fontsource.org/fonts/rye) и [Alegreya](https://fontsource.org/fonts/alegreya) распространяются по лицензии SIL Open Font License. Локальные WOFF2 и тексты лицензий расположены в [fonts](../docs/fonts/).

## Программы

Встроенные библиотеки [Three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE) и [meshoptimizer](https://github.com/zeux/meshoptimizer/blob/master/LICENSE.md) имеют лицензии MIT. Подготовка ресурсов — [glTF Transform](https://gltf-transform.dev/), [sharp](https://sharp.pixelplumbing.com/). Сборка — [esbuild](https://esbuild.github.io/). Тесты — [Playwright](https://playwright.dev/). Список версий закреплён в package-lock.json.

## Голоса и звуковой мир

Для Frontier в Sound созданы девять вымышленных голосов, инструментальная тема «Гребень» и банк отдельных ударов копыт. В сборке звучат 81 фраза на русском языке и обработанные звуковые фрагменты. Голоса созданы синтетически. Исходные профили в игру не входят. Во время игры внешняя генерация не используется.

Полевые записи и шумовые эффекты под [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) нарезаны, сведены и перекодированы в MP3. По исходным страницам Freesound можно найти описание каждой записи.

- [ponies.wav.wav](https://freesound.org/people/gipsi/sounds/398091/) от gipsi, тихие приветствия.
- [S01-07 Classic horse whinny](https://freesound.org/people/craigsmith/sounds/675418/) от craigsmith, перекличка табуна.
- [Horse neigh](https://freesound.org/people/felix.blume/sounds/385947/) от Félix Blume, ответ Дымка.
- [A herd of horses](https://freesound.org/people/gurek/sounds/547967/) от gurek, галоп в погоне.
- [Morning in Nebraska](https://freesound.org/people/Danjocross/sounds/503209/) от Danjocross, утро на равнине.
- [Wind light desert day steady eerie with crickets](https://freesound.org/people/kyles/sounds/454361/) от kyles, ветер и сверчки.
- [Steam train whistle](https://freesound.org/people/gadzooks/sounds/188240/) от gadzooks, дальний гудок.
- [Steam Train Coming Into the Station](https://freesound.org/people/NHumphrey/sounds/204416/) от NHumphrey, торможение.
