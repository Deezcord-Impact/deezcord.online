import re
import shutil
import sys
from html import escape
from pathlib import Path
from string import Template
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2]
BAY = """<li class="bay" id="{name}" style="--i: {i}">
<p class="sign">{name}</p>
{inside}<i class="lamps"><i></i></i><i class="axle"><i class="wheel"></i></i>
</li>"""


def read_friends(readme):
    table = readme.partition("| Subdomain |")[2].split("\n\n")[0].splitlines()[2:]
    friends = []
    for row in table:
        subdomain, address, _, source = (cell.strip(" `") for cell in row.strip("|").split("|"))
        if not re.fullmatch(r"[a-z0-9-]+\.deezcord\.online", subdomain):
            raise ValueError(f"not a deezcord.online subdomain: {subdomain}")
        friends.append((subdomain, address, re.search(r"\((https://[^)\s]+)\)", source)[1]))
    return friends


def is_live(url):
    try:
        with urlopen(Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=10) as response:
            return response.status == 200
    except OSError:
        return False


def pick_url(subdomain, address, source, is_live):
    urls = [f"https://{subdomain}/", f"https://{address}/", source]
    return next((url for url in urls[:-1] if is_live(url)), source)


def build(root, out, is_live=is_live):
    site = root / "site"
    friends = read_friends((root / "README.md").read_text(encoding="utf-8"))
    bays = []
    for i, (subdomain, address, source) in enumerate(friends):
        name = subdomain.split(".")[0]
        url = pick_url(subdomain, address, source, is_live)
        piece = site / "friends" / f"{name}.html"
        if not piece.is_file():
            piece = site / "friends" / "_new.html"
        inside = Template(piece.read_text(encoding="utf-8")).substitute(
            name=name, url=escape(url), host=escape(url.split("/")[2])
        )
        bays.append(BAY.format(name=name, i=i, inside=inside))
        print(f"{name}: {url}")
    shutil.rmtree(out, ignore_errors=True)
    shutil.copytree(site, out, ignore=shutil.ignore_patterns("friends"))
    page = (site / "index.html").read_text(encoding="utf-8")
    page = page.replace("<!-- friends -->", "\n".join(bays)).replace("<!-- count -->", str(len(friends)))
    (out / "index.html").write_text(page, encoding="utf-8")


if __name__ == "__main__":
    build(ROOT, Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "_site")
