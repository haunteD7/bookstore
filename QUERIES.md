# Тестовые запросы к API библиотеки

Набор для ручной проверки в **Git Bash / Bash**: более 90 HTTP-запросов с ожидаемыми статусами, полный CRUD, ошибки валидации и проверки бизнес-правил. Справочник: [API.md](API.md). В Postman можно переносить метод, URL и JSON из этих примеров; cookie после входа сохраняется автоматически.

> Запросы изменяют БД. Выполняйте их на локальной учебной БД без ценных данных. Набор создаёт собственные записи; не подставляйте ID seed-записей. Блоки выполняются по порядку в одном терминале. Это ручные сценарии, а не автоматически проверяющий статусы тестовый скрипт. Если получили неожиданный статус, остановитесь и проверьте состояние данных.

## 1. Подготовка

Запустите проект по README. Нужны `curl` и Node.js, который уже требуется самому проекту. `jq` не нужен. В PowerShell откройте Git Bash: синтаксис функций ниже не подходит для PowerShell.

```bash
BASE='http://localhost:3000/api'
COOKIE=$(mktemp)
READER_COOKIE=$(mktemp)
# Уникальный суффикс, чтобы повторный запуск не конфликтовал по email.
RUN="$(date +%s)-$RANDOM"
EMAIL="reader-$RUN@example.test"
PASSWORD='ReaderPass123!'
NEW_PASSWORD='UpdatedPass456!'
# Это валидный ID, который должен отсутствовать в вашей БД.
MISSING=2147483647
```

Убедитесь, что `MISSING` действительно не занят. Если занят, выберите другой отсутствующий положительный ID в пределах PostgreSQL Int.

Функция печатает тело и HTTP-статус. Она всегда использует основную cookie-сессию; там, где нужна другая сессия или отсутствие сессии, используется отдельный `curl`.

```bash
api() {
  local method="$1" path="$2"
  if [ "$#" -ge 3 ]; then
    curl -sS -b "$COOKIE" -c "$COOKIE" -X "$method" \
      -H 'Content-Type: application/json' --data-raw "$3" \
      -w '\nHTTP %{http_code}\n' "$BASE$path"
  else
    curl -sS -b "$COOKIE" -c "$COOKIE" -X "$method" \
      -w '\nHTTP %{http_code}\n' "$BASE$path"
  fi
}

# Для создания: тело сохраняется в переменную, статус виден в терминале.
create() {
  curl -sS -b "$COOKIE" -c "$COOKIE" -X POST \
    -H 'Content-Type: application/json' --data-raw "$2" \
    -w '\nHTTP %{http_code}\n' "$BASE$1" |
    { IFS= read -r body; printf '%s\n' "$body"; cat >&2; }
}

# Извлечь ID из сохранённого JSON; при ответе-ошибке завершиться с ошибкой.
json_id() {
  node -e 'let s=""; process.stdin.setEncoding("utf8"); process.stdin.on("data",c=>s+=c); process.stdin.on("end",()=>{const v=JSON.parse(s); if(!Number.isInteger(v.id)||v.id<=0)process.exit(1); console.log(v.id);});'
}
```

Пароль seed-пользователя не зашит в примеры. Введите реальные данные действующей учётной записи (обычно из `SEED_EMAIL` / `SEED_PASSWORD`). JSON собирается через Node.js, поэтому кавычки и обратные слеши в пароле экранируются корректно. Значения вводятся без сохранения команды с паролем в истории.

```bash
read -r -p 'Email существующего пользователя: ' LOGIN_EMAIL
read -r -s -p 'Пароль: ' LOGIN_PASSWORD; printf '\n'
LOGIN_JSON=$(printf '%s\n%s' "$LOGIN_EMAIL" "$LOGIN_PASSWORD" | node -e 'let s="";process.stdin.setEncoding("utf8");process.stdin.on("data",c=>s+=c);process.stdin.on("end",()=>{const i=s.indexOf("\n");console.log(JSON.stringify({email:s.slice(0,i),password:s.slice(i+1)}));});')
unset LOGIN_PASSWORD
```

