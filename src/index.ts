#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { FactorialApiClient } from './api-client.js';
import { createFactorialMcpServer } from './server.js';

const client = new FactorialApiClient();
const enableWriteTools = process.env['FACTORIAL_ENABLE_WRITE_TOOLS'] === 'true';
const server = createFactorialMcpServer(client, enableWriteTools);

await server.connect(new StdioServerTransport());
