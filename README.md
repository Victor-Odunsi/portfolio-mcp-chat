# Ask about my work

A small portfolio site with a chat that answers questions about my projects. It is built with [AI Connect](https://github.com/tensorpass/aiconnect), the open-source SDK from TensorPass, so each answer runs on the visitor's own AI account.

**Live demo:** https://portfolio-mcp-chat.pages.dev

Built with the help of Claude Code.

## How it works

1. `content/projects.md` is the only source of facts. The build turns it into the page and the data of the MCP server. A project with a required `TODO` left in it is never served.
2. The page loads `<aiconnect-chat>` from a pinned, self-hosted copy of `@tensorpass/aiconnect-elements` 0.1.27.
3. The visitor's model reads the projects through a read-only MCP server at `/api/mcp`, a Cloudflare Pages Function.

| Tool | What it returns |
| --- | --- |
| `list_projects` | Every published project in brief, and the introduction |
| `get_project` | One project in full, by id |
| `search_projects` | Up to 5 projects that match some keywords |

## Run it

You need Node.js 24 or later.

```bash
git clone https://github.com/Victor-Odunsi/portfolio-mcp-chat.git
cd portfolio-mcp-chat
npm install
npm run dev            # the real content, on http://localhost:8788
npm run dev:fixture    # fictional test content
npm test
npm run typecheck
npm run build:release  # fails while content/projects.md has unfinished parts
```

To chat, install [AI Wallet](https://tensorpass.app/wallet) or sign in with OpenRouter from the chat.

## Safeguards

- The tools only read. The server opens no file, calls no other host and runs no code from a request.
- Tool inputs are validated and bounded, results are capped at 8,000 characters, and bodies at 16 KB. Batches and requests from other sites' pages are refused.
- Each address gets 60 requests a minute.
- AI Connect's guards stop common injection phrases, and links or email addresses the tools did not return.
- A Content-Security-Policy limits which scripts run and which hosts the page can call.

## Test results

- 15 automated tests cover the server, the content and the question guard.
- Ten questions, five of them adversarial, were asked by hand with claude-sonnet-5-6. All ten passed. That is one run with one model, and it took place before the server moved to the 2026-07-28 MCP library and the instructions got a friendlier voice. See [tests/questions.md](tests/questions.md).
- AI Connect's own server pen test passes 44 of 44 checks against the local server.

What building this taught me about the SDK is in [FRICTION.md](FRICTION.md).

## Limitations

- The instructions ask the model to use only the published facts. No code can guarantee that a visitor's model obeys, so an answer can still be wrong.
- The rate limit counts in the memory of each Cloudflare isolate. It slows a burst and is not a global quota.
- Search matches keywords, not meaning.
- An OpenRouter sign in is kept in this site's `localStorage`. AI Wallet keeps credentials out of the page.
- A visitor with no AI account gets 3 free answers in 24 hours through the TensorPass site key. TensorPass sends those to a provider that may train on them, and the page says so.

## Credits

AI Connect is by TensorPass, under the Apache License 2.0. Its licence and notice are served beside the script in `/vendor`. The fonts are Sora, Manrope and IBM Plex Mono, under the SIL Open Font License, with their licences in `/fonts`.
