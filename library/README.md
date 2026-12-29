# Library

The Library gives each concept a single entry that the interface and the Laboratory can reuse.

## Contents

| Name | Scope |
| --- | --- |
| [General](general/) | Concepts and methods that apply across domains |
| [Biological](biological/) | Models and methods specific to biology |
| [Hardware and Systems](hardware_and_systems/) | Reserved for computing hardware and systems used in training and inference |
| [Ontology](ontology/) | Sources and identifiers for biological and computing ontologies |
| [Standards](standards/) | Published standards, official catalogue records, and cited terms |

## Organization

The Library groups knowledge entries by directory and keeps reference sources in `ontology/` and `standards/`. Each knowledge entry's file name matches its identifier. An entry can describe a concept before a numerical implementation is available.

Category descriptions appear only at the fourth directory level below `library/`. In `_category.json`, record the ontology identifier and the verbatim definition with its source, term, and exact location. Each entry keeps its own term identifier.

The `name` field gives the full term. Use `display_name` for a familiar short form, `aliases` for equivalent names, and `keywords` for additional search terms. Each entry has a stable URL under `/library/`. It uses the optional `slug` or the identifier with underscores rendered as hyphens. Moving the file to another category leaves the URL intact.

For a function curve, `breakpoints` records input values where the function changes its rule. ReLU has one breakpoint at zero. Display bounds and sample counts belong to the visualization.

An optional `resource_cost` describes a reference implementation under explicit assumptions. Formulas use the symbols defined in the entry. Logical traffic counts the total bytes read and written. Auxiliary space excludes inputs, outputs, and saved tensors. Device measurements belong in the Laboratory.

## Reference sources

Check the [Artificial Intelligence Ontology (AIO)](ontology/computing/artificial_intelligence_ontology.json) first. When AIO provides a grouping without a definition, keep its identifier and cite a matching definition from a published standard or another ontology. Leave unmatched concepts unmapped.

Register each source when first cited. Use the official name and description. For ontologies, record the prefix, repository, and file links by format. For standards, record the edition-specific designation and official publisher links.

The [ReLU entry](general/foundations/operators/activation_functions/rectified_linear_unit.json) cites `aio:ReLUFunction`. The AIO description is reproduced from the [official ontology metadata](https://github.com/berkeleybop/artificial-intelligence-ontology/blob/main/aio.obo) by [Joachimiak et al.](https://doi.org/10.1177/15705838241304103) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[Activation Functions](general/foundations/operators/activation_functions/_category.json) uses the [AIO grouping](https://github.com/berkeleybop/artificial-intelligence-ontology/blob/397851c547d1c4d8f06ef184f63c1d40bc86937a/aio.obo#L3) and cites [ISO/IEC 22989:2022, 3.4.1](https://www.iso.org/obp/ui/en/#iso:std:iso-iec:22989:ed-1:v1:en:term:3.4.1). The [standard record](standards/computing/iso_iec_22989_2022.json) links to the ISO and IEC catalogues.
