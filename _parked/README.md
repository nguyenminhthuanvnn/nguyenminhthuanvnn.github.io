# Parked apps

Apps that are not on a store at the moment: **LogIron**, **Roll2PDF**, **DualConvo** (since 2026-12-27).

GitHub Pages does not publish a folder whose name starts with `_`, so nothing in here is on the website.

## What "parked" means

- The pages stay where they were (`logiron/`, `roll2pdf/`, `dualconvo/`). Installed apps, Play Console and App Store Connect
  link to them, so never move or delete them, above all the privacy policies.
- They are taken off the home page, `llms.txt` and `sitemap.xml`, and marked `noindex` for search engines.
- Each landing page says that the app is not available for download at the moment.

## Bringing an app back

1. In every `.html` of its folder: delete the line `<meta name="robots" content="noindex">`.
2. In its `index.html`: delete the paragraph with `id="parked"`.
3. Read its pages once more against the version that goes live, and set the effective date of the policy.
4. Home page (`index.html`): put its card from `home-cards.html` under "iPhone and iPad apps" or "Android apps", one card for each
   platform, and its line under "Privacy policies and terms".
5. `sitemap.xml`: put its lines from `sitemap-lines.xml` back, with today's date. `llms.txt`: add a line if it is on the App Store or Google Play.
