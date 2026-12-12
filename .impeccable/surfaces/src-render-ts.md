---
version: 3
slug: "src-render-ts"
primary_target: "src/render.ts"
related_targets: ["src/index.ts"]
---

# Surface: trending page (`GET /`, rendered by src/render.ts)

Mode: Read. A visitor checks which models trend on Hugging Face now and which are new or staying.

Audience and job: first-time and returning developers, desk or phone, a 10-second scan, then open a model.
Content: one KV snapshot (30 models), freshness (age and exact UTC time), per-model history (days on chart, new today). API fields can be missing.
Order: Hugging Face's own trending order, which is the trending-score order. `src/index.ts` adds `RENDER_VERSION` to the page ETag.
Constraints: no client JS (CSP has no script-src), no remote images (CSP img-src data: only), fonts self-hosted in public/fonts (CSP font-src 'self'), follows system light/dark, keep "Not affiliated with Hugging Face" and the data credit.

## Direction contract
Use one ordered list with sticky headings. Keep scores in the rightmost column. Use blue bars for trending scores, mint badges for first appearances and heavier type for frequent appearances.

Lead with the title, snapshot age and UTC time. Place the model and new entry counts beside the explanation of the order. On phones, stack days below scores. Keep model facts visible at every width.
