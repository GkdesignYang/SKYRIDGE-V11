from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser


class SkyridgeHandler(SimpleHTTPRequestHandler):
    """Cross-platform MIME types for ES modules, WebAssembly, and WebP assets."""

    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".wasm": "application/wasm",
        ".webp": "image/webp",
        ".json": "application/json; charset=utf-8",
    }


def main():
    directory = Path(__file__).resolve().parent
    handler = partial(SkyridgeHandler, directory=str(directory))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"SKYRIDGE local server ready: {url}", flush=True)
        print("Keep this window open while playing. Press Ctrl+C to stop.", flush=True)
        try:
            webbrowser.open(url)
        except Exception:
            pass
        server.serve_forever()


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
