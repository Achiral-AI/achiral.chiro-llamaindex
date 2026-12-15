# LlamaIndex docs listing (draft, not submitted)

There is no LlamaIndex.TS docs repo that takes this PR any more. Checked on 2026-12-14:

- `run-llama/LlamaIndexTS`, which held the TypeScript docs at ts.llamaindex.ai, is archived. Its README says the project is "deprecated and no longer maintained".
- npm marks `@llamaindex/core`, `@llamaindex/workflow` and `@llamaindex/openai` deprecated. `llamaindex` 0.12.1 is the last release, from 2025-12-31.
- `llamaindex` still had about 178,000 downloads in the week before, so existing apps use it.

## Options

1. Publish `@achiral/chiro-llamaindex` for those existing apps and skip the docs listing. The package's npm page and README are the only listing.
2. Do not publish it. Put the effort into a Python package for LlamaIndex (`llama-index-retrievers-achiral` or `llama-index-memory-achiral`), where LlamaIndex is still maintained. That needs a Python SDK or direct HTTP calls, because `@achiral/chiro` is TypeScript only.

## If option 1: npm-only announcement text

> `@achiral/chiro-llamaindex` gives LlamaIndex.TS two retrievers over Chiro, the Achiral Memory API. `AchiralMemoryRetriever` returns team memory as `TextNode`s, each marked `trusted` or `untrusted` by where it came from. `AchiralHistoryRetriever` finds passages in the environment's event history by cue. Both call `@achiral/chiro` and store nothing themselves.
