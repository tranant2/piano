"""Runs tests/index.html in Chromium.   uv run --with playwright python tests/run.py"""
import glob, os, sys
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
exe = sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell')))
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=exe[-1] if exe else None)
    context = browser.new_context(offline=True)   # the app must work without the internet
    page = context.new_page()
    page.on('pageerror', lambda e: print('PAGE ERROR', e))
    page.goto('file://' + HERE + '/index.html')
    page.wait_for_function('window.results', timeout=120000)
    results = page.evaluate('results')
    browser.close()
bad = [r for r in results if r['error']]
for r in results: print('FAILED ' + r['name'] + ': ' + r['error'] if r['error'] else 'ok ' + r['name'])
print(f'{len(results) - len(bad)} of {len(results)} passed')
sys.exit(bool(bad) or not results)
