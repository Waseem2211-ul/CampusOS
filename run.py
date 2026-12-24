"""Start CampusOS locally from VS Code. Project credit • Mohammed Waseem A."""

import hashlib
import os
import shutil
import signal
import socket
import subprocess
import sys
import threading
import time
import venv
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ENV = ROOT / ".venv"
PYTHON = ENV / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
if sys.version_info < (3, 10):  # noqa: UP036 - explain prerequisites before setup
    raise SystemExit("Use Python 3.10 or newer. Python 3.12 is recommended.")
os.chdir(ROOT)
args = sys.argv[1:]
if not PYTHON.exists():
    print("Creating a Python environment in .venv ...", flush=True)
    venv.EnvBuilder(with_pip=True).create(ENV)
stamp = ENV / ".campus-deps"
fingerprint = hashlib.sha256((ROOT / "requirements.txt").read_bytes()).hexdigest()
if (
    not stamp.exists()
    or stamp.read_text().strip() != fingerprint
    or "--install" in args
):
    print(
        "Installing Python packages. Internet access is required on first run.",
        flush=True,
    )
    subprocess.run(
        [str(PYTHON), "-m", "pip", "install", "-r", "requirements.txt"], check=True
    )
    stamp.write_text(fingerprint)
# Load configuration with the project's interpreter after dependency setup.
import json
loaded = subprocess.check_output([str(PYTHON), "-c", "from dotenv import dotenv_values; import json; print(json.dumps(dotenv_values('.env')))"], text=True)
os.environ.update({k: v for k, v in json.loads(loaded).items() if v is not None})
if "--postgres" in args:
    subprocess.run(
        [str(PYTHON), "-m", "pip", "install", "psycopg[binary]>=3.2,<4"], check=True
    )
if "--test" in args:
    raise SystemExit(subprocess.call([str(PYTHON), "-m", "unittest", "discover", "-v"]))
studio = "--studio" in args
if not (ROOT / "web/dist/index.html").exists() and "--dev" not in args and not studio:
    raise SystemExit(
        "Open the web folder in a terminal and run npm ci followed by npm run build."
    )


def free_port(first):
    for candidate in range(first, first + 20):
        with socket.socket() as sock:
            try:
                sock.bind(("127.0.0.1", candidate))
                return candidate
            except OSError:
                pass
    raise SystemExit(
        "Could not reserve a local port. Close any older CampusOS sessions."
    )


def open_when_ready(url):
    from urllib.request import urlopen

    for _ in range(180):
        try:
            with urlopen(url + "api/config", timeout=1) as response:
                if response.status == 200:
                    webbrowser.open(url)
                    return
        except OSError:
            pass
        time.sleep(0.3)


web = ROOT / "web"
if studio:
    node = shutil.which("node")
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not node or not npm:
        raise SystemExit(
            "Development requires Node.js and npm. Run without --studio for the compiled app."
        )
    vite = web / "node_modules/vite/bin/vite.js"
    if not vite.is_file() or "--install" in args:
        print("Installing web dependencies for live editing...", flush=True)
        install = subprocess.run(
            [npm, "ci", "--no-fund", "--no-audit"], cwd=web, check=False
        )
        if install.returncode:
            print(
                "Unable to install live editing tools. Starting the bundled build instead.",
                flush=True,
            )
            studio = False

port = free_port(int(os.getenv("PORT", "8000")))
client = free_port(5173) if studio else port
if studio and port == client:
    client = free_port(client + 1)
url = f"http://127.0.0.1:{client}/"
print(f"CampusOS | Mohammed Waseem A | {url}", flush=True)
if "--dev" not in args and "--no-browser" not in args:
    threading.Thread(target=open_when_ready, args=(url,), daemon=True).start()
cmd = [
    str(PYTHON),
    "-m",
    "uvicorn",
    "server.main:app",
    "--host",
    "127.0.0.1",
    "--port",
    str(port),
]
if "--dev" in args or studio:
    cmd += ["--reload", "--reload-dir", "server"]
children = []


def stop(*_):
    raise KeyboardInterrupt


signal.signal(signal.SIGTERM, stop)
try:
    children.append(subprocess.Popen(cmd))
    if studio:
        # Keep Vite from forwarding the first page load to a starting server.
        from urllib.request import urlopen

        for _ in range(150):
            try:
                with urlopen(f"http://127.0.0.1:{port}/api/config", timeout=1):
                    break
            except OSError:
                if children[0].poll() is not None:
                    raise SystemExit("The API failed to start. Check its output above.")
                time.sleep(0.2)
        else:
            raise SystemExit("The API did not become ready in time.")
        children.append(
            subprocess.Popen(
                [
                    node,
                    str(vite),
                    "--host",
                    "127.0.0.1",
                    "--port",
                    str(client),
                    "--strictPort",
                ],
                cwd=web,
                env={**os.environ, "CAMPUS_API_PORT": str(port)},
            )
        )
    while all(p.poll() is None for p in children):
        time.sleep(0.3)
    raise SystemExit(next(p.returncode for p in children if p.returncode is not None))
except KeyboardInterrupt:
    pass
finally:
    for p in reversed(children):
        if p.poll() is None:
            p.terminate()
            try:
                p.wait(timeout=5)
            except subprocess.TimeoutExpired:
                p.kill()
