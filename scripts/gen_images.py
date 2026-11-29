import json, os, urllib.request, urllib.error, pathlib, sys, time

BASE = os.environ.get("DOUBAO_BASE_URL", "https://ark.cn-beijing.volces.com/api/v3")
KEY = os.environ["DOUBAO_API_KEY"]
MODEL = os.environ.get("DOUBAO_IMAGE_MODEL", "doubao-seedream-4-0-20260415")
OUT = pathlib.Path("public/images"); OUT.mkdir(parents=True, exist_ok=True)

BASE_PROMPT = (
    "Food photo, Yunnan journal. Soft north window light, muted paper/celadon/walnut palette, aged wood, linen. "
    "50mm f/4, 45 degree, 4:3, subject lower third, 40% space top-left. Matte ceramic, no steam, "
    "no text/hands/people/chopsticks/bokeh. Vegan: no meat/fish/egg/dairy/honey/lard/bone broth/fish sauce/shrimp."
)

ITEMS = {
    "pea-soup.jpg": "Pea shoot and silken tofu soup, clear broth, green leaves, hand-cut tofu, ginger; pale celadon bowl; one pea shoot on linen.",
    "fava-rice.jpg": "Fava bean and potato rice, short-grain rice, green fava beans, yellow potato; black clay bowl; overhead 90 degree, 1:1, one fava pod.",
    "radish-stew.jpg": "White radish and shiitake stew, translucent radish, whole shiitake, clear amber broth, ginger; unglazed terracotta pot; white lime wall.",
    "ingredients.jpg": "Raw seasonal ingredients still life: pea shoots, fava pods, white radish, shiitake, firm tofu, ginger; bamboo basket, linen; 3:2.",
}

def gen(name, subject):
    p = BASE_PROMPT + " " + subject
    print("generating", name, "chars", len(p), flush=True)
    payload = {"model": MODEL, "prompt": p, "response_format": "url", "size": "2K", "stream": False, "watermark": False, "output_format": "jpeg"}
    req = urllib.request.Request(BASE + "/images/generations", data=json.dumps(payload).encode(), headers={"Content-Type": "application/json", "Authorization": "Bearer " + KEY})
    with urllib.request.urlopen(req, timeout=180) as r:
        data = json.loads(r.read().decode())
    url = data["data"][0]["url"]
    with urllib.request.urlopen(url, timeout=120) as r:
        (OUT / name).write_bytes(r.read())
    print("saved", name, (OUT / name).stat().st_size, flush=True)

for name, subject in ITEMS.items():
    for attempt in range(4):
        try:
            gen(name, subject); break
        except Exception as e:
            msg = e.read().decode()[:220] if isinstance(e, urllib.error.HTTPError) else repr(e)
            print("FAILED", name, attempt + 1, msg, flush=True)
            if attempt == 3: sys.exit(1)
            time.sleep(5)
