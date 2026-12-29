import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []

    def handle_starttag(self, tag, attrs):
        self.urls += [value for name, value in attrs if name in ("src", "href") and value]


def is_served(target):
    return (
        target.is_file()
        or (target / "index.html").is_file()
        or target.with_name(target.name + ".html").is_file()
    )


def check(root):
    sites = sorted(path for path in (root / "sites").glob("*") if path.is_dir())
    errors = []
    for site in sites:
        if not (site / "index.html").is_file():
            errors.append(f"{site.relative_to(root)}: index.html is missing")
        for page in sorted(site.rglob("*.html")):
            links = Links()
            links.feed(page.read_text(encoding="utf-8"))
            for url in links.urls:
                parts = urlsplit(url)
                if parts.scheme or parts.netloc or not parts.path:
                    continue
                path = unquote(parts.path)
                base = site if path.startswith("/") else page.parent
                if not is_served(base / path.lstrip("/")):
                    errors.append(f"{page.relative_to(root)}: broken link {url}")
    return sites, errors


if __name__ == "__main__":
    sites, errors = check(Path(sys.argv[1] if len(sys.argv) > 1 else "."))
    print("\n".join(errors))
    print(f"{len(sites)} sites checked, {len(errors)} errors")
    sys.exit(bool(errors))
