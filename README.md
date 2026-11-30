# Outerfields AI water widget

A live, embeddable estimate of the water our Claude usage consumes each month.

## Embed (Replit or any site)

Script embed, inherits the page width:

```html
<div data-ai-water data-theme="dark"></div>
<script src="https://aaron-outerfields.github.io/ai-water-widget/widget.js" async></script>
```

`data-theme` takes `dark` or `light`.

Iframe embed, if the site blocks third-party scripts:

```html
<iframe src="https://aaron-outerfields.github.io/ai-water-widget/embed.html?theme=dark"
        style="width:100%;height:520px;border:0" title="Our AI water footprint"></iframe>
```

## How it updates

`update.sh` runs every 3 hours on the studio Mac (launchd agent `co.outerfields.ai-water`).
It runs `collect.py`, which reads Claude Code's local session logs (token counts and
timestamps only) and writes monthly totals to `data/usage.json`, then pushes when a figure changed.

## Methodology

Tokens become electricity, electricity becomes water. Factors and their sources live in
`factors.json`. Edit a number there and the next run recalculates every month.

## Adding team usage later

`collect.py` reads every folder in `AI_WATER_LOG_ROOTS` (colon-separated). Team Claude
usage from the Anthropic Usage and Cost Analytics API can be added as another source
once an admin or analytics key exists.
