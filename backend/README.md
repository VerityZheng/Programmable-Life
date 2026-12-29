# Backend

The backend serves Library entries and executes Silicon Laboratory graphs on the local machine.

## Contents

| Name | Scope |
| --- | --- |
| [Python](python/programmable_life/) | Entry validation, search, graph execution, and the local web service |
| [Rust](rust/src/) | Numerical operators exposed to Python through PyO3 |
| [Tests](tests/) | Library, graph, and service tests using the compiled extension |

## Interface

All routes below start with `/api`. The service reads the Library and the laboratory plans at startup.

| Method | Path | Result |
| --- | --- | --- |
| GET | `/browse` | Categories, entry summaries, ontologies, standards, and resource cost citations |
| GET | `/library` | Entries ordered by display name, filtered by `query` and `runnable` and paged with `offset` and `limit` |
| GET | `/library/{identifier}` | One entry with its category, ontology source, and execution availability |
| POST | `/operators/{identifier}` | One output vector |
| GET | `/laboratory` | Available compositions, comparisons, evaluations, and execution limits |
| POST | `/laboratory/execute` | The input and each intermediate vector for a supplied `graph` |
| POST | `/laboratory/{module}/{name}` | Selected signals and, for an evaluation, the measured result |

A POST request supplies `values` as a nonempty, flat array of finite numbers. A graph contains at least one node. The `limits` field in `GET /api/laboratory` reports the maximum array length (`max_values`) and graph size (`max_nodes`). Each node takes one input from `input` or a preceding node. Several nodes can read the same signal.

For example, posting `{"values": [-2, 0, 3]}` to `/api/operators/rectified_linear_unit` returns `[0, 0, 3]`.

## Development

Follow the [local setup](../README.md#run-locally) from the project root. After changing Rust code, run `uv pip install --reinstall-package programmable-life -e "./backend[test]"` with the server stopped.
