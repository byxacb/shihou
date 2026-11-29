import json, os, urllib.request, urllib.error, pathlib, time, re
from concurrent.futures import ThreadPoolExecutor, as_completed

BASE = os.environ.get("DOUBAO_BASE_URL", "https://ark.cn-beijing.volces.com/api/v3")
KEY = os.environ["DOUBAO_API_KEY"]
MODEL = os.environ.get("DOUBAO_IMAGE_MODEL", "doubao-seedream-4-0-20260415")
OUT = pathlib.Path("public/images/dishes"); OUT.mkdir(parents=True, exist_ok=True)
FOOD = json.load(open("data/food.json"))
BY = {i["id"]: i["name"] for i in FOOD["ingredients"]}

STYLE = (
    "Food photo, Yunnan journal. Soft north window light, muted paper/celadon/walnut palette, aged wood, linen, "
    "matte ceramic, no steam, no text, no hands, no people, no chopsticks, no bokeh, no HDR. "
    "Vegan: no meat, no fish, no egg, no dairy, no honey, no lard, no bone broth, no fish sauce, no shrimp. "
)

def prompt(r):
    names = "、".join(BY.get(i[0], i[0]) for i in r["items"])
    overhead = bool(re.search(r"饭|焖|炒", r["name"]))
    angle = "overhead 90 degree, 1:1" if overhead else "45 degree, 4:3"
    vessel = "black clay bowl" if overhead else "hand-thrown celadon or terracotta bowl"
    return STYLE + f"Subject: {r['name']}, {names}; {vessel}; {angle}; subject in lower third, 40% negative space."

def gen(r):
    p = prompt(r)
    if len(p) > 500:
        p = p[:480] + "."
    payload = {"model": MODEL, "prompt": p, "response_format": "url", "size": "2K", "stream": False, "watermark": False, "output_format": "jpeg"}
    req = urllib.request.Request(BASE + "/images/generations", data=json.dumps(payload).encode(), headers={"Content-Type": "application/json", "Authorization": "Bearer " + KEY})
    with urllib.request.urlopen(req, timeout=180) as resp:
        data = json.loads(resp.read().decode())
    url = data["data"][0]["url"]
    with urllib.request.urlopen(url, timeout=120) as resp:
        (OUT / f"{r['id']}.jpg").write_bytes(resp.read())
    return r["id"]

force = os.environ.get("FORCE") == "1"
jobs = [r for r in FOOD["recipes"] if force or not (OUT / f"{r['id']}.jpg").exists()]
print("to generate", len(jobs), "already", len(FOOD["recipes"]) - len(jobs), flush=True)
with ThreadPoolExecutor(max_workers=3) as ex:
    fut = {ex.submit(gen, r): r for r in jobs}
    for f in as_completed(fut):
        r = fut[f]
        for attempt in range(3):
            try:
                print("saved", f.result(), flush=True); break
            except Exception as e:
                msg = e.read().decode()[:200] if isinstance(e, urllib.error.HTTPError) else repr(e)
                print("FAILED", r["id"], attempt + 1, msg, flush=True)
                if attempt == 2: break
                time.sleep(5)
                try:
                    print("retry saved", gen(r), flush=True); break
                except Exception as e2:
                    print("retry failed", r["id"], repr(e2), flush=True)
