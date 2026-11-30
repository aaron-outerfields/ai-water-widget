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

Each teammate's Mac runs `update.sh` every 3 hours (launchd agent `co.outerfields.ai-water`).
`collect.py` reads that Mac's Claude Code logs (token counts and timestamps only) and writes
monthly totals to `data/machines/<random-id>.json`. Each Mac pushes only its own file, so they
never conflict. On every push, the GitHub Action runs `build.py`, which merges all machine files
with `factors.json` into `data/usage.json`, and deploys the site. It also redeploys every 6 hours.

## Add a teammate

1. Add them as a collaborator on this repo with write access.
2. On their Mac, with the GitHub CLI logged in (`gh auth login`):

```bash
gh repo clone aaron-outerfields/ai-water-widget ~/ai-water-widget && ~/ai-water-widget/install.sh
```

Their usage shows up on the widget after the first push. Only Claude Code is counted.
The claude.ai Team plan has no usage API, so chat use cannot be included.

## Methodology

Tokens become electricity, electricity becomes water. Factors and their sources live in
`factors.json`. Edit a number there and the next deploy recalculates every month.

## Local preview

```bash
python3 collect.py && python3 build.py && python3 -m http.server 8767
```
