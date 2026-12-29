"""Execute named, single-input operators on an ordered acyclic graph."""

from pathlib import Path
from typing import Annotated, Literal, Self

from pydantic import Field, FiniteFloat, model_validator

from . import _native
from .library import Identifier, Library, Record, Text

OPERATORS = {"rectified_linear_unit": _native.rectified_linear_unit}
Number = Annotated[FiniteFloat, Field(strict=True)]


class ExecutionLimits(Record):
    max_nodes: int = 64
    max_values: int = 4096


LIMITS = ExecutionLimits()
Vector = Annotated[list[Number], Field(min_length=1, max_length=LIMITS.max_values)]


class Node(Record):
    identifier: Identifier
    operator: Identifier
    input: Identifier


class Graph(Record):
    name: Text
    nodes: tuple[Node, ...] = Field(min_length=1, max_length=LIMITS.max_nodes)

    @model_validator(mode="after")
    def check_connections(self) -> Self:
        available = {"input"}
        for node in self.nodes:
            if node.identifier in available:
                raise ValueError(f"Duplicate or reserved node: {node.identifier}")
            if node.input not in available:
                raise ValueError(f"Unknown or forward input: {node.input}")
            if node.operator not in OPERATORS:
                raise ValueError(f"Unknown operator: {node.operator}")
            available.add(node.identifier)
        return self


class Comparison(Record):
    name: Text
    graph: Identifier
    outputs: tuple[Identifier, ...] = Field(min_length=2)


class Evaluation(Comparison):
    outputs: tuple[Identifier, Identifier]
    metric: Literal["maximum_absolute_difference"]
    tolerance: Number = Field(ge=0)


def execute(graph: Graph, values: list[float]) -> dict[str, list[float]]:
    traces = {"input": values}
    for node in graph.nodes:
        operation = OPERATORS[node.operator]
        traces[node.identifier] = operation(traces[node.input])
    return traces


def evaluate(plan: Evaluation, traces: dict[str, list[float]]) -> dict:
    left, right = (traces[name] for name in plan.outputs)
    difference = max(abs(a - b) for a, b in zip(left, right, strict=True))
    return {
        "metric": plan.metric,
        "value": difference,
        "tolerance": plan.tolerance,
        "passed": difference <= plan.tolerance,
    }


class Laboratory(Record):
    limits: ExecutionLimits = LIMITS
    composition: dict[Identifier, Graph]
    comparison: dict[Identifier, Comparison]
    evaluation: dict[Identifier, Evaluation]

    @classmethod
    def load(cls, root: Path, library: Library) -> Self:
        missing = OPERATORS.keys() - library.entries.keys()
        if missing:
            raise ValueError(f"Operators without Library entries: {sorted(missing)}")
        modules = {}
        for name, model in (
            ("composition", Graph),
            ("comparison", Comparison),
            ("evaluation", Evaluation),
        ):
            modules[name] = {
                path.stem: model.model_validate_json(path.read_bytes())
                for path in sorted((root / name).glob("*.json"))
            }
        return cls.model_validate(modules)

    @model_validator(mode="after")
    def check_plans(self) -> Self:
        for plan in [*self.comparison.values(), *self.evaluation.values()]:
            graph = self.composition.get(plan.graph)
            if graph is None:
                raise ValueError(f"Unknown graph: {plan.graph}")
            names = {"input", *(node.identifier for node in graph.nodes)}
            if not names.issuperset(plan.outputs) or len(set(plan.outputs)) != len(
                plan.outputs
            ):
                raise ValueError(f"Invalid or repeated output in {plan.name}")
        return self

    def run(self, module: str, name: str, values: list[float]) -> dict:
        if module == "composition":
            return {"traces": execute(self.composition[name], values)}
        if module == "comparison":
            plan = self.comparison[name]
            traces = execute(self.composition[plan.graph], values)
            return {"traces": {key: traces[key] for key in plan.outputs}}
        if module == "evaluation":
            plan = self.evaluation[name]
            traces = execute(self.composition[plan.graph], values)
            return {
                "traces": {key: traces[key] for key in plan.outputs},
                "evaluation": evaluate(plan, traces),
            }
        raise KeyError(module)
