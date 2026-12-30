# Portfolio

My personal portfolio website, designed and built from scratch with semantic HTML, Tailwind CSS v4, and vanilla JavaScript.

Live at [tongan.dev](https://tongan.dev)

## Featured Projects

- **[Genera](https://tongan.dev/projects/genera/):** Flashcard web app built with vanilla JS, Flask, and SQLite that works offline, using a 5-box Leitner spaced repetition system, IndexedDB, and cross-device sync.
- **[Proctor](https://tongan.dev/projects/proctor/):** Terminal-based exam and quiz platform built in Java with MVC architecture, PostgreSQL, and AI grading via Ollama.
- **[PyDFile](https://tongan.dev/projects/pydfile/):** Offline desktop PDF tool built in Python and packaged with PyInstaller for Windows.
- **[Pitch Flip](https://tongan.dev/projects/pitch_flip/):** Android coin-flip app built with Kotlin, rendered in 3D using OpenGL ES 2.0 with custom skins and a hidden volume-rigged mode.
- **[Wordle++](https://tongan.dev/projects/wordlepp/):** Terminal-based Wordle clone built in C++ with FTXUI, accounts, leaderboards, and an admin panel.
- **Tongan AI:** First-person interactive portfolio assistant on `/chat/` and as a floating widget, powered by Google Gemini (`gemini-3.5-flash-lite` primary with automatic fallback to `gemini-3.1-flash-lite` and `gemini-3.5-flash`), real-time SSE streaming, and a zero-dependency vanilla JS core.

## Built With

- **Markup & Styling:** Semantic HTML5, Tailwind CSS v4, Inter font, and optional Monocraft pixel font (`WOFF2`)
- **Interactivity:** Vanilla JavaScript (light/dark theme toggle, pixel font toggle, `Ctrl+K` or `/` search command palette, fullscreen media viewer, Tongan AI assistant)
- **AI Backend:** Google Gemini (`gemini-3.5-flash-lite` -> `gemini-3.1-flash-lite` -> `gemini-3.5-flash`), Vercel Serverless Functions (`iad1` region), Server-Sent Events (SSE)
- **Assets & Icons:** Lucide SVG icons, WebP screenshots, custom Open Graph social preview cards
- **Deployment:** GitHub Pages with custom domain (`tongan.dev`)

## Pages

- `index.html` - Home overview with bio, featured projects, and skills
- `projects/` - Full project archive and individual project detail pages
- `about/` - Background, education, experience, and photo highlights
- `cv/` - Curriculum vitae view and downloadable PDF
- `chat/` - Dedicated full-page Tongan AI assistant
- `404.html` - Custom not-found page

## Development

```bash
# Rebuild minified Tailwind CSS
./tailwindcss -i assets/css/style.css -o assets/css/output.css --minify

# Rebuild compiled AI knowledge JSON from knowledge/*.md
node scripts/build-knowledge.js

# Run local preview server (http://127.0.0.1:8000)
node scripts/dev-server.js
```

## Contact

- **Email:** [tonganwashere@gmail.com](mailto:tonganwashere@gmail.com)
- **Telegram:** [@tonganwashere](https://t.me/tonganwashere)
- **Facebook:** [tonganwashere](https://facebook.com/tonganwashere)
- **TikTok:** [@tonganwashere](https://www.tiktok.com/@tonganwashere)
- **GitHub:** [tonganwashere](https://github.com/tonganwashere)