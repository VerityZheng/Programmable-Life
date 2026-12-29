---
license: other
license_name: mitnc-1.0
license_link: LICENSE
---

# Programmable-Life

Stay tuned.

Programmable-Life connects a library of artificial intelligence concepts and methods with an interactive laboratory for studying models and their applications in biology.

## Contents

| Name | Scope |
| --- | --- |
| [Backend](backend/) | Python service for Library search and computational graph execution, with numerical operators implemented in Rust |
| [Frontend](frontend/) | Web interface for browsing the Library, visualizing components, and running experiments |
| [Laboratory](laboratory/) | |
| &nbsp;&nbsp;[Programmable&#8209;Life](laboratory/programmable_life/) | |
| &nbsp;&nbsp;[Carbon&nbsp;Laboratory](laboratory/carbon/) | |
| &nbsp;&nbsp;[Silicon&nbsp;Laboratory](laboratory/silicon/) | |
| [Library](library/) | Structured entries for artificial intelligence concepts and methods, with source references and links to ontology terms |

## Testing

### Run locally

Use Python 3.12, [uv](https://docs.astral.sh/uv/), [Rust](https://www.rust-lang.org/tools/install) with Cargo and a native linker, and [Node.js](https://nodejs.org/) 22.12 or later with npm. Run these commands from the project root.

```sh
uv venv --python 3.12
uv pip install -e "./backend[test]"
npm --prefix frontend ci
npm --prefix frontend run build
uv run python -m uvicorn programmable_life.server:create_app --factory --host 127.0.0.1 --port 8000
```

Keep the service running while you explore the two pages below. Press `Ctrl+C` in the terminal to stop it.

### Library

Open the [Library](http://127.0.0.1:8000/library). Under **Knowledge**, browse General or Biological. Under **Reference**, open Ontology. Press `Ctrl+K` to search for [Rectified Linear Unit (ReLU)](http://127.0.0.1:8000/library/relu) by name or abbreviation.

![Library homepage with General and Biological under Knowledge and Ontology under Reference](frontend/screenshots/library.png)

### Laboratory

Open the [Laboratory](http://127.0.0.1:8000/laboratory) and select [Silicon Laboratory](http://127.0.0.1:8000/laboratory/silicon) to compare outputs, build a computational graph, or evaluate a composition. Programmable-Life and Carbon Laboratory are reserved for future use.

![Laboratory homepage with Programmable-Life, Carbon Laboratory, and Silicon Laboratory](frontend/screenshots/laboratory.png)

### Run automated tests

```sh
cargo test --locked
uv run python -m unittest discover -s backend/tests
```

## License

This project is licensed under the [MITNC-1.0 License](LICENSE).
