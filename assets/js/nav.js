(function () {
    "use strict";

    const nav = document.getElementById("site-nav");
    if (!nav) return;

    nav.classList.add("xl:grid", "xl:grid-cols-[1fr_auto_1fr]");

    const normalizedPath = window.location.pathname.replace(/\/index\.html$/, "/") || "/";

    const navLinks = [
        { href: "/",          label: "Home" },
        { href: "/projects/", label: "Projects" },
        { href: "/about/",    label: "About" },
        { href: "/cv/",       label: "CV" },
        { href: "/chat/",     label: "Ask AI" },
    ];

    function isActive(href) {
        if (href === "/") return normalizedPath === "/";
        const base = href.replace(/\/$/, "");
        return normalizedPath === base || normalizedPath.startsWith(base + "/");
    }

    const linkHTML = navLinks.map((link) => {
        const active = isActive(link.href);
        const classes = active
            ? "relative inline-flex items-center min-h-[44px] sm:min-h-[36px] text-primary after:content-[''] after:absolute after:inset-x-0 after:bottom-2 sm:after:bottom-1 after:h-px after:bg-primary"
            : "inline-flex items-center min-h-[44px] sm:min-h-[36px] text-sub hover:text-primary transition-colors duration-150";
        const current = active ? ' aria-current="page"' : "";
        return `<a href="${link.href}" class="${classes}"${current}>${link.label}</a>`;
    }).join("\n        ");

    nav.innerHTML = `
    <div class="flex items-center gap-2 sm:gap-5 lg:gap-6 text-[13px] sm:text-base text-sub whitespace-nowrap">
        ${linkHTML}
    </div>
    <button type="button" id="search-trigger" aria-label="Search site" aria-haspopup="dialog" aria-expanded="false" aria-controls="search-modal"
        class="ml-auto -mr-2 md:ml-0 md:mr-0 xl:justify-self-center inline-flex items-center justify-center h-11 w-11 sm:h-9 sm:w-9 md:w-44 lg:w-56 xl:w-64 md:px-3 md:justify-between md:rounded-md md:border md:border-line md:bg-surface md:hover:border-muted text-sub hover:text-primary transition-colors duration-150 cursor-pointer shrink-0">
        <span class="inline-flex items-center gap-2 text-sm">
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <span class="hidden md:inline">Search</span>
        </span>
        <kbd class="hidden md:inline-flex items-center px-1.5 py-0.5 text-[11px] font-mono text-muted bg-canvas border border-line rounded">Ctrl K</kbd>
    </button>
    <div class="flex items-center sm:gap-0.5 lg:gap-1 text-sub shrink-0 -mr-3 sm:-mr-1.5 xl:justify-self-end">
        <a href="https://t.me/tonganwashere" target="_blank" rel="noopener noreferrer" class="hidden sm:inline-flex items-center justify-center h-9 w-8 lg:w-9 hover:text-primary transition-colors duration-150" aria-label="Telegram">
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
        </a>
        <a href="https://facebook.com/tonganwashere" target="_blank" rel="noopener noreferrer" class="hidden sm:inline-flex items-center justify-center h-9 w-8 lg:w-9 hover:text-primary transition-colors duration-150" aria-label="Facebook">
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
        </a>
        <a href="https://www.tiktok.com/@tonganwashere" target="_blank" rel="noopener noreferrer" class="hidden sm:inline-flex items-center justify-center h-9 w-8 lg:w-9 hover:text-primary transition-colors duration-150" aria-label="TikTok">
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 2h-3.5v14a2.5 2.5 0 1 1-2.5-2.5V10a6 6 0 1 0 6 6V8.5a8 8 0 0 0 4.5 1.5V6.5A4.5 4.5 0 0 1 16 2Z"/></svg>
        </a>
        <a href="https://github.com/tonganwashere" target="_blank" rel="noopener noreferrer" class="hidden sm:inline-flex items-center justify-center h-9 w-8 lg:w-9 hover:text-primary transition-colors duration-150" aria-label="GitHub">
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>
        </a>
        <button type="button" id="pixel-toggle" class="inline-flex items-center justify-center h-11 w-11 sm:h-9 sm:w-8 lg:w-9 hover:text-primary transition-colors duration-150 cursor-pointer" title="Toggle pixel font" aria-label="Toggle pixel font">
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M5 1h5v1h3v1h1v3h1v5h-1v1h-1v-6h-1v-2h-2v-1h-6v-1h1zM10 4h2v2h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-2v-2h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1z"/></svg>
        </button>
        <button type="button" id="theme-toggle" class="inline-flex items-center justify-center h-11 w-11 sm:h-9 sm:w-8 lg:w-9 hover:text-primary transition-colors duration-150 cursor-pointer" aria-label="Toggle theme">
            <svg aria-hidden="true" id="icon-sun" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="hidden"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
            <svg aria-hidden="true" id="icon-moon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
        </button>
    </div>
`;

    const header = document.getElementById("site-header");
    if (header && header.classList.contains("sticky")) {
        function updateHeader() {
            const scrolled = window.scrollY > 0;
            header.classList.toggle("bg-canvas", !scrolled);
            header.classList.toggle("border-transparent", !scrolled);
            header.classList.toggle("bg-canvas/85", scrolled);
            header.classList.toggle("backdrop-blur-md", scrolled);
            header.classList.toggle("border-line", scrolled);
        }
        updateHeader();
        window.addEventListener("scroll", updateHeader, { passive: true });
    }
})();