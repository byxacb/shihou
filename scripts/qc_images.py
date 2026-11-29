import base64, io, json, os, urllib.request, pathlib
from PIL import Image

KEY = os.environ["DEEPSEEK_API_KEY"]
BASE = os.environ.get("DEEPSEEK_BASE_URL", "https://api.deepseek.com")
MODEL = os.environ.get("DEEPSEEK_MODEL", "deepseek-flash")
IMAGES = sorted(pathlib.Path("public/images").glob("*.jpg"))

SYSTEM = """You are a food-image QC reviewer for a vegan Yunnan food journal.
Return JSON only:
{"scores":{"food_fidelity":1-5,"style_consistency":1-5,"composition":1-5,"technical_quality":1-5},
 "violations":["text","hands","people","non_vegan","wrong_ingredient","fake_steam","plastic","bokeh","low_resolution"],
 "verdict":"pass|revise|reject","notes":"one short sentence"}
Reject if text/watermark, hands/faces, meat/fish/egg/dairy/honey/shrimp, or fake steam is visible.
The style is: natural north-window light, muted paper/celadon/walnut palette, aged wood, linen, matte ceramic, no glossy plastic, no HDR.
The dish should be recognizable and the portion realistic."""

def data_uri(path):
    im = Image.open(path).convert("RGB")
    im.thumbnail((900, 900))
    buf = io.BytesIO(); im.save(buf, format="JPEG", quality=85)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()

for path in IMAGES:
    payload = {
        "model": MODEL,
        "temperature": 0.1,
        "max_tokens": 1200,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": SYSTEM},
            {"role": "user", "content": [
                {"type": "text", "text": "Review this image for a vegan food journal. Return JSON only."},
                {"type": "image_url", "image_url": {"url": data_uri(path)}},
            ]},
        ],
    }
    req = urllib.request.Request(BASE + "/chat/completions", data=json.dumps(payload).encode(), headers={"Content-Type": "application/json", "Authorization": "Bearer " + KEY})
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            out = json.loads(r.read().decode())
        txt = out["choices"][0]["message"].get("content", "")
        print(path.name, txt[:800] if txt else "(empty)", flush=True)
    except Exception as e:
        print(path.name, "ERROR", repr(e), flush=True)
