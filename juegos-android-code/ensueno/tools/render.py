import sys, os, glob
from playwright.sync_api import sync_playwright
src, out, scale = sys.argv[1], sys.argv[2], float(sys.argv[3])
os.makedirs(out, exist_ok=True)
files = sorted(glob.glob(src + '/*.svg'))
if len(sys.argv) > 4: files = [f for f in files if os.path.basename(f)[:-4] in sys.argv[4].split(',')]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg = b.new_page(viewport={'width': 300, 'height': 450}, device_scale_factor=scale)
    for f in files:
        pg.set_content('<html><body style="margin:0;background:#000">' + open(f).read() + '</body></html>')
        pg.wait_for_timeout(30)
        pg.screenshot(path=os.path.join(out, os.path.basename(f)[:-4] + '.png'), clip={'x': 0, 'y': 0, 'width': 300, 'height': 450})
    b.close()
