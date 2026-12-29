# Library

The Library gives each concept a single entry that the interface and the Laboratory can reuse.

## Contents

| Name | Scope |
| --- | --- |
| [General](general/) | Concepts and methods that apply across domains |
| [Biological](biological/) | Models and methods specific to biology |
| [Ontology](ontology/) | Sources and identifiers for biological and computing ontologies |

## Organization

The Library reads ontology sources from `ontology/` and knowledge entries from the other top-level directories. Each entry's file name matches its identifier. Its directory determines its category. An entry can describe a concept before a numerical implementation is available.

The `name` field gives the full term. Use `display_name` for a familiar short form, `aliases` for equivalent names, and `keywords` for additional search terms. Each entry has a stable URL under `/library/`. It uses the optional `slug` or the identifier with underscores rendered as hyphens. Moving the file to another category leaves the URL intact.

For a function curve, `breakpoints` records input values where the function changes its rule. ReLU has one breakpoint at zero. Display bounds and sample counts belong to the visualization.

An optional `resource_cost` describes a reference implementation under explicit assumptions. Formulas use the symbols defined in the entry. Logical traffic counts the total bytes read and written. Auxiliary space excludes inputs, outputs, and saved tensors. Device measurements belong in the Laboratory.

## Ontology sources

Check the [Artificial Intelligence Ontology (AIO)](ontology/computing/artificial_intelligence_ontology.json) first. If no term matches the concept exactly, consult other authoritative sources. Register a source when an entry first cites it. Leave the mapping empty if no exact match is available.

Use the official name and description when available. Store the repository URL in `source` and the links to the ontology files in `files`, keyed by format.

The [ReLU entry](general/foundations/operators/activation_functions/rectified_linear_unit.json) cites `aio:ReLUFunction`. The AIO description is reproduced from the [official ontology metadata](https://github.com/berkeleybop/artificial-intelligence-ontology/blob/main/aio.obo) by [Joachimiak et al.](https://doi.org/10.1177/15705838241304103) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
