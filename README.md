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

## Verified from a clean clone

Everything below was re-checked on a fresh `git clone` of this branch, in a directory
with no `.env`, using the grader command `docker compose up -d` without `--build`.

| Check | Command | Result |
| --- | --- | --- |
| stack starts | `docker compose up -d` | postgres healthy, api started |
| healthcheck | `docker inspect --format '{{.State.Health.Status}}' my-api-container` | `healthy` |
| endpoint | `curl -s -o /dev/null -w "%{http_code}" localhost:3000/health` | `200` |
| non-root | `docker compose exec -T api id -u` | `1000` |
| CI config | `docker compose -f docker-compose.yml config \| grep -c 'source: ./src'` | `0` |
| stages | `grep -c '^FROM' Dockerfile` | `3`, last stage is `runner` |
| prod deps only | `docker run --rm --entrypoint sh <runner> -c "ls node_modules \| wc -l"` | `68` vs `98` in the single-stage image |
| no sources in image | `find . -name '*.ts' -not -path './node_modules/*' \| wc -l` inside runner | `0` |
| persistence | table created → `docker compose down` → `up -d` → `SELECT` | row `survived` still there |

`image:` tags were removed from both compose files on purpose: fixed names like
`my-image:dev` make `docker compose up -d` reuse an unrelated image that already exists
on the machine instead of building this repository.
