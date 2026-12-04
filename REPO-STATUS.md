# DexSpine Core Repo Status

Pre-1.0. The reference for the DexSpine standard (L1).

## Included

- The six-layer DexSpine corpus: 8 plan, 3 MVE and 8 execute notes per layer, with a filter application and the plan and execute overviews.
- The Dexfilter document and the Reduction by Addition document.
- The DEX838 reference parser (`src/dex838.js`) and its tests. dex.md builds it into its engine at a pinned commit.
- The corpus validator (`npm run validate`).
- The build report from the source corpus.
- Licence: AGPL-3.0-or-later.

## Next work

1. Examples of DEX838 in use: person to agent, agent to agent, and in a Dex vault.
2. Reproducible cross-provider fixtures before any public claim of cross-vendor determinism.
3. The public-push check as a shared script, on its own review.
