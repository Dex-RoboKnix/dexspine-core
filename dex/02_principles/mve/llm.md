# Principles — MVE — LLM

**Spine:** DEX  
**Layer:** 02_principles  
**MVE Type:** LLM

---

## Minimum Viable Extraction

Pattern recognition across thousands of LLM-agent interactions confirms that **"Fewer Rules Consistently Applied Outperform Many Rules Loosely Applied."** Systematic analysis suggests that the Principles layer acts as a "Constraint Satisfier" for the agent's generative process. By providing a sparse but rigid set of rules (e.g., Markdown, 1-task-1-file), we significantly improve the precision and reliability of the output. The principles act as a "probability filter" that eliminates low-quality or misaligned paths.

Analysis of the "Single Agent vs. Multi-Agent" pattern reveals that context density is a primary predictor of success in complex building tasks. A single agent with a high-fidelity grounding in the DEX spine has a "Lower Entropy" workspace than a multi-agent system where context must be synchronized across disparate nodes. The principles protect this context density by mandating sequential execution and explicit cross-referencing, preventing "Information Decay" across turns.

Furthermore, LLM-identified patterns suggest that "Composability" is the most effective way to manage the long-context window of modern models. By breaking the system into 126 small, highly-structured files, we allow agents to "Focus and Fetch" only the relevant context for their current task. The principles create a "Searchable Geometry" for the spine, making it highly efficient for systematic analysis and execution by LLM-based agents.

---

## Source

**Parent Layer:** Principles  
**Extraction Method:** llm

---

## Related

- [DEXFILTER Application](../DEXFILTER_APPLICATION.md)
- Plan: [01](../plan/01_definition.md) | [02](../plan/02_purpose.md) | [03](../plan/03_scope.md) | [04](../plan/04_stakeholders.md) | [05](../plan/05_success_criteria.md) | [06](../plan/06_dependencies.md) | [07](../plan/07_constraints.md) | [08](../plan/08_metrics.md)
- Execute: [01](../execute/01_approach.md) | [02](../execute/02_tools.md) | [03](../execute/03_workflow.md) | [04](../execute/04_artifacts.md) | [05](../execute/05_validation.md) | [06](../execute/06_rollback.md) | [07](../execute/07_monitoring.md) | [08](../execute/08_improvement.md)
- MVE: [va.md](./va.md) | [hu.md](./hu.md) | [llm.md](./llm.md)

---

*DEXSPINE L0 — Filter Position 2 — MVE LLM*
