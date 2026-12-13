#!/usr/bin/env python3
"""
Servidor HTTP simple para servir el sitio web estático de SAI SpA.

Uso:
    python server.py

Luego abre tu navegador en: http://localhost:8000
"""

import http.server
import socketserver
import os
import sys

# Puerto por defecto
PORT = 8000

# Directorio del proyecto (donde está este script)
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

class Handler(http.server.SimpleHTTPRequestHandler):
    """Manejador personalizado que sirve archivos desde DIRECTORY."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def log_message(self, format, *args):
        """Formato de log más limpio."""
        sys.stdout.write("%s - - [%s] %s\n" %
                         (self.address_string(),
                          self.log_date_time_string(),
                          format % args))


def main():
    os.chdir(DIRECTORY)

    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        print(f"=" * 60)
        print(f"  Servidor SAI SpA iniciado")
        print(f"=" * 60)
        print(f"  Directorio: {DIRECTORY}")
        print(f"  URL:        http://localhost:{PORT}")
        print(f"  Páginas:    http://localhost:{PORT}/index.html")
        print(f"              http://localhost:{PORT}/nosotros.html")
        print(f"              http://localhost:{PORT}/servicios.html")
        print(f"              http://localhost:{PORT}/contacto.html")
        print(f"=" * 60)
        print(f"  Presiona Ctrl+C para detener el servidor")
        print(f"=" * 60)

        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n  Servidor detenido.")
            httpd.server_close()


if __name__ == "__main__":
    main()