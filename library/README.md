# Library

The Library gives each concept a single entry that the interface and the Laboratory can reuse.

## Contents

| Name | Scope |
| --- | --- |
| [General](general/) | Concepts and methods that apply across domains |
| [Biological](biological/) | Models and methods specific to biology |
| [Hardware and Systems](hardware_and_systems/) | Reserved for computing hardware and systems used in training and inference |
| [Ontologies](ontologies/) | Sources and identifiers for biological and computing ontologies |
| [Standards](standards/) | Published standards and recommendations linked to the categories and entries that cite them |

## Organization

The Library groups knowledge entries by directory and keeps reference sources in `ontologies/` and `standards/`. Each knowledge entry's file name matches its identifier. An entry can describe a concept before a numerical implementation is available.

Category descriptions appear only at the fourth directory level below `library/`. In `_category.json`, record the ontology identifier and the verbatim definition with its source, term, and exact location. Each entry keeps its own term identifier.

The `name` field gives the full term. Use `display_name` for a familiar short form, `aliases` for equivalent names, and `keywords` for additional search terms. Each entry has a stable URL under `/library/`. It uses the optional `slug` or the identifier with underscores rendered as hyphens. Moving the file to another category leaves the URL intact.

For a function curve, `breakpoints` records input values where the function changes its rule. ReLU has one breakpoint at zero. Display bounds and sample counts belong to the visualization.

An optional `resource_cost` describes a reference implementation under explicit assumptions. Formulas use the symbols defined in the entry. Logical traffic counts the total bytes read and written. Auxiliary space excludes inputs, outputs, and saved tensors. Device measurements belong in the Laboratory.

## Cross-references

Reload the Library page after adding, editing, or removing an entry. The service rebuilds links in memory without rewriting any records. **Referenced by** lists each referring entry once.

The index matches full names, short forms, aliases, and ontology identifiers in definitions, inputs, outputs, parameters, hyperparameters, properties, and resource descriptions. It favors the longest complete match and skips self-links. Use aliases for equivalent forms such as plurals. Keywords are for search only.

Ambiguous terms stay plain. The entry API lists their candidates in `links.ambiguous_terms`. To resolve one, set `term_overrides` on the referring entry, using the exact text as the key and the chosen entry identifier as the value. Use `null` to leave a term unlinked.

## Reference sources

Check the [Artificial Intelligence Ontology (AIO)](ontologies/computing/artificial_intelligence_ontology.json) first. When AIO provides a grouping without a definition, keep its identifier and cite a matching definition from a published standard or another ontology. Leave unmatched concepts unmapped.

Register each source when first cited. Use the official name and description. For ontologies, record the prefix, repository, and file links by format. For standards, record the edition-specific designation and official publisher links.

Each entry reference names the field it supports. For verbatim quotations, link directly to the source passage. Record each standard used for a resource estimate in `resource_cost.citations` with the metric, standard identifier, exact location, and official link. The standard page links back to the entry automatically.

The [ReLU entry](general/foundations/operators/activation_functions/rectified_linear_unit.json) quotes the [comment for `aio:ReLUFunction`](https://github.com/berkeleybop/artificial-intelligence-ontology/blob/397851c547d1c4d8f06ef184f63c1d40bc86937a/aio.obo#L2910). The [ontology description](https://github.com/berkeleybop/artificial-intelligence-ontology/blob/main/aio.obo) and the ReLU comment are from AIO by [Joachimiak et al.](https://doi.org/10.1177/15705838241304103), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[Activation Functions](general/foundations/operators/activation_functions/_category.json) uses the [AIO grouping](https://github.com/berkeleybop/artificial-intelligence-ontology/blob/397851c547d1c4d8f06ef184f63c1d40bc86937a/aio.obo#L3) and cites [ISO/IEC 22989:2022, 3.4.1](https://www.iso.org/obp/ui/en/#iso:std:iso-iec:22989:ed-1:v1:en:term:3.4.1). The [standard record](standards/computing/iso_iec_22989_2022.json) links to the ISO and IEC catalogues.

The [ITU-T F.748.18 (12/2022) record](standards/computing/itu_t_f_748_18_2022_12.json) quotes [Section 1, Scope](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-F.748.18-202212-I%21%21PDF-E&lang=e&type=items#page=7). ReLU cites [Appendix I, Table I.1](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-F.748.18-202212-I%21%21PDF-E&lang=e&type=items#page=13) only for the forward comparison count. The appendix is informative.
