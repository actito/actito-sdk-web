// Serves the test page, and the local build of the SDK under /sdk/.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

const PORT = 3100;
const PAGE = join(import.meta.dirname, 'page');
const SDK = join(import.meta.dirname, '../packages/actito/dist/cdn/latest');

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url ?? '/', `http://localhost:${PORT}`);

    const file = pathname.startsWith('/sdk/')
      ? join(SDK, pathname.slice('/sdk/'.length))
      : join(PAGE, pathname === '/' ? 'index.html' : pathname);

    const content = await readFile(file);
    response.writeHead(200, {
      'Content-Type': CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    response.end(content);
  } catch {
    response.writeHead(404).end();
  }
}).listen(PORT, () => console.log(`E2E page served at http://localhost:${PORT}`));
