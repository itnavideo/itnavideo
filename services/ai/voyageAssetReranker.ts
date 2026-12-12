/**
 * Voyage AI Semantic Asset Reranker
 *
 * Uses `process.env.VOYAGE_API_KEY` (`voyage-3-lite`) to semantically rerank
 * S3/GCS B-roll & image candidates against the video transcript/topic.
 * Includes an in-memory embedding cache and fails open to lexical matching
 * if the key is absent or the request times out.
 */

import type { S3CatalogAsset } from './assetCatalogMatcher';

const VOYAGE_EMBEDDINGS_URL = 'https://api.voyageai.com/v1/embeddings';
const VOYAGE_MODEL = 'voyage-3-lite';

const assetEmbeddingCache = new Map<string, number[]>();

function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

async function fetchVoyageEmbeddings(
  inputs: string[],
  inputType: 'query' | 'document',
  apiKey: string
): Promise<number[][] | null> {
  if (inputs.length === 0) return [];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(VOYAGE_EMBEDDINGS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: VOYAGE_MODEL,
        input: inputs,
        input_type: inputType,
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: Array<{ embedding?: number[] }> };
    if (!Array.isArray(json.data)) return null;
    return json.data.map((d) => (Array.isArray(d.embedding) ? d.embedding : []));
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function rerankAssetsWithVoyage(
  queryText: string,
  candidates: S3CatalogAsset[],
  topK: number = 48
): Promise<S3CatalogAsset[]> {
  const apiKey = (process.env.VOYAGE_API_KEY || '').trim();
  const cleanQuery = (queryText || '').trim().slice(0, 1200);
  if (!apiKey || !cleanQuery || candidates.length <= 1) {
    return candidates;
  }

  try {
    const queryVecs = await fetchVoyageEmbeddings([cleanQuery], 'query', apiKey);
    const queryVec = queryVecs?.[0];
    if (!queryVec || queryVec.length === 0) {
      return candidates;
    }

    const uncached = candidates.filter((a) => !assetEmbeddingCache.has(a.id));
    if (uncached.length > 0) {
      const docTexts = uncached.map(
        (a) => `${a.title}. Category: ${a.categoryLabel || a.category}. Tags: ${(a.tags || []).join(', ')}`
      );
      const docVecs = await fetchVoyageEmbeddings(docTexts, 'document', apiKey);
      if (docVecs) {
        uncached.forEach((asset, idx) => {
          const vec = docVecs[idx];
          if (vec && vec.length > 0) {
            assetEmbeddingCache.set(asset.id, vec);
          }
        });
      }
    }

    const scored = candidates.map((asset) => {
      const assetVec = assetEmbeddingCache.get(asset.id);
      const semanticScore = assetVec ? cosineSimilarity(queryVec, assetVec) * 100 : 0;
      const baseScore = Number(asset.score || 0);
      return {
        ...asset,
        score: Number((baseScore * 0.4 + semanticScore * 0.6).toFixed(2)),
      };
    });

    scored.sort((a, b) => (b.score || 0) - (a.score || 0));
    return scored.slice(0, topK);
  } catch {
    return candidates;
  }
}

