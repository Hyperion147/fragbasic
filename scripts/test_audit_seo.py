"""Regression checks for the semantic breadcrumb audit, beyond JSON syntax."""
import unittest
from pathlib import Path
from runpy import run_path

breadcrumb_issues = run_path(str(Path(__file__).with_name("audit-seo.py")))["breadcrumb_issues"]


def trail(*items):
    return {"@type": "BreadcrumbList", "itemListElement": list(items)}


class BreadcrumbAuditTests(unittest.TestCase):
    def setUp(self):
        self.home = {"position": 1, "name": "Home", "item": "https://fragbasic.fun/"}

    def test_current_page_may_omit_item(self):
        self.assertEqual(breadcrumb_issues(trail(self.home, {"position": 2, "name": "Skates"})), [])

    def test_missing_intermediate_item_is_detected(self):
        issues = breadcrumb_issues(trail(self.home, {"position": 2, "name": "Accessories"}, {"position": 3, "name": "Skates"}))
        self.assertIn("missing or invalid breadcrumb item URL at position 2", issues)

    def test_item_object_with_id_is_supported(self):
        self.assertEqual(breadcrumb_issues(trail(self.home, {"position": 2, "name": "Skates", "item": {"@id": "https://fragbasic.fun/accessories/mouse-skates"}})), [])

    def test_trails_inside_graphs_and_arrays_are_checked(self):
        data = [{"@graph": [trail({"position": 1, "name": "Home"}, {"position": 2, "name": "Skates"})]}]
        self.assertIn("missing or invalid breadcrumb item URL at position 1", breadcrumb_issues(data))

    def test_single_entry_is_not_a_qualifying_trail(self):
        self.assertIn("breadcrumb trail needs at least two entries", breadcrumb_issues(trail(self.home)))

    def test_unrelated_item_lists_are_not_breadcrumbs(self):
        self.assertEqual(breadcrumb_issues({"@type": "ItemList", "itemListElement": [{"name": "Pad"}]}), [])


if __name__ == "__main__":
    unittest.main()
