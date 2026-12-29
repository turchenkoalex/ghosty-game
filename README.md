# Ghosty

2D-игра на [Construct 3](https://www.construct.net): милое зелёное привидение с волшебным грибком летит домой через лес, город, лабораторию, завод и Луну.

## Как запустить

Нужны git и браузер, лучше Chrome.

1. Скачай игру и собери файл проекта:

   ```
   git clone https://github.com/turchenkoalex/ghosty-game.git
   cd ghosty-game
   git archive --format=zip -o ../ghosty.c3p HEAD
   ```

2. Открой [editor.construct.net](https://editor.construct.net) и перетащи в окно файл `ghosty.c3p` (он появится рядом с папкой `ghosty-game`).
3. Нажми Preview.

Чтобы обновить игру, выполни в папке `git pull` и повтори команду `git archive`.

Монетки и покупки хранятся в браузере, на другой компьютер они не переносятся.

## Управление

| Клавиши | Действие |
| --- | --- |
| WASD или стрелки | лететь |
| Левая кнопка мыши или пробел | луч из грибка |
| E / Q | взять подарок / отказаться |
| Esc или P | пауза |
| M | звук |
| 1–5, 6 | уровень или магазин на стартовом экране |

## Лицензии

Шрифт Handjet: SIL Open Font License 1.1, текст в `tools/OFL-Handjet.txt`.
