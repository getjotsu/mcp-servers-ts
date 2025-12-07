import OAuthProvider from '@cloudflare/workers-oauth-provider';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { McpAgent } from 'agents/mcp';
import { z } from 'zod';
import app from './app';
import { testPaginationCursor } from './pagination';

export class MyMCP extends McpAgent {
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

// Export the OAuth handler as the default
export default new OAuthProvider({
    apiRoute: '/sse',
    apiHandlers: {
        '/sse': MyMCP.serveSSE('/sse'), // deprecated SSE protocol - use /mcp instead
        '/mcp': MyMCP.serve('/mcp'), // Streamable-HTTP protocol
    },
    // @ts-expect-error
    defaultHandler: app,
    authorizeEndpoint: '/authorize',
    tokenEndpoint: '/token',
    clientRegistrationEndpoint: '/register',
});
