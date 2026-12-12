# 🔳 QR Studio

A custom QR code creator that runs entirely in the browser. Design your QR
with custom colors, gradients, dot & corner styles, a center logo, and export
as **PNG / SVG / JPEG / WebP**. No build step, no backend — perfect for
Cloudflare Pages.

## Features

- **Content types**: URL, plain text, email, phone, SMS, Wi-Fi
- **Dot styles**: square, rounded, dots, classy, classy-rounded, extra-rounded
- **Solid or gradient** fill (linear / radial, adjustable angle)
- **Custom corner** frame & dot styles and colors
- **Center logo** upload with size, padding, and "hide dots behind logo"
- **Transparent background** option
- Adjustable **export size**, **quiet zone**, and **error correction** level
- **6 quick presets** + **dark mode**
- Export as PNG, SVG (vector), JPEG, WebP; or copy PNG to clipboard
- 100% client-side — nothing is uploaded anywhere

## Run locally

Just open `index.html` in a browser. (For clipboard/file features some browsers
need a local server — any of these work:)

```bash
python -m http.server 8000
# or
npx serve
```

Then visit http://localhost:8000

## Deploy to Cloudflare Pages

**Option A — drag & drop (fastest):**
1. Go to the Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Upload assets**.
2. Drag this folder in and click **Deploy**. Done.

**Option B — connect a Git repo:**
1. Push this folder to GitHub/GitLab.
2. Cloudflare Pages → **Connect to Git** → pick the repo.
3. Build settings: **Build command:** *(leave blank)* · **Build output directory:** `/`
4. Deploy.

There's no build step — it's static files.

## Customize

| Want to change… | Edit |
|---|---|
| Colors / theme | CSS variables at the top of `styles.css` (`--accent`, etc.) |
| Presets | the `presets` array in `app.js` |
| Add a content type | `contentFields` + `buildData()` in `app.js` |
| Default look | the default values in `index.html` inputs |

## Tech

Built on [`qr-code-styling`](https://github.com/kozakdenys/qr-code-styling)
(loaded from CDN with a fallback). To fully self-host, download
`qr-code-styling.js` into this folder and point the `<script>` tag at the
local file.
