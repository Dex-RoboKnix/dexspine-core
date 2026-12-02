---
provenance: AAC
status: DRAFT (issue #71 phase 2)
---

# The public-push check: a DexSpine standard rule

**Rule.** Nothing goes into a public repository until the public-push check passes. A hit stops the push. The only way past a hit is to remove it, rewrite it, or have the owner clear it with a Layer 8 yes recorded in the journal.

Every repo that conforms to DexSpine runs the same script. Each vault also holds the rule as an L2 Principles node.

## Run it

```
node <dexspine-core>/scripts/public-push-check.mjs [repo]
```

- **Exit 0:** clean, or every hit is cleared.
- **Exit 1:** at least one hit is not cleared. Do not push.
- **Exit 2:** the path is not the root of a git repo. The check never scans a parent repo by mistake.

It scans three things:

- the tracked files;
- every line added in any commit reachable from any ref, so a value that was removed later is still caught;
- the commit author and committer addresses.

It prints `<class>  <place>` and never the matched text.

## Classes

<!-- classes:start -->
| Class | What it catches |
|---|---|
| `secret-file` | A tracked `.env`, private key, certificate or credentials file, or a tracked `.privacy-patterns` |
| `private-key` | A PEM private-key block |
| `api-token` | Anthropic, OpenAI, GitHub, Google, AWS and Slack token shapes |
| `payment-card` | Grouped card numbers that pass the Luhn check |
| `bank-account` | An IBAN that passes its check digits |
| `personal-email` | An address at a consumer mail provider |
| `machine-name` | Default Windows machine names and Mac host names |
| `private-address` | An RFC 1918 private IPv4 address |
| `hardware` | CPU and GPU model numbers |
| `private-word` | Any word or phrase in the never-committed `.privacy-patterns` file |
| `commit-address` | A commit address in history that is not a no-reply one |
<!-- classes:end -->

Health records and the facts of a matter have no reliable pattern. They are covered by the private list (`.privacy-patterns`: names, addresses, case numbers) and by the owner's own review. `UNSURE`

## Places

- `<path>:<line>`: a tracked file now.
- `history <sha7> <path>`: a line added in that commit.
- `commit <sha7>`: a commit address.

## Clearances

Clearances live in `.public-push-clear`, which is committed. Each line has one hit:

```
<class> <place> <journal ref>
commit-address commit 1a2b3c4 J151
```

The file holds no sensitive text. A cleared hit passes. A clearance that no longer matches a hit is reported as `stale-clearance`, so the list stays honest.

## Where it applies

- **Before any push to a public repo:** dex-md, dexfolio, dexspine-core and every other public Dex repo.
- **Before a lesson leaves a vault** for L1 (the upward path, #13). The note is checked together with the vault's own `.privacy-patterns`.
- **In each vault:** an L2 Principles node holds this rule. The dex skills run the check before any public push.
