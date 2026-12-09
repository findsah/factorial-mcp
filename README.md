# Factorial MCP gateway

A Model Context Protocol server for Factorial's versioned public REST API. The hosted gateway
keeps the production Factorial credential on the server and authenticates each MCP user with an
app-issued access key. The InnoOps application provisions and revokes those user keys and assigns
their roles.

## Hosted access model

- `FACTORIAL_API_KEY` (or `FACTORIAL_TOKEN`) is used only by the server to call Factorial. Never
  send it to an MCP client or expose it in the InnoOps UI.
- Each user receives a separate `mcp_...` key for connecting to the gateway's `/mcp` endpoint.
  The raw key is returned only at issuance; the gateway stores only its SHA-256 hash.
- The InnoOps backend uses `MCP_ADMIN_KEY` to create, list, and revoke user keys. Keep this
  credential server-side; do not put it in browser code.
- `MCP_ROLE_TOOL_ACCESS` maps InnoOps roles to the tools they can discover and call. By default,
  `viewer` can read and `operator` may also write. Writes require both the role's permission and
  `FACTORIAL_ENABLE_WRITE_TOOLS=true`.

The shared Factorial credential's scopes remain the upper bound on API access. Role-based tool
visibility does not filter individual Factorial records; enforce record-level or tenant-level
policies separately if users must see different data.

## Run the hosted gateway

Requirements: Node.js 18 or newer.

```bash
npm install
npm run build
npm run start:hosted
```

Configure these environment variables in Render:

- `FACTORIAL_API_KEY` or `FACTORIAL_TOKEN`
- `MCP_ADMIN_KEY`: a random secret of at least 32 bytes, available only to the gateway and the
  trusted InnoOps backend
- `MCP_ACCESS_KEY_STORE_PATH`: path to the key store on a persistent Render disk
- `MCP_ROLE_TOOL_ACCESS`: optional JSON role-to-tool map; defaults to `viewer` and `operator`
- `FACTORIAL_ENABLE_WRITE_TOOLS`: leave `false` unless writes are explicitly approved
- `PORT`: supplied by Render

The file-backed key store and active MCP sessions are local to one process. Mount persistent
storage at the key-store path, and run a single gateway instance; use a shared database and
distributed session strategy before scaling to multiple instances.

### Provision a user key

The InnoOps server should make these calls over HTTPS using its private admin credential. The
returned key is a one-time secret that the application should show to the user securely.

```http
POST /admin/keys
Authorization: Bearer <MCP_ADMIN_KEY>
Content-Type: application/json

{"userId":"innoops-user-123","role":"viewer","label":"InnoOps"}
```

`GET /admin/keys` lists key metadata without secret values. Revoke a key with
`DELETE /admin/keys/<id>`. A revoked key cannot start or continue an MCP session.

Users connect their MCP client to `https://<gateway-host>/mcp` and provide their issued key as a
Bearer token.

## Role and skill availability

Set `MCP_ROLE_TOOL_ACCESS` to the roles and tools managed by the mainframe, for example:

```json
{"analyst":["factorial_api_catalog","factorial_read_resource"],"hr_admin":["factorial_api_catalog","factorial_read_resource","factorial_write_resource"]}
```

Define skills with `MCP_SKILLS` and assign them using `MCP_ROLE_SKILL_ACCESS`. Each skill has an
`id`, `title`, `description`, and trusted `instructions` text. For example:

```json
MCP_SKILLS=[{"id":"leave_guide","title":"Leave guide","description":"Explain leave requests.","instructions":"Give the user guidance about leave requests."}]
MCP_ROLE_SKILL_ACCESS={"analyst":["leave_guide"],"hr_admin":["leave_guide"]}
```

MCP exposes these as prompts named `skill_<id>`; only prompts assigned to a user's role are
registered in that user's session. Skills are disabled unless explicitly assigned. Treat skill
instructions as trusted configuration and restart/redeploy after changing them.

Only the three Factorial tools currently implemented by this repository can be granted. The skill
catalog is configuration-backed in this gateway; connect it to the mainframe's authoritative skill
store if skills need to be created or changed dynamically in the application.

## Standalone stdio mode

The original local MCP client mode remains available:

```bash
npm start
```

Set `FACTORIAL_API_KEY` or `FACTORIAL_TOKEN` in the process environment. The stdio mode is intended
for trusted local clients; use the hosted gateway for per-user access control.

The API base defaults to `https://api.factorialhr.com` and version `2026-10-01`. Set
`FACTORIAL_API_VERSION` to another documented `YYYY-MM-DD` version if needed. Check the
[official Factorial API reference](https://apidoc.factorialhr.com/reference) for exact paths,
schemas, API-key scopes, and account permissions.

## Development

```bash
npm test
npm run typecheck
npm run build
```

Tests use synthetic keys and mocked HTTP responses; they do not contact Factorial.
