## Running

### Dev (default)

```bash
docker compose up -d
```

`docker-compose.yml` and `docker-compose.override.yml` are applied together: the `dev` stage is built, the source is bind-mounted into the container, `tsx watch` provides hot-reload, and port `3000` is published.

Check:

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/health
```

Logs and shutdown:

```bash
docker compose logs -f
docker compose down
```

### CI / production

```bash
docker compose -f docker-compose.yml up -d
```

Without the override the `runner` stage is built: production dependencies and `dist` only, no bind mount and no hot-reload.

## Configuration

No `.env` is required: every Postgres variable in `docker-compose.yml` has a default
(`${POSTGRES_USER:-postgres}` and so on), so a clean clone starts with `docker compose up -d`.

`.env.example` lists the variables you can override — copy it to `.env` only if you want
different credentials. `.env` itself is gitignored and never baked into an image.

## Healthcheck

`HEALTHCHECK` is declared in the Dockerfile and probes `/health` with Node itself (`fetch`) rather than `curl` — `node:22-slim` does not ship `curl`, and installing a package just for the probe would add another layer to the image.

```bash
docker inspect --format '{{.State.Health.Status}}' my-api-container
# healthy
```

Postgres has its own probe (`pg_isready`), and `api` waits for it through `depends_on: condition: service_healthy`.

## Non-root

Both final stages switch to the `node` user:

```bash
docker exec my-api-container id -u
# 1000
```

## Image sizes

| Image | Build | Size |
| --- | --- | --- |
| `my-image:prod` | multi-stage, `runner` stage | **358 MB** |
| `my-image:naive` | single stage, same `node:22-slim` base | **451 MB** |

The 93 MB gap is the dev dependencies (`typescript`, `tsx`, `@types/express`) and the `.ts` sources, which stay in a single-stage image forever, whereas the multi-stage build copies only `dist` and the result of `npm ci --omit=dev` into the final layer.

## Postgres persistence

Data lives in the named volume `pgdata`, so it survives `docker compose down` without `-v`. Verified with:

```bash
docker compose exec -T postgres psql -U postgres \
  -c "CREATE TABLE IF NOT EXISTS persistence_check (id serial primary key, note text);" \
  -c "INSERT INTO persistence_check (note) VALUES ('survived');"

docker compose down
docker compose up -d

docker compose exec -T postgres psql -U postgres -c "SELECT note FROM persistence_check;"
```
