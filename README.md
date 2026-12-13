# Study Tracker

Organize study tasks by course. Filter tasks by course and status, edit their details, and open a course page to see its tasks.

## Run with Docker Compose

1. Clone the repository and open its root directory.
2. Copy `.env.example` to `.env` (`Copy-Item .env.example .env` in PowerShell or `cp .env.example .env` in a POSIX shell).
3. Replace the password placeholder with a random hex password. In PowerShell, generate one with `[guid]::NewGuid().ToString('N')`. Keep the username and database name URL-safe. The application uses `WEB_PORT` for the host port and defaults to internal API port 3000.
4. Run:

   ```sh
   docker compose up -d --build
   docker compose exec api node seed.js
   docker compose ps
   ```

5. Open [Study Tracker](http://localhost:8080/) or use the port you set in `WEB_PORT`.

The seed script uses the running API and checks for existing course codes and task titles within each course. Run it once at a time. Running it again with unchanged sample records adds zero tasks.

## Local development

Use Node.js 24 LTS and start a local MongoDB instance. In `server`, copy `.env.example` to `.env` and set `MONGODB_URI` for that instance, including credentials and `authSource` when needed. Use port 3000 to match the Vite proxy.

```sh
cd server
npm ci
node --env-file=.env server.js
```

In a second terminal from the repository root:

```sh
cd client
npm ci
npm run dev
```

Open the URL printed by Vite, usually [localhost:5173](http://localhost:5173/). Vite forwards `/api` to port 3000. We use Node's built-in `--env-file` flag to load local settings without an extra package. Compose supplies environment variables at runtime.

## File organization

- `server/app.js` sets up JSON parsing and mounts the routers and middleware. `server/server.js` connects to MongoDB, waits for the course index, and starts listening.
- `server/config.js` reads the environment, validates required settings, and exports frozen configuration.
- `server/models/` defines Mongoose schemas and the shared JSON transform.
- `server/routes/courses.js` owns course CRUD. `server/routes/tasks.js` owns task CRUD, filtering, and pagination. `courseWrites.js` serializes task creation and course deletion in the single API process.
- `server/middleware/HttpError.js` carries HTTP error data. `notFound.js` creates errors for unmatched routes. `errorHandler.js` maps errors to the shared JSON response and logs unexpected failures.
- `client/src/api/` wraps Fetch and exposes the courses and tasks requests. `pages/` and `components/` contain the React routes and controls.
- `compose.yaml` connects nginx, API, and MongoDB. `client/nginx.conf` serves the React build and proxies API requests.

## Testing evidence

The excerpts below capture the commands, status lines, and response bodies from the Compose run on December 13, 2026.

```text
> docker compose ps
NAME                    IMAGE                                                                     COMMAND                  SERVICE   CREATED          STATUS                    PORTS
study-tracker-api-1     sha256:52689b92580dd60e5662534ca6fa627eb6dab0f556e0a0527680ae5fe4306e64   "docker-entrypoint.s…"   api       3 minutes ago    Up 8 seconds (healthy)
study-tracker-mongo-1   mongo:8                                                                   "docker-entrypoint.s…"   mongo     15 seconds ago   Up 14 seconds (healthy)   27017/tcp
study-tracker-nginx-1   sha256:34d496389157cb3ab10a0bc2228c401cb2d467d564903daf3013e40ab8c895b1   "/docker-entrypoint.…"   nginx     3 minutes ago    Up 2 seconds              0.0.0.0:8080->80/tcp, [::]:8080->80/tcp
> docker compose exec -T api node seed.js
Seed complete. Tasks added: 4
> docker compose exec -T api node seed.js
Seed complete. Tasks added: 0
> Send JSON body via stdin: {
> curl.exe --silent --show-error --max-time 50 -i -X POST http://localhost:8080/api/tasks -H Content-Type: application/json --data-binary @-
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid JSON","details":[]}}
> curl.exe --silent --show-error --max-time 50 -i -X GET http://localhost:8080/api/tasks/bad-id
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid id","details":[]}}
> curl.exe --silent --show-error --max-time 50 -i -X GET http://localhost:8080/api/tasks/000000000000000000000000
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Task not found","details":[]}}
> Send JSON body via stdin: {}
> curl.exe --silent --show-error --max-time 50 -i -X POST http://localhost:8080/api/tasks -H Content-Type: application/json --data-binary @-
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Validation failed","details":[{"field":"title","message":"Path `title` is required."},{"field":"course","message":"Path `course` is required."}]}}
> Send JSON body via stdin: {"name":"Duplicate course","code":"web101"}
> curl.exe --silent --show-error --max-time 50 -i -X POST http://localhost:8080/api/courses -H Content-Type: application/json --data-binary @-
HTTP/1.1 409 Conflict
{"error":{"status":409,"message":"Duplicate value","details":[]}}
> curl.exe --silent --show-error --max-time 50 -i -X DELETE http://localhost:8080/api/courses/6b1e75f573d7295c162e57fa
HTTP/1.1 409 Conflict
{"error":{"status":409,"message":"Cannot delete a course that still has tasks","details":[]}}
> curl.exe --silent --show-error --max-time 50 -i -X GET http://localhost:8080/api/unknown
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Cannot GET /api/unknown","details":[]}}
> curl.exe --silent --show-error --max-time 50 -i -X GET http://localhost:8080/api/tasks?status=doing
HTTP/1.1 200 OK
{"items":[{"title":"Practice pagination","course":{"name":"Web Programming","code":"WEB101","id":"6b1e75f573d7295c162e57fa"},"status":"doing","createdAt":"2026-12-13T10:39:49.817Z","updatedAt":"2026-12-13T10:39:49.817Z","id":"6b1e75f573d7295c162e57fc"}],"page":1,"limit":10,"total":1}
> curl.exe --silent --show-error --max-time 50 -i -X GET http://localhost:8080/api/tasks?course=6b1e75f573d7295c162e57fa
HTTP/1.1 200 OK
{"items":[{"title":"Review Express middleware","course":{"name":"Web Programming","code":"WEB101","id":"6b1e75f573d7295c162e57fa"},"status":"done","createdAt":"2026-12-13T10:39:49.828Z","updatedAt":"2026-12-13T10:39:49.828Z","id":"6b1e75f573d7295c162e57fd"},{"title":"Practice pagination","course":{"name":"Web Programming","code":"WEB101","id":"6b1e75f573d7295c162e57fa"},"status":"doing","createdAt":"2026-12-13T10:39:49.817Z","updatedAt":"2026-12-13T10:39:49.817Z","id":"6b1e75f573d7295c162e57fc"},{"title":"Review routers","course":{"name":"Web Programming","code":"WEB101","id":"6b1e75f573d7295c162e57fa"},"status":"todo","createdAt":"2026-12-13T10:39:49.802Z","updatedAt":"2026-12-13T10:39:49.802Z","id":"6b1e75f573d7295c162e57fb"}],"page":1,"limit":10,"total":3}
> curl.exe --silent --show-error --max-time 50 -i -X GET http://localhost:8080/api/tasks?page=2&limit=2
HTTP/1.1 200 OK
{"items":[{"title":"Practice pagination","course":{"name":"Web Programming","code":"WEB101","id":"6b1e75f573d7295c162e57fa"},"status":"doing","createdAt":"2026-12-13T10:39:49.817Z","updatedAt":"2026-12-13T10:39:49.817Z","id":"6b1e75f573d7295c162e57fc"},{"title":"Review routers","course":{"name":"Web Programming","code":"WEB101","id":"6b1e75f573d7295c162e57fa"},"status":"todo","createdAt":"2026-12-13T10:39:49.802Z","updatedAt":"2026-12-13T10:39:49.802Z","id":"6b1e75f573d7295c162e57fb"}],"page":2,"limit":2,"total":4}
> Invoke-RestMethod -Method Post -Uri 'http://localhost:8080/api/tasks' -ContentType 'application/json' -Body '{"course":"6b1e75f573d7295c162e57fa","title":"Persistence evidence 20261213-103951"}'
{"title":"Persistence evidence 20261213-103951","course":{"name":"Web Programming","code":"WEB101","id":"6b1e75f573d7295c162e57fa"},"status":"todo","createdAt":"2026-12-13T10:39:51.690Z","updatedAt":"2026-12-13T10:39:51.690Z","id":"6b1e75f773d7295c162e5802"}
> docker compose down
[+] down 4/4
 ✔ Container study-tracker-nginx-1 Removed                                                                          0.3s
 ✔ Container study-tracker-api-1   Removed                                                                          3.2s
 ✔ Container study-tracker-mongo-1 Removed                                                                          0.2s
 ✔ Network study-tracker_default   Removed                                                                          0.2s
> docker compose up -d --wait
[+]  4/4/4
 ✔ Network study-tracker_default   Created                                                                          0.0s
 ✔ Container study-tracker-mongo-1 Healthy                                                                         12.3s
 ✔ Container study-tracker-api-1   Healthy                                                                         12.2s
 ✔ Container study-tracker-nginx-1 Healthy                                                                         12.2s
> curl.exe --silent --show-error --max-time 50 -i -X GET http://localhost:8080/api/tasks/6b1e75f773d7295c162e5802
HTTP/1.1 200 OK
{"title":"Persistence evidence 20261213-103951","course":{"name":"Web Programming","code":"WEB101","id":"6b1e75f573d7295c162e57fa"},"status":"todo","createdAt":"2026-12-13T10:39:51.690Z","updatedAt":"2026-12-13T10:39:51.690Z","id":"6b1e75f773d7295c162e5802"}
```

Only nginx publishes a host port. The API and MongoDB ports shown by Docker are internal. Running `docker compose down -v` would also have removed the named volume and the persistence test task.

In a browser, I opened `http://localhost:8080/courses/6b1e75f573d7295c162e57fa` and refreshed. The Web Programming page loaded again with the course code and all four tasks, including the persistence test task.

### Outages and MongoDB authentication

Stopping only the API left nginx running. nginx returned HTTP 502 because its upstream was unavailable. After restarting the API, stopping MongoDB separately produced a generic HTTP 500 from Express. The stack recovered after MongoDB restarted.

```text
> docker compose stop api
[+] stop 1/1
 ✔ Container study-tracker-api-1 Stopped                                                                            3.2s
> curl.exe --silent --show-error --max-time 50 -i -X GET http://localhost:8080/api/tasks
HTTP/1.1 502 Bad Gateway
{"error":{"status":502,"message":"API unavailable","details":[]}}
> docker compose start api
[+] start 2/2
 ✔ Container study-tracker-mongo-1 Healthy                                                                          0.5s
 ✔ Container study-tracker-api-1   Started                                                                          0.2s
> docker compose exec -T mongo mongosh --quiet --eval 'const result = db.getSiblingDB('admin').runCommand({listCollections:1}); printjson(result); quit(result.ok === 1 ? 0 : 1)'
MongoServerError: Command listCollections requires authentication
> docker compose exec -T mongo mongosh --quiet --eval "const admin = db.getSiblingDB('admin'); admin.auth(process.env.MONGO_INITDB_ROOT_USERNAME, process.env.MONGO_INITDB_ROOT_PASSWORD); printjson(admin.getCollectionNames());"
[
  'system.version',
  'system.users'
]
> docker compose stop mongo
[+] stop 1/1
 ✔ Container study-tracker-mongo-1 Stopped                                                                          0.2s
> curl.exe --silent --show-error --max-time 50 -i -X GET http://localhost:8080/api/courses
HTTP/1.1 500 Internal Server Error
{"error":{"status":500,"message":"Internal server error","details":[]}}
> docker compose start mongo
[+] start 1/1
 ✔ Container study-tracker-mongo-1 Started                                                                          0.1s
> docker compose up -d --wait
[+] up 3/3
 ✔ Container study-tracker-nginx-1 Healthy                                                                          8.1s
 ✔ Container study-tracker-api-1   Healthy                                                                          8.1s
 ✔ Container study-tracker-mongo-1 Healthy                                                                          8.1s
```

## Reasoning questions

1. **Why separate the app and server?** The app module describes how Express handles requests. The server module owns startup, so importing the app for a test does not connect to MongoDB or bind a port.
2. **Why register the error handler last?** Express looks forward through its middleware stack when a route passes along an error or rejects. If the handler is registered before the routers, errors raised by those routes can reach the default handler instead of the application's JSON handler.
3. **Why does direct navigation need `try_files`?** When a browser refreshes `/courses/:id`, nginx receives a fresh request for that path, which has no corresponding file. The `index.html` fallback loads React, and React Router matches the browser URL to the course page.
4. **Why `mongo:27017`?** Each container has its own network namespace, so `localhost` inside the API points back to the API container. Compose DNS resolves the service name `mongo` to the MongoDB container on the project network.
5. **Why leave MongoDB's port unpublished?** The API can reach MongoDB on the project network, so a host port would only widen access. On Linux, Docker can route published traffic before it passes through the chains that tools like UFW usually manage. [Docker packet filtering and firewalls](https://docs.docker.com/engine/network/packet-filtering-firewalls/)
6. **When would we choose Express or nginx to serve React?** Serving a small React build from Express can simplify packaging when one service already handles every request. nginx suits a stack where static delivery and proxying are owned by a separate service, as they are here.
7. **What does `down -v` change?** `docker compose down` removes the containers and the project network and retains the named data volume. Adding `-v` removes the named volume too, including the stored MongoDB data.

## Self-study

### Waiting for MongoDB

The MongoDB health check connects over the Compose network and runs an authenticated ping.
Compose waits for `service_healthy` before starting the API.
The API also waits for its own database connection and course index before opening its listener. [Compose startup order](https://docs.docker.com/compose/how-tos/startup-order/)

### Pagination with Mongoose

`sort` puts the newest tasks first and uses the ID to break timestamp ties.
`skip` moves past the earlier pages and `limit` bounds the number of tasks sent back.
`countDocuments` uses the same filters to count all matches, and the cap of 50 bounds each response and its population work. [Mongoose Query API](https://mongoosejs.com/docs/api/query.html)

### Compose environment handling

`${VARIABLE}` interpolation substitutes shell or project `.env` values into the Compose configuration.
`environment` explicitly sets variables inside a service container, which is how this stack passes the database URI.
`env_file` loads variables from a file into a specific service's container environment. [Interpolation](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/) · [Container environment](https://docs.docker.com/compose/how-tos/environment-variables/set-environment-variables/)

## Challenges

- A refresh of the course page sends a request straight to the web server. The nginx fallback handles browser routes while the API keeps its own JSON 404 responses.
- Checking a course separately before creating a task could race with deletion. The single API process queues these two operations together, and the seed script creates tasks through the same API.
