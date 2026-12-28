import { createMcpHandler } from '../../src/mcpServer.ts';
import type { Portfolio } from '../../src/projects.ts';
import portfolio from '../../src/generated/portfolio.json';

const handle = createMcpHandler(portfolio as Portfolio);

export const onRequest = ({ request }: { request: Request }) => handle(request);
