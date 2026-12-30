"""Run from portfolio-source/scenes with Playwright and Chromium installed."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64
import os

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
    page = browser.new_page()
    page.add_script_tag(path="maps.js")
    for name, data in page.evaluate("paint()").items():
        Path(name+".jpg").write_bytes(base64.b64decode(data))
    browser.close()
