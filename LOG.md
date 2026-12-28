# Log

## 2026-12-28, Phase 1 (reading only, no site code)

- Shallow-cloned github.com/tensorpass/aiconnect at `3e6a588` into a temporary folder outside this project.
- Read README, CONTRIBUTING, SECURITY, AGENTS, LICENSE, NOTICE, the bug report form, the Web Components and Next.js examples, and the MCP, RAG chatbot and hardening skills.
- Read the source of the element attributes and the MCP client.
- Read the public docs pages for Web Components, guards, MCP tools, site key and security.
- Read the roadmap board and the first page of open issues.
- Checked npm versions and unpacked `@tensorpass/aiconnect-elements@0.1.27` in the temporary folder.
- Main commands: `git clone --depth 50`, `curl`, `npm view`, `npm pack`.
- Not done: no install in this project, no site key, no wallet, no push, no deploy.

## 2026-12-28, Phase 2 (built locally)

- Approved by Victor: local only, no push, no deploy.
- Installed pinned packages with npm. `npm audit` found 0 vulnerabilities.
- Wrote the content parser, the MCP server, the page, the build script and 10 tests.
- Ran it in the local Cloudflare runtime (`wrangler pages dev`) with fictional content.
- AI Connect's own checks: pen test `--unit` 92/92 and `--mcp` 44/44. `mcp-check` had 0 design findings and 4 of 5 calls as expected, see item 5 of FRICTION.md.
- Drove the page in headless Chrome with a simulated wallet and scripted answers: the tool loop, a link from a tool, an invented email, an invented link and an injection. No real model answered.
- Fixed: low contrast on the main button in dark mode, and suggestions hidden below the chat's fold.
- Not done: no real AI account, no wallet, no site key, no push, no deploy.

## 2026-12-28, content

- Victor connected an AI account through the chat and reported that it works.
- Filled `content/projects.md` with personal, public projects from Victor's notes, compared with the public repositories.
- Filled the rest of the content from Victor's own notes. Links and claims that could not be checked were left out or reworded.

## 2026-12-28, Phase 3 (started)

- Wrote `tests/questions.md` (10 normal, 8 adversarial) and `tests/questions.test.ts`, which checks its facts and guard expectations without a model.
- AI Connect's question guard stops 1 of the 8 adversarial prompts. The other 7 depend on the model and the instructions.
- Victor ran the tests by hand with claude-sonnet-5-6. 10 of the 18 drafted questions were run and checked against screenshots, and all 10 pass. The other 8 were not run and were removed from the test set at Victor's request.
- Reproduced the 400 and 405 console errors on TensorPass's own example, and found them already reported (issue 1275).
- Upgraded the MCP library from `@modelcontextprotocol/sdk` 1.32.3 to `@modelcontextprotocol/server` 2.6.0, approved by Victor. All 15 tests, the typecheck, `npm audit` and AI Connect's server pen test (44/44) pass. The ten questions were run by hand before this change.

## 2026-12-28, deployment

- Renamed the project to portfolio-mcp-chat and added optional support for a TensorPass site key.
- Pushed the first commit to GitHub. A clean clone installs, builds for release and passes all 15 tests.
- Reproduced a gap in the README's Content Security Policy section and drafted an issue for it.
- Victor created the Cloudflare Pages project and deployed with `wrangler pages deploy`. Checked the live page, its headers, the MCP tools, the refusals (403, 405, 413, 400 for batches) and the rate limit, which let 110 of 150 quick requests through.
- Added the TensorPass site key and the privacy note about free answers. AI Connect refuses free answers to automated browsers, so a person has to test them.
- Restyled the page after victor-odunsi.pages.dev, with self-hosted fonts.
- Victor confirmed that free answers work locally, in the new design. The chat said "the site owner", because neither the instructions nor the content held a name. Both now name Victor and the instructions set a friendlier tone. The ten questions were not run again after this change.
- Pushed and deployed the new design, the site key and the friendlier instructions, approved by Victor. Added a link to the chat on the portfolio.