## 2. Сессия и вход

```bash
# 01. Без cookie: 401, «Необходимо войти в систему».
curl -sS -w '\nHTTP %{http_code}\n' "$BASE/books"

# 02. Неверный email/пароль: 401 (этот email не должен существовать).
api POST /auth/login '{"email":"unknown-login@example.test","password":"WrongPass123!"}'

# 03. Неверный формат email: 400.
api POST /auth/login '{"email":"not-an-email","password":"WrongPass123!"}'

# 04. Пустой пароль: 400.
api POST /auth/login '{"email":"unknown-login@example.test","password":""}'

# 05. Неизвестное поле: 400.
api POST /auth/login '{"email":"unknown-login@example.test","password":"WrongPass123!","role":"admin"}'

# 06. Корректный вход: 200, id/name/email, cookie library.sid.
api POST /auth/login "$LOGIN_JSON"
unset LOGIN_JSON LOGIN_EMAIL

# 07. Теперь доступ есть: 200, массив (может быть пустым).
api GET /books

# 08. Неизвестный маршрут с cookie: 404.
api GET /not-found

# 09. Неизвестный путь /api без cookie: 401, а не 404.
curl -sS -w '\nHTTP %{http_code}\n' "$BASE/not-found"

# 10. Неподдерживаемый метод с cookie: 404, не 405.
api PUT /books/1 '{"title":"Не должно примениться"}'
```

## 3. Создание своего тестового набора

При каждом создании ожидается **201**. Переменные ID извлекаются из реальных ответов, поэтому наличие seed-записей и значения счётчиков не имеют значения. Если команда с `json_id` завершилась ошибкой, не продолжайте.

```bash
# 11. Автор A: 201, имя в ответе без крайних пробелов.
AUTHOR_JSON=$(create /authors '{"name":"  Тестовый автор A  "}')
printf '%s\n' "$AUTHOR_JSON"
AUTHOR_ID=$(printf '%s' "$AUTHOR_JSON" | json_id)

# 12. Автор B: 201, нужен для проверки смены связи.
AUTHOR2_JSON=$(create /authors '{"name":"Тестовый автор B"}')
AUTHOR2_ID=$(printf '%s' "$AUTHOR2_JSON" | json_id)

# 13. Категория A: 201.
CATEGORY_JSON=$(create /categories '{"name":"Тестовая категория A"}')
CATEGORY_ID=$(printf '%s' "$CATEGORY_JSON" | json_id)

# 14. Категория B: 201.
CATEGORY2_JSON=$(create /categories '{"name":"Тестовая категория B"}')
CATEGORY2_ID=$(printf '%s' "$CATEGORY2_JSON" | json_id)

# 15. Читатель: 201; email нормализован, пароля/хеша в ответе нет.
USER_JSON=$(create /users "{\"name\":\"  Тестовый читатель  \",\"email\":\"  READER-$RUN@EXAMPLE.TEST  \",\"password\":\"$PASSWORD\"}")
printf '%s\n' "$USER_JSON"
USER_ID=$(printf '%s' "$USER_JSON" | json_id)

# 16. Книга A: 201.
BOOK_JSON=$(create /books "{\"title\":\"Тестовая книга A\",\"authorId\":$AUTHOR_ID,\"categoryId\":$CATEGORY_ID}")
BOOK_ID=$(printf '%s' "$BOOK_JSON" | json_id)

# 17. Книга B: 201, отдельный экземпляр для повторной выдачи/конкуренции.
BOOK2_JSON=$(create /books "{\"title\":\"Тестовая книга B\",\"authorId\":$AUTHOR_ID,\"categoryId\":$CATEGORY_ID}")
BOOK2_ID=$(printf '%s' "$BOOK2_JSON" | json_id)

printf 'author=%s author2=%s category=%s category2=%s user=%s book=%s book2=%s\n' \
  "$AUTHOR_ID" "$AUTHOR2_ID" "$CATEGORY_ID" "$CATEGORY2_ID" "$USER_ID" "$BOOK_ID" "$BOOK2_ID"
```

