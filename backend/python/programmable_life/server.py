"""Local, read-only HTTP interface for the Library and Laboratory."""

from os import environ
from pathlib import Path
from threading import Lock
from typing import Annotated, Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

from .laboratory import OPERATORS, Graph, Laboratory, Vector, execute
from .library import Catalog, Library, Page, Record


class Sample(Record):
    values: Vector


class Experiment(Sample):
    graph: Graph


def _revision(root: Path) -> dict[Path, tuple[int, int]]:
    files = {}
    for path in root.rglob("*.json"):
        if not any(part.startswith(".") for part in path.relative_to(root).parts):
            stat = path.stat()
            files[path] = stat.st_mtime_ns, stat.st_size
    return files


class _Snapshot:
    def __init__(self, root: Path):
        self.library = Library.load(root / "library")
        self.laboratory = Laboratory.load(root / "laboratory" / "silicon", self.library)
        self.catalog = self.library.catalog()


def create_app(root: Path | None = None) -> FastAPI:
    directory = root or Path(environ.get("PROGRAMMABLE_LIFE_ROOT", ".")).resolve()
    revision = _revision(directory / "library")
    current = _Snapshot(directory)
    refresh = Lock()
    app = FastAPI(title="Programmable-Life", docs_url=None, redoc_url=None)

    @app.exception_handler(RequestValidationError)
    async def invalid_request(_, error: RequestValidationError) -> JSONResponse:
        # Invalid inputs can include nonfinite numbers that JSON cannot encode.
        details = [{"loc": item["loc"], "msg": item["msg"]} for item in error.errors()]
        return JSONResponse(status_code=422, content={"detail": details})

    @app.get("/api/browse")
    def browse() -> Catalog:
        nonlocal current, revision
        # Refresh the entire index on page load, never on each search or animation frame.
        with refresh:
            try:
                latest = _revision(directory / "library")
                if latest != revision:
                    current = _Snapshot(directory)
                    revision = latest
            except (OSError, ValueError) as error:
                raise HTTPException(503, "Unable to reload the Library.") from error
            return current.catalog

    @app.get("/api/library")
    def search(
        query: Annotated[str, Query(max_length=120)] = "",
        offset: Annotated[int, Query(ge=0)] = 0,
        limit: Annotated[int, Query(ge=1, le=64)] = 24,
        runnable: bool = False,
    ) -> Page:
        return current.library.search(
            query, offset, limit, set(OPERATORS) if runnable else None
        )

    @app.get("/api/library/{identifier}")
    def entry(identifier: str) -> dict:
        snapshot = current
        library = snapshot.library
        item = library.entries.get(identifier)
        if item is None:
            raise HTTPException(404, "Unknown Library entry")
        source = library.ontologies[item.ontology.split(":")[0]] if item.ontology else None
        return {
            **item.model_dump(),
            "links": library.links[identifier],
            "ontology_source": source,
            "max_values": snapshot.laboratory.limits.max_values,
            "runnable": identifier in OPERATORS,
        }

    @app.post("/api/operators/{identifier}")
    def apply_operator(identifier: str, sample: Sample) -> list[float]:
        if identifier not in OPERATORS:
            raise HTTPException(404, "Unknown operator")
        return OPERATORS[identifier](sample.values)

    @app.get("/api/laboratory")
    def plans() -> Laboratory:
        return current.laboratory

    @app.post("/api/laboratory/execute")
    def run_graph(request: Experiment) -> dict:
        return {"traces": execute(request.graph, request.values)}

    @app.post("/api/laboratory/{module}/{name}")
    def run_plan(
        module: Literal["composition", "comparison", "evaluation"],
        name: str,
        sample: Sample,
    ) -> dict:
        try:
            return current.laboratory.run(module, name, sample.values)
        except KeyError as error:
            raise HTTPException(404, "Unknown laboratory plan") from error

    site = directory / "frontend" / "dist"
    index = site / "index.html"
    if index.is_file():

        @app.get("/")
        def home() -> RedirectResponse:
            return RedirectResponse("/library")

        @app.get("/library")
        @app.get("/library/{path:path}")
        @app.get("/laboratory")
        @app.get("/laboratory/{path:path}")
        def workspace() -> FileResponse:
            return FileResponse(index, headers={"Cache-Control": "no-cache"})

        app.mount("/", StaticFiles(directory=site, html=True))
    return app
