(function () {
    "use strict";

    const ITEMS = [
        { group: "Pages", title: "Home", subtitle: "Overview, latest projects, and skills", href: "/", keywords: "portfolio index start" },
        { group: "Pages", title: "Projects", subtitle: "All shipped apps and tools", href: "/projects/", keywords: "work portfolio apps" },
        { group: "Pages", title: "About", subtitle: "Background, education, and experience", href: "/about/", keywords: "bio istad university cambodia" },
        { group: "Pages", title: "CV", subtitle: "Curriculum vitae and PDF download", href: "/cv/", keywords: "resume pdf" },
        { group: "Pages", title: "Ask AI", subtitle: "Chat with Tongan AI", href: "/chat/", keywords: "assistant chatbot gemini" },
        { group: "Projects", title: "Genera", subtitle: "Web: Python, Flask, SQLite, IndexedDB", href: "/projects/genera/", keywords: "flashcard trivia spaced repetition leitner offline javascript service worker" },
        { group: "Projects", title: "Proctor", subtitle: "Terminal: Java, PostgreSQL, Ollama", href: "/projects/proctor/", keywords: "exam quiz mvc local ai terminal ui" },
        { group: "Projects", title: "PyDFile", subtitle: "Windows: Python, CustomTkinter, PyMuPDF", href: "/projects/pydfile/", keywords: "pdf desktop offline pikepdf pyinstaller exe" },
        { group: "Projects", title: "Pitch Flip", subtitle: "Android: Kotlin, OpenGL ES 2.0", href: "/projects/pitch_flip/", keywords: "coin 3d mobile opengl" },
        { group: "Projects", title: "Wordle++", subtitle: "Terminal: C++, FTXUI, CMake", href: "/projects/wordlepp/", keywords: "word game cpp nlohmann json terminal" },
        { group: "Links", title: "GitHub", subtitle: "github.com/tonganwashere", href: "https://github.com/tonganwashere", external: true, keywords: "code repositories source" },
        { group: "Links", title: "Telegram", subtitle: "t.me/tonganwashere", href: "https://t.me/tonganwashere", external: true, keywords: "contact chat message" },
        { group: "Links", title: "Facebook", subtitle: "facebook.com/tonganwashere", href: "https://facebook.com/tonganwashere", external: true, keywords: "social contact" },
        { group: "Links", title: "TikTok", subtitle: "tiktok.com/@tonganwashere", href: "https://www.tiktok.com/@tonganwashere", external: true, keywords: "social video contact" }
    ];

    const SEARCHABLE = ITEMS.map((item) => ({
        item,
        haystack: `${item.title} ${item.subtitle} ${item.group} ${item.keywords}`.toLowerCase()
    }));

    let modal = null;
    let input = null;
    let listbox = null;
    let filtered = ITEMS.slice();
    let activeIndex = 0;
    let lastFocused = null;
    let prevOverflow = "";
    let inertSnapshot = [];

    function isMediaViewerOpen() {
        const viewer = document.getElementById("media-viewer");
        return Boolean(viewer && !viewer.hidden);
    }

    function isOpen() {
        return Boolean(modal && !modal.hidden);
    }

    function ensureModal() {
        if (modal) return;
        modal = document.createElement("div");
        modal.id = "search-modal";
        modal.hidden = true;
        modal.className = "fixed inset-0 z-[10040] bg-canvas/70 backdrop-blur-sm flex items-start justify-center px-4 pt-[12vh] sm:pt-[16vh]";
        modal.innerHTML = `
            <div role="dialog" aria-modal="true" aria-label="Search site" class="w-full max-w-lg rounded-xl border border-line bg-surface shadow-lg overflow-hidden">
                <div class="flex items-center gap-3 px-4 border-b border-line">
                    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-muted shrink-0"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                    <input id="search-input" type="text" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="search-listbox" aria-autocomplete="list" placeholder="Search projects, pages, whatever..." class="w-full bg-transparent text-sm sm:text-base text-primary placeholder:text-muted focus:outline-none py-3.5" />
                    <button type="button" id="search-close" aria-label="Close search" class="shrink-0 px-1.5 py-0.5 text-[11px] font-mono text-muted hover:text-primary bg-canvas border border-line rounded transition-colors duration-150 cursor-pointer">Esc</button>
                </div>
                <div id="search-listbox" role="listbox" aria-label="Search results" class="max-h-[60vh] overflow-y-auto py-2"></div>
                <div class="hidden sm:flex items-center justify-between px-4 py-2 border-t border-line bg-canvas text-[11px] font-mono text-muted">
                    <span class="flex items-center gap-3"><span>↑↓ navigate</span><span>↵ open</span></span>
                    <span>Esc close</span>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        input = document.getElementById("search-input");
        listbox = document.getElementById("search-listbox");

        modal.addEventListener("click", (e) => {
            if (e.target === modal) close();
        });
        document.getElementById("search-close").addEventListener("click", close);
        input.addEventListener("input", () => {
            filterAndRender(input.value);
        });
        listbox.addEventListener("mousemove", (e) => {
            const opt = e.target.closest("[data-search-index]");
            if (!opt) return;
            const idx = Number(opt.dataset.searchIndex);
            if (idx !== activeIndex) setActive(idx, false);
        });
        listbox.addEventListener("click", (e) => {
            const opt = e.target.closest("[data-search-index]");
            if (opt && opt.target === "_blank") close();
        });
    }

    function setActive(index, scroll) {
        if (!filtered.length) {
            activeIndex = -1;
            input.removeAttribute("aria-activedescendant");
            return;
        }
        activeIndex = (index + filtered.length) % filtered.length;
        const options = listbox.querySelectorAll("[role='option']");
        options.forEach((el, i) => {
            const selected = i === activeIndex;
            el.setAttribute("aria-selected", String(selected));
            el.classList.toggle("bg-canvas", selected);
            el.classList.toggle("border-primary", selected);
            el.classList.toggle("border-transparent", !selected);
            if (selected) {
                input.setAttribute("aria-activedescendant", el.id);
                if (scroll) el.scrollIntoView({ block: "nearest" });
            }
        });
    }

    function filterAndRender(query) {
        const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
        filtered = tokens.length
            ? SEARCHABLE.filter((entry) => tokens.every((t) => entry.haystack.includes(t))).map((e) => e.item)
            : ITEMS.slice();

        if (!filtered.length) {
            listbox.innerHTML = '<p class="px-4 py-8 text-center text-sm text-muted">Nothing here. Maybe I haven\'t built it yet :/</p>';
            setActive(-1, false);
            return;
        }

        const groups = [];
        const byGroup = Object.create(null);
        filtered.forEach((item, idx) => {
            if (!byGroup[item.group]) {
                byGroup[item.group] = [];
                groups.push(item.group);
            }
            byGroup[item.group].push({ item, idx });
        });

        listbox.innerHTML = groups.map((group) => {
            const rows = byGroup[group].map(({ item, idx }) => {
                const attrs = item.external ? ' target="_blank" rel="noopener noreferrer"' : "";
                return `<a id="search-opt-${idx}" role="option" aria-selected="false" data-search-index="${idx}" href="${item.href}"${attrs} class="flex flex-col px-4 py-2.5 border-l-2 border-transparent hover:bg-canvas/60 transition-colors duration-100"><span class="text-sm font-medium text-primary">${item.title}</span><span class="text-xs text-muted truncate">${item.subtitle}</span></a>`;
            }).join("");
            return `<div class="mb-1 last:mb-0"><div class="px-4 pt-2 pb-1 text-[11px] font-mono text-muted" aria-hidden="true">${group}</div>${rows}</div>`;
        }).join("");

        setActive(0, false);
    }

    function setBackgroundInert(enable) {
        if (enable) {
            inertSnapshot = ["site-header", "main-content", "site-footer", "tongan-assistant-root"]
                .map((id) => document.getElementById(id))
                .filter(Boolean)
                .map((el) => {
                    const prev = el.inert;
                    el.inert = true;
                    return { el, prev };
                });
        } else {
            inertSnapshot.forEach(({ el, prev }) => {
                el.inert = prev;
            });
            inertSnapshot = [];
        }
    }

    function open() {
        if (isOpen() || isMediaViewerOpen()) return;
        ensureModal();
        lastFocused = document.activeElement;
        prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        setBackgroundInert(true);
        modal.hidden = false;
        const trigger = document.getElementById("search-trigger");
        if (trigger) trigger.setAttribute("aria-expanded", "true");
        input.value = "";
        filterAndRender("");
        input.focus();
    }

    function close() {
        if (!isOpen()) return;
        modal.hidden = true;
        document.body.style.overflow = prevOverflow;
        setBackgroundInert(false);
        const trigger = document.getElementById("search-trigger");
        if (trigger) trigger.setAttribute("aria-expanded", "false");
        if (lastFocused && typeof lastFocused.focus === "function" && lastFocused.isConnected) {
            lastFocused.focus();
        }
        lastFocused = null;
    }

    function activateCurrent() {
        const item = filtered[activeIndex];
        if (!item) return;
        if (item.external) {
            window.open(item.href, "_blank", "noopener,noreferrer");
            close();
        } else {
            window.location.href = item.href;
        }
    }

    window.addEventListener("keydown", (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            e.stopPropagation();
            if (isMediaViewerOpen()) return;
            if (isOpen()) close();
            else open();
            return;
        }
        if (!isOpen()) return;
        if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            close();
        } else if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive(activeIndex + 1, true);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive(activeIndex - 1, true);
        } else if (e.key === "Enter" && document.activeElement === input) {
            e.preventDefault();
            activateCurrent();
        }
    }, true);

    function bindTrigger() {
        const trigger = document.getElementById("search-trigger");
        if (trigger) trigger.addEventListener("click", open);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bindTrigger);
    } else {
        bindTrigger();
    }
})();