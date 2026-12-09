---
name: factorial-mcp
description: Use when developing, debugging, or reviewing this repository's Factorial MCP server, hosted gateway, admin UI, role-based tools, or MCP prompt skills.
---

# Factorial MCP development

## Understand the project first

- Read `README.md` and the relevant source and tests before proposing or changing behavior.
- This repository has two server modes: local stdio (`src/index.ts`) and hosted Streamable HTTP (`src/hosted.ts`).
- The hosted gateway authenticates MCP users with app-issued access keys. Factorial credentials stay server-side and are used only for Factorial API requests.
- Factorial tools are registered in `src/server.ts`; role grants are configured in `src/role-access.ts`.
- Runtime MCP prompt skills are distinct from this Claude Code skill. Their catalog and role assignments are configured in `src/skills.ts` and persisted by `src/skill-config-store.ts`.
- The hosted admin UI is served by `src/admin-ui.ts`; its protected endpoints are implemented in `src/hosted-server.ts`.

## Security and behavior

- Never print, commit, return to a client, or place in browser code any Factorial API credential, admin key, or user access key.
- Keep user MCP authentication separate from server-to-Factorial authentication.
- A role may expose only explicitly granted tools and prompt skills. Writes must remain disabled unless both the role allows the write tool and `FACTORIAL_ENABLE_WRITE_TOOLS=true`.
- Do not imply that hiding a tool provides record-level authorization. Factorial credentials and API permissions remain the upstream access boundary.
- Treat skill instructions as trusted configuration. Escape untrusted UI data by using DOM text APIs; do not inject it with `innerHTML`.
- Use synthetic credentials and mocked HTTP responses in tests. Do not contact Factorial or mutate real account data during development or verification.
- Check the official Factorial API reference before relying on endpoint paths, schemas, scopes, or permissions.

## Make and verify changes

- Follow the existing TypeScript, Zod, MCP SDK, and Vitest patterns. Keep changes scoped to the requested behavior.
- Add focused tests for new behavior, especially role-specific tool/prompt visibility, access-key protection, and persisted skill changes.
- Run:

  ```sh
  npm test
  npm run typecheck
  npm run build
  ```

- Report any validation that could not be run and why. Never claim a deployment or live Factorial request succeeded unless it was actually verified.
