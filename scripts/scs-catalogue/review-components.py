"""Review source SVG component selections on a loopback-only local server."""
import argparse
import copy
import hashlib
import http.server
import importlib.util
import json
import os
from pathlib import Path
import secrets
import tempfile
import urllib.parse
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("component_library", HERE / "component-library.py")
library = importlib.util.module_from_spec(spec)
spec.loader.exec_module(library)
REVIEWS = ROOT / "assets/scs-catalogue/component-artwork-reviews.json"
TOKEN = secrets.token_urlsafe(32)


def revision():
    return hashlib.sha256(REVIEWS.read_bytes()).hexdigest()


def xml(svg):
    ET.register_namespace("", library.SVG[1:-1])
    return ET.tostring(svg, encoding="unicode")


def source_context(lib, selected):
    art = library.source_artwork()
    art.ROOT = lib.root.resolve()
    root = copy.deepcopy(art.source_tree(selected["source"], selected["sourceSha256"]))
    x, y, w, h = selected["viewBox"]
    margin = max(w, h) * 0.3
    root.set("viewBox", f"{x-margin} {y-margin} {w+2*margin} {h+2*margin}")
    root.set("width", str(w+2*margin))
    root.set("height", str(h+2*margin))
    return xml(root)


def preview(ident, changes):
    if not isinstance(changes, dict) or set(changes) - {"elements", "viewBox", "clip", "icon"}:
        raise ValueError("Invalid review changes")
    lib = library.ComponentLibrary()
    previous = lib.reviews.get(ident, {})
    if changes:
        lib.reviews[ident] = changes
    selected = lib.selection(ident)
    result = {"selection": selected, "revision": revision(),
              "source": source_context(lib, selected), "component": None, "icon": None, "errors": []}
    for part in ("component", "icon"):
        try:
            result[part] = xml(lib.export(ident, draft=True, part=part))
        except (ValueError, OSError, ET.ParseError) as exc:
            result["errors"].append(part + ": " + str(exc))
    result["changes"] = {k: v for k, v in (changes or previous).items()
                         if k in {"elements", "viewBox", "clip", "icon"}}
    return result


def save(data):
    ident, changes = data["id"], data["changes"]
    status, note = data["status"], data.get("note", "")
    if status not in ("pending", "approved", "rejected") or not isinstance(note, str):
        raise ValueError("Invalid review status")
    if status != "pending" and not note.strip():
        raise ValueError("A review note is required")
    if not isinstance(changes, dict) or set(changes) - {"elements", "viewBox", "clip", "icon"}:
        raise ValueError("Invalid review changes")
    if data["revision"] != revision():
        raise ValueError("Reviews changed. Reload this selection before saving")
    lib = library.ComponentLibrary()
    review = {**changes, "status": status, "note": note}
    lib.reviews[ident] = review
    selected = lib.selection(ident) if status != "approved" else None
    if status == "approved":
        review["selectionSha256"] = data["fingerprint"]
        selected = lib.selection(ident)
        lib.export(ident, part="component")
        lib.export(ident, part="icon")
    if selected["selectionSha256"] != data["fingerprint"]:
        raise ValueError("Selection changed. Preview it again before saving")
    document = {"version": 1, "entries": lib.reviews}
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=REVIEWS.parent, delete=False) as f:
        json.dump(document, f, ensure_ascii=False, indent=2, sort_keys=True)
        f.write("\n")
        temporary = f.name
    os.replace(temporary, REVIEWS)
    return {"revision": revision(), "status": status}


class Handler(http.server.BaseHTTPRequestHandler):
    def reply(self, status, body, content_type="application/json"):
        if content_type == "application/json":
            body = json.dumps(body, ensure_ascii=False).encode()
        elif isinstance(body, str):
            body = body.encode()
        self.send_response(status)
        self.send_header("Content-Type", content_type + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def allowed(self):
        host = self.headers.get("Host", "")
        port = self.server.server_port
        return host in (f"127.0.0.1:{port}", f"localhost:{port}")

    def do_GET(self):
        if not self.allowed():
            return self.reply(403, {"error": "Invalid host"})
        path = urllib.parse.urlparse(self.path).path
        if path == "/":
            html = (HERE / "component-review.html").read_text().replace("__TOKEN__", TOKEN)
            return self.reply(200, html, "text/html")
        if path == "/api/list" and self.headers.get("X-Review-Token") == TOKEN:
            lib = library.ComponentLibrary()
            rows = []
            for ident in sorted(lib.entries):
                e = lib.entries[ident]
                rows.append({"id": ident, "kind": e.get("systemKind") or "legacy",
                             "source": e.get("source"), "sourceStatus": e.get("status", "curated-fragment"),
                             "status": lib.reviews.get(ident, {}).get("status", "pending")})
            return self.reply(200, rows)
        return self.reply(404, {"error": "Not found"})

    def do_POST(self):
        if (not self.allowed() or self.headers.get("X-Review-Token") != TOKEN or
                self.headers.get("Origin", "http://" + self.headers.get("Host", "")) !=
                "http://" + self.headers.get("Host", "")):
            return self.reply(403, {"error": "Invalid review session"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length < 100000:
                raise ValueError("Invalid request size")
            data = json.loads(self.rfile.read(length))
            if self.path == "/api/preview":
                result = preview(data["id"], data.get("changes", {}))
            elif self.path == "/api/save":
                result = save(data)
            else:
                return self.reply(404, {"error": "Not found"})
            return self.reply(200, result)
        except (ValueError, KeyError, TypeError, OSError, ET.ParseError) as exc:
            return self.reply(400, {"error": str(exc)})

    def log_message(self, format, *args):
        pass


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    server = http.server.HTTPServer(("127.0.0.1", args.port), Handler)
    print(f"Review component vectors at http://127.0.0.1:{server.server_port}/", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
