"""App Store screenshots: drive the web build of the app with demo data, then frame each screen.

Usage: python3 make.py <web-build-dir> <output-dir> [device ...]
See README.md in this folder.
"""
import functools
import http.server
import json
import os
import sys
import threading

from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mock  # noqa: E402

PORT = 8765

# canvas (px), app viewport (pt), status bar height (pt), capture scale, frame width (px), dynamic island
DEVICES = {
    "iphone-6.9": dict(canvas=(1290, 2796), view=(393, 798), status=54, scale=3, frame=1000, island=True,
                       title=104, sub=50, top=118, gap=70, bezel=18, radius=150),
    "ipad-13": dict(canvas=(2048, 2732), view=(1024, 1342), status=24, scale=2, frame=1500, island=False,
                    title=128, sub=60, top=120, gap=70, bezel=24, radius=80),
}

SCREENS = [
    ("01-buckets", "Every S3 bucket,\none app", "AWS, Cloudflare R2, Backblaze B2, Hetzner,\nWasabi, MinIO and more"),
    ("02-browse", "Browse folders\nand files", "Search, sort, switch between list and grid"),
    ("03-images", "See your images\nat a glance", "Thumbnails in the grid, full screen with zoom"),
    ("04-viewers", "Read JSON, YAML\nand CSV", "As a tree or a table. Edit files up to 1 MB."),
    ("05-share", "Share a\nprivate file", "A presigned link valid 1 hour, 1 day or 7 days"),
    ("06-connect", "Connect\nin a minute", "Pick your provider, paste your keys.\nThey stay in the Keychain."),
]


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve(web):
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), functools.partial(Quiet, directory=web))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def open_app(browser, spec, connections):
    """A fresh browser context on the app, with `connections` already saved."""
    w, h = spec["view"]
    ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=spec["scale"],
                              color_scheme="light", locale="en-US", timezone_id="Europe/Paris")
    ctx.add_init_script("localStorage.setItem('us3_web_harness_providers', %s)" % json.dumps(json.dumps(connections)))
    page = ctx.new_page()
    page.route(lambda url: f"127.0.0.1:{PORT}" not in url, lambda route, request: mock.handle(route, request))
    page.goto(f"http://127.0.0.1:{PORT}/")
    page.wait_for_timeout(1500)
    return page


def snap(page, spec, path):
    """Screenshot with the pointer parked where it highlights nothing; closes the context."""
    page.mouse.move(2, spec["view"][1] - 2)
    page.wait_for_timeout(600)
    page.screenshot(path=path)
    page.context.close()
    return path


def capture(browser, device, spec, tmp):
    def fresh():
        return open_app(browser, spec, mock.CONNECTIONS)

    def bucket():
        page = fresh()
        page.get_by_test_id("bucket-row-product-assets").click()
        page.wait_for_timeout(1500)
        return page

    def shot(page, name):
        return snap(page, spec, os.path.join(tmp, f"{device}-{name}.png"))

    out = {}
    out["01-buckets"] = shot(fresh(), "01-buckets")
    out["02-browse"] = shot(bucket(), "02-browse")

    page = bucket()
    page.get_by_test_id("file-row-backgrounds/").click()
    page.wait_for_timeout(1200)
    page.get_by_label("Large icons").click()
    page.wait_for_timeout(3000)
    out["03-images"] = shot(page, "03-images")

    page = bucket()
    page.get_by_test_id("file-row-products.json").click()
    page.wait_for_timeout(1200)
    page.get_by_label("View JSON").click()
    page.wait_for_timeout(2500)
    out["04-viewers"] = shot(page, "04-viewers")

    page = bucket()
    page.get_by_test_id("file-row-backgrounds/").click()
    page.wait_for_timeout(1200)
    page.get_by_test_id("file-row-backgrounds/teal.jpg").click()
    page.wait_for_timeout(3000)
    out["05-share"] = shot(page, "05-share")

    page = fresh()
    page.get_by_test_id("add-bucket").click()
    page.wait_for_timeout(1200)
    page.get_by_test_id("region-select").click()
    page.wait_for_timeout(900)
    page.get_by_placeholder("Search regions").fill("paris")
    page.wait_for_timeout(500)
    page.get_by_text("Paris").last.click()
    page.wait_for_timeout(900)
    page.get_by_test_id("bucket-input").fill("product-assets")
    page.get_by_test_id("access-key-input").fill("AKIAIOSFODNN7EXAMPLE")
    page.get_by_test_id("secret-key-input").fill("wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY")
    page.evaluate("document.activeElement && document.activeElement.blur()")
    page.wait_for_timeout(500)
    out["06-connect"] = shot(page, "06-connect")
    return out


