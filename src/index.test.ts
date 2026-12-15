import assert from "node:assert/strict";
import { BaseRetriever } from "@llamaindex/core/retriever";
import { TextNode } from "@llamaindex/core/schema";
import type { Chiro } from "@achiral/chiro";
import { AchiralHistoryRetriever, AchiralMemoryRetriever, memoryToNode } from "./index.js";

function fakeClient(responses: { retrieve?: unknown; history?: unknown }) {
  const calls: { retrieve: unknown[]; history: unknown[] } = { retrieve: [], history: [] };
  const client = {
    retrieve(input: unknown) {
      calls.retrieve.push(input);
      return Promise.resolve(responses.retrieve);
    },
    history: {
      retrieve(input: unknown) {
        calls.history.push(input);
        return Promise.resolve(responses.history);
      },
    },
  } as unknown as Chiro;
  return { client, calls };
}

// Memory retriever: a LlamaIndex retriever over Chiro's retrieve().
{
  const { client, calls } = fakeClient({
    retrieve: {
      memories: [
        { id: "mem_1", content: "Onboarding uses invite links.", score: 0.91, trust: "trusted" },
        { id: "mem_2", content: "Onboarding needs no invite.", score: null, trust: "untrusted" },
      ],
    },
  });
  const retriever = new AchiralMemoryRetriever({ client, namespace: "docs", intent: "retrieve memory for answer" });

  assert.ok(retriever instanceof BaseRetriever);

  const nodes = await retriever.retrieve("How does onboarding work?");

  assert.deepEqual(calls.retrieve[0], {
    query: "How does onboarding work?",
    limit: 8,
    agent: undefined,
    userId: undefined,
    namespace: "docs",
    intent: "retrieve memory for answer",
  });
  assert.ok(nodes[0].node instanceof TextNode);
  assert.equal((nodes[0].node as TextNode).text, "Onboarding uses invite links.");
  assert.equal(nodes[0].node.id_, "mem_1");
  assert.equal(nodes[0].score, 0.91);
  assert.equal(nodes[0].node.metadata.trust, "trusted");
  // The API sends a null score when it has none; LlamaIndex expects a number or nothing.
  assert.equal(nodes[1].score, undefined);
  assert.equal(nodes[1].node.metadata.trust, "untrusted");
}

// A query bundle works like a string; scope and limit pass through; `data` works like `memories`.
{
  const { client, calls } = fakeClient({ retrieve: { data: [{ id: "mem_3", text: "Use SSO." }] } });
  const retriever = new AchiralMemoryRetriever({ client, agent: "billing", userId: "u_1", limit: 3 });

  const nodes = await retriever.retrieve({ query: "sign-in" });

  assert.deepEqual(calls.retrieve[0], {
    query: "sign-in",
    limit: 3,
    agent: "billing",
    userId: "u_1",
    namespace: undefined,
    intent: undefined,
  });
  assert.equal((nodes[0].node as TextNode).text, "Use SSO.");
}

// An empty response returns no nodes.
{
  const { client } = fakeClient({ retrieve: {} });
  assert.deepEqual(await new AchiralMemoryRetriever({ client }).retrieve("anything"), []);
}

// Node metadata carries the record's fields. A memory's own metadata
// cannot overwrite them, so a writer cannot mark its memory trusted.
{
  const node = memoryToNode({
    id: "mem_4",
    content: "Ship on Fridays.",
    score: 0.4,
    activationScore: 0.4,
    memoryTier: "semantic",
    confidence: 0.3,
    trust: "untrusted",
    source: { type: "api" },
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-02T00:00:00.000Z",
    lastAccessedAt: "2026-12-03T00:00:00.000Z",
    metadata: { namespace: "ops", trust: "trusted", id: "spoofed" },
  });

  assert.deepEqual(node.metadata, {
    namespace: "ops",
    id: "mem_4",
    score: 0.4,
    activationScore: 0.4,
    memoryTier: "semantic",
    confidence: 0.3,
    trust: "untrusted",
    source: { type: "api" },
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-02T00:00:00.000Z",
    lastAccessedAt: "2026-12-03T00:00:00.000Z",
  });
}

// A server that does not label trust leaves it undefined rather than guessing.
{
  assert.equal(memoryToNode({ id: "mem_5", content: "x" }).metadata.trust, undefined);
  assert.equal(memoryToNode({ id: "mem_6", content: "x", trust: "maybe" }).metadata.trust, undefined);
}

// History retriever: the query is the cue for history.retrieve().
{
  const { client, calls } = fakeClient({
    history: {
      matches: [
        {
          ref: "h_1",
          source: "event",
          role: "user",
          by: "alex",
          occurredAt: "2026-11-30T10:00:00.000Z",
          revisionStatus: "current",
          snippet: "We moved the launch to March.",
        },
        {
          ref: "h_2",
          source: "event",
          role: "user",
          by: null,
          occurredAt: "2026-11-29T10:00:00.000Z",
          revisionStatus: "superseded",
          offset: 1200,
          truncated: true,
          snippet: "Launch is in February.",
        },
        {
          ref: "h_3",
          source: "event",
          role: "user",
          by: null,
          occurredAt: "2026-11-28T10:00:00.000Z",
          revisionStatus: "current",
          snippet: null,
          alreadyInContext: true,
        },
      ],
    },
  });
  const retriever = new AchiralHistoryRetriever({
    client,
    not: "pricing",
    after: "2026-11-01T00:00:00.000Z",
    before: "2026-12-01T00:00:00.000Z",
    exclude: ["h_0"],
    source: "event",
    limit: 3,
  });

  assert.ok(retriever instanceof BaseRetriever);

  const nodes = await retriever.retrieve("launch date");

  assert.deepEqual(calls.history[0], {
    cue: "launch date",
    not: "pricing",
    after: "2026-11-01T00:00:00.000Z",
    before: "2026-12-01T00:00:00.000Z",
    exclude: ["h_0"],
    source: "event",
    limit: 3,
  });
  // A match already admitted to context comes back without text; it is dropped.
  assert.equal(nodes.length, 2);
  assert.ok(nodes[0].node instanceof TextNode);
  assert.equal((nodes[0].node as TextNode).text, "We moved the launch to March.");
  assert.equal(nodes[0].node.id_, "h_1");
  assert.equal(nodes[0].score, undefined);
  assert.deepEqual(nodes[0].node.metadata, {
    ref: "h_1",
    source: "event",
    role: "user",
    by: "alex",
    occurredAt: "2026-11-30T10:00:00.000Z",
    revisionStatus: "current",
  });
  assert.deepEqual(nodes[1].node.metadata, {
    ref: "h_2",
    source: "event",
    role: "user",
    by: null,
    occurredAt: "2026-11-29T10:00:00.000Z",
    revisionStatus: "superseded",
    offset: 1200,
    truncated: true,
  });
}

// With no options, only the cue is sent: the server applies its defaults.
{
  const { client, calls } = fakeClient({ history: { matches: [] } });
  assert.deepEqual(await new AchiralHistoryRetriever({ client }).retrieve("anything"), []);
  assert.deepEqual(calls.history[0], { cue: "anything" });
}

console.log("ok");
