# API библиотеки — запросы curl

Копируй команды в **Git Bash**. Сервер должен быть запущен на `http://localhost:3000`.

- Сначала выполни вход: вместо `ВАШ_ПАРОЛЬ` укажи пароль существующего пользователя, вместо `admin@example.test` — его email.
- Cookie сохраняется в `/tmp/library-cookies.txt`. Остальные команды используют этот файл автоматически.
- Во всех примерах `1` — условный ID. Подставляй ID из ответов своего сервера. ID автора, категории, пользователя, книги и выдачи могут отличаться.
- `-i` показывает HTTP-статус, заголовки и тело ответа.
- Команды создания, изменения и удаления реально меняют БД. Не выполняй всё подряд на нужных данных.

## 1. Вход

**POST /api/auth/login** → `200`, пользователь и cookie сессии.

```bash
curl -i -c /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"email":"admin@example.test","password":"ВАШ_ПАРОЛЬ"}' http://localhost:3000/api/auth/login
```

Публичной регистрации нет. Первый пользователь создаётся через `npm run db:seed`; остальные — запросом создания пользователя после входа.

Все запросы ниже, кроме выхода, требуют входа. Не меняй `localhost` на `127.0.0.1` между запросами: cookie привязана к хосту.

## 2. Авторы

### Список авторов — 200

```bash
curl -i -b /tmp/library-cookies.txt http://localhost:3000/api/authors
```

### Автор по ID — 200

```bash
curl -i -b /tmp/library-cookies.txt http://localhost:3000/api/authors/1
```

### Создать автора — 201

```bash
curl -i -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"name":"Александр Пушкин"}' http://localhost:3000/api/authors
```

В ответе будет созданный автор с его ID:

```json
{"id":1,"name":"Александр Пушкин"}
```

### Изменить автора — 200

```bash
curl -i -X PATCH -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"name":"А. С. Пушкин"}' http://localhost:3000/api/authors/1
```

### Удалить автора — 204

```bash
curl -i -X DELETE -b /tmp/library-cookies.txt http://localhost:3000/api/authors/1
```

Если на автора ссылаются книги, будет `409`. Сначала нужно удалить эти книги.

## 3. Категории

### Список категорий — 200

```bash
curl -i -b /tmp/library-cookies.txt http://localhost:3000/api/categories
```

### Категория по ID — 200

```bash
curl -i -b /tmp/library-cookies.txt http://localhost:3000/api/categories/1
```

### Создать категорию — 201

```bash
curl -i -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"name":"Классическая литература"}' http://localhost:3000/api/categories
```

Пример ответа:

```json
{"id":1,"name":"Классическая литература"}
```

### Изменить категорию — 200

```bash
curl -i -X PATCH -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"name":"Русская классика"}' http://localhost:3000/api/categories/1
```

### Удалить категорию — 204

```bash
curl -i -X DELETE -b /tmp/library-cookies.txt http://localhost:3000/api/categories/1
```

Если есть книги этой категории, будет `409`.

## 4. Книги

Одна запись — один физический экземпляр книги. Для создания нужны ID существующих автора и категории.

### Список книг — 200

```bash
curl -i -b /tmp/library-cookies.txt http://localhost:3000/api/books
```

### Книга по ID — 200

```bash
curl -i -b /tmp/library-cookies.txt http://localhost:3000/api/books/1
```

### Создать книгу — 201

```bash
curl -i -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"title":"Евгений Онегин","authorId":1,"categoryId":1}' http://localhost:3000/api/books
```

Пример ответа:

```json
{"id":1,"title":"Евгений Онегин","authorId":1,"categoryId":1}
```

### Изменить только название — 200

```bash
curl -i -X PATCH -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"title":"Евгений Онегин — учебный экземпляр"}' http://localhost:3000/api/books/1
```

### Изменить автора и категорию — 200

Автор и категория с ID `2` должны существовать.

```bash
curl -i -X PATCH -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"authorId":2,"categoryId":2}' http://localhost:3000/api/books/1
```

### Изменить все поля книги — 200

```bash
curl -i -X PATCH -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"title":"Новое название","authorId":1,"categoryId":1}' http://localhost:3000/api/books/1
```

### Удалить книгу — 204

```bash
curl -i -X DELETE -b /tmp/library-cookies.txt http://localhost:3000/api/books/1
```

Если у книги есть выдачи, даже закрытые, будет `409`. Сначала нужно удалить выдачи.

## 5. Пользователи

Любой вошедший пользователь имеет доступ ко всем пользователям: отдельных ролей в проекте нет. Пароль и его хеш API никогда не возвращает.

### Список пользователей — 200

```bash
curl -i -b /tmp/library-cookies.txt http://localhost:3000/api/users
```

