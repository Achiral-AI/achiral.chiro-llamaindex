# @achiral/chiro-llamaindex

LlamaIndex.TS retrievers for Chiro, the [Achiral Memory API](https://achiral.ai/memory-api). Each retriever calls the [`@achiral/chiro`](https://www.npmjs.com/package/@achiral/chiro) SDK and returns LlamaIndex nodes. This package stores nothing itself.

[Achiral](https://achiral.ai) is ACT-R-inspired, non-deterministic, multiplayer memory for teams of people and agents.

## Status

Prepared as a demand-gated adapter. Do not publish until users ask for LlamaIndex support or a real integration proves that this package removes meaningful boilerplate.

## Install

```bash
npm install @achiral/chiro-llamaindex @achiral/chiro @llamaindex/core
```

Needs Node 20 or later and `@llamaindex/core` 0.6.x, the version the `llamaindex` package uses.

## Example

```ts
import { Chiro } from "@achiral/chiro";
import { AchiralMemoryRetriever } from "@achiral/chiro-llamaindex";

const client = new Chiro({ apiKey: process.env.ACHIRAL_API_KEY! });

const retriever = new AchiralMemoryRetriever({
  client,
  namespace: "docs-agent",
  intent: "retrieve memory for answer",
});

const nodes = await retriever.retrieve("What changed in onboarding?");
const trusted = nodes.filter(({ node }) => node.metadata.trust === "trusted");
```

Keep API keys on the server. `namespace` separates apps, services or environments. `intent` says why the app is asking. `limit` caps the number of memories and defaults to 8. `agent` and `userId` scope the call the same way they do in `@achiral/chiro`.

## What each node carries

`AchiralMemoryRetriever` returns one `TextNode` per memory, with the memory's `score` when Chiro sends one. The node's `text` is the memory's text and `id_` is its Chiro id. `metadata` holds the memory's own metadata plus `id`, `score`, `activationScore`, `memoryTier`, `confidence`, `trust`, `source`, `createdAt`, `updatedAt` and `lastAccessedAt`. A memory's own metadata cannot overwrite those fields.

`trust` is `"untrusted"` for memory written from outside the team, such as a website visitor or a public form, through an untrusted key or a write labelled untrusted. Everything else is `"trusted"`. Filter or label untrusted nodes before they reach a prompt.

## History

`AchiralHistoryRetriever` searches the environment's history with `history.retrieve`. The query is the cue.

```ts
import { AchiralHistoryRetriever } from "@achiral/chiro-llamaindex";

const history = new AchiralHistoryRetriever({ client, limit: 3 });
const passages = await history.retrieve("launch date");
```

It also takes `not`, `after`, `before`, `exclude` and `source`, passed through to `history.retrieve`. `limit` is 1 to 3, and the server returns 1 when you leave it out. Each node's `text` is the matching passage and `id_` is its history `ref`. Pass that `ref` to `client.history.window()` to read around it. A match the server has already placed in context comes back without text, so the retriever leaves it out.

History answers only when the environment's owner has left history retrieval on, which is the default.

## Related

- [`@achiral/chiro`](https://www.npmjs.com/package/@achiral/chiro): the TypeScript SDK for the Memory API
- [`@achiral/chiro-langchain`](https://www.npmjs.com/package/@achiral/chiro-langchain): LangChain retrievers
- [`@achiral/chiro-vercel-ai`](https://www.npmjs.com/package/@achiral/chiro-vercel-ai): Vercel AI SDK tools and helpers
- [Memory API](https://achiral.ai/memory-api) and [achiral.ai](https://achiral.ai)
