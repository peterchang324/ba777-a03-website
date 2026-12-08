#!/usr/bin/env python3
import pathlib, json

base = pathlib.Path(__file__).resolve().parent
css = (
    (base / "src/styles.css").read_text(encoding="utf-8")
    + "\n"
    + (base / "src/styles-v2.css").read_text(encoding="utf-8")
    + "\n"
    + (base / "src/styles-chat.css").read_text(encoding="utf-8")
)
body = (base / "src/body.html").read_text(encoding="utf-8")
js_core = (base / "src/app-core.js").read_text(encoding="utf-8")
js_qlab = (base / "src/app-atlas-qlab.js").read_text(encoding="utf-8")
js_story_erd = (base / "src/app-story-erd.js").read_text(encoding="utf-8")
js_chat = (base / "src/app-chat.js").read_text(encoding="utf-8")
states_json = (base / "src/states_51.json").read_text(encoding="utf-8")

assert len(json.loads(states_json)) == 51

html = f"""<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%23111820'/%3E%3Ctext x='16' y='21' text-anchor='middle' font-family='monospace' font-weight='700' font-size='13' fill='%23f4efe6'%3EA03%3C/text%3E%3C/svg%3E">
<title>Public Tuition &amp; Local Wages (2020–26) — BA 777 · Team 3</title>
<meta name="description" content="Interactive 51-state story, Q1–Q8 research lab, personalized budget simulator, and architectural BigQuery/Tableau ERD for Boston University Questrom BA 777 Project A03 (Team 3).">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,500&family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
{css}
</style>
</head>
<body>
{body}
<script>window.__STATES_51__ = {states_json};</script>
<script>
{js_core}
</script>
<script>
{js_qlab}
</script>
<script>
{js_story_erd}
</script>
<script>
{js_chat}
</script>
</body>
</html>
"""

out = base / "index.html"
out.write_text(html, encoding="utf-8")
print(f"Built {out} ({len(html):,} bytes)")