### Пользователь по ID — 200

```bash
curl -i -b /tmp/library-cookies.txt http://localhost:3000/api/users/1
```

### Создать пользователя — 201

Email должен быть свободен. Пароль ниже — только пример для локальной тестовой учётной записи.

```bash
curl -i -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"name":"Тестовый читатель","email":"reader@example.test","password":"ReaderPass123!"}' http://localhost:3000/api/users
```

Пример ответа:

```json
{"id":2,"name":"Тестовый читатель","email":"reader@example.test"}
```

### Изменить имя пользователя — 200

Здесь и ниже `2` — ID отдельного тестового пользователя, не исходной учётной записи.

```bash
curl -i -X PATCH -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"name":"Читатель библиотеки"}' http://localhost:3000/api/users/2
```

### Изменить email — 200

```bash
curl -i -X PATCH -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"email":"reader-new@example.test"}' http://localhost:3000/api/users/2
```

### Изменить пароль — 200

```bash
curl -i -X PATCH -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"password":"NewReaderPass123!"}' http://localhost:3000/api/users/2
```

### Изменить все поля пользователя — 200

```bash
curl -i -X PATCH -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"name":"Новый читатель","email":"reader-updated@example.test","password":"UpdatedPass123!"}' http://localhost:3000/api/users/2
```

### Удалить пользователя — 204

```bash
curl -i -X DELETE -b /tmp/library-cookies.txt http://localhost:3000/api/users/2
```

Если у пользователя есть выдачи, даже закрытые, будет `409`. Если удалить пользователя текущей сессии, следующие защищённые запросы вернут `401`.

## 6. Выдачи и возврат

Для выдачи нужны ID существующих книги и пользователя. Книга не должна иметь открытой выдачи.

### Список выдач — 200

```bash
curl -i -b /tmp/library-cookies.txt http://localhost:3000/api/loans
```

### Выдача по ID — 200

```bash
curl -i -b /tmp/library-cookies.txt http://localhost:3000/api/loans/1
```

### Выдать книгу — 201

Здесь книга имеет ID `1`, читатель — ID `2`. Подставь свои значения.

```bash
curl -i -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"bookId":1,"userId":2}' http://localhost:3000/api/loans
```

Пример ответа:

```json
{"id":1,"bookId":1,"userId":2,"loanedAt":"2026-12-18T10:00:00.000Z","returnedAt":null}
```

`loanedAt` задаётся сервером. `returnedAt: null` означает, что книгу ещё не вернули. Повторная выдача занятой книги вернёт `409`.

### Вернуть книгу — 200

В URL укажи **ID выдачи**, а не книги. Замени дату на реальную дату возврата, не раньше `loanedAt` из ответа. Дата ниже — пример, она не подходит автоматически для новой выдачи.

```bash
curl -i -X PATCH -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"returnedAt":"2026-12-18T12:00:00Z"}' http://localhost:3000/api/loans/1
```

Можно указать часовой пояс вместо `Z`:

```bash
curl -i -X PATCH -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"returnedAt":"2026-12-18T15:00:00+03:00"}' http://localhost:3000/api/loans/1
```

Эти две даты обозначают один момент времени. В ответе дата будет в UTC с `Z`.

В выдаче разрешено менять **только `returnedAt`**. Уже закрытой выдаче можно изменить дату возврата. Передать `null`, чтобы открыть её заново, нельзя. Будущая дата разрешена и сразу закрывает выдачу. После возврата ту же книгу можно выдать новым POST-запросом.

### Удалить выдачу — 204

```bash
curl -i -X DELETE -b /tmp/library-cookies.txt http://localhost:3000/api/loans/1
```

Удаляется сама история выдачи — открытая или закрытая. Для обычного возврата используй PATCH выше, а не DELETE.

## 7. Выход

**POST /api/auth/logout** → `204`, без тела ответа. Сессия уничтожается, cookie очищается в файле.

```bash
curl -i -X POST -b /tmp/library-cookies.txt -c /tmp/library-cookies.txt http://localhost:3000/api/auth/logout
```

Повторный выход разрешён и тоже возвращает `204`.

## 8. Проверка ошибок через curl

Для всех проверок ниже, кроме первой, сначала войди заново, если уже выполнил выход. Проверки существующих записей требуют правильных ID.

### Нет сессии — 401

Запрос специально без `-b`:

```bash
curl -i http://localhost:3000/api/books
```

### Неверный пароль — 401

Используй существующий email и заведомо неправильный пароль:

```bash
curl -i -H 'Content-Type: application/json' -d '{"email":"admin@example.test","password":"WrongPassword123!"}' http://localhost:3000/api/auth/login
```

### Пустое имя — 400

