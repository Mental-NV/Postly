# Postly

A small public microblog with a personalized Home feed. See [what people can do](specs/product.md).

## Run locally

Use the .NET 10 SDK and Node.js 24. From the repository root, run

```sh
npm --prefix frontend ci
npm --prefix frontend run build
dotnet run --project backend/src/Postly.Api -- --urls http://localhost:5000
```

Open http://localhost:5000 and create an account. The API serves the last frontend build and migrates a local SQLite database on startup. Repeat the last two commands after UI changes. For sample accounts, start with `ASPNETCORE_ENVIRONMENT=Development` and an empty local database. Sign in as `bob` or `alice` with `TestPassword123`.

## Check a change

```sh
dotnet test Postly.sln -c Release
cd frontend
npm run lint
npm run test:ci
npx playwright install chromium  # once
npm run test:e2e:ci
```

Stop the local server before Playwright. It rebuilds the UI and starts its own API on port 5000 with an isolated database.
