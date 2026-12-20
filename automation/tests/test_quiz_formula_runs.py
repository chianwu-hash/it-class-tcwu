import sys
import unittest
from copy import deepcopy
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "lib"))
from quiz_formula_runs import replace_formula_runs


def picture(i):
    return {"type": "image", "media_index": i, "width": 54.5}


def text(value):
    return {"type": "text", "text": value}


class FormulaRunsTest(unittest.TestCase):
    def setUp(self):
        self.doc = {
            "text": "求值\n圖形",
            "media": [{"kind": "image", "url": "a"}, {"kind": "image", "url": "b"},
                      {"kind": "audio", "url": "c"}],
            "layout": [
                {"type": "paragraph", "runs": [text("求值"), picture(0), picture(0)]},
                {"type": "table", "rows": [[[text("圖形"), picture(1)], [picture(0)]]]},
            ],
        }

    def test_reuse_and_table(self):
        original = deepcopy(self.doc)
        result, count = replace_formula_runs(self.doc, {"a": r"\sqrt{2}", "c": "9"})
        self.assertEqual(self.doc, original)
        self.assertEqual(count, 3)
        self.assertEqual(result["media"], original["media"][1:])
        self.assertEqual(result["layout"][1]["rows"][0][0][-1], picture(0))
        self.assertEqual(result["text"], "求值$\\sqrt{2}$ $\\sqrt{2}$\n圖形\n$\\sqrt{2}$")
        self.assertEqual(replace_formula_runs(result, {"a": "2"}), (result, 0))

    def test_wide(self):
        result, count = replace_formula_runs(self.doc, {"a": "x+2"}, display={"x+2"})
        self.assertEqual(result["layout"][0]["runs"][1], text("$$x+2$$"))
        self.assertEqual(count, 3)

    def test_reject_incomplete(self):
        for tex in ["", "$x$", "a\nb"]:
            with self.assertRaises(ValueError):
                replace_formula_runs(self.doc, {"a": tex})
        self.doc["media"].append({"kind": "image", "url": "lost"})
        with self.assertRaises(ValueError):
            replace_formula_runs(self.doc, {"lost": "1"})
        self.doc["text"] = "原文不同"
        with self.assertRaises(ValueError):
            replace_formula_runs(self.doc, {"a": "y"})


if __name__ == "__main__":
    unittest.main()
