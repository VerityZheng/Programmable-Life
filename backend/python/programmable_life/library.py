"""Load the versioned Library and build its search and cross-reference indexes."""

from collections.abc import Iterable
from itertools import islice
from pathlib import Path
from typing import Annotated, Literal
from unicodedata import normalize

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    FiniteFloat,
    StringConstraints,
)

from .term_index import build_index

Identifier = Annotated[str, StringConstraints(pattern=r"^[a-z][a-z0-9_]{0,79}$")]
Link = Annotated[str, StringConstraints(pattern=r"^https://[^\s]+$")]
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
OntologyID = Annotated[str, StringConstraints(pattern=r"^[a-z][a-z0-9_]*:\S+$")]


class Record(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)


class Source(Record):
    name: Text
    category: tuple[Text, ...] = ()
    definition: Text | None = None
    keywords: tuple[Text, ...] = ()


class Ontology(Source):
    prefix: Identifier
    source: Link
    files: dict[Text, Link] = Field(min_length=1)


class Standard(Source):
    identifier: Identifier
    designation: Text
    publishers: dict[Text, Link] = Field(min_length=1)


class Reference(Record):
    name: Text
    url: Link


class EntryReference(Reference):
    field: Literal["definition", "backward"]


class Citation(Reference):
    source: Identifier
    locator: Text


class Category(Record):
    definition: Text
    reference: Citation
    ontology: OntologyID
    ontology_kind: Literal["class", "subset"]
    ontology_url: Link


class Summary(Record):
    identifier: Identifier
    name: Text
    display_name: Text
    formula: Text | None = None
    breakpoints: tuple[FiniteFloat, ...] = ()


class Card(Summary):
    slug: Identifier | None = None
    category: tuple[Text, ...] = ()
    definition: Text
    aliases: tuple[Text, ...] = ()
    keywords: tuple[Text, ...] = ()
    ontology: OntologyID | None = None
    visualization: Literal["function_curve"] | None = None


class PassCost(Record):
    comparisons: Text
    multiply_accumulates: Text
    read_bytes: Text
    write_bytes: Text
    logical_traffic_bytes: Text


class BackwardCost(PassCost):
    rule: Text


class ResourceCost(Record):
    scope: Text
    citations: tuple[Citation, ...] = ()
    symbols: dict[Identifier, Text]
    forward: PassCost
    backward: BackwardCost | None = None
    time_complexity: Text
    auxiliary_space_complexity: Text


class Entry(Card):
    resource_cost: ResourceCost | None = None
    properties: tuple[Text, ...] = ()
    input: Text | None = None
    output: Text | None = None
    parameters: tuple[Text, ...] = ()
    hyperparameters: tuple[Text, ...] = ()
    references: tuple[EntryReference, ...] = ()
    term_overrides: dict[Text, Identifier | None] = Field(default_factory=dict)


class Page(Record):
    items: list[Summary]
    more: bool


class Catalog(Record):
    folders: tuple[str, ...]
    categories: dict[str, Category]
    cost_citations: dict[str, tuple[Citation, ...]]
    items: tuple[Card | Ontology | Standard, ...]


def search_key(value: str) -> str:
    text = normalize("NFKC", value).casefold()
    return "".join(char for char in text if char.isalnum())


