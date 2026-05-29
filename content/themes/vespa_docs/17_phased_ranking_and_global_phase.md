# Vespa
## 17. Phased Ranking And Global-Phase Reranking

**Phased ranking** is the strategy of scoring documents in increasingly expensive stages over progressively smaller candidate sets. It is how Vespa makes high-quality, model-based ranking affordable at scale: a cheap signal touches every match, while a costly cross-encoder touches only the global top few. Understanding the three phases and where each runs is essential to balancing latency, cost, and relevance.

### The Three Phases

| Phase | Location | Input set | Cost budget |
|-------|----------|-----------|-------------|
| **first-phase** | Content node | All matched documents | Cheap (BM25, closeness, attributes) |
| **second-phase** | Content node | Top `rerank-count` per node | Moderate (small models, richer math) |
| **global-phase** | Container | Global top `rerank-count` after merge | Expensive (cross-encoders, big ONNX) |

Each phase narrows the field, so total compute stays bounded even with heavyweight final models.

### Why Global-Phase Exists

First- and second-phase run **per content node**, before results are merged — so a model there sees only a node's local subset. The **global-phase** runs on the container *after* the merge, on the true global top-K. This is the correct place for any model whose score should be computed over the best overall candidates, especially **cross-encoders** that jointly encode query+document. Global-phase re-ranking has been available since Vespa 8.164.

### Configuring Phases

```
rank-profile production {
    inputs { query(q) tensor<float>(x[384]) }

    # Phase 1: cheap, runs on every matched doc
    first-phase {
        expression: bm25(title) + closeness(field, embedding)
    }

    # Phase 2: per-node re-rank of top 1000
    second-phase {
        expression: firstPhase + 3.0 * attribute(popularity)
        rerank-count: 1000
    }

    # Phase 3: container-side re-rank of global top 50
    global-phase {
        expression: onnx(cross_encoder).score
        rerank-count: 50
    }
}
```

`rerank-count` caps the candidates entering each phase. `firstPhase` / `secondPhase` reference the prior phase's score so you can blend rather than replace.

### Global-Phase With Cross-Encoders

A cross-encoder concatenates query and document tokens and outputs a single relevance score — far more accurate than separate (bi-encoder) embeddings, but too expensive to run on every match. Run it in global-phase on the top candidates:

```
rank-profile cross_rerank {
    onnx-model ce {
        file: models/cross-encoder.onnx
        input  input_ids:      input_ids
        input  attention_mask: attention_mask
        output logits:         logits
    }
    first-phase  { expression: bm25(title) + closeness(field, embedding) }
    global-phase {
        expression: sigmoid(onnx(ce).logits{d0:0, d1:0})
        rerank-count: 30
    }
}
```

### Score Normalization In Global-Phase

Global-phase also hosts **normalizers** that operate across the merged candidate set — exactly what hybrid fusion needs:

```
global-phase {
    expression: normalize_linear(firstPhase) + 2.0 * onnx(ce).score
    rerank-count: 100
}
```

`reciprocal_rank_fusion(...)` and `normalize_linear(...)` are only meaningful over a full result set, which is why they belong in global-phase.

### Choosing rerank-count

| rerank-count | Effect |
|--------------|--------|
| Too low | Best documents may not reach the expensive phase (recall loss) |
| Too high | Latency/cost balloon; diminishing relevance gains |

Tune empirically against a labeled eval set; typical global-phase values are 20-200.

### match-features To Feed The Next Phase

Pass cheaply-computed signals up to a later phase via `match-features` so the expensive phase reuses them without recomputation:

```
rank-profile staged {
    first-phase { expression: bm25(title) }
    match-features { bm25(title) closeness(field, embedding) }
    global-phase {
        expression: 0.5 * matchfeature(bm25(title)) + onnx(ce).score
        rerank-count: 50
    }
}
```

### Latency Budgeting

- Keep first-phase O(few features); it runs on potentially millions of docs.
- Size second-phase `rerank-count` to the per-node candidate budget.
- Global-phase cost ≈ `rerank-count × model_cost`; keep the product within your latency SLA.
- Set query `timeout` so slow ranking degrades gracefully rather than blocking.

### Key Takeaways

- Rank in **first-phase (all matches) → second-phase (per-node top-N) → global-phase (global top-K)**.
- **Global-phase** (Vespa 8.164+) runs on the container after merge — the right place for **cross-encoders** and **cross-result normalization/fusion**.
- Control cost with **`rerank-count`** at each stage and reuse signals via **match-features**.
- Tune `rerank-count` against eval data and guard latency with `timeout`.

### References

- Phased ranking: https://docs.vespa.ai/en/ranking/phased-ranking.html
- Cross-encoders: https://docs.vespa.ai/en/ranking/cross-encoders.html
- Ranking: https://docs.vespa.ai/en/ranking.html
