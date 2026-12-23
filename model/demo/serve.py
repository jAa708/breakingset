"""Serves the demo on 127.0.0.1 only: this folder, ../src, and the heavy files that live outside the repository.
usage: python serve.py [--port 8940] [--weights FOLDER_OF_THE_MODEL] [--lib FOLDER_WITH_transformers.min.js_AND_ort_wasm]"""
import argparse, pathlib
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
HERE = pathlib.Path(__file__).resolve().parent; W = pathlib.Path('WORKSHOP/modelo/web')
a = argparse.ArgumentParser(); a.add_argument('--port', type=int, default=8940); a.add_argument('--weights', default=str(W / 'models/reader')); a.add_argument('--lib', default=str(W / 'lib')); a = a.parse_args()
ROOTS = {'src': HERE.parent / 'src', 'lib': pathlib.Path(a.lib), 'reader': pathlib.Path(a.weights)}
class H(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript', '.js': 'text/javascript', '.wasm': 'application/wasm'}
    def translate_path(self, p):
        parts = [x for x in p.split('?')[0].split('#')[0].split('/') if x and x not in ('.', '..')]; root = ROOTS.get(parts[0]) if parts else None
        return str(root.joinpath(*parts[1:]) if root else HERE.joinpath(*parts))
    def log_message(self, *x): pass
if __name__ == '__main__': print(f'http://127.0.0.1:{a.port}/'); ThreadingHTTPServer(('127.0.0.1', a.port), H).serve_forever()
