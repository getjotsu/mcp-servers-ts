import { McpAgent } from 'agents/mcp';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { testPaginationCursor } from './pagination';

// Define our MCP agent with tools
export class MyMCP extends McpAgent<Env> {
    server = new McpServer({
        name: 'test',
        version: '1.0.0',
    });

    // noinspection DuplicatedCode
    async init() {
        // Simple addition tool
        this.server.registerTool(
            'add',
            {
                inputSchema: { a: z.number(), b: z.number() },
            },
            async ({ a, b }) => ({
                content: [{ type: 'text', text: String(a + b) }],
                structuredContent: { value: a + b },
            }),
        );

        // Calculator tool with multiple operations
        this.server.registerTool(
            'calculate',
            {
                inputSchema: {
                    operation: z.enum(['add', 'subtract', 'multiply', 'divide']),
                    a: z.number(),
                    b: z.number(),
                },
            },
            async ({ operation, a, b }) => {
                let result: number;
                switch (operation) {
                    case 'add':
                        result = a + b;
                        break;
                    case 'subtract':
                        result = a - b;
                        break;
                    case 'multiply':
                        result = a * b;
                        break;
                    case 'divide':
                        if (b === 0)
                            return {
                                content: [
                                    {
                                        type: 'text',
                                        text: 'Error: Cannot divide by zero',
                                    },
                                ],
                            };
                        result = a / b;
                        break;
                }
                return { content: [{ type: 'text', text: String(result) }], structuredContent: { value: result } };
            },
        );

        // Pagination
        this.server.registerTool(
            'test_pagination_cursor',
            {
                inputSchema: {
                    limit: z.number().min(1).max(100).default(10),
                    count: z.number().min(1).max(1000).default(97),
                    cursor: z.string().nullish(),
                },
            },
            async ({ limit, count, cursor }) => {
                const res = testPaginationCursor(cursor, limit, count);
                return { content: [{ type: 'text', text: JSON.stringify(res.items) }], structuredContent: res };
            },
        );
    }
}

export default {
    fetch(request: Request, env: Env, ctx: ExecutionContext) {
        const url = new URL(request.url);

        if (url.pathname === '/health') {
            return new Response('ok');
        }

        if (url.pathname === '/sse' || url.pathname === '/sse/message') {
            return MyMCP.serveSSE('/sse').fetch(request, env, ctx);
        }

        if (url.pathname === '/mcp') {
            return MyMCP.serve('/mcp').fetch(request, env, ctx);
        }

        const html = `<!DOCTYPE html>
    <head>
        <title>test.mcp.jotsu.com</title>
    </head>
    <body>
      <h1>test.mcp.jotsu.com</h1>
      <p>See the <a href="https://github.com/getjotsu/mcp-servers-ts">README</a> for more information.</p>
      <p>Powered by <a href="https://jotsu.com">Jotsu</a></p>
    </body>`;

        return new Response(html, {
            headers: {
                'content-type': 'text/html;charset=UTF-8',
            },
        });
    },
};
