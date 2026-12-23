"""Rebuild both direct downloads from the same print layout that visitors use."""
import functools
import hashlib
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

import fitz
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
handler = functools.partial(SimpleHTTPRequestHandler, directory=str(ROOT))
files = {}
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(channel=os.getenv("BROWSER_CHANNEL", "msedge"))
    page = browser.new_page()
    page.emulate_media(media="print")
    for lang in ("zh", "en"):
        page.goto(f"http://127.0.0.1:{server.server_port}/resume.html?lang={lang}")
        page.wait_for_selector(".sheet")
        page.evaluate("document.fonts.ready")
        page.evaluate("document.querySelector('.sheet img').decode()")
        pdf = page.pdf(format="A4", print_background=True, prefer_css_page_size=True, tagged=True)
        with fitz.open(stream=pdf, filetype="pdf") as doc:
            if len(doc) != 1 or not doc[0].get_images():
                raise ValueError(f"Check {lang} photo and page count before publishing.")
            data = json.loads((ROOT / "content.json").read_text(encoding="utf-8"))
            if data[lang]["profile"]["name"] not in doc[0].get_text():
                raise ValueError(f"Check {lang} text and installed fonts.")
        files[ROOT / f"assets/resume-{lang}.pdf"] = pdf
    payload = page.evaluate("async () => JSON.stringify(await (await fetch('content.json')).json())")
    browser.close()
    server.shutdown()

for path, content in files.items():
    path.write_bytes(content)
version = hashlib.sha256(payload.encode()).hexdigest()
(ROOT / "js/pdf-version.js").write_text(f"export const pdfVersion = '{version}';\n", encoding="utf-8")
print("Review both PDFs before committing assets and js/pdf-version.js.")
