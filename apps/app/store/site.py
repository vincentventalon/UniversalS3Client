"""Screens of the app for the marketing site: the device alone, on a transparent background.

Usage: python3 site.py <web-build-dir> <output-dir>
The output directory is apps/marketing/src/assets/images/app. See README.md in this folder.
"""
import os
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import make  # noqa: E402

SPEC = make.DEVICES["iphone-6.9"]
WIDTH = 800  # px, twice the largest size the site shows a phone at

# One "Add Bucket" form per provider page of the site, filled the way that page describes:
# the entry to pick in the app, the region to choose, the fields that only this provider has.
ACCESS_KEY = "EXAMPLEACCESSKEY0001"
SECRET_KEY = "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
FORMS = {
    "aws-s3": dict(pick="AWS", region="eu-west-3 (Paris)", key="AKIAIOSFODNN7EXAMPLE"),
    "cloudflare-r2": dict(pick="Cloudflare R2", fields={"Account ID": "4f1c9a2be07d4c6f8a3b5d2e9c7f1a60"}),
    "backblaze-b2": dict(pick="Backblaze", region="eu-central-003 (Amsterdam)"),
    "wasabi": dict(pick="Wasabi", region="eu-central-1 (Amsterdam)"),
    "hetzner": dict(pick="Hetzner", region="Falkenstein (fsn1)"),
    "digitalocean-spaces": dict(pick="DigitalOcean", region="Amsterdam (ams3)"),
    "scaleway": dict(pick="Scaleway", region="fr-par (Paris)"),
    "google-cloud-storage": dict(pick="Google Cloud Storage", region="europe-west1 (Belgium)",
                                 key="GOOG1EXAMPLEACCESSKEY0000000000"),
    "oracle-cloud": dict(pick="Oracle", fields={"Namespace": "axaxnpcrorw5"}, region="eu-frankfurt-1 (Frankfurt)"),
    "ibm-cloud": dict(pick="IBM", region="eu-de (Frankfurt)"),
    # The Vultr entry of 26.12.0 builds host names that do not resolve: the page tells people to use
    # the generic entry. Switch to dict(pick="Vultr", region=...) once 26.12.1 is on the store.
    "vultr": dict(pick="MinIO", fields={"Server": "ams1.vultrobjects.com"}),
    "linode": dict(pick="Linode", region="eu-central-1 (Frankfurt)"),
    "idrive-e2": dict(pick="iDrive e2", fields={"Endpoint": "x0x0.va.idrivee2-12.com"}),
    "minio": dict(pick="MinIO", fields={"Server": "minio.example.com:9000"}),
}


def form(browser, slug, f, tmp):
    page = make.open_app(browser, SPEC, [])
    page.get_by_test_id("add-bucket").first.click()
    page.wait_for_timeout(1200)
    if f["pick"] != "AWS":
        page.get_by_test_id("provider-select").click()
        page.wait_for_timeout(900)
        page.get_by_placeholder("Search providers").fill(f["pick"])
        page.wait_for_timeout(500)
        page.get_by_text(f["pick"], exact=True).last.click()
        page.wait_for_timeout(900)
    for label, value in f.get("fields", {}).items():
        page.get_by_label(label, exact=True).fill(value)
    if f.get("region"):
        page.get_by_test_id("region-select").click()
        page.wait_for_timeout(900)
        search = page.get_by_placeholder("Search regions")  # only shown for long lists
        if search.count():
            search.fill(f["region"].split(" (")[0])
            page.wait_for_timeout(500)
        page.get_by_text(f["region"], exact=True).last.click()
        page.wait_for_timeout(900)
    page.get_by_test_id("bucket-input").fill("my-bucket")
    page.get_by_test_id("access-key-input").fill(f.get("key", ACCESS_KEY))
    page.get_by_test_id("secret-key-input").fill(SECRET_KEY)
    page.evaluate("document.activeElement && document.activeElement.blur()")
    page.wait_for_timeout(500)
    return make.snap(page, SPEC, os.path.join(tmp, f"site-form-{slug}.png"))


def device(browser, raw, dest, tmp):
    """The framed device, cut out on a transparent background, as a WebP."""
    v = make.device_vars(SPEC, raw, shadow=False)
    html = (
        '<!doctype html><html><head><meta charset="utf-8"><style>'
        + make.DEVICE_CSS % v
        + "html,body{background:transparent}body{padding:8px;display:inline-block}</style></head><body>"
        + make.DEVICE_HTML % v + "</body></html>"
    )
    path = os.path.join(tmp, os.path.basename(dest) + ".html")
    with open(path, "w") as fh:
        fh.write(html)
    ctx = browser.new_context(viewport={"width": SPEC["frame"] + 40, "height": 2400}, device_scale_factor=1)
    page = ctx.new_page()
    page.goto("file://" + path)
    page.wait_for_timeout(400)
    png = path + ".png"
    page.locator("body").screenshot(path=png, omit_background=True)
    ctx.close()
    im = Image.open(png).convert("RGBA")
    im = im.resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS)
    im.save(dest, "WEBP", quality=90, method=6)
    return dest


def main():
    web, out = sys.argv[1], sys.argv[2]
    tmp = os.environ.get("SHOTS_TMP") or os.path.join(out, "_raw")
    os.makedirs(tmp, exist_ok=True)
    os.makedirs(out, exist_ok=True)
    make.serve(web)
    with sync_playwright() as p:
        browser = p.chromium.launch()
        raws = make.capture(browser, "site", SPEC, tmp)
        shots = {name.split("-", 1)[1]: raw for name, raw in raws.items() if name != "06-connect"}
        for slug, f in FORMS.items():
            shots[f"form-{slug}"] = form(browser, slug, f, tmp)
        for name, raw in shots.items():
            dest = device(browser, raw, os.path.join(out, f"{name}.webp"), tmp)
            print(dest, Image.open(dest).size, os.path.getsize(dest) // 1024, "KB")
        browser.close()


if __name__ == "__main__":
    main()