## 4. Чтение и изменение всех основных ресурсов

```bash
# 18–25. Всё 200. Списки — массивы, GET по ID — объект.
api GET /authors
api GET "/authors/$AUTHOR_ID"
api GET /categories
api GET "/categories/$CATEGORY_ID"
api GET /users
api GET "/users/$USER_ID"
api GET /books
api GET "/books/$BOOK_ID"

# 26. Изменить автора: 200, имя очищено от пробелов.
api PATCH "/authors/$AUTHOR_ID" '{"name":"  Тестовый автор после PATCH  "}'

# 27. Изменить категорию: 200.
api PATCH "/categories/$CATEGORY_ID" '{"name":"Категория после PATCH"}'

# 28. Изменить только название книги: 200; связи сохранены.
api PATCH "/books/$BOOK_ID" '{"title":"Название после PATCH"}'

# 29. Изменить обе связи книги: 200.
api PATCH "/books/$BOOK_ID" "{\"authorId\":$AUTHOR2_ID,\"categoryId\":$CATEGORY2_ID}"

# 30. Изменить имя пользователя: 200; email сохранён, passwordHash отсутствует.
api PATCH "/users/$USER_ID" '{"name":"Читатель после PATCH"}'

# 31. Изменить пароль: 200; новый пароль в ответе отсутствует.
api PATCH "/users/$USER_ID" "{\"password\":\"$NEW_PASSWORD\"}"

# 32. Вход со старым паролем: 401. Основную сессию не трогаем.
curl -sS -c "$READER_COOKIE" -H 'Content-Type: application/json' \
  --data-raw "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" \
  -w '\nHTTP %{http_code}\n' "$BASE/auth/login"

# 33. Вход с новым паролем: 200; отдельная сессия читателя.
curl -sS -c "$READER_COOKIE" -H 'Content-Type: application/json' \
  --data-raw "{\"email\":\"$EMAIL\",\"password\":\"$NEW_PASSWORD\"}" \
  -w '\nHTTP %{http_code}\n' "$BASE/auth/login"

# 34. Читатель видит всех пользователей: 200, ролей/разделения доступа нет.
curl -sS -b "$READER_COOKIE" -w '\nHTTP %{http_code}\n' "$BASE/users"
```

## 5. Валидация авторов и категорий

Каждый запрос ниже должен вернуть **400**, не создавая и не изменяя запись. Для встроенных ошибок Zod проверяйте наличие строкового `message`, а не точный англоязычный текст.

```bash
# 35–40. Пустые/неизвестные поля, неверный тип, пустой PATCH.
api POST /authors '{}'
api POST /authors '{"name":"   "}'
api POST /authors '{"name":123}'
api POST /authors '{"name":"Автор","extra":true}'
api PATCH "/authors/$AUTHOR_ID" '{}'
api PATCH "/authors/$AUTHOR_ID" '{"name":null}'

# 41. Имя из 201 символа: 400.
LONG_NAME=$(node -e 'console.log(JSON.stringify({name:"a".repeat(201)}))')
api POST /authors "$LONG_NAME"

# 42–44. Категории валидируются так же: 400.
api POST /categories '{"name":""}'
api POST /categories '{"name":"Категория","id":5}'
api PATCH "/categories/$CATEGORY_ID" '{}'
```

## 6. Валидация пользователей и уникальность email

