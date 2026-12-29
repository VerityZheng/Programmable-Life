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

The [ReLU entry](general/foundations/operators/activation_functions/rectified_linear_unit.json) describes the activation function. It links to the [Artificial Intelligence Ontology](ontology/computing/artificial_intelligence_ontology.json) through the identifier `aio:ReLUFunction`.