```bash
curl -i -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"name":"   "}' http://localhost:3000/api/authors
```

### Неизвестное поле — 400

```bash
curl -i -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"name":"Автор","extra":true}' http://localhost:3000/api/authors
```

### Пустой PATCH — 400

```bash
curl -i -X PATCH -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{}' http://localhost:3000/api/books/1
```

### Строка вместо числового ID в JSON — 400

```bash
curl -i -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"title":"Книга","authorId":"1","categoryId":1}' http://localhost:3000/api/books
```

### Невалидный ID в URL — 400

```bash
curl -i -b /tmp/library-cookies.txt http://localhost:3000/api/books/abc
```

### Запись не найдена — 404

Убедись, что книги с таким ID нет:

```bash
curl -i -b /tmp/library-cookies.txt http://localhost:3000/api/books/2147483647
```

### Несуществующий автор — 400

Категория с ID `1` должна существовать, автор с ID `2147483647` — отсутствовать:

```bash
curl -i -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"title":"Книга","authorId":2147483647,"categoryId":1}' http://localhost:3000/api/books
```

### Занятый email — 409

Выполняй, только если пользователь `reader@example.test` уже существует:

```bash
curl -i -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"name":"Дубликат","email":"reader@example.test","password":"ReaderPass123!"}' http://localhost:3000/api/users
```

### Слишком короткий пароль — 400

```bash
curl -i -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"name":"Читатель","email":"short-password@example.test","password":"123"}' http://localhost:3000/api/users
```

### Повторная выдача занятой книги — 409

Выполняй, когда книга `1` уже имеет открытую выдачу, а пользователь `2` существует:

```bash
curl -i -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"bookId":1,"userId":2}' http://localhost:3000/api/loans
```

### Возврат раньше выдачи — 400

Выдача `1` должна существовать и быть создана позже указанной даты:

```bash
curl -i -X PATCH -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"returnedAt":"1900-01-01T00:00:00Z"}' http://localhost:3000/api/loans/1
```

### Возврат без часового пояса — 400

```bash
curl -i -X PATCH -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"returnedAt":"2026-12-18T12:00:00"}' http://localhost:3000/api/loans/1
```

### Попытка снова открыть выдачу — 400

```bash
curl -i -X PATCH -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{"returnedAt":null}' http://localhost:3000/api/loans/1
```

### Сломанный JSON — 400

```bash
curl -i -b /tmp/library-cookies.txt -H 'Content-Type: application/json' -d '{bad' http://localhost:3000/api/authors
```

### Неизвестный маршрут — 404 с действующей сессией

```bash
curl -i -b /tmp/library-cookies.txt http://localhost:3000/api/not-found
```

Без сессии этот путь вернёт `401`. Неподдерживаемый метод вроде PUT с действующей сессией возвращает `404`, а не `405`.

## 9. Коротко об ограничениях

- Списки возвращаются массивами, по `id` по возрастанию. Поиска, фильтров и пагинации нет.
- Имена и названия: 1–200 символов после удаления крайних пробелов.
- ID: целые числа от `1` до `2147483647`. В JSON — числа без кавычек.
- Email очищается от крайних пробелов, приводится к нижнему регистру и должен быть уникален.
- Пароль при создании/изменении: минимум 8 символов, максимум 72 **байта UTF-8**. При входе — непустая строка до 72 байт. Пробелы в пароле сохраняются.
- Неизвестные поля и пустой PATCH отклоняются. JSON-тело ограничено 16 КиБ.
- Cookie живёт один час; сессии хранятся в памяти сервера и теряются при его перезапуске. В production cookie требует HTTPS.
- Любой вошедший пользователь может выполнять все CRUD-операции. Смена пароля не отзывает существующие сессии.
- Порядок удаления связанных записей: **выдачи → книги → авторы/категории и пользователи**. Закрытые выдачи тоже мешают удалению книги и пользователя.

| Статус | Значение |
| --- | --- |
| 200 | Успешное чтение, изменение или вход |
| 201 | Запись создана, её ID находится в ответе |
| 204 | Удаление или выход выполнены; тела нет |
| 400 | Неверные поля, ID, JSON, дата или отсутствующая связанная запись |
| 401 | Нет действующей сессии или неверные данные входа |
| 404 | Запись или маршрут не найдены |
| 409 | Занятый email, связанные записи, занятая книга или конфликт параллельных изменений |
| 413 | JSON-тело больше 16 КиБ |
| 500 | Внутренняя ошибка сервера |

Ошибки возвращаются в формате:

```json
{"message":"Книга уже выдана"}
```

Запуск приложения: [README.md](README.md). Расширенный сценарный набор: [QUERIES.md](QUERIES.md).
