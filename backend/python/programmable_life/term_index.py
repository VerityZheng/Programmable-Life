"""Resolve terms in Library prose without rewriting the source records."""

import re
from collections.abc import Iterator, Mapping
from dataclasses import dataclass, field
from typing import TYPE_CHECKING
from unicodedata import normalize

if TYPE_CHECKING:
    from .library import Entry

# Keep words intact, but allow adjacent Han characters without spaces.
_TOKEN = re.compile(r"[^\W\u3400-\u9fff\uf900-\ufaff]+|\s+|.")


@dataclass(slots=True)
class Mention:
    start: int
    end: int
    target: str


@dataclass(slots=True)
class EntryLinks:
    mentions: dict[str, list[Mention]] = field(default_factory=dict)
    referenced_by: list[str] = field(default_factory=list)
    ambiguous_terms: dict[str, list[str]] = field(default_factory=dict)


def _tokens(text: str) -> Iterator[tuple[str, int, int]]:
    for match in _TOKEN.finditer(text):
        word = match.group()
        key = " " if word.isspace() else normalize("NFKC", word).casefold()
        yield key, match.start(), match.end()


@dataclass(slots=True)
class _Node:
    children: dict[str, "_Node"] = field(default_factory=dict)
    targets: set[str] = field(default_factory=set)

    def add(self, term: str, identifier: str) -> None:
        node = self
        for key, _, _ in _tokens(term):
            node = node.children.setdefault(key, _Node())
        node.targets.add(identifier)

    def matches(self, text: str) -> Iterator[tuple[int, int, set[str]]]:
        tokens = list(_tokens(text))
        start = 0
        while start < len(tokens):
            node = self
            best = None
            for i in range(start, len(tokens)):
                node = node.children.get(tokens[i][0])
                if node is None:
                    break
                if node.targets:
                    best = i, node.targets
            if best is None:
                start += 1
                continue
            end, targets = best
            yield tokens[start][1], tokens[end][2], targets
            start = end + 1


def _prose(entry: "Entry") -> Iterator[tuple[str, str]]:
    yield "definition", entry.definition
    if entry.input:
        yield "input", entry.input
    if entry.output:
        yield "output", entry.output
    for field_name in ("properties", "parameters", "hyperparameters"):
        for i, text in enumerate(getattr(entry, field_name)):
            yield f"{field_name}.{i}", text
    if cost := entry.resource_cost:
        yield "resource_cost.scope", cost.scope
        for symbol, label in cost.symbols.items():
            yield f"resource_cost.symbols.{symbol}", label


def build_index(entries: Mapping[str, "Entry"]) -> dict[str, EntryLinks]:
    root = _Node()
    links = {key: EntryLinks() for key in entries}
    for key, entry in entries.items():
        for term in (entry.name, entry.display_name, *entry.aliases, entry.ontology):
            if term:
                root.add(term, key)

    for key, entry in sorted(entries.items(), key=lambda pair: pair[1].name.casefold()):
        current = links[key]
        outgoing = set()
        for path, text in _prose(entry):
            for start, end, candidates in root.matches(text):
                term = text[start:end]
                if term in entry.term_overrides:
                    target = entry.term_overrides[term]
                    if target is None:
                        continue
                    if target not in candidates:
                        raise ValueError(f"Invalid term override in {key}: {term} -> {target}")
                elif len(candidates) > 1:
                    current.ambiguous_terms[term] = sorted(candidates)
                    continue
                else:
                    target = next(iter(candidates))
                if target != key:
                    current.mentions.setdefault(path, []).append(Mention(start, end, target))
                    outgoing.add(target)
        for target in outgoing:
            links[target].referenced_by.append(key)
    return links
