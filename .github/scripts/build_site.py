import re
import shutil
import sys
from html import escape
from pathlib import Path
from string import Template
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2]
LETTERS = "".join(
    f'<i class="letter" style="--x: {x}; --w: {w}; --r: {r}deg"></i>'
    for x, w, r in [(0, 142, -3), (142, 128, 1.5), (270, 128, -1.5), (398, 127, 3), (525, 140, -2), (665, 148, 1), (813, 142, -1.5), (955, 142, 2.5)]
)
BURSTS = "".join(f'<i class="burst" style="--x: {x}; --y: {y}; --s: {s}"></i>' for x, y, s in [(28, -28, 44), (72, -62, 36), (68, -12, 28), (30, -72, 28)])
WORLD = """<div class="world" aria-hidden="true"><div class="pane"><div class="pane"><div class="scene"><i class="sky"></i><i class="sun"></i><i class="strip far"></i><i class="strip near"></i><i class="strip near two"></i><i class="dusk"></i>{bursts}<div class="road"><i class="lane"></i><i class="hump"></i></div><i class="shadow"></i>{street}<div class="cargo">{letters}</div></div></div></div><i class="edge"></i><i class="edge"></i></div>"""
BAY = """<li class="bay{state}" id="{name}" style="--i: {i}">
{world}
<div class="body">
<p class="sign">{name}</p>
{inside}<i class="lamps"><i></i></i><i class="axle"><i class="wheel"></i></i>
<div class="air" aria-hidden="true"><i class="coin">13</i></div>
</div>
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
    bays, styles, scripts = [], [], []
    for i, (subdomain, address, source) in enumerate(friends):
        name = subdomain.split(".")[0]
        url = pick_url(subdomain, address, source, is_live)
        piece = site / "friends" / f"{name}.html"
        painted = piece.is_file()
        if not painted:
            piece = site / "friends" / "_new.html"
        inside = Template(piece.read_text(encoding="utf-8")).substitute(
            name=name, url=escape(url), host=escape(url.split("/")[2]).replace(".", ".<wbr>")
        )
        street, _, inside = inside.rpartition("<!-- body -->\n")
        world = WORLD.format(street=street, letters=LETTERS, bursts=BURSTS)
        bays.append(BAY.format(name=name, i=i, state="" if painted else " unpainted", world=world, inside=inside))
        if (style := piece.with_suffix(".css")).is_file():
            styles.append(style.read_text(encoding="utf-8"))
        if piece.with_suffix(".js").is_file():
            scripts.append(f'<link rel="modulepreload" href="friends/{name}.js">')
        print(f"{name}: {url}")
    shutil.rmtree(out, ignore_errors=True)
    shutil.copytree(site, out, ignore=shutil.ignore_patterns("*.html", "*.css"))
    (out / "style.css").write_text("\n".join([(site / "style.css").read_text(encoding="utf-8"), *styles]), encoding="utf-8")
    page = (site / "index.html").read_text(encoding="utf-8")
    page = page.replace("<!-- friends -->", "\n".join(bays)).replace("<!-- count -->", str(len(friends)))
    page = page.replace("<!-- world -->", WORLD.format(street="", letters="", bursts="")).replace("<!-- letters -->", LETTERS).replace("<!-- bursts -->", BURSTS).replace("<!-- scripts -->", "\n".join(scripts))
    (out / "index.html").write_text(page, encoding="utf-8")


if __name__ == "__main__":
    build(ROOT, Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "_site")
