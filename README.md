---
provenance: AAC
layer: L1
---

# dexspine-core

**The DexSpine standard, written out: the 19 questions a Dex vault asks about any piece of work, on six layers from Values down to Pattern, and DEX838, the one-line instruction format, with its reference parser.**

Every vault [dex.md](https://github.com/Dex-RoboKnix/dex-md) builds takes its shape from this repo.

<p align="center"><img src="docs/img/dexspine-114.png" alt="The DexSpine: 6 layers (Values, Principles, Policy, Process, Procedure, Pattern), each with 8 Plan, 3 MVE and 8 Execute nodes, 114 in all. Reading down answers how; reading up answers why." width="100%"></p>

**Layer: L1**, the standard: it defines, and the L2 products (dex.md among them) follow it. Pre-1.0 · [AGPL-3.0-or-later](LICENSE)

## The idea

An AI agent forgets. Each session starts without the values, the earlier decisions or the "why" of a project, so it fills the gaps with guesses. DexSpine gives that "why" a fixed place: plain markdown notes that a person can read and any model can load, on six layers where every step traces back to a value.

When a clear yes or no cannot be reached, the spine does not stop. It adds structure: the subject is run through the same 19 points until the answer is plain. That is **reduction by addition**, the 8:3:8 rule: [`REDUCTION_BY_ADDITION.md`](REDUCTION_BY_ADDITION.md).

## Architecture

The DexSpine is one grid: **6 layers × 19 nodes = 114**. Every layer asks the same 19 points about its subject:

- **8 Plan** questions: Definition, Purpose, Scope, Stakeholders, Success criteria, Dependencies, Constraints, Metrics.
- **3 MVE** (Minimum Viable Extraction) files: `va` (values), `hu` (the person's own words) and `llm` (the agent's code patterns).
- **8 Execute** questions: Approach, Tools, Workflow, Artifacts, Validation, Rollback, Monitoring, Improvement.

Reading down the layers answers *how*; reading up answers *why*. Policy (layer 3) is where most of the work happens in practice: it sits between a decision and its execution.

How the code fits: this repo holds the filter, the corpus that writes the 19 points out for each layer, and the DEX838 parser (`src/dex838.js`). dex.md takes the questions and the parser at pinned commits, builds a vault of 114 nodes from them, and checks every DEX838 line in the vault before acting on it.

## The six layers

Each layer answers one question, and each is grounded in the one above it: a procedure in a process, a process in a policy, a policy in a principle, a principle in a value.

| Layer | Name | Question |
|---|---|---|
| 1 | Values | What do we believe? |
| 2 | Principles | How do we act? |
| 3 | Policy | What are the rules? |
| 4 | Process | What is the workflow? |
| 5 | Procedure | What are the steps? |
| 6 | Pattern | What keeps working? |

```mermaid
flowchart TB
  V["1 Values<br/>What do we believe?"] --> Pr["2 Principles<br/>How do we act?"]
  Pr --> Po["3 Policy<br/>What are the rules?"]
  Po --> Pc["4 Process<br/>What is the workflow?"]
  Pc --> Pd["5 Procedure<br/>What are the steps?"]
  Pd --> Pa["6 Pattern<br/>What keeps working?"]
  Pa -.->|asking why climbs back up| V
```
Readable: each layer is grounded in the one above it; asking "why" climbs from Pattern back up to Values.

When a person is asked "why", the climb runs the other way: from Pattern (what they have seen happen) up to Values.

## The 8:3:8 Dexfilter

The same 19 points, applied to each layer ([`DEXFILTER.md`](DEXFILTER.md)):

| Phase | Points |
|---|---|
| **Plan** (8) | Definition, Purpose, Scope, Stakeholders, Success criteria, Dependencies, Constraints, Metrics |
| **MVE** (3) | Values (`va`), Human context (`hu`, the person's own words only), the agent's reading (`llm`) |
| **Execute** (8) | Approach, Tools, Workflow, Artifacts, Validation, Rollback, Monitoring, Improvement |

```mermaid
flowchart LR
  S(["a subject, on one layer"]) --> P["Plan: 8 questions<br/>Definition, Purpose, Scope, Stakeholders,<br/>Success criteria, Dependencies, Constraints, Metrics"]
  P --> MV["MVE: 3 notes<br/>va values, hu the person's own words, llm the agent's reading"]
  MV --> E["Execute: 8 questions<br/>Approach, Tools, Workflow, Artifacts,<br/>Validation, Rollback, Monitoring, Improvement"]
  E --> N(["19 notes"])
```
Readable: one pass of the filter asks 8 plan questions, extracts 3 MVE notes and asks 8 execute questions: 19 notes for one subject on one layer.

Six layers of 19 points are the 114 nodes of a Dex vault. The filter is constant; only the subject changes ("filter sliding").

## DEX838

DEX838 is the wire syntax of the standard. One line carries what may be touched, what is known, and the instruction:

```
dex(dex-loop, @source:github,issue:115)["The owner answered the held question dex(settle what counts as done) dex[record the answer twice before acting]"]
```
Readable: scope `dex-loop`; context `source` and `issue`; a subject with one softcode qualifier (the intent) and one hardcode qualifier (a literal must).

| Part | Form | Meaning |
|---|---|---|
| Scope | `dex(<scope>, ...)` | One `[\w-]+` name: what may be touched. |
| Context | `@key:value,flag` | What is known. Split on the first `:`, so a value may hold a colon (a URL). A bare word is a flag. |
| Subject | `["..."]` | The instruction itself. |
| Softcode | `dex(...)` inside the subject | Intent, a goal, the why. |
| Hardcode | `dex[...]` inside the subject | A literal requirement, a must. May nest brackets. |

```mermaid
flowchart LR
  L["dex(scope, @context)[#quot;subject#quot;]"] --> A["scope<br/>what may be touched"]
  L --> B["@context<br/>what is known: key:value pairs and flags"]
  L --> C["subject<br/>the instruction"]
  C --> D["dex(...) softcode<br/>the intent"]
  C --> H["dex[...] hardcode<br/>a literal must"]
```

```mermaid
flowchart LR
  line["a DEX838 line"] --> q{"parses in<br/>strict mode?"}
  q -- yes --> act["acted on"]
  q -- no --> wait["not acted on:<br/>waits for the owner"]
```
Readable: a line splits into its scope, its context and its subject, and the subject into intent and musts. Before anything acts on a line, it is parsed in strict mode; a line that fails is held for the owner.

```js
import { parseDEX838, formatDEX838 } from './src/dex838.js';
const parsed = parseDEX838(line, { strict: true });
```
Readable: parse one line in strict mode; the result holds `scope`, `context`, `subject` and `qualifiers.softcode` and `qualifiers.hardcode`. `formatDEX838(scope, context, subject)` writes a line back.

**Strict mode** throws on input that lenient mode quietly repairs: an empty context item, a stray `@` on a key, a duplicate or empty key, or an unterminated `dex(` or `dex[`. Use it wherever a line is about to be acted on; a line that throws is not acted on.

## What dex.md uses it for

- **The base questions.** At Stage 2, on its own yes, dex.md clones this repo at a pinned commit into `dex-vault/.dex/dexspine/` and takes each node's question from the corpus. Without the clone, the vault tool uses its built-in copy of the same questions.
- **The parser.** `src/dex838.js` is built into dex.md's engine as a tested module, from a pinned commit of this repo, so a vault checks every DEX838 line offline: notes, held questions, late answers and reminders.

## What is in this repo

| Path | What |
|---|---|
| `dex/` | The corpus: six layer folders, each with 8 plan, 3 MVE and 8 execute notes and a filter application; `plan.md` and `execute.md` are the overviews |
| `DEXFILTER.md` | The 8:3:8 Dexfilter in full |
| `REDUCTION_BY_ADDITION.md` | The rule behind it |
| `src/dex838.js`, `test/` | The DEX838 reference parser and its tests |
| `scripts/validate-dexspine.mjs` | Checks the corpus shape |
| `.public-push-clear` | Hits the owner decided may stay, each with its journal reference, for the public-push check |

## Which document do I read?

| You want | Read |
|---|---|
| To use DexSpine on a project | [dex.md](https://github.com/Dex-RoboKnix/dex-md): it builds the vault for you |
| The rule behind it | [`REDUCTION_BY_ADDITION.md`](REDUCTION_BY_ADDITION.md) |
| The 19 points in full | [`DEXFILTER.md`](DEXFILTER.md) |
| The notes themselves | [`dex/plan.md`](dex/plan.md) and [`dex/execute.md`](dex/execute.md), then any layer folder |
| To parse DEX838 in code | `src/dex838.js` and the DEX838 section above |

## Use it

Node 18 or later, no dependencies.

```sh
npm test           # the DEX838 parser tests
npm run validate   # check the corpus shape
```

## Related

- [dex-md](https://github.com/Dex-RoboKnix/dex-md): dex.md, the way in. One file that builds a DexSpine vault in any project folder.
- [dexfolio](https://github.com/Dex-RoboKnix/dexfolio): turns a vault into one HTML page you can read anywhere.

## Licence

AGPL-3.0-or-later, the open Core edition. No Enterprise edition exists.

DexSpine pursues the 100% state. It is never reached, but every pass of the filter moves closer: 99.99% + 0.01% = 100%. Infrastructure for everyone.
