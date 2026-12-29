"""Read the versioned Library once and keep its searchable names in memory."""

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

Identifier = Annotated[str, StringConstraints(pattern=r"^[a-z][a-z0-9_]{0,79}$")]
Link = Annotated[str, StringConstraints(pattern=r"^https://[^\s]+$")]
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class Record(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)


class Ontology(Record):
    name: Text
    prefix: Identifier
    category: tuple[Text, ...] = ()
    definition: Text | None = None
    keywords: tuple[Text, ...] = ()
    source: Link
    files: dict[Text, Link] = Field(min_length=1)


class Reference(Record):
    name: Text
    url: Link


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
    ontology: str | None = Field(default=None, pattern=r"^[a-z][a-z0-9_]*:\S+$")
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
    references: tuple[Reference, ...] = ()


class Page(Record):
    items: list[Summary]
    more: bool


class Catalog(Record):
    folders: tuple[str, ...]
    items: tuple[Card | Ontology, ...]


def search_key(value: str) -> str:
    text = normalize("NFKC", value).casefold()
    return "".join(char for char in text if char.isalnum())


class Library:
    def __init__(self, entries: Iterable[Entry], ontologies: Iterable[Ontology] = ()):
        self.entries: dict[str, Entry] = {}
        self.ontologies: dict[str, Ontology] = {}
        self.folders: tuple[str, ...] = ()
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
            terms = (entry.display_name, entry.name, key, *entry.aliases, *entry.keywords)
            self._index.append(
                (search_key(entry.display_name), key, "|".join(map(search_key, terms)))
            )
        self._index.sort()

    @classmethod
    def load(cls, root: Path) -> "Library":
        entries = []
        sources = []
        folders = []
        for path in sorted(root.rglob("*")):
            relative = path.relative_to(root)
            if any(part.startswith(".") for part in relative.parts):
                continue
            if path.is_dir():
                folders.append(relative.as_posix())
                continue
            category = relative.parent.parts
            if not category or path.suffix != ".json" or not path.is_file():
                continue
            if category[0] == "ontology":
                source = Ontology.model_validate_json(path.read_bytes())
                sources.append(source.model_copy(update={"category": category}))
            else:
                entry = Entry.model_validate_json(path.read_bytes())
                if path.stem != entry.identifier:
                    raise ValueError(f"Identifier must match the file name: {path}")
                entries.append(entry.model_copy(update={"category": category}))

        library = cls(entries, sources)
        library.folders = tuple(folders)
        return library

    def catalog(self) -> Catalog:
        return Catalog(
            folders=self.folders, items=(*self.entries.values(), *self.ontologies.values())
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
