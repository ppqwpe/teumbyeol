import os
import runpy
import threading
import webbrowser
from pathlib import Path

os.chdir(Path(__file__).resolve().parent)
url = "http://127.0.0.1:" + os.environ.get("TB_PORT", "8731")
threading.Timer(1.2, lambda: webbrowser.open(url)).start()
runpy.run_path("server.py", run_name="__main__")
