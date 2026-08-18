import type { Chiro, MemoryRecord } from "@achiral/chiro";

export type MemoryScope = {
  agent?: string;
  userId?: string;
  namespace?: string;
  intent?: string;
};

export type AchiralNode = {
  text: string;
  metadata: Record<string, unknown>;
};

export type AchiralMemoryRetrieverOptions = MemoryScope & {
  limit?: number;
};

export type AchiralMemoryRetriever = {
  retrieve(query: string): Promise<AchiralNode[]>;
};

export function createAchiralMemoryRetriever(
  memory: Chiro,
  options: AchiralMemoryRetrieverOptions = {},
): AchiralMemoryRetriever {
  return {
    async retrieve(query: string) {
      const response = await memory.recall({
        query,
        limit: options.limit ?? 8,
        agent: options.agent,
        userId: options.userId,
        namespace: options.namespace,
        intent: options.intent,
      });

      return (response.memories ?? response.data ?? []).map(memoryToNode);
    },
  };
}

export function memoryToNode(memory: MemoryRecord): AchiralNode {
  return {
    text: memory.content ?? memory.text ?? "",
    metadata: {
      id: memory.id,
      score: memory.score,
      activationScore: memory.activationScore,
      tier: memory.tier,
      confidence: memory.confidence,
      source: memory.source,
      createdAt: memory.createdAt,
      updatedAt: memory.updatedAt,
      lastAccessedAt: memory.lastAccessedAt,
      ...memory.metadata,
    },
  };
}