```bash
# 45. Повторный email после нормализации: 409.
api POST /users "{\"name\":\"Дубль\",\"email\":\" READER-$RUN@EXAMPLE.TEST \",\"password\":\"$PASSWORD\"}"

# 46–51. Каждый запрос — 400.
api POST /users '{"name":"Имя","email":"broken","password":"password123"}'
api POST /users "{\"name\":\"Имя\",\"email\":\"short-$RUN@example.test\",\"password\":\"1234567\"}"
api POST /users "{\"name\":\"Имя\",\"email\":\"missing-$RUN@example.test\"}"
api PATCH "/users/$USER_ID" '{}'
api PATCH "/users/$USER_ID" '{"passwordHash":"not-accepted"}'
api PATCH "/users/$USER_ID" '{"email":null}'

# 52. 73 ASCII-байта пароля: 400.
LONG_PASSWORD=$(node -e 'console.log(JSON.stringify({password:"a".repeat(73)}))')
api PATCH "/users/$USER_ID" "$LONG_PASSWORD"

# 53. 37 кириллических букв = 74 байта UTF-8: 400.
UTF8_PASSWORD=$(node -e 'console.log(JSON.stringify({password:"я".repeat(37)}))')
api PATCH "/users/$USER_ID" "$UTF8_PASSWORD"
```

## 7. ID, отсутствующие записи и связи книг

```bash
# 54–59. Невалидный ID в URL: каждый 400.
api GET /books/0
api GET /books/-1
api GET /books/abc
api GET /books/1.5
api GET /books/2147483648
api GET /books/NaN

# 60–64. Валидный, но отсутствующий ID: каждый 404.
api GET "/authors/$MISSING"
api GET "/categories/$MISSING"
api GET "/books/$MISSING"
api GET "/users/$MISSING"
api GET "/loans/$MISSING"

# 65–67. Неверные поля книги: каждый 400.
api POST /books "{\"title\":\"Книга\",\"authorId\":\"$AUTHOR_ID\",\"categoryId\":$CATEGORY_ID}"
api POST /books "{\"title\":\"Книга\",\"authorId\":$AUTHOR_ID}"
api PATCH "/books/$BOOK_ID" '{}'

# 68. Не существует автор: 400, «Указанный автор не существует».
api POST /books "{\"title\":\"Книга\",\"authorId\":$MISSING,\"categoryId\":$CATEGORY_ID}"

# 69. Не существует категория: 400.
api PATCH "/books/$BOOK_ID" "{\"categoryId\":$MISSING}"

# 70. Нет целевой книги: 404.
api PATCH "/books/$MISSING" '{"title":"Не применится"}'

# 71. Нельзя удалить автора A: 409, на него ссылается книга B.
api DELETE "/authors/$AUTHOR_ID"

# 72. Нельзя удалить категорию A: 409, на неё ссылается книга B.
api DELETE "/categories/$CATEGORY_ID"
```

## 8. Выдача, возврат и запреты удаления

```bash
# 73. Новая выдача: 201, returnedAt=null, loanedAt назначен сервером.
LOAN_JSON=$(create /loans "{\"bookId\":$BOOK_ID,\"userId\":$USER_ID}")
printf '%s\n' "$LOAN_JSON"
LOAN_ID=$(printf '%s' "$LOAN_JSON" | json_id)

# Сохраним точную дату выдачи и дату на секунду позже — без привязки к календарю.
LOANED_AT=$(printf '%s' "$LOAN_JSON" | node -e 'let s="";process.stdin.on("data",c=>s+=c);process.stdin.on("end",()=>console.log(JSON.parse(s).loanedAt));')
RETURN_AT=$(printf '%s' "$LOANED_AT" | node -e 'let s="";process.stdin.on("data",c=>s+=c);process.stdin.on("end",()=>console.log(new Date(Date.parse(s)+1000).toISOString()));')

# 74–75. Чтение выдач: 200.
api GET /loans
api GET "/loans/$LOAN_ID"

# 76. Повторная выдача той же книги: 409, «Книга уже выдана».
api POST /loans "{\"bookId\":$BOOK_ID,\"userId\":$USER_ID}"

# 77–78. Нельзя удалить книгу и пользователя с выдачей: оба 409.
api DELETE "/books/$BOOK_ID"
api DELETE "/users/$USER_ID"

# 79–80. Отсутствующие связанные записи: оба 400.
api POST /loans "{\"bookId\":$MISSING,\"userId\":$USER_ID}"
api POST /loans "{\"bookId\":$BOOK2_ID,\"userId\":$MISSING}"

# 81–83. Запрещённые/отсутствующие поля: каждый 400.
api POST /loans "{\"bookId\":$BOOK2_ID,\"userId\":$USER_ID,\"returnedAt\":null}"
api PATCH "/loans/$LOAN_ID" "{\"bookId\":$BOOK2_ID}"
api PATCH "/loans/$LOAN_ID" '{}'

# 84–87. Неверные даты: каждый 400.
api PATCH "/loans/$LOAN_ID" '{"returnedAt":null}'
api PATCH "/loans/$LOAN_ID" '{"returnedAt":"not-a-date"}'
api PATCH "/loans/$LOAN_ID" '{"returnedAt":"2026-12-18T12:00:00"}'
api PATCH "/loans/$LOAN_ID" '{"returnedAt":"1900-01-01T00:00:00Z"}'

# 88. Дата ровно равна дате выдачи: 200, выдача закрывается.
api PATCH "/loans/$LOAN_ID" "{\"returnedAt\":\"$LOANED_AT\"}"

# 89. Повторное изменение даты закрытой выдачи: 200.
api PATCH "/loans/$LOAN_ID" "{\"returnedAt\":\"$RETURN_AT\"}"

# 90. Даже закрытая выдача блокирует удаление книги: 409.
api DELETE "/books/$BOOK_ID"

# 91. Теперь ту же книгу можно выдать снова: 201.
LOAN2_JSON=$(create /loans "{\"bookId\":$BOOK_ID,\"userId\":$USER_ID}")
LOAN2_ID=$(printf '%s' "$LOAN2_JSON" | json_id)

# 92. Удаление открытой выдачи: 204 (это не возврат, а удаление истории).
api DELETE "/loans/$LOAN2_ID"

# 93. Удалённая выдача: 404.
api GET "/loans/$LOAN2_ID"
```

