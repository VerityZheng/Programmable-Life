import json
import unittest
from pathlib import Path
from shutil import copyfile, copytree
from tempfile import TemporaryDirectory

import httpx

from programmable_life.server import create_app

ROOT = Path(__file__).resolve().parents[2]
OPERATOR = "/api/operators/rectified_linear_unit"


class ServiceTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        transport = httpx.ASGITransport(app=create_app(ROOT))
        self.client = httpx.AsyncClient(transport=transport, base_url="http://test")
        self.addAsyncCleanup(self.client.aclose)

    async def test_search_and_entry(self):
        response = await self.client.get("/api/library?query=relu&runnable=true&limit=1")
        summary = response.json()["items"][0]
        self.assertEqual(summary["display_name"], "ReLU")
        self.assertNotIn("properties", summary)
        entry = (await self.client.get("/api/library/" + summary["identifier"])).json()
        self.assertTrue(entry["runnable"])
        self.assertEqual(entry["formula"], summary["formula"])
        self.assertEqual(entry["breakpoints"], summary["breakpoints"])
        self.assertEqual(entry["breakpoints"], [0])
        limits = (await self.client.get("/api/laboratory")).json()["limits"]
        self.assertEqual(entry["max_values"], limits["max_values"])
        self.assertEqual(entry["ontology_source"]["prefix"], "aio")
        self.assertEqual(entry["ontology"], "aio:ReLUFunction")
        definitions = [ref for ref in entry["references"] if ref["field"] == "definition"]
        self.assertEqual(len(definitions), 1)
        self.assertEqual(definitions[0]["name"], "AIO")
        self.assertTrue(definitions[0]["url"].endswith("/aio.obo#L2910"))
        self.assertEqual(entry["properties"], [])
        cost = entry["resource_cost"]
        self.assertEqual(cost["forward"]["logical_traffic_bytes"], "2 × n × s")
        self.assertEqual(cost["backward"]["logical_traffic_bytes"], "3 × n × s")
        self.assertEqual((await self.client.get("/api/library?limit=0")).status_code, 422)
        self.assertEqual((await self.client.get("/api/library/unknown")).status_code, 404)

    async def test_browse_includes_empty_categories_and_linked_sources(self):
        catalog = (await self.client.get("/api/browse")).json()
        self.assertIn("biological", catalog["folders"])
        card = next(item for item in catalog["items"] if item.get("slug") == "relu")
        self.assertEqual(card["identifier"], "rectified_linear_unit")
        self.assertEqual(card["display_name"], "ReLU")
        self.assertIn("/".join(card["category"]), catalog["folders"])
        self.assertNotIn("properties", card)
        self.assertNotIn("references", card)
        self.assertNotIn("resource_cost", card)
        self.assertNotIn("links", card)
        prefix = card["ontology"].split(":")[0]
        source = next(item for item in catalog["items"] if item.get("prefix") == prefix)
        self.assertEqual(source["category"], ["ontologies", "computing"])
        self.assertTrue(source["files"]["OWL"].endswith("/aio.owl"))
        self.assertTrue(source["files"]["OBO"].endswith("/aio.obo"))
        for word in card["keywords"]:
            response = await self.client.get("/api/library", params={"query": word})
            self.assertIn(
                card["identifier"], [item["identifier"] for item in response.json()["items"]]
            )

    async def test_browse_reindexes_existing_entries_without_rewriting_them(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            library = root / "library"
            for name in ("ontologies", "standards"):
                copytree(ROOT / "library" / name, library / name)
            general = library / "general"
            general.mkdir()
            source = next((ROOT / "library").rglob("rectified_linear_unit.json"))
            relu = copyfile(source, general / source.name)
            before = relu.read_bytes()
            tensor = general / "tensor.json"
            url = "/api/library/rectified_linear_unit"
            transport = httpx.ASGITransport(app=create_app(root))
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                self.assertFalse((await client.get(url)).json()["links"]["mentions"])
                record = {
                    "identifier": "tensor",
                    "name": "Tensor",
                    "display_name": "Tensor",
                    "aliases": ["tensors"],
                    "definition": "A test entry.",
                }
                tensor.write_text(json.dumps(record), encoding="utf-8")
                self.assertEqual((await client.get("/api/browse")).status_code, 200)
                links = (await client.get(url)).json()["links"]
                for field in (
                    "definition",
                    "input",
                    "output",
                    "resource_cost.scope",
                    "resource_cost.symbols.n",
                ):
                    self.assertEqual(links["mentions"][field][0]["target"], "tensor")
                target = (await client.get("/api/library/tensor")).json()
                self.assertEqual(target["links"]["referenced_by"], ["rectified_linear_unit"])

                tensor.write_text("{", encoding="utf-8")
                self.assertEqual((await client.get("/api/browse")).status_code, 503)
                self.assertEqual((await client.get(url)).json()["links"], links)
                tensor.unlink()
                self.assertEqual((await client.get("/api/browse")).status_code, 200)
                self.assertFalse((await client.get(url)).json()["links"]["mentions"])
                self.assertEqual(relu.read_bytes(), before)

    async def test_resource_standard_links_back_to_the_entry(self):
        catalog = (await self.client.get("/api/browse")).json()
        entry = (await self.client.get("/api/library/rectified_linear_unit")).json()
        citations = catalog["cost_citations"][entry["identifier"]]
        self.assertEqual(citations, entry["resource_cost"]["citations"])
        (ref,) = citations
        self.assertEqual(ref["name"], "Forward comparisons")
        self.assertEqual(ref["locator"], "Appendix I, Table I.1")
        self.assertTrue(ref["url"].endswith("#page=13"))
        standard = next(
            item for item in catalog["items"] if item.get("identifier") == ref["source"]
        )
        self.assertEqual(standard["category"], ["standards", "computing"])
        self.assertEqual(standard["designation"], "ITU-T F.748.18 (12/2022)")
        self.assertEqual(list(standard["publishers"]), ["ITU-T"])

    async def test_browser_routes_do_not_mask_missing_assets_or_api_routes(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            for name in ("library", "laboratory"):
                copytree(ROOT / name, root / name)
            site = root / "frontend" / "dist"
            site.mkdir(parents=True)
            (site / "index.html").write_text("<main>Library</main>", encoding="utf-8")
            transport = httpx.ASGITransport(app=create_app(root))
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                self.assertEqual((await client.get("/")).headers["location"], "/library")
                for path in (
                    "/library",
                    "/library/relu",
                    "/library/browse/general",
                    "/library/sources/aio",
                    "/library/standards/itu-t-f-748-18-2022-12",
                    "/laboratory",
                    "/laboratory/programmable-life",
                    "/laboratory/carbon",
                    "/laboratory/silicon",
                    "/laboratory/silicon/compare",
                    "/laboratory/silicon/build",
                    "/laboratory/silicon/evaluate",
                    "/laboratory/build",
                ):
                    self.assertEqual((await client.get(path)).text, "<main>Library</main>")
                for path in ("/api/missing", "/assets/missing.js", "/preview.py"):
                    self.assertEqual((await client.get(path)).status_code, 404)

    async def test_operator_and_limits(self):
        response = await self.client.post(OPERATOR, json={"values": [-2, 0, 3]})
        self.assertEqual(response.json(), [0, 0, 3])
        limit = (await self.client.get("/api/laboratory")).json()["limits"]["max_values"]
        full = await self.client.post(OPERATOR, json={"values": [1] * limit})
        self.assertEqual(len(full.json()), limit)
        for values in ([], [True], ["3"], [None], [[2]], [1] * (limit + 1)):
            response = await self.client.post(OPERATOR, json={"values": values})
            self.assertEqual(response.status_code, 422)
        for invalid in (b"1e999", b"NaN", b"-Infinity"):
            response = await self.client.post(
                OPERATOR,
                content=b'{"values":[' + invalid + b"]}",
                headers={"Content-Type": "application/json"},
            )
            self.assertEqual(response.status_code, 422)
        missing = await self.client.post("/api/operators/unknown", json={"values": [0]})
        self.assertEqual(missing.status_code, 404)

    async def test_plans(self):
        config = (await self.client.get("/api/laboratory")).json()
        self.assertIn("repeated_activation", config["composition"])
        sample = {"values": [-2, 0, 3]}
        root = "/api/laboratory/"
        composition = await self.client.post(
            root + "composition/repeated_activation", json=sample
        )
        self.assertEqual(composition.json()["traces"]["second"], [0, 0, 3])
        comparison = await self.client.post(root + "comparison/input_and_output", json=sample)
        self.assertEqual(comparison.json()["traces"], {"input": [-2, 0, 3], "first": [0, 0, 3]})
        evaluation = await self.client.post(root + "evaluation/idempotence", json=sample)
        result = evaluation.json()["evaluation"]
        self.assertEqual(result["value"], 0.0)
        self.assertTrue(result["passed"])
        missing = await self.client.post(root + "evaluation/unknown", json=sample)
        self.assertEqual(missing.status_code, 404)

    async def test_working_graph(self):
        graph = {"name": "Chain", "nodes": []}
        request = {"values": [-1, 2], "graph": graph}
        source = "input"
        limit = (await self.client.get("/api/laboratory")).json()["limits"]["max_nodes"]
        for i in range(limit):
            node = {"identifier": f"n{i}", "operator": "rectified_linear_unit", "input": source}
            graph["nodes"].append(node)
            source = node["identifier"]
        response = await self.client.post("/api/laboratory/execute", json=request)
        self.assertEqual(response.json()["traces"][source], [0, 2])
        graph["nodes"].append({**node, "identifier": "extra"})
        response = await self.client.post("/api/laboratory/execute", json=request)
        self.assertEqual(response.status_code, 422)
