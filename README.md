# Factorial MCP

An independent Model Context Protocol server for Factorial's versioned public REST API. It supports
API-key authentication (`FACTORIAL_API_KEY`) and OAuth bearer tokens (`FACTORIAL_TOKEN`).

## What it supports

- `factorial_api_catalog` lists major public API areas and example resource paths.
- `factorial_read_resource` reads any documented `/resources/...` endpoint with query parameters.
- Optional `factorial_write_resource` supports documented POST, PUT, PATCH, and DELETE operations.
  Write tools are not registered unless `FACTORIAL_ENABLE_WRITE_TOOLS=true`.

The generic resource interface provides broad API coverage without hard-coding every endpoint or
pretending endpoint-specific payloads are interchangeable. Check the [official Factorial API
reference](https://apidoc.factorialhr.com/reference) for exact paths, schemas, API-key scopes, and
account permissions.

## Run locally

Requirements: Node.js 18 or newer.

```bash
npm install
```

Set either `FACTORIAL_API_KEY` or `FACTORIAL_TOKEN` in the process environment. For example, in
PowerShell:

```powershell
$env:FACTORIAL_API_KEY = "your-api-key"
npm run build
npm start
```

`.env.example` lists the supported variables; the server does not load `.env` files itself.

The API base defaults to `https://api.factorialhr.com` and version `2026-10-01`. Set
`FACTORIAL_API_VERSION` to another documented `YYYY-MM-DD` version if needed. The MCP server uses
stdio transport.

### Enable writes

The server is read-only by default. To expose create/update/delete operations, set
`FACTORIAL_ENABLE_WRITE_TOOLS=true` and restart the server. Factorial scopes and account permissions
still apply to every API request.

## Development

```bash
npm test
npm run typecheck
npm run build
```

Tests use synthetic keys and mocked HTTP responses; they do not contact Factorial.