## 9. Конкурентная выдача свободной книги

Необязательный сценарий; выполните **до очистки**, когда книга B ещё свободна. Это два локальных запроса, а не нагрузочное тестирование. Основной cookie-файл только читается: параллельная запись в него не выполняется.

```bash
RACE_BODY="{\"bookId\":$BOOK2_ID,\"userId\":$USER_ID}"
# 94–95. Один ответ 201, другой 409; порядок не определён.
(
  curl -sS -b "$COOKIE" -H 'Content-Type: application/json' \
    --data-raw "$RACE_BODY" -w '\nПервый: HTTP %{http_code}\n' "$BASE/loans" &
  curl -sS -b "$COOKIE" -H 'Content-Type: application/json' \
    --data-raw "$RACE_BODY" -w '\nВторой: HTTP %{http_code}\n' "$BASE/loans" &
  wait
)
```

Вывод параллельных команд может перемешаться. В ответе **201** запишите ID созданной выдачи. Перед очисткой удалите **только эту** выдачу:

```bash
read -r -p 'ID выдачи из успешного ответа конкурентного теста: ' RACE_LOAN_ID
# 96. 204. Проверьте ID перед выполнением!
api DELETE "/loans/$RACE_LOAN_ID"
```

При 409 допустимы `Книга уже выдана` или `Конфликт параллельных изменений. Повторите запрос`. Если оба запроса вернули 409, книга уже была занята до сценария. Если видите неожиданный результат, проверьте список выдач, а не повторяйте POST вслепую.

## 10. JSON-парсер и лимит размера

```bash
# 97. Сломанный JSON: 400, «Некорректный JSON».
api POST /authors '{bad'

# 98. Тело больше 16 КиБ: 413, а не ошибка длины имени 400.
OVERSIZED=$(node -e 'console.log(JSON.stringify({name:"a".repeat(20000)}))')
api POST /authors "$OVERSIZED"

# 99. Парсер выполняется раньше проверки сессии: без cookie всё равно 400.
curl -sS -H 'Content-Type: application/json' --data-raw '{bad' \
  -w '\nHTTP %{http_code}\n' "$BASE/authors"
```

## 11. Очистка только созданных записей

Предусловия: удалена `LOAN2_ID`, а если выполнялся конкурентный тест — удалена и `RACE_LOAN_ID`. Основная сессия принадлежит исходному пользователю, не тестовому читателю.

