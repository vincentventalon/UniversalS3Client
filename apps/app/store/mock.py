"""Demo data and a fake S3 answering the web build of the app (Playwright route handler)."""
import io
import json
import math
import random
import re
from urllib.parse import parse_qs, unquote, urlparse
from xml.sax.saxutils import escape

from PIL import Image, ImageDraw, ImageFilter

CONNECTIONS = [
    {"id": "c1", "name": "AWS - product-assets", "type": "aws", "endpoint": "https://s3.eu-west-3.amazonaws.com",
     "accessKey": "AKIADEMODEMODEMO0001", "secretKey": "demo", "region": "eu-west-3"},
    {"id": "c2", "name": "Cloudflare R2 - media-library", "type": "cloudflare",
     "endpoint": "https://4f1c9a2be07d4c6f8a3b5d2e9c7f1a60.r2.cloudflarestorage.com",
     "accessKey": "demo", "secretKey": "demo", "region": "auto", "accountId": "4f1c9a2be07d4c6f8a3b5d2e9c7f1a60"},
    {"id": "c3", "name": "Backblaze - backups-2026", "type": "backblaze",
     "endpoint": "https://s3.eu-central-003.backblazeb2.com", "accessKey": "demo", "secretKey": "demo",
     "region": "eu-central-003"},
    {"id": "c4", "name": "Hetzner - app-logs", "type": "hetzner", "endpoint": "https://fsn1.your-objectstorage.com",
     "accessKey": "demo", "secretKey": "demo", "region": "fsn1"},
    {"id": "c5", "name": "Wasabi - video-archive", "type": "wasabi", "endpoint": "https://s3.eu-central-1.wasabisys.com",
     "accessKey": "demo", "secretKey": "demo", "region": "eu-central-1"},
    {"id": "c6", "name": "MinIO - staging", "type": "minio", "endpoint": "https://minio.example.com:9000",
     "accessKey": "demo", "secretKey": "demo", "customEndpoint": "minio.example.com:9000"},
    {"id": "c7", "name": "Scaleway - static-site", "type": "scaleway", "endpoint": "https://s3.fr-par.scw.cloud",
     "accessKey": "demo", "secretKey": "demo", "region": "fr-par"},
    {"id": "c8", "name": "DigitalOcean - user-uploads", "type": "digitalocean",
     "endpoint": "https://ams3.digitaloceanspaces.com", "accessKey": "demo", "secretKey": "demo", "region": "ams3"},
    {"id": "c9", "name": "Google Cloud Storage - ml-datasets", "type": "google",
     "endpoint": "https://storage.googleapis.com", "accessKey": "demo", "secretKey": "demo", "region": "europe-west1"},
]

PALETTES = [
    ((244, 162, 97), (231, 111, 81)), ((42, 157, 143), (38, 70, 83)), ((233, 196, 106), (244, 162, 97)),
    ((69, 123, 157), (29, 53, 87)), ((168, 218, 220), (69, 123, 157)), ((255, 183, 3), (251, 133, 0)),
    ((142, 202, 230), (33, 158, 188)), ((205, 180, 219), (162, 210, 255)), ((255, 200, 221), (255, 175, 204)),
    ((132, 169, 140), (53, 79, 82)), ((221, 161, 94), (188, 108, 37)), ((96, 108, 56), (40, 54, 24)),
]


