# Friction log

Environment: macOS (Darwin 25.6.0), Node.js 26.12.1, npm 11.20.0. AI Connect main at `3e6a588`, npm release 0.1.27, checked on 2026-12-28.

"Observed" means a command showed it. "Read" means it comes from docs or source and has not been run yet.

## 1. README on main describes a file the npm release does not contain (observed)

- The README says a self-hosted page that uses `mcp` also needs `dist/aiconnect-mcp.js` of the same release.
- Steps: `npm pack @tensorpass/aiconnect-elements@0.1.27`, then `tar tzf *.tgz | grep dist`.
- Expected: `dist/aiconnect-mcp.js` is listed. Actual: it is not.
- Main is already at 0.1.28, while npm's latest was 0.1.27 at 11:57 UTC. This may resolve itself when 0.1.28 is published. Recheck before reporting.
- Resolved: 0.1.28 was on npm later the same day.

## 2. The Web Components example has no site key (read)

- The README says every site needs its site key. `examples/web-components/index.html` sets none and does not mention it.
- Observed in Chrome on this project's page: a page with no key writes a console warning. The example itself has not been run.
- Check for overlap with open issues 1884, 1896 and 1898 first.

## 3. No Cloudflare Pages Functions example (read)

- Update: `WebStandardStreamableHTTPServerTransport` from `@modelcontextprotocol/sdk` 1.32.3 works in a Pages Function under wrangler 4.177.0, run locally with no extra configuration.
- The MCP skill says Workers can stream the answer, but no example or quickstart found covers Pages Functions.
- The supplied rate limiter keeps counts in process memory and says it fits one server process.

## 4. jsDelivr answered curl with a challenge (observed, probably not an AI Connect bug)

- `curl -D - https://cdn.jsdelivr.net/npm/@tensorpass/aiconnect-elements@0.1/dist/aiconnect-elements.js` returned 403 with `cf-mitigated: challenge` from this network. Not tested in a normal browser.

## 5. `mcp-check.mjs` does not see an empty list inside an object (observed)

- The `aiconnect-mcp-tools` checker counts a result as empty only when its text is `[]`, `{}` or blank.
- MCP requires `structuredContent` to be an object, so a tool that returns the same data as text and as structured content answers `{"projects":[]}`. The checker reports that as "results".
- Steps: `npm run dev:fixture`, then run `mcp-check.mjs --url http://127.0.0.1:8788/api/mcp --calls calls.json` with `[{"tool":"search_projects","args":{"query":"blockchain"},"expect":"empty"}]`.
- Expected: PASS. Actual: `FAIL search_projects {"query":"blockchain"} results, 15 bytes`.
- The skill does say an empty search returns `[]`, so this may be seen as intended.

## 6. Two red console errors on the first question with the recommended server (observed)

- The client first sends `server/discover` for protocol 2026-07-28. The server SDK 1.32.3, which the examples use, answers 400, and the client falls back to 2025-11-25. It then opens a GET stream and gets the documented 405.
- Chrome logs both as errors although the chat works. The docs page read here explains the 405. No mention of the 400 was found in the parts read.
- Seen with AI Connect 0.1.27 in Chrome, using a simulated wallet.

- Reproduced on TensorPass's own `examples/web-components` (server SDK 1.32.2, AI Connect 0.1.27, Chrome 159, simulated wallet). It happens on the first question after each page load, and not on later questions or after New chat.
- Already reported as issue 1275, with pull request 1373 open. Do not file again.
- Fixed here by moving to `@modelcontextprotocol/server` 2.6.0. The first question then takes 2 requests with no refusal before any tool call, where it took 5 with 2 refused. Checked in the local Cloudflare Pages runtime.

## Duplicate check, 2026-12-28

- Item 5 is close to open issue 1523 and pull request 1810, which cover the empty list of a typed Python tool.

## 7. The README's Content Security Policy section leaves out styles and images (observed, picked for the report)

- With the sources the README names over `default-src 'self'`, AI Connect 0.1.28 shows the chat with no styles and no provider logos. Chrome 159 logs 5 errors, 2 for styles and 3 for `data:` images.
- Adding `style-src 'self' 'unsafe-inline'` and `img-src 'self' data:` removes all 5.
- Related: closed issue 645 asked for a code change to the styles. No report of the missing README text was found.
