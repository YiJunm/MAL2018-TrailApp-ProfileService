from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os

PORT = int(os.getenv("FRONTEND_PORT", "8080"))


class SecureStaticHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    os.chdir("/app/public")
    server = ThreadingHTTPServer(("0.0.0.0", PORT), SecureStaticHandler)
    print(f"TrailApp UI serving on port {PORT}")
    server.serve_forever()