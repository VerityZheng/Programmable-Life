import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from programmable_life.library import Entry, Library

ROOT = Path(__file__).resolve().parents[2]


def entry(identifier: str, name: str) -> Entry:
    return Entry(identifier=identifier, name=name, display_name=name, definition="Test entry")


class LibraryTests(unittest.TestCase):
    def test_rectifier_identity_and_search(self):
        library = Library.load(ROOT / "library")
        relu = library.entries["rectified_linear_unit"]
        self.assertEqual(relu.ontology, "aio:ReLUFunction")
        self.assertEqual(
            relu.category, ("general", "foundations", "operators", "activation_functions")
        )
        self.assertEqual(relu.parameters, ())
        self.assertEqual(relu.hyperparameters, ())
        for query in (
            "rELU",
            "ＲｅＬＵ",
            "Rectified Linear Unit",
            "rectified_linear",
            "rectifier",
        ):
            with self.subTest(query=query):
                ids = [item.identifier for item in library.search(query).items]
                self.assertIn(relu.identifier, ids)

    def test_category_is_separate_from_its_entries(self):
        library = Library.load(ROOT / "library")
        category = library.catalog().categories[
            "general/foundations/operators/activation_functions"
        ]
        self.assertEqual(category.ontology_kind, "subset")
        self.assertEqual(category.ontology, "aio:ActivationFunctionSubset")
        standard = library.standards[category.reference.source]
        self.assertEqual(standard.designation, "ISO/IEC 22989:2022")
        self.assertEqual(category.reference.locator, "3.4.1")
        self.assertTrue(category.reference.url.endswith(":term:3.4.1"))
        self.assertNotIn(standard.identifier, library.ontologies)
        self.assertFalse(library.search("22989").items)
        self.assertFalse(library.search("ActivationFunctionSubset").items)

    def test_category_requires_a_level_four_knowledge_folder(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            for name in ("general/a/b", "general/a/b/c/d", "ontology/a/b/c", "standards/a/b/c"):
                with self.subTest(name=name):
                    path = root / name / "_category.json"
                    path.parent.mkdir(parents=True, exist_ok=True)
                    path.write_text("{}", encoding="utf-8")
                    with self.assertRaisesRegex(ValueError, "level-four"):
                        Library.load(root)
                    path.unlink()

    def test_resource_citations_require_a_registered_standard(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            general = root / "general"
            general.mkdir()
            relu = Library.load(ROOT / "library").entries["rectified_linear_unit"]
            (general / "rectified_linear_unit.json").write_text(
                relu.model_copy(update={"ontology": None}).model_dump_json(), encoding="utf-8"
            )
            with self.assertRaisesRegex(ValueError, "Unknown standard"):
                Library.load(root)

    def test_curve_breakpoints(self):
        curve = entry("curve", "Curve").model_dump()
        curve["breakpoints"] = [-0.75, 0, 2.5]
        self.assertEqual(Entry.model_validate(curve).breakpoints, (-0.75, 0, 2.5))
        for invalid in (float("inf"), float("nan")):
            curve["breakpoints"] = [invalid]
            with self.subTest(value=invalid), self.assertRaises(ValueError):
                Entry.model_validate(curve)

    def test_paging_filtering_and_deterministic_order(self):
        library = Library([entry("z", "Zulu"), entry("a", "Alpha"), entry("b", "alpha")])
        page = library.search(limit=2)
        self.assertEqual([item.identifier for item in page.items], ["a", "b"])
        self.assertTrue(page.more)
        last = library.search(offset=2, limit=2)
        self.assertEqual([item.identifier for item in last.items], ["z"])
        self.assertFalse(last.more)
        self.assertEqual(library.search(offset=10**30).items, [])
        self.assertEqual(library.search("unknown").items, [])
        self.assertEqual(library.search(allowed={"z"}).items[0].identifier, "z")

    def test_duplicate_entries_and_unknown_ontologies(self):
        item = entry("a", "Alpha")
        with self.assertRaisesRegex(ValueError, "Duplicate entry"):
            Library([item, item])
        with self.assertRaisesRegex(ValueError, "Unknown ontology"):
            Library([item.model_copy(update={"ontology": "missing:term"})])

    def test_short_addresses_cannot_shadow_another_entry(self):
        first = entry("rectified_linear_unit", "ReLU").model_copy(update={"slug": "relu"})
        second = entry("relu", "Other")
        for entries in ([first, second], [second, first]):
            with self.assertRaisesRegex(ValueError, "Duplicate Library URL"):
                Library(entries)

    def test_file_name_must_match_identifier(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "general").mkdir()
            path = root / "general" / "other.json"
            path.write_text(entry("a", "Alpha").model_dump_json(), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "Identifier"):
                Library.load(root)

    def test_new_knowledge_area_is_searchable(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            area = root / "another_area"
            area.mkdir()
            (area / "example.json").write_text(
                entry("example", "Example").model_dump_json(), encoding="utf-8"
            )
            (area / ".cache").mkdir()
            (area / ".cache" / "ignored.json").write_text("{}", encoding="utf-8")

            library = Library.load(root)
            self.assertEqual(library.folders, ("another_area",))
            self.assertEqual(library.entries["example"].category, ("another_area",))
            self.assertEqual(library.search("Example").items[0].identifier, "example")
