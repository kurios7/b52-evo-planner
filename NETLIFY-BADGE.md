# "Powered by Netlify" badge: what it is and why it can't be removed on the free plan

Checked 2026-12-12, about 1:25 AM EST.

## What injects it
Netlify's CDN appends a script **after `</html>`** in every HTML response. Our deploy files don't contain it (`deploy/index.html` ends at `</html>`). It is in the served HTML from curl, just at the very end:
```
<script async src="/.netlify/scripts/hud?variant=public" data-nf-variant="public"
  data-netlify-site-id="5f9658b9-676f-4c3f-a93f-ea790f2fd857" data-app-host="app.netlify.com"
  data-account-tier="free"></script>
```
In the rendered page, WebKit and Chromium both show the script `https://b52-evo-planner.netlify.app/.netlify/scripts/hud?variant=public` and one iframe: `id="nl-badge-frame"`, title "Powered by Netlify", 195×64 px, fixed at the bottom-right (x 195, y 600 in a 390×664 view). Screenshots: `screenshots/ux/live-badge-evidence-webkit.png` and `-chromium.png`.

## The setting
- `GET /api/v1/sites/{id}` returns `"built_with_badge_enabled": true` (and `"hud_enabled": false`; that is the separate collaboration drawer, already off). Plan: `nf_team_dev` (Free).
- `PATCH /api/v1/sites/{id}` with `{"built_with_badge_enabled": false}` returns
  **HTTP 422 `{"code":422,"message":"Removing the Netlify badge is not available on this plan"}`**.
- Netlify docs (https://docs.netlify.com/manage/projects/powered-by-netlify-badge/, changelog 2026-08-19) confirm it:
  - public projects created on a Free plan on or after Aug 19, 2026 show the badge
  - "If the setting is locked, upgrading to Personal or Pro lets you turn it off"
  - it renders in an isolated frame that site CSS can't affect
- Making the project private would swap the badge for a "pre-launch toolbar" and lock out everyone except the team owner, so that's not an option.

## Conclusion
On this Free-plan project the badge **cannot be turned off**. The only ways to remove it are:
- a paid Netlify plan (Personal at $9/mo), then Project configuration > General > Powered by Netlify badge > Off; or
- **moving hosting**, for example to GitHub Pages: the `deploy/` folder works there as-is (static files plus the service worker).

I did not hide it with CSS or scripts. The app only measures the badge's height so that its own controls (tab bar, wizard buttons, timer) don't sit underneath it, and does nothing when the badge isn't there.