```bash
# 100. Удалить оставшуюся закрытую выдачу: 204.
api DELETE "/loans/$LOAN_ID"

# 101–102. Теперь обе книги удаляются: 204.
api DELETE "/books/$BOOK_ID"
api DELETE "/books/$BOOK2_ID"

# 103–106. Теперь можно удалить авторов и категории: каждый 204.
api DELETE "/authors/$AUTHOR_ID"
api DELETE "/authors/$AUTHOR2_ID"
api DELETE "/categories/$CATEGORY_ID"
api DELETE "/categories/$CATEGORY2_ID"

# 107. Удаление читателя после всех его выдач: 204.
api DELETE "/users/$USER_ID"

# 108. Старая сессия удалённого читателя больше не работает: 401.
curl -sS -b "$READER_COOKIE" -w '\nHTTP %{http_code}\n' "$BASE/books"

# 109–110. Повторное удаление и чтение удалённой книги: оба 404.
api DELETE "/books/$BOOK_ID"
api GET "/books/$BOOK_ID"

# 111. Выход из основной сессии: 204, тело пустое.
api POST /auth/logout

# 112. После выхода: 401.
api GET /books

# 113. Повторный выход без действующей сессии: 204.
api POST /auth/logout

# Удалить два временных cookie-файла, созданных этим набором.
rm -f -- "$COOKIE" "$READER_COOKIE"
unset COOKIE READER_COOKIE PASSWORD NEW_PASSWORD
```

Если прервали набор, сначала просмотрите свои записи и сохранённые переменные. Не выполняйте очистку с произвольными ID. Закрытая выдача всё ещё удерживает внешние ключи: порядок удаления — выдачи → книги → авторы/категории и пользователи.

## 12. Дополнительные граничные сценарии

Эти проверки выполняются отдельно, на своих временных записях; основной набор уже завершил сессию.

| Проверка | Запрос / условие | Ожидание |
| --- | --- | --- |
| Максимальная длина названия | POST автора с именем из ровно 200 `a` | 201; затем удалить созданного автора |
| Минимальное имя | POST категории с `{"name":"Я"}` | 201 |
| Максимальный пароль ASCII | PATCH своего тестового пользователя, 72 символа `a` | 200; 73 символа — 400 |
| Пароль с пробелами | Создать с паролем `"  pass123  "`, войти с точной строкой | 200; обрезанный пароль не эквивалентен |
| Часовой пояс | PATCH выдачи с ISO-датой со смещением `+03:00`, не раньше выдачи | 200; в ответе UTC с `Z` |
| Будущая дата возврата | PATCH выдачи с датой после текущего времени | 200; выдача сразу считается закрытой |
| Дубликат имени | Два POST автора с одинаковым `name` | Оба 201, разные ID |
| Дубликат названия книги | Два POST с одинаковыми title/authorId/categoryId | Оба 201, разные экземпляры |
| Неизвестные query-параметры | GET `/books?title=несуществующее&page=999` | 200, полный список, фильтры не работают |
| Нет JSON Content-Type | POST автора без нужного Content-Type | 400 из-за отсутствия распознанного JSON-тела |
| Удалить текущего пользователя | Войти отдельным читателем без выдач и удалить его ID | DELETE 204, следующий GET 401 |
| Изменить email на занятый | Создать двух временных пользователей; PATCH второго с email первого | 409; прежний email второго сохранён |

## 13. Автоматические тесты проекта

Примеры выше документируют ручные проверки; сами по себе они не подтверждают работоспособность запущенного сервера.

```bash
# Без БД:
npm run test:unit

# Только на выделенной тестовой БД; интеграционные тесты очищают её таблицы:
docker compose --profile test up -d --wait
npm run db:test:prepare
npm run test:integration
```

Для интеграционных тестов требуется `TEST_DATABASE_URL` на отдельную БД с суффиксом `_test`. Никогда не указывайте адрес БД с нужными данными. Подробнее — README и `tests/integration/api.test.ts`.
