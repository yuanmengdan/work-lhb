"""Build single-file HTML previews using pinned CDN dependencies (internet required)."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CDN_SCRIPTS = [
    "https://cdn.jsdelivr.net/npm/react@18.3.1/umd/react.production.min.js",
    "https://cdn.jsdelivr.net/npm/react-dom@18.3.1/umd/react-dom.production.min.js",
    "https://cdn.jsdelivr.net/npm/dayjs@1.11.13/dayjs.min.js",
    "https://cdn.jsdelivr.net/npm/antd@6.7.3/dist/antd.min.js",
]
SCRIPTS = [
    "vendor/dayjs-zh.js", "src/locale.js", "src/data.js", "src/layout.js", "src/favorites.js", "src/market.js",
    "src/detail-data.js", "src/detail-agreements.js",
    "src/detail-content.js", "src/detail.js",
    "vendor/qrcode.js", "src/roster.js", "src/roster-template.js", "src/smart-parse.js", "src/roster-people.js",
    "src/applicant.js", "src/insured.js", "src/checkout.js", "src/apply.js", "src/download.js", "src/finance.js", "src/orders.js", "src/policies.js", "src/endorsements.js", "src/app.js",
]

def build(filename, route=None):
    css = (ROOT / "src/styles.css").read_text(encoding="utf-8")
    scripts = [f'<script src="{url}"></script>' for url in CDN_SCRIPTS]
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
    build("投保中心-在线投保.html", "#/apply?product=1&plan=0")
    build("下载中心.html", "#/market")
    build("财务中心.html", "#/finance")
    build("投保订单.html", "#/orders")
    build("保单管理.html", "#/policies")
    build("批改及退保记录.html", "#/endorsements")

