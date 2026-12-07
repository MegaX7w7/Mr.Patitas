import type { SuggestionItem } from '../types/product';
import { normalizeText } from './normalize';

interface TrieNode {
  children: Map<string, TrieNode>;
  suggestion: SuggestionItem | null;
}

const KIND_PRIORITY: Record<SuggestionItem['kind'], number> = {
  sku: 5,
  name: 4,
  material: 3,
  category: 2,
  term: 1,
};

function createNode(): TrieNode {
  return {
    children: new Map<string, TrieNode>(),
    suggestion: null,
  };
}

export class Trie {
  private root: TrieNode = createNode();
  private nodeCount = 1;

  insert(text: string, kind: SuggestionItem['kind'], weight = 1): void {
    const normalized = normalizeText(text);
    if (!normalized) return;

    let current = this.root;
    for (const char of normalized) {
      let next = current.children.get(char);
      if (!next) {
        next = createNode();
        current.children.set(char, next);
        this.nodeCount += 1;
      }
      current = next;
    }

    if (current.suggestion) {
      current.suggestion.frequency += weight;
      if (KIND_PRIORITY[kind] > KIND_PRIORITY[current.suggestion.kind]) {
        current.suggestion.kind = kind;
        current.suggestion.text = text;
      }
    } else {
      current.suggestion = {
        text,
        normalized,
        kind,
        frequency: weight,
      };
    }
  }

  searchPrefix(prefix: string): TrieNode | null {
    const normalized = normalizeText(prefix);
    if (!normalized) return null;

    let current: TrieNode | undefined = this.root;
    for (const char of normalized) {
      current = current.children.get(char);
      if (!current) return null;
    }
    return current;
  }

  has(text: string): boolean {
    const node = this.searchPrefix(text);
    return Boolean(node?.suggestion);
  }

  remove(text: string): boolean {
    const normalized = normalizeText(text);
    if (!normalized) return false;

    const stack: Array<{ node: TrieNode; char: string }> = [];
    let current: TrieNode = this.root;

    for (const char of normalized) {
      const next: TrieNode | undefined = current.children.get(char);
      if (!next) return false;
      stack.push({ node: current, char });
      current = next;
    }

    if (!current.suggestion) return false;
    current.suggestion = null;

    for (let i = stack.length - 1; i >= 0; i -= 1) {
      const { node, char } = stack[i];
      const child = node.children.get(char);
      if (child && child.children.size === 0 && !child.suggestion) {
        node.children.delete(char);
        this.nodeCount -= 1;
      } else {
        break;
      }
    }

    return true;
  }

  enumerateSuggestions(prefix: string, limit = 5): SuggestionItem[] {
    const normalized = normalizeText(prefix);
    if (!normalized || limit <= 0) return [];

    const startNode = this.searchPrefix(normalized);
    if (!startNode) return [];

    const collected: SuggestionItem[] = [];
    const stack: TrieNode[] = [startNode];

    while (stack.length > 0) {
      const node = stack.pop()!;
      if (node.suggestion) {
        collected.push({ ...node.suggestion });
      }
      for (const child of node.children.values()) {
        stack.push(child);
      }
    }

    collected.sort((a, b) => {
      const aExact = a.normalized === normalized ? 1 : 0;
      const bExact = b.normalized === normalized ? 1 : 0;
      if (aExact !== bExact) return bExact - aExact;

      const kindDiff = KIND_PRIORITY[b.kind] - KIND_PRIORITY[a.kind];
      if (kindDiff !== 0) return kindDiff;

      if (b.frequency !== a.frequency) return b.frequency - a.frequency;
      return a.text.localeCompare(b.text, 'es');
    });

    return collected.slice(0, limit);
  }

  clear(): void {
    this.root = createNode();
    this.nodeCount = 1;
  }

  getNodeCount(): number {
    return this.nodeCount;
  }
}
