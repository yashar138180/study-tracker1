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

<!-- Add the actual Compose transcript and the course-page browser refresh here before final submission. -->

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
