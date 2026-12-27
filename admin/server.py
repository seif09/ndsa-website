import json
import mimetypes
import re
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlsplit

import admissions
from publisher import ADMIN, ROOT, change, load

ADDRESS = '127.0.0.1'
PORT = 8765
HOST = f'{ADDRESS}:{PORT}'
ORIGIN = f'http://{HOST}'
ADMIN_FILES = {'staff-preview.html', 'staff-preview.js', 'staff-preview.css', 'staff-content.js'}
PUBLIC_FILE = re.compile(r'(?:assets/)?[a-z0-9_-]+\.(?:html|css|js|png|jpe?g|webp|svg|ico|pdf)', re.I)


class Handler(BaseHTTPRequestHandler):
    def send_content(self, status, content, mime):
        self.send_response(status)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(content)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.end_headers()
        self.wfile.write(content)

    def send_json(self, status, content):
        self.send_content(status, json.dumps(content, ensure_ascii=False).encode(),
                          'application/json; charset=utf-8')

    def do_GET(self):
        if self.headers.get('Host') != HOST:
            self.send_error(403)
            return
        path = urlsplit(self.path).path
        if path == '/admin/api/admissions':
            self.send_json(200, admissions.load())
            return
        if path == '/admin/api/posts':
            self.send_json(200, load())
            return
        name = path.removeprefix('/')
        if name == 'admin':
            self.send_response(308)
            self.send_header('Location', '/admin/')
            self.end_headers()
            return
        if name == 'admin/':
            name = 'admin/staff-preview.html'
        if not name:
            name = 'index.html'
        if name.startswith('admin/') and name.removeprefix('admin/') in ADMIN_FILES:
            file = ADMIN / name.removeprefix('admin/')
        elif PUBLIC_FILE.fullmatch(name):
            file = ROOT / name
        else:
            self.send_error(404)
            return
        try:
            content = file.read_bytes()
        except FileNotFoundError:
            self.send_error(404)
            return
        mime = mimetypes.guess_type(file)[0] or 'application/octet-stream'
        if file.suffix == '.js':
            mime = 'text/javascript'
        if file.suffix in ('.js', '.html', '.css'):
            mime += '; charset=utf-8'
        self.send_content(200, content, mime)

    def do_POST(self):
        if (self.path not in ('/admin/api/posts', '/admin/api/admissions') or self.headers.get('Host') != HOST
                or self.headers.get('Origin') != ORIGIN
                or self.headers.get_content_type() != 'application/json'):
            self.send_error(403)
            return
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 1_500_000:
                raise ValueError('Die Anfrage ist zu groß oder leer.')
            payload = json.loads(self.rfile.read(length))
            if not isinstance(payload, dict):
                raise ValueError('Ungültige Anfrage.')
            state = admissions.change(payload) if self.path == '/admin/api/admissions' else change(payload)
        except ValueError as error:
            self.send_json(400, {'error': str(error)})
        except OSError:
            self.send_json(500, {'error': 'Dateien konnten nicht gespeichert werden. Sind sie schreibgeschützt?'})
        else:
            self.send_json(200, state)


if __name__ == '__main__':
    with HTTPServer((ADDRESS, PORT), Handler) as server:
        print(f'NDSA Website pflegen: {ORIGIN}/admin/', flush=True)
        server.serve_forever()