def picture(seed: int, size=(900, 900)) -> bytes:
    """A soft studio-like picture: gradient backdrop, a few shapes with a shadow."""
    rnd = random.Random(seed)
    a, b = PALETTES[seed % len(PALETTES)]
    w, h = size
    img = Image.new("RGB", size)
    px = img.load()
    for y in range(h):
        t = y / (h - 1)
        row = tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
        for x in range(w):
            px[x, y] = row
    # light spot
    spot = Image.new("L", size, 0)
    d = ImageDraw.Draw(spot)
    cx, cy = rnd.randint(w // 4, 3 * w // 4), rnd.randint(h // 5, h // 2)
    d.ellipse((cx - w // 2, cy - h // 2, cx + w // 2, cy + h // 2), fill=90)
    spot = spot.filter(ImageFilter.GaussianBlur(120))
    img = Image.composite(Image.new("RGB", size, (255, 255, 255)), img, spot)
    # object with shadow
    kind = seed % 3
    ow, oh = rnd.randint(w // 3, w // 2), rnd.randint(h // 3, h // 2)
    ox, oy = (w - ow) // 2 + rnd.randint(-40, 40), (h - oh) // 2 + rnd.randint(0, 60)
    shadow = Image.new("L", size, 0)
    ImageDraw.Draw(shadow).ellipse((ox - 20, oy + oh - 40, ox + ow + 20, oy + oh + 50), fill=130)
    shadow = shadow.filter(ImageFilter.GaussianBlur(28))
    img = Image.composite(Image.new("RGB", size, (20, 20, 30)), img, shadow)
    d = ImageDraw.Draw(img)
    tone = tuple(min(255, int(c * 0.35 + 165)) for c in a)
    if kind == 0:
        d.rounded_rectangle((ox, oy, ox + ow, oy + oh), radius=46, fill=tone)
        d.rounded_rectangle((ox + 30, oy + 30, ox + ow - 30, oy + oh // 3), radius=24, fill=tuple(int(c * 0.9) for c in tone))
    elif kind == 1:
        d.ellipse((ox, oy, ox + ow, oy + ow), fill=tone)
        d.ellipse((ox + ow // 4, oy + ow // 4, ox + 3 * ow // 4, oy + 3 * ow // 4), fill=tuple(int(c * 0.88) for c in tone))
    else:
        d.polygon([(ox + ow // 2, oy), (ox + ow, oy + oh), (ox, oy + oh)], fill=tone)
        d.rounded_rectangle((ox + ow // 4, oy + oh - 30, ox + 3 * ow // 4, oy + oh + 20), radius=12, fill=tuple(int(c * 0.85) for c in tone))
    out = io.BytesIO()
    img.save(out, "JPEG", quality=86)
    return out.getvalue()


PRODUCTS = [
    {"sku": "MUG-BLU-350", "name": "Ceramic mug, blue", "price": 14.9, "currency": "EUR", "stock": 182,
     "tags": ["kitchen", "ceramic"], "dimensions": {"height_mm": 95, "diameter_mm": 82}, "published": True},
    {"sku": "LMP-OAK-01", "name": "Desk lamp, oak", "price": 59.0, "currency": "EUR", "stock": 41,
     "tags": ["lighting", "wood"], "dimensions": {"height_mm": 410, "diameter_mm": 160}, "published": True},
    {"sku": "BAG-CNV-GRN", "name": "Canvas tote, green", "price": 22.5, "currency": "EUR", "stock": 0,
     "tags": ["bags"], "dimensions": {"height_mm": 380, "width_mm": 420}, "published": False},
]
MORE = [("NTB-A5-DOT", "Notebook A5, dotted", 9.8, 510), ("PEN-BRS-01", "Brass pen", 34.0, 63),
        ("CND-SOY-FIG", "Soy candle, fig", 19.0, 88), ("PLT-OAK-30", "Serving plate, oak", 38.0, 27),
        ("THR-WOL-GRY", "Wool throw, grey", 74.0, 19), ("VSE-GLS-22", "Glass vase, 22 cm", 29.0, 36),
        ("TRY-BMB-40", "Bamboo tray, 40 cm", 27.0, 44), ("APR-LIN-BLU", "Linen apron, blue", 36.0, 71)]
PRODUCTS += [{"sku": a, "name": b, "price": c, "currency": "EUR", "stock": e, "tags": ["home"],
              "dimensions": {"height_mm": 120, "width_mm": 240}, "published": e > 30} for a, b, c, e in MORE]
PRODUCTS_JSON = json.dumps(
    {"catalog": "winter-2027", "updated": "2026-12-18T09:42:10Z", "currency": "EUR", "count": len(PRODUCTS),
     "shipping": {"free_from": 60, "countries": ["FR", "BE", "DE", "ES", "IT"]}, "products": PRODUCTS},
    indent=2,
).encode()

CSV = "sku,name,category,price_eur,stock,warehouse,updated\n" + "\n".join(
    f"{sku},{name},{cat},{price:.2f},{stock},{wh},2026-12-{day:02d}"
    for sku, name, cat, price, stock, wh, day in [
        ("MUG-BLU-350", "Ceramic mug blue", "Kitchen", 14.90, 182, "Lyon", 18),
        ("MUG-WHT-350", "Ceramic mug white", "Kitchen", 14.90, 96, "Lyon", 18),
        ("LMP-OAK-01", "Desk lamp oak", "Lighting", 59.00, 41, "Paris", 17),
        ("LMP-BLK-02", "Floor lamp black", "Lighting", 129.00, 12, "Paris", 17),
        ("BAG-CNV-GRN", "Canvas tote green", "Bags", 22.50, 0, "Lyon", 16),
        ("BAG-CNV-NAT", "Canvas tote natural", "Bags", 22.50, 240, "Lyon", 16),
        ("NTB-A5-DOT", "Notebook A5 dotted", "Stationery", 9.80, 510, "Lille", 15),
        ("NTB-A5-LIN", "Notebook A5 lined", "Stationery", 9.80, 474, "Lille", 15),
        ("PEN-BRS-01", "Brass pen", "Stationery", 34.00, 63, "Lille", 15),
        ("CND-SOY-FIG", "Soy candle fig", "Home", 19.00, 88, "Paris", 14),
        ("CND-SOY-CDR", "Soy candle cedar", "Home", 19.00, 102, "Paris", 14),
        ("PLT-OAK-30", "Serving plate oak", "Kitchen", 38.00, 27, "Lyon", 13),
        ("BWL-CER-18", "Ceramic bowl 18 cm", "Kitchen", 17.50, 133, "Lyon", 13),
        ("THR-WOL-GRY", "Wool throw grey", "Home", 74.00, 19, "Paris", 12),
        ("CSH-LIN-SND", "Linen cushion sand", "Home", 32.00, 57, "Paris", 12),
        ("TRY-BMB-40", "Bamboo tray 40 cm", "Kitchen", 27.00, 44, "Lyon", 11),
        ("VSE-GLS-22", "Glass vase 22 cm", "Home", 29.00, 36, "Paris", 11),
        ("APR-LIN-BLU", "Linen apron blue", "Kitchen", 36.00, 71, "Lyon", 10),
    ]
) + "\n"

YAML = b"""service: storefront
environment: production
region: eu-west-3
cdn:
  enabled: true
  cache_ttl_seconds: 3600
  origins:
    - product-assets
    - media-library
images:
  formats: [webp, jpg]
  max_width: 2400
feature_flags:
  new_checkout: true
  gift_cards: false
"""

README = b"""# product-assets

Images, exports and catalog files for the storefront.

- `backgrounds/` pictures used behind the product pages
- `catalog/` JSON and CSV exports, refreshed every night
- `reports/` monthly PDF reports
"""

PHOTO_NAMES = [
    "amber.jpg", "teal.jpg", "sand.jpg", "navy.jpg", "mist.jpg", "sun.jpg",
    "sky.jpg", "lilac.jpg", "rose.jpg", "sage.jpg", "clay.jpg", "moss.jpg",
]
_PICS = {}


def pic(name: str) -> bytes:
    if name not in _PICS:
        _PICS[name] = picture(PHOTO_NAMES.index(name) if name in PHOTO_NAMES else 7)
    return _PICS[name]


def d(day, hh=9, mm=30, month=12):
    return f"2026-{month:02d}-{day:02d}T{hh:02d}:{mm:02d}:00.000Z"


# key -> (size shown, last modified, content type, body or None)
OBJECTS = {
    "README.md": (len(README), d(2, 8, 12), "text/markdown", README),
    "banner-winter.jpg": (1_284_113, d(19, 16, 5), "image/jpeg", "pic:navy.jpg"),
    "config.yaml": (len(YAML), d(21, 11, 48), "application/yaml", YAML),
    "inventory.csv": (len(CSV), d(22, 6, 0), "text/csv", CSV.encode()),
    "price-list-2027.pdf": (384_220, d(15, 14, 20), "application/pdf", None),
    "products.json": (len(PRODUCTS_JSON), d(18, 9, 42), "application/json", PRODUCTS_JSON),
    "launch-video.mp4": (86_402_113, d(9, 18, 31), "video/mp4", None),
    "site-backup-2026-12-20.tar.gz": (2_412_665_002, d(20, 3, 0), "application/gzip", None),
    "catalog/winter-2027.json": (len(PRODUCTS_JSON), d(18, 9, 42), "application/json", PRODUCTS_JSON),
    "catalog/inventory.csv": (len(CSV), d(22, 6, 0), "text/csv", CSV.encode()),
    "exports/orders-2026-11.csv": (912_004, d(1, 2, 0), "text/csv", CSV.encode()),
    "reports/2026-11.pdf": (1_204_998, d(3, 10, 0), "application/pdf", None),
    "fonts/Inter-Variable.woff2": (344_112, d(4, 10, 0, 11), "font/woff2", None),
}
for i, n in enumerate(PHOTO_NAMES):
    OBJECTS[f"backgrounds/{n}"] = (random.Random(i).randint(380_000, 2_900_000), d(10 + i % 12, 10 + i % 8, 7 * i % 60), "image/jpeg", f"pic:{n}")

BUCKET = "product-assets"
CORS = {
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "*",
    "access-control-allow-methods": "GET,PUT,POST,DELETE,HEAD,OPTIONS",
    "access-control-expose-headers": "ETag,Content-Range,Content-Type,Content-Length,x-amz-request-id,x-amz-bucket-region",
    "x-amz-request-id": "DEMO0000000000",
}


def listing(prefix: str, delimiter: str) -> str:
    contents, prefixes = [], []
    for key, (size, modified, _ctype, _body) in sorted(OBJECTS.items()):
        if not key.startswith(prefix):
            continue
        rest = key[len(prefix):]
        if delimiter and delimiter in rest:
            p = prefix + rest.split(delimiter)[0] + delimiter
            if p not in prefixes:
                prefixes.append(p)
            continue
        contents.append(
            f"<Contents><Key>{escape(key)}</Key><LastModified>{modified}</LastModified>"
            f"<ETag>&quot;{abs(hash(key)) % 10**12:012d}&quot;</ETag><Size>{size}</Size>"
            f"<StorageClass>STANDARD</StorageClass></Contents>"
        )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/">'
        f"<Name>{BUCKET}</Name><Prefix>{escape(prefix)}</Prefix><KeyCount>{len(contents) + len(prefixes)}</KeyCount>"
        f"<MaxKeys>1000</MaxKeys><Delimiter>{escape(delimiter)}</Delimiter><IsTruncated>false</IsTruncated>"
        + "".join(contents)
        + "".join(f"<CommonPrefixes><Prefix>{escape(p)}</Prefix></CommonPrefixes>" for p in prefixes)
        + "</ListBucketResult>"
    )


def handle(route, request, log=None):
    url = urlparse(request.url)
    if log is not None:
        log.append(f"{request.method} {request.url[:140]}")
    if request.method == "OPTIONS":
        return route.fulfill(status=204, headers=CORS)
    query = parse_qs(url.query, keep_blank_values=True)
    host = url.hostname or ""
    path = unquote(url.path).lstrip("/")
    if not host.startswith(BUCKET + "."):
        # path-style: /bucket/key
        path = path.split("/", 1)[1] if "/" in path else ""
    if "list-type" in query:
        body = listing(query.get("prefix", [""])[0], query.get("delimiter", [""])[0])
        return route.fulfill(status=200, headers={**CORS, "content-type": "application/xml"}, body=body)
    obj = OBJECTS.get(path)
    if not obj:
        return route.fulfill(
            status=404, headers={**CORS, "content-type": "application/xml"},
            body='<?xml version="1.0" encoding="UTF-8"?><Error><Code>NoSuchKey</Code><Message>No such key</Message></Error>',
        )
    size, modified, ctype, body = obj
    if isinstance(body, str) and body.startswith("pic:"):
        body = pic(body[4:])
    if body is None:
        body = b"%PDF-1.4\n" if ctype == "application/pdf" else b"\0" * 64
    headers = {**CORS, "content-type": ctype, "etag": '"demo"', "last-modified": "Fri, 18 Dec 2026 09:42:10 GMT",
               "accept-ranges": "bytes"}
    if request.method == "HEAD":
        return route.fulfill(status=200, headers={**headers, "content-length": str(size)})
    rng = request.headers.get("range")
    m = re.match(r"bytes=(\d+)-(\d*)", rng or "")
    if m:
        start = int(m.group(1))
        end = min(int(m.group(2)) if m.group(2) else len(body) - 1, len(body) - 1)
        return route.fulfill(
            status=206, headers={**headers, "content-range": f"bytes {start}-{end}/{len(body)}"}, body=body[start:end + 1]
        )
    return route.fulfill(status=200, headers=headers, body=body)