DEVICE_CSS = """
*{box-sizing:border-box;margin:0;padding:0}
.device{width:%(dw)dpx;padding:%(bezel)dpx;border-radius:%(radius)dpx;background:#0b0c10;
  box-shadow:0 0 0 3px rgba(255,255,255,.14)%(shadow)s}
.screen{border-radius:%(inner)dpx;overflow:hidden;background:%(bar)s;position:relative}
.status{height:%(sh)dpx;position:relative;background:%(bar)s;color:#000;font-weight:600;font-size:%(sf)dpx;
  font-family:-apple-system,'SF Pro Display','Helvetica Neue',sans-serif;-webkit-font-smoothing:antialiased}
.time{position:absolute;left:%(sx)dpx;bottom:%(sb)dpx;letter-spacing:-0.01em}
.icons{position:absolute;right:%(sx)dpx;bottom:%(sb)dpx;display:flex;align-items:center;gap:%(ig)dpx}
.island{position:absolute;left:50%%;transform:translateX(-50%%);top:%(it)dpx;width:%(iw)dpx;height:%(ih)dpx;border-radius:%(ih)dpx;background:#000}
img{display:block;width:100%%}
"""

DEVICE_HTML = """<div class="device"><div class="screen">
  <div class="status"><span class="time">9:41</span>%(island)s
    <span class="icons">
      <svg height="%(ic)d" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>
      <svg height="%(ic)d" viewBox="0 0 17 12"><path d="M8.5 2.6c2.3 0 4.4.9 6 2.4l1.1-1.2C13.700 2 11.200 1 8.500 1S3.300 2 1.400 3.800l1.100 1.200c1.600-1.500 3.700-2.400 6-2.400zm0 3.500c1.300 0 2.500.5 3.400 1.300l1.100-1.200C11.800 5.100 10.200 4.500 8.500 4.500S5.200 5.100 4 6.200l1.100 1.200c.9-.8 2.100-1.300 3.400-1.300zm0 3.400c-.7 0-1.300.3-1.800.7L8.500 12l1.800-1.800c-.5-.4-1.100-.7-1.800-.7z"/></svg>
      <svg height="%(ic)d" viewBox="0 0 27 12"><rect x="0.5" y="0.5" width="22" height="11" rx="3.2" fill="none" stroke="#000" stroke-opacity=".4"/><rect x="2" y="2" width="19" height="8" rx="1.8"/><rect x="24" y="4" width="2" height="4" rx="1" fill-opacity=".45"/></svg>
    </span></div>
  <img src="%(src)s">
</div></div>"""


def device_vars(spec, raw, shadow=True):
    """The values the device frame needs: sizes derive from the frame width, the bar colour from the screen."""
    k = (spec["frame"] - 2 * spec["bezel"]) / spec["view"][0]  # px per point inside the frame
    r, g, b = Image.open(raw).convert("RGB").getpixel((6, 6))
    return dict(
        dw=spec["frame"], bezel=spec["bezel"], radius=spec["radius"], inner=spec["radius"] - spec["bezel"],
        bar=f"rgb({r},{g},{b})", sh=round(spec["status"] * k), sf=round(16.5 * k),
        sx=round((32 if spec["island"] else 22) * k), sb=round((13 if spec["island"] else 4) * k),
        ig=round(6 * k), ic=round(12 * k), it=round(11 * k), iw=round(124 * k), ih=round(36 * k),
        island='<span class="island"></span>' if spec["island"] else "", src="file://" + raw,
        shadow=",0 60px 120px rgba(0,0,0,.45)" if shadow else "",
    )


