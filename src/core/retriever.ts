import type { Article } from "../data/articles.js";
import { tokenize } from "./text.js";

export interface SearchHit {
  article: Article;
  /** Raw BM25 score. Only meaningful for ranking within one query. */
  score: number;
  /**
   * 0..1: the share of the query's meaning (IDF-weighted) that this article
   * covers. A question with words the knowledge base has never seen, such as
   * "cafeteria", scores low, which is what drives low-confidence escalation.
   */
  coverage: number;
}

export interface Retriever {
  search(query: string, limit?: number): SearchHit[];
}

interface IndexedDoc {
  article: Article;
  tf: Map<string, number>;
  length: number;
}

/** Field weights: a word in the title counts three times, in a tag twice. */
const TITLE_WEIGHT = 3;
const TAG_WEIGHT = 2;
const K1 = 1.2;
const B = 0.75;

/**
 * Okapi BM25 over the in-memory article list. With 25 articles the whole index
 * is built in well under a millisecond when the Worker starts, so there is no
 * need for a vector database to get a strong, deterministic baseline.
 */
export class Bm25Retriever implements Retriever {
  private docs: IndexedDoc[];
  private df = new Map<string, number>();
  private avgLength: number;

  constructor(articles: Article[]) {
    this.docs = articles.map((article) => {
      const tokens = [
        ...repeat(tokenize(article.title), TITLE_WEIGHT),
        ...repeat(tokenize(article.tags.join(" ")), TAG_WEIGHT),
        ...tokenize(article.body),
      ];
      const tf = new Map<string, number>();
      for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
      for (const t of tf.keys()) this.df.set(t, (this.df.get(t) ?? 0) + 1);
      return { article, tf, length: tokens.length };
    });
    this.avgLength = this.docs.reduce((sum, d) => sum + d.length, 0) / Math.max(this.docs.length, 1);
  }

  idf(term: string): number {
    const n = this.docs.length;
    const df = this.df.get(term) ?? 0;
    return Math.log(1 + (n - df + 0.5) / (df + 0.5));
  }

  search(query: string, limit = 3): SearchHit[] {
    const terms = [...new Set(tokenize(query))];
    if (terms.length === 0) return [];
    const totalIdf = terms.reduce((sum, t) => sum + this.idf(t), 0);

    const hits: SearchHit[] = [];
    for (const doc of this.docs) {
      let score = 0;
      let coveredIdf = 0;
      for (const term of terms) {
        const f = doc.tf.get(term);
        if (!f) continue;
        const idf = this.idf(term);
        coveredIdf += idf;
        score += (idf * (f * (K1 + 1))) / (f + K1 * (1 - B + (B * doc.length) / this.avgLength));
      }
      if (score > 0) hits.push({ article: doc.article, score, coverage: coveredIdf / totalIdf });
    }
    hits.sort((a, b) => b.score - a.score);
    return hits.slice(0, limit);
  }
}

function repeat<T>(items: T[], times: number): T[] {
  return Array.from({ length: times }, () => items).flat();
}
