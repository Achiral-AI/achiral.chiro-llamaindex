import type { Chiro, HistoryMatch, HistoryRetrieveInput, MemoryRecord, MemoryScope } from "@achiral/chiro";
import type { QueryBundle } from "@llamaindex/core/query-engine";
import { BaseRetriever } from "@llamaindex/core/retriever";
import { TextNode, type NodeWithScore } from "@llamaindex/core/schema";
import { extractText } from "@llamaindex/core/utils";

export type { MemoryScope };

export type AchiralMemoryRetrieverOptions = MemoryScope & {
  client: Chiro;
  limit?: number;
};

/** Chiro labels memory written from outside the team as `untrusted`. */
export type MemoryTrust = "trusted" | "untrusted";

export class AchiralMemoryRetriever extends BaseRetriever {
  client: Chiro;
  scope: MemoryScope;
  limit: number;

  constructor({ client, limit, agent, userId, namespace, intent }: AchiralMemoryRetrieverOptions) {
    super();
    this.client = client;
    this.scope = { agent, userId, namespace, intent };
    this.limit = limit ?? 8;
  }

  async _retrieve({ query }: QueryBundle): Promise<NodeWithScore[]> {
    const response = await this.client.retrieve({ query: extractText(query), limit: this.limit, ...this.scope });
    return (response.memories ?? response.data ?? []).map((memory) => ({
      node: memoryToNode(memory),
      score: typeof memory.score === "number" ? memory.score : undefined,
    }));
  }
}

function trustOf(memory: MemoryRecord): MemoryTrust | undefined {
  return memory.trust === "trusted" || memory.trust === "untrusted" ? memory.trust : undefined;
}

export function memoryToNode(memory: MemoryRecord): TextNode {
  return new TextNode({
    id_: memory.id,
    text: memory.content ?? memory.text ?? "",
    // The record's own fields come last so a memory's metadata cannot overwrite them.
    metadata: {
      ...memory.metadata,
      id: memory.id,
      score: memory.score,
      activationScore: memory.activationScore,
      memoryTier: memory.memoryTier,
      confidence: memory.confidence,
      trust: trustOf(memory),
      source: memory.source,
      createdAt: memory.createdAt,
      updatedAt: memory.updatedAt,
      lastAccessedAt: memory.lastAccessedAt,
    },
  });
}

export type AchiralHistoryRetrieverOptions = Omit<HistoryRetrieveInput, "cue"> & {
  client: Chiro;
};

export class AchiralHistoryRetriever extends BaseRetriever {
  client: Chiro;
  search: Omit<HistoryRetrieveInput, "cue">;

  constructor({ client, source, not, after, before, exclude, limit }: AchiralHistoryRetrieverOptions) {
    super();
    this.client = client;
    this.search = Object.fromEntries(
      Object.entries({ not, after, before, exclude, source, limit }).filter(([, value]) => value !== undefined),
    );
  }

  async _retrieve({ query }: QueryBundle): Promise<NodeWithScore[]> {
    const { matches } = await this.client.history.retrieve({ cue: extractText(query), ...this.search });
    // A match already admitted to context comes back without text.
    return matches.filter((match) => match.snippet).map((match) => ({ node: historyMatchToNode(match) }));
  }
}

function historyMatchToNode({ snippet, alreadyInContext, ...match }: HistoryMatch): TextNode {
  return new TextNode({ id_: match.ref, text: snippet ?? "", metadata: match });
}
