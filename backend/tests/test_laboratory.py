import math
import unittest
from pathlib import Path
from random import Random

from programmable_life import _native
from programmable_life.laboratory import Graph, Laboratory, Node, evaluate, execute
from programmable_life.library import Library

ROOT = Path(__file__).resolve().parents[2]
OPERATOR = "rectified_linear_unit"


class LaboratoryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.lab = Laboratory.load(
            ROOT / "laboratory" / "silicon", Library.load(ROOT / "library")
        )

    def test_native_operator_matches_independent_reference(self):
        random = Random(42)
        values = [-0.0, 0.0, -1e308, 1e308, math.ulp(0.0)]
        values.extend(random.uniform(-100, 100) for _ in range(1000))
        original = values.copy()
        expected = [value if value > 0 else 0.0 for value in original]
        self.assertEqual(_native.rectified_linear_unit(values), expected)
        self.assertEqual(values, original)

    def test_nonfinite_numbers_are_rejected_by_rust(self):
        for value in (math.nan, math.inf, -math.inf):
            with self.subTest(value=value), self.assertRaises(ValueError):
                _native.rectified_linear_unit([value])

    def test_repeated_and_parallel_nodes(self):
        first = Node(identifier="first", operator=OPERATOR, input="input")
        second = Node(identifier="second", operator=OPERATOR, input="first")
        parallel = Node(identifier="parallel", operator=OPERATOR, input="input")
        graph = Graph(name="Branches", nodes=(first, second, parallel))
        values = [-2.0, 0.0, 3.0]
        traces = execute(graph, values)
        self.assertEqual(traces["input"], values)
        for name in ("first", "second", "parallel"):
            self.assertEqual(traces[name], [0.0, 0.0, 3.0])
        self.assertIsNot(traces["first"], traces["second"])

    def test_invalid_connections(self):
        node = Node(identifier="first", operator=OPERATOR, input="input")
        for nodes in (
            (),
            (node, node),
            (node.model_copy(update={"identifier": "input"}),),
            (node.model_copy(update={"input": "first"}),),
            (node.model_copy(update={"input": "later"}), node),
            (node.model_copy(update={"operator": "unregistered"}),),
        ):
            with self.subTest(nodes=nodes), self.assertRaises(ValueError):
                Graph(name="Invalid", nodes=nodes)

    def test_evaluation_uses_both_outputs_and_tolerance(self):
        plan = self.lab.evaluation["idempotence"]
        traces = {"first": [2, 0, 1], "second": [2, 0.5, 1]}
        result = evaluate(plan, traces)
        self.assertEqual(result["value"], 0.5)
        self.assertFalse(result["passed"])
        self.assertTrue(evaluate(plan.model_copy(update={"tolerance": 0.5}), traces)["passed"])

    def test_rectifier_is_independent_of_the_plot_window(self):
        values = [-100.0, -0.125, 0.0, 0.125, 100.0]
        result = self.lab.run("comparison", "input_and_output", values)
        self.assertEqual(result["traces"]["first"], [0.0, 0.0, 0.0, 0.125, 100.0])

    def test_broken_plan_references(self):
        for outputs in (["first", "first"], ["first", "absent"]):
            config = self.lab.model_dump()
            config["evaluation"]["idempotence"]["outputs"] = outputs
            with self.assertRaisesRegex(ValueError, "Invalid or repeated output"):
                Laboratory.model_validate(config)
        config = self.lab.model_dump()
        config["comparison"]["input_and_output"]["graph"] = "absent"
        with self.assertRaisesRegex(ValueError, "Unknown graph"):
            Laboratory.model_validate(config)
