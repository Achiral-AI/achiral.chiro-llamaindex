# @achiral/chiro-llamaindex

Thin LlamaIndex retriever helpers for the [Achiral Memory API](https://achiral.ai/memory-api).

This package is not a separate memory database. It calls the canonical [`@achiral/chiro`](https://www.npmjs.com/package/@achiral/chiro) SDK underneath.

## Status

Prepared as a demand-gated adapter. Do not publish until users ask for LlamaIndex support or a real integration proves that this package removes meaningful boilerplate.

The scaffold does not import LlamaIndex yet. Add a peer dependency only when the adapter needs framework-native classes or types.

## Example

```ts
import { Chiro } from "@achiral/chiro";
import { createAchiralMemoryRetriever } from "@achiral/chiro-llamaindex";

const memory = new Chiro({
  apiKey: process.env.ACHIRAL_API_KEY!,
  baseURL: process.env.ACHIRAL_BASE_URL!,
});

const retriever = createAchiralMemoryRetriever(memory, {
  namespace: "docs-agent",
  intent: "retrieve memory for answer",
});

const nodes = await retriever.retrieve("What changed in onboarding?");
```

Keep API keys server-side. Use `namespace` to separate apps, services, or environments. Use `intent` to describe why the memory call is happening.
