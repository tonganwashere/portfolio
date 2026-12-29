(function () {
    "use strict";

    const API_ENDPOINT = window.TONGAN_API_URL || (
        ["localhost", "127.0.0.1"].includes(window.location.hostname)
            ? "/api/chat"
            : "https://portfolio-tongan.vercel.app/api/chat"
    );

    const WELCOME_MESSAGE = "Hey! I'm an **AI version of Tongan**. Feel free to ask me anything about my projects or background. What would you like to know? :D";

    const SUGGESTED_QUESTIONS = [
        "What projects have you built?",
        "Which project was the hardest to build?",
        "Tell me about your cats!"
    ];

    const MAX_INPUT_LENGTH = 600;
    const STORAGE_KEY = "tongan_chat_history";
    const FALLBACK_EMPTY_REPLY = "I am not sure how to respond to that :( Feel free to reach out to me directly on Telegram [@tonganwashere](https://t.me/tonganwashere).";

    function loadHistory() {
        try {
            const saved = sessionStorage.getItem(STORAGE_KEY);
            if (!saved) return [];
            const parsed = JSON.parse(saved);
            if (!Array.isArray(parsed)) return [];
            return parsed
                .filter((m) => m && typeof m === "object" && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
                .map((m) => ({ role: m.role, content: m.content }));
        } catch (e) {
            return [];
        }
    }

    function saveHistory(messages) {
        try {
            const clean = Array.isArray(messages)
                ? messages.filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
                : [];
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
        } catch (e) {}
    }

    function escapeHtml(text) {
        return String(text ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function formatInlineText(text, isPage) {
        const boldClass = isPage ? "font-medium text-primary" : "tongan-bold";
        return text
            .replace(/\*\*(.+?)\*\*/g, `<strong class="${boldClass}">$1</strong>`)
            .replace(/(?<!\*)\*([^*\s][^*]*?[^*\s]|[^\s*])\*(?!\*)/g, "<em>$1</em>");
    }

    function formatInline(text, isPage) {
        if (!text) return "";
        const inlineCodes = [];
        const links = [];

        const codeClass = isPage
            ? "px-1.5 py-0.5 bg-surface border border-line rounded text-xs font-mono text-primary"
            : "tongan-code-inline";
        const linkClass = isPage
            ? "underline underline-offset-4 decoration-sub hover:text-primary hover:decoration-primary transition-colors duration-150"
            : "tongan-link";

        let processed = text.replace(/`([^`\n]+)`/g, (_, code) => {
            const idx = inlineCodes.length;
            inlineCodes.push(`<code class="${codeClass}">${code}</code>`);
            return `\u0000IC${idx}\u0000`;
        });

        // parse links before italics so urls containing * are not mangled
        processed = processed.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)"'<>]+|\/(?!\/)[^\s)"'<>]*)\)/g, (_, label, url) => {
            const idx = links.length;
            const external = /^https?:\/\//i.test(url);
            const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : "";
            links.push(`<a href="${url}"${attrs} class="${linkClass}">${formatInlineText(label, isPage)}</a>`);
            return `\u0000LK${idx}\u0000`;
        });

        processed = formatInlineText(processed, isPage);
        processed = processed.replace(/\u0000LK(\d+)\u0000/g, (_, idx) => links[Number(idx)] || "");
        return processed.replace(/\u0000IC(\d+)\u0000/g, (_, idx) => inlineCodes[Number(idx)] || "");
    }

    function renderCodeBlock(lang, code, isPage) {
        const trimmedCode = code.replace(/\r?\n$/, "");
        if (!isPage) {
            return `<pre class="tongan-code-block"><code>${trimmedCode}</code></pre>`;
        }
        const language = lang ? lang.trim() : "code";
        return (
            '<div class="code-block-wrapper my-3 last:mb-0 relative rounded-lg border border-line bg-surface overflow-hidden">' +
                '<div class="flex items-center justify-between px-3 py-1.5 bg-canvas border-b border-line text-[11px] text-sub font-mono">' +
                    `<span>${language}</span>` +
                    '<button type="button" class="copy-code-btn hover:text-primary transition-colors flex items-center gap-1 cursor-pointer">' +
                        '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>' +
                        '<span>Copy</span>' +
                    '</button>' +
                '</div>' +
                `<pre class="p-3 text-xs font-mono overflow-x-auto text-primary leading-relaxed"><code>${trimmedCode}</code></pre>` +
            '</div>'
        );
    }

    function renderMarkdown(text, mode) {
        if (!text) return "";
        const isPage = mode === "page";
        let raw = escapeHtml(String(text).replace(/\u0000/g, ""));

        const codeBlocks = [];
        raw = raw.replace(/```([a-zA-Z0-9_+#.-]+)?[ \t]*\r?\n([\s\S]*?)```/g, (_, lang, code) => {
            const idx = codeBlocks.length;
            codeBlocks.push(renderCodeBlock(lang, code, isPage));
            return `\n\u0000CB${idx}\u0000\n`;
        });

        const lines = raw.split(/\r?\n/);
        const out = [];
        let currentList = null;
        let paragraphLines = [];

        function flushParagraph() {
            if (!paragraphLines.length) return;
            const body = paragraphLines.map((line) => formatInline(line, isPage)).join("<br>");
            out.push(isPage ? `<p class="mb-2.5 last:mb-0 leading-relaxed">${body}</p>` : `<p>${body}</p>`);
            paragraphLines = [];
        }

        function flushList() {
            if (!currentList) return;
            out.push(`</${currentList}>`);
            currentList = null;
        }

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmed = line.trim();

            if (!trimmed) {
                flushParagraph();
                flushList();
                continue;
            }

            const cbMatch = trimmed.match(/^\u0000CB(\d+)\u0000$/);
            if (cbMatch) {
                flushParagraph();
                flushList();
                out.push(codeBlocks[Number(cbMatch[1])] || "");
                continue;
            }

            const headingMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
            if (headingMatch) {
                flushParagraph();
                flushList();
                const level = headingMatch[1].length;
                const tag = level === 1 ? "h2" : level === 2 ? "h3" : "h4";
                const content = formatInline(headingMatch[2], isPage);
                if (isPage) {
                    const sizeClass = level === 1 ? "text-base sm:text-lg" : level === 2 ? "text-sm sm:text-base" : "text-sm";
                    out.push(`<${tag} class="font-medium text-primary mt-3 mb-1.5 first:mt-0 ${sizeClass}">${content}</${tag}>`);
                } else {
                    out.push(`<${tag} class="tongan-${tag}">${content}</${tag}>`);
                }
                continue;
            }

            const ulMatch = line.match(/^\s*[-*]\s+(.*)$/);
            if (ulMatch) {
                flushParagraph();
                if (currentList !== "ul") {
                    flushList();
                    currentList = "ul";
                    out.push(isPage ? '<ul class="list-disc pl-5 mb-2.5 last:mb-0 space-y-1">' : '<ul class="tongan-list">');
                }
                out.push(`<li>${formatInline(ulMatch[1], isPage)}</li>`);
                continue;
            }

            const olMatch = line.match(/^\s*\d+\.\s+(.*)$/);
            if (olMatch) {
                flushParagraph();
                if (currentList !== "ol") {
                    flushList();
                    currentList = "ol";
                    out.push(isPage ? '<ol class="list-decimal pl-5 mb-2.5 last:mb-0 space-y-1">' : '<ol class="tongan-list tongan-ol">');
                }
                out.push(`<li>${formatInline(olMatch[1], isPage)}</li>`);
                continue;
            }

            const bqMatch = line.match(/^\s*&gt;\s*(.*)$/);
            if (bqMatch) {
                flushParagraph();
                flushList();
                const content = formatInline(bqMatch[1], isPage);
                out.push(isPage
                    ? `<blockquote class="border-l-2 border-line pl-3 my-2 text-sub italic">${content}</blockquote>`
                    : `<blockquote class="tongan-blockquote">${content}</blockquote>`);
                continue;
            }

            if (/^\s*---+\s*$/.test(trimmed)) {
                flushParagraph();
                flushList();
                out.push(isPage ? '<hr class="border-0 border-t border-line my-3" />' : '<hr class="tongan-hr" />');
                continue;
            }

            flushList();
            paragraphLines.push(line);
        }

        flushParagraph();
        flushList();
        return out.join("");
    }

    function attachCursor(html, cursorHtml) {
        if (!html) return cursorHtml;
        const targets = ["</p>", "</li>", "</blockquote>", "</h2>", "</h3>", "</h4>", "</code>"];
        let bestIdx = -1;
        for (let i = 0; i < targets.length; i++) {
            const idx = html.lastIndexOf(targets[i]);
            if (idx > bestIdx) bestIdx = idx;
        }
        if (bestIdx !== -1) {
            return html.slice(0, bestIdx) + cursorHtml + html.slice(bestIdx);
        }
        return html + cursorHtml;
    }

    async function streamChat(messages, options) {
        const opts = options || {};
        const onChunk = typeof opts.onChunk === "function" ? opts.onChunk : () => {};
        const userSignal = opts.signal;

        if (!navigator.onLine) {
            const err = new Error("OFFLINE");
            err.code = "OFFLINE";
            throw err;
        }

        const internalController = new AbortController();
        let timedOut = false;
        let timer = setTimeout(() => {
            timedOut = true;
            internalController.abort();
        }, 25000);

        function onUserAbort() {
            clearTimeout(timer);
            internalController.abort();
        }
        if (userSignal) {
            if (userSignal.aborted) {
                clearTimeout(timer);
                const err = new Error("Aborted");
                err.name = "AbortError";
                throw err;
            }
            userSignal.addEventListener("abort", onUserAbort, { once: true });
        }

        function resetTimer() {
            clearTimeout(timer);
            timer = setTimeout(() => {
                timedOut = true;
                internalController.abort();
            }, 20000);
        }

        try {
            const res = await fetch(API_ENDPOINT, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                signal: internalController.signal,
                body: JSON.stringify({ messages: messages.slice(-6) })
            });

            if (!res.ok) {
                let serverMsg = "";
                try {
                    const errData = await res.json();
                    if (errData && typeof errData.error === "string") serverMsg = errData.error;
                } catch (e) {}
                const err = new Error(serverMsg || `Request failed (${res.status})`);
                err.status = res.status;
                if (serverMsg) err.userMessage = serverMsg;
                throw err;
            }

            if (!res.body || typeof res.body.getReader !== "function") {
                throw new Error("Streaming unsupported");
            }

            const reader = res.body.getReader();
            const decoder = new TextDecoder("utf-8");
            let buffer = "";

            function handleLine(line) {
                if (!line.startsWith("data: ")) return;
                const dataStr = line.slice(6).trim();
                if (!dataStr || dataStr === "[DONE]") return;

                let parsed = null;
                try {
                    parsed = JSON.parse(dataStr);
                } catch (e) {
                    return;
                }

                if (parsed && typeof parsed.error === "string" && parsed.error) {
                    const err = new Error(parsed.error);
                    err.userMessage = parsed.error;
                    throw err;
                }
                if (parsed && typeof parsed.text === "string" && parsed.text) {
                    onChunk(parsed.text);
                }
            }

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                resetTimer();
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split("\n");
                buffer = lines.pop() || "";
                for (let i = 0; i < lines.length; i++) {
                    handleLine(lines[i].trim());
                }
            }

            clearTimeout(timer);
            buffer += decoder.decode();
            if (buffer && buffer.trim()) {
                handleLine(buffer.trim());
            }
        } catch (err) {
            if (timedOut) {
                const timeoutErr = new Error("TIMEOUT");
                timeoutErr.code = "TIMEOUT";
                throw timeoutErr;
            }
            throw err;
        } finally {
            clearTimeout(timer);
            if (userSignal) {
                userSignal.removeEventListener("abort", onUserAbort);
            }
        }
    }

    function formatError(err) {
        if (!navigator.onLine || (err && err.code === "OFFLINE")) {
            return "It looks like you're offline. Please check your internet connection and try again :(";
        }
        if (err && err.code === "TIMEOUT") {
            return "The request timed out. Please try sending your message again in a moment :(";
        }
        if (err && err.userMessage) {
            return err.userMessage;
        }
        return "I couldn't reach the AI service right now :( Please try again in a moment, or reach out to me directly on Telegram [@tonganwashere](https://t.me/tonganwashere).";
    }

    window.TonganChat = {
        API_ENDPOINT,
        WELCOME_MESSAGE,
        SUGGESTED_QUESTIONS,
        MAX_INPUT_LENGTH,
        FALLBACK_EMPTY_REPLY,
        loadHistory,
        saveHistory,
        escapeHtml,
        renderMarkdown,
        attachCursor,
        streamChat,
        formatError
    };
})();