"""Build offline HTML previews from the modular enterprise site."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SCRIPTS = [
    "vendor/antd-react.bundle.js",
    "src/data.js", "src/layout.js", "src/favorites.js", "src/market.js",
    "src/detail-data.js", "src/detail-agreements.js",
    "src/detail-content.js", "src/detail.js",
    "vendor/qrcode.js", "src/roster.js", "src/roster-template.js", "src/roster-people.js",
    "src/applicant.js", "src/insured.js", "src/checkout.js", "src/apply.js", "src/app.js",
]

def build(filename, route=None):
    css = (ROOT / "src/styles.css").read_text(encoding="utf-8")
    scripts = []
    if route:
        scripts.append('<script>if(!location.hash)location.hash=' + repr(route) + ';</script>')
    for path in SCRIPTS:
        source = (ROOT / path).read_text(encoding="utf-8")
        scripts.append("<script>" + source.replace("</script", "<\\/script") + "</script>")
    html = ('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width, initial-scale=1">'
            '<title>旅惠保 · 企业端</title><style>' + css + '</style></head>'
            '<body><div id="root"></div>' + "\n".join(scripts) + '</body></html>')
    output = ROOT / "dist" / filename
    output.parent.mkdir(exist_ok=True)
    output.write_text(html, encoding="utf-8")

if __name__ == "__main__":
    build("产品广场.html")
    build("产品详情.html", "#/details?product=1")
    build("名单管理.html", "#/roster")
    build("名单管理-名单人员.html", "#/roster-detail?id=r002")
    build("投保中心-投保.html", "#/apply?product=1&plan=0")
