import { createAchiralMemoryRetriever, memoryToNode } from "./index.js";

const assert = {
  equal(actual: unknown, expected: unknown) {
    if (actual !== expected) {
      throw new Error(`Expected ${String(expected)}, received ${String(actual)}`);
    }
  },
  deepEqual(actual: unknown, expected: unknown) {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error(`Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
    }
  },
};

const calls: unknown[] = [];
const memory = {
  recall(input: unknown) {
    calls.push(input);
    return Promise.resolve({
      memories: [{ id: "mem_1", content: "Onboarding uses invite links.", score: 0.91 }],
    });
  },
};

const retriever = createAchiralMemoryRetriever(memory as never, {
  namespace: "docs",
  intent: "retrieve memory for answer",
});

const nodes = await retriever.retrieve("How does onboarding work?");

assert.equal(nodes[0].text, "Onboarding uses invite links.");
assert.deepEqual(calls[0], {
  query: "How does onboarding work?",
  limit: 8,
  agent: undefined,
  userId: undefined,
  namespace: "docs",
  intent: "retrieve memory for answer",
});

assert.deepEqual(memoryToNode({ id: "mem_2", text: "Use SSO.", metadata: { namespace: "identity" } }), {
  text: "Use SSO.",
  metadata: {
    id: "mem_2",
    score: undefined,
    activationScore: undefined,
    tier: undefined,
    confidence: undefined,
    source: undefined,
    createdAt: undefined,
    updatedAt: undefined,
    lastAccessedAt: undefined,
    namespace: "identity",
  },
});
