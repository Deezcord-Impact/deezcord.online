import shutil
import tempfile
import unittest
from pathlib import Path

from build_site import ROOT, build, pick_url, read_friends
from check_sites import check

NEW_ROW = "| `newfriend.deezcord.online` | `newfriend.github.io` | | [newfriend.github.io](https://github.com/newfriend/newfriend.github.io) |"


class BuildSite(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        shutil.copytree(ROOT / "site", self.root / "site")
        self.readme = (ROOT / "README.md").read_text(encoding="utf-8")

    def build(self, readme):
        (self.root / "README.md").write_text(readme, encoding="utf-8")
        out = self.root / "sites" / "deezcord.online"
        build(self.root, out, is_live=lambda url: True)
        self.assertEqual(check(self.root)[1], [])
        return (out / "index.html").read_text(encoding="utf-8")

    def test_a_new_readme_row_is_the_only_change_a_new_friend_needs(self):
        last = [line for line in self.readme.splitlines() if ".deezcord.online` |" in line][-1]
        before = self.build(self.readme)
        after = self.build(self.readme.replace(last, f"{last}\n{NEW_ROW}"))
        self.assertNotIn("newfriend", before)
        self.assertIn('id="newfriend"', after)
        self.assertIn('href="https://newfriend.deezcord.online/"', after)
        self.assertEqual(after.count('<li class="bay"'), before.count('<li class="bay"') + 1)

    def test_every_friend_in_the_readme_is_on_the_page_in_order(self):
        page = self.build(self.readme)
        places = [page.index(f'id="{subdomain.split(".")[0]}"') for subdomain, _, _ in read_friends(self.readme)]
        self.assertEqual(places, sorted(places))
        self.assertNotIn("<!-- friends -->", page)
        self.assertNotIn("<!-- count -->", page)

    def test_the_paint_of_a_friend_is_used_only_while_they_are_in_the_table(self):
        style = self.root / "sites" / "deezcord.online" / "style.css"
        row = next(line for line in self.readme.splitlines() if "`hyusecs.deezcord.online`" in line)
        self.assertIn('href="friends/hyusecs.js"', self.build(self.readme))
        self.assertIn("#hyusecs", style.read_text(encoding="utf-8"))
        self.assertNotIn("hyusecs", self.build(self.readme.replace(row + "\n", "")))
        self.assertNotIn("#hyusecs", style.read_text(encoding="utf-8"))

    def test_the_link_goes_to_the_first_address_that_opens(self):
        row = ("a.deezcord.online", "a.github.io", "https://a.dev")
        self.assertEqual(pick_url(*row, lambda url: True), "https://a.deezcord.online/")
        self.assertEqual(pick_url(*row, lambda url: "github.io" in url), "https://a.github.io/")
        self.assertEqual(pick_url(*row, lambda url: False), "https://a.dev")

    def test_a_row_with_a_wrong_subdomain_stops_the_build(self):
        with self.assertRaises(ValueError):
            self.build(self.readme.replace("`hyusecs.deezcord.online`", '`"><script>.deezcord.online`'))


if __name__ == "__main__":
    unittest.main()
