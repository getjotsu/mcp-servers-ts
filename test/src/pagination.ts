// noinspection DuplicatedCode

export interface Item {
    id: string;
    value: number;
}

export interface ItemsResponse {
    items: Item[];
    cursor: string | null; // Always set the cursor value, even if null.
    [p: string]: unknown;
}

function encodeCursor(offset: number): string {
    return Buffer.from(String(offset), 'utf8').toString('base64');
}

function decodeCursor(cursor: string | null | undefined): number {
    if (cursor) {
        try {
            const decoded = Buffer.from(cursor, 'base64').toString('utf8');
            const offset = Number.parseInt(decoded, 10);
            return Number.isNaN(offset) || offset < 0 ? 0 : offset;
        } catch {
            console.warn(`Could not decode cursor "${cursor}"`);
        }
    }
    return 0;
}

export function testPaginationCursor(cursor: string | null = null, limit: number = 10, count: number = 97): ItemsResponse {
    const offset = decodeCursor(cursor);
    const items: Item[] = [];

    const end = Math.min(offset + limit, count);
    for (let i = offset; i < end; i++) {
        items.push({ id: String(i), value: i });
    }

    const res: ItemsResponse = { items, cursor: null };

    // Clean behavior: only return a cursor if more items remain
    const nextOffset = offset + limit;
    res.cursor = nextOffset < count ? encodeCursor(nextOffset) : null;

    return res;
}