class Library:
    def __init__(self, entries: Iterable[Entry], ontologies: Iterable[Ontology] = ()):
        self.entries: dict[str, Entry] = {}
        self.ontologies: dict[str, Ontology] = {}
        self.standards: dict[str, Standard] = {}
        self.folders: tuple[str, ...] = ()
        self.categories: dict[str, Category] = {}
        self._index: list[tuple[str, str, str]] = []
        for source in ontologies:
            if source.prefix in self.ontologies:
                raise ValueError(f"Duplicate ontology prefix: {source.prefix}")
            self.ontologies[source.prefix] = source

        paths: set[str] = set()
        for entry in entries:
            key = entry.identifier
            if key in self.entries:
                raise ValueError(f"Duplicate entry: {key}")
            names = {key, entry.slug or key}
            if paths.intersection(names):
                raise ValueError(f"Duplicate Library URL for {key}")
            paths.update(names)
            if entry.ontology and entry.ontology.split(":")[0] not in self.ontologies:
                raise ValueError(f"Unknown ontology in {key}: {entry.ontology}")
            self.entries[key] = entry
            terms = (
                entry.display_name,
                entry.name,
                key,
                entry.ontology or "",
                *entry.aliases,
                *entry.keywords,
            )
            self._index.append(
                (search_key(entry.display_name), key, "|".join(map(search_key, terms)))
            )
        self._index.sort()
        self.links = build_index(self.entries)

    @classmethod
    def load(cls, root: Path) -> "Library":
        entries = []
        sources = []
        standards = {}
        folders = []
        categories = {}
        for path in sorted(root.rglob("*")):
            relative = path.relative_to(root)
            if any(part.startswith(".") for part in relative.parts):
                continue
            if path.is_dir():
                folders.append(relative.as_posix())
                continue
            category = relative.parent.parts
            if path.name == "_category.json":
                if len(category) != 4 or category[0] in {"ontologies", "standards"}:
                    raise ValueError(
                        f"Category descriptions require a level-four knowledge folder: {path}"
                    )
                categories[relative.parent.as_posix()] = Category.model_validate_json(
                    path.read_bytes()
                )
                continue
            if not category or path.suffix != ".json" or not path.is_file():
                continue
            if category[0] == "ontologies":
                source = Ontology.model_validate_json(path.read_bytes())
                sources.append(source.model_copy(update={"category": category}))
            elif category[0] == "standards":
                standard = Standard.model_validate_json(path.read_bytes())
                if path.stem != standard.identifier or path.stem in standards:
                    raise ValueError(f"Invalid or duplicate standard identifier: {path}")
                standards[path.stem] = standard.model_copy(update={"category": category})
            else:
                entry = Entry.model_validate_json(path.read_bytes())
                if path.stem != entry.identifier:
                    raise ValueError(f"Identifier must match the file name: {path}")
                entries.append(entry.model_copy(update={"category": category}))

        library = cls(entries, sources)
        library.standards = standards
        for entry in entries:
            if entry.resource_cost:
                for citation in entry.resource_cost.citations:
                    if citation.source not in standards:
                        raise ValueError(
                            f"Unknown standard in {entry.identifier}: {citation.source}"
                        )
        source_ids = library.ontologies.keys() | standards.keys()
        for folder, description in categories.items():
            if description.ontology.split(":")[0] not in library.ontologies:
                raise ValueError(f"Unknown ontology in {folder}: {description.ontology}")
            if description.reference.source not in source_ids:
                raise ValueError(
                    f"Unknown definition source in {folder}: {description.reference.source}"
                )
        library.categories = categories
        library.folders = tuple(folders)
        return library

    def catalog(self) -> Catalog:
        return Catalog(
            folders=self.folders,
            categories=self.categories,
            cost_citations={
                key: entry.resource_cost.citations
                for key, entry in self.entries.items()
                if entry.resource_cost and entry.resource_cost.citations
            },
            items=(*self.entries.values(), *self.ontologies.values(), *self.standards.values()),
        )

    def search(
        self,
        query: str = "",
        offset: int = 0,
        limit: int = 24,
        allowed: set[str] | None = None,
    ) -> Page:
        needle = search_key(query)
        matches = (
            key
            for _, key, names in self._index
            if needle in names and (allowed is None or key in allowed)
        )
        if offset >= len(self.entries):
            return Page(items=[], more=False)
        keys = list(islice(matches, offset, offset + limit + 1))
        return Page(items=[self.entries[key] for key in keys[:limit]], more=len(keys) > limit)