PAGE_CSS = """
html,body{width:%(cw)dpx;height:%(ch)dpx;overflow:hidden}
body{font-family:-apple-system,'SF Pro Display','Helvetica Neue',sans-serif;color:#fff;
  background:radial-gradient(120%% 70%% at 85%% 0%%,#2f7df6 0%%,rgba(47,125,246,0) 60%%),
             linear-gradient(165deg,#0a1830 0%%,#0f2e63 55%%,#1657c2 100%%);
  -webkit-font-smoothing:antialiased}
.copy{position:absolute;left:0;right:0;top:%(top)dpx;text-align:center;padding:0 60px}
h1{font-size:%(title)dpx;line-height:1.06;font-weight:700;letter-spacing:-0.022em;white-space:pre-line}
p{margin-top:%(pgap)dpx;font-size:%(sub)dpx;line-height:1.28;font-weight:400;color:rgba(255,255,255,.80);white-space:pre-line}
.device{position:absolute;left:50%%;transform:translateX(-50%%);top:%(dtop)dpx}
"""


def frame(browser, device, spec, name, h1, sub, raw, out, tmp):
    cw, ch = spec["canvas"]
    lines = h1.count("\n") + 1
    sub_lines = sub.count("\n") + 1
    pgap = int(spec["sub"] * 0.62)
    # The copy block always has the height of two title lines and two subtitle lines, so the device
    # sits at the same place on every screenshot; shorter copy is centred in it.
    block = 2 * spec["title"] * 1.06 + pgap + 2 * spec["sub"] * 1.28
    copy_h = lines * spec["title"] * 1.06 + pgap + sub_lines * spec["sub"] * 1.28
    shift = int((block - copy_h) / 2)
    v = device_vars(spec, raw)
    v.update(cw=cw, ch=ch, top=spec["top"] + shift, title=spec["title"], sub=spec["sub"], pgap=pgap,
             dtop=int(spec["top"] + block + spec["gap"]))
    html = (
        '<!doctype html><html><head><meta charset="utf-8"><style>'
        + DEVICE_CSS % v + PAGE_CSS % v
        + f'</style></head><body><div class="copy"><h1>{h1}</h1><p>{sub}</p></div>'
        + DEVICE_HTML % v + "</body></html>"
    )
    path = os.path.join(tmp, f"{device}-{name}.html")
    with open(path, "w") as f:
        f.write(html)
    ctx = browser.new_context(viewport={"width": cw, "height": ch}, device_scale_factor=1)
    page = ctx.new_page()
    page.goto("file://" + path)
    page.wait_for_timeout(400)
    png = os.path.join(tmp, f"{device}-{name}-framed.png")
    page.screenshot(path=png)
    ctx.close()
    # JPEG, without chroma subsampling so that text stays sharp: a third of the weight of the PNG,
    # and no alpha channel, which App Store Connect refuses.
    dest = os.path.join(out, device, f"{name}.jpg")
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    Image.open(png).convert("RGB").save(dest, "JPEG", quality=92, subsampling=0, optimize=True)
    return dest


def main():
    web, out = sys.argv[1], sys.argv[2]
    tmp = os.environ.get("SHOTS_TMP") or os.path.join(out, "_raw")
    os.makedirs(tmp, exist_ok=True)
    serve(web)
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for device in sys.argv[3:] or list(DEVICES):
            spec = DEVICES[device]
            raws = capture(browser, device, spec, tmp)
            for name, h1, sub in SCREENS:
                dest = frame(browser, device, spec, name, h1, sub, raws[name], out, tmp)
                print(dest, Image.open(dest).size, os.path.getsize(dest) // 1024, "KB")
        browser.close()


if __name__ == "__main__":
    main()
