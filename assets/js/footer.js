(function () {
    "use strict";

    const footer = document.getElementById("site-footer");
    if (!footer) return;

    if (footer.classList.contains("py-6")) {
        footer.classList.remove("py-6");
        footer.classList.add("pt-6", "pb-24");
    }

    footer.innerHTML = `
        <div class="flex items-center justify-between w-full sm:w-auto gap-3">
            <p class="text-sm text-muted">© 2026 Hor Tongan</p>
            <div class="flex items-center sm:hidden -mr-2.5 text-sub">
                <a href="https://t.me/tonganwashere" target="_blank" rel="noopener noreferrer" aria-label="Telegram" class="inline-flex items-center justify-center h-11 w-11 hover:text-primary transition-colors duration-150">
                    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
                </a>
                <a href="https://facebook.com/tonganwashere" target="_blank" rel="noopener noreferrer" aria-label="Facebook" class="inline-flex items-center justify-center h-11 w-11 hover:text-primary transition-colors duration-150">
                    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
                </a>
                <a href="https://www.tiktok.com/@tonganwashere" target="_blank" rel="noopener noreferrer" aria-label="TikTok" class="inline-flex items-center justify-center h-11 w-11 hover:text-primary transition-colors duration-150">
                    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 2h-3.5v14a2.5 2.5 0 1 1-2.5-2.5V10a6 6 0 1 0 6 6V8.5a8 8 0 0 0 4.5 1.5V6.5A4.5 4.5 0 0 1 16 2Z"/></svg>
                </a>
                <a href="https://github.com/tonganwashere" target="_blank" rel="noopener noreferrer" aria-label="GitHub" class="inline-flex items-center justify-center h-11 w-11 hover:text-primary transition-colors duration-150">
                    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>
                </a>
            </div>
        </div>
        <p class="text-sm text-muted">
            Designed and built from scratch.
            <a href="https://github.com/tonganwashere/portfolio" target="_blank" rel="noopener noreferrer"
                class="hover:text-primary transition-colors duration-150 underline underline-offset-4 decoration-sub hover:decoration-primary">Source on GitHub</a>
        </p>
    `;

    console.log("hey nerd :) if you want to look at the source it's at https://github.com/tonganwashere/portfolio");
})();