(function () {
    "use strict";

    function initMediaViewer() {
        const galleryButtons = document.querySelectorAll("#media-gallery button");
        if (!galleryButtons.length) return;

        let mediaViewer = document.getElementById("media-viewer");
        if (!mediaViewer) {
            mediaViewer = document.createElement("div");
            mediaViewer.id = "media-viewer";
            mediaViewer.setAttribute("role", "dialog");
            mediaViewer.setAttribute("aria-modal", "true");
            mediaViewer.setAttribute("aria-labelledby", "viewer-label");
            mediaViewer.className = "fixed inset-0 z-[10050] px-6 py-8 sm:px-10 sm:py-10";
            mediaViewer.tabIndex = -1;
            mediaViewer.style.backgroundColor = "rgba(0, 0, 0, 0.85)";
            mediaViewer.hidden = true;
            mediaViewer.innerHTML = `
                <button type="button" id="viewer-close" aria-label="Close viewer"
                    class="absolute right-4 top-4 sm:right-5 sm:top-5 z-20 inline-flex items-center justify-center h-11 w-11 text-lg text-white/80 hover:text-white transition-colors duration-150 cursor-pointer">
                    ✕
                </button>
                <button type="button" id="viewer-prev" aria-label="Previous media"
                    class="absolute left-2 sm:left-5 top-1/2 z-20 inline-flex items-center justify-center h-11 w-11 -translate-y-1/2 text-2xl text-white/80 hover:text-white transition-colors duration-150 cursor-pointer">
                    ←
                </button>
                <button type="button" id="viewer-next" aria-label="Next media"
                    class="absolute right-2 sm:right-5 top-1/2 z-20 inline-flex items-center justify-center h-11 w-11 -translate-y-1/2 text-2xl text-white/80 hover:text-white transition-colors duration-150 cursor-pointer">
                    →
                </button>
                <div class="mx-auto flex h-full max-w-6xl items-center justify-center">
                    <div class="relative flex w-full flex-col items-center justify-center">
                        <div id="viewer-frame" class="flex min-h-[200px] w-full items-center justify-center overflow-hidden"></div>
                        <p id="viewer-label" aria-live="polite" class="mt-4 text-center text-base text-white"></p>
                    </div>
                </div>
            `;
            document.body.appendChild(mediaViewer);
        }

        const viewerFrame = document.getElementById("viewer-frame");
        const viewerLabel = document.getElementById("viewer-label");
        const closeBtn = document.getElementById("viewer-close");
        const prevBtn = document.getElementById("viewer-prev");
        const nextBtn = document.getElementById("viewer-next");
        if (!viewerFrame || !viewerLabel) return;

        const mediaItems = Array.from(galleryButtons).map((button, index) => {
            const media = button.querySelector("img, video");
            const type = media && media.tagName.toLowerCase() === "video" ? "video" : "image";
            const label = button.dataset.label
                || media?.getAttribute("alt")
                || media?.getAttribute("aria-label")
                || `Media ${index + 1}`;

            return {
                type,
                src: media?.getAttribute("src") || "",
                poster: media?.getAttribute("poster") || "",
                label,
            };
        });

        const hasMultiple = mediaItems.length > 1;
        if (prevBtn) prevBtn.hidden = !hasMultiple;
        if (nextBtn) nextBtn.hidden = !hasMultiple;

        let activeMediaIndex = 0;
        let lastFocusedTrigger = null;
        let prevOverflow = "";
        let inertSnapshot = [];
        let touchStartX = null;
        let touchStartY = null;

        function stopActiveVideo() {
            const activeVideo = viewerFrame.querySelector("video");
            if (!activeVideo) return;
            activeVideo.pause();
            activeVideo.removeAttribute("src");
            activeVideo.load();
        }

        function setBackgroundInert(enable) {
            if (enable) {
                inertSnapshot = ["site-header", "main-content", "site-footer", "tongan-assistant-root", "search-modal"]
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

        function renderViewer(index) {
            stopActiveVideo();

            const item = mediaItems[index];
            activeMediaIndex = index;
            viewerFrame.innerHTML = "";
            viewerLabel.textContent = item.label;

            if (item.type === "video") {
                const video = document.createElement("video");
                video.src = item.src;
                video.setAttribute("aria-label", item.label);
                if (item.poster) video.poster = item.poster;
                video.controls = true;
                video.playsInline = true;
                video.preload = "metadata";
                video.className = "max-h-[82vh] sm:max-h-[86vh] w-auto max-w-full rounded-lg";
                viewerFrame.appendChild(video);
                return;
            }

            const image = document.createElement("img");
            image.src = item.src;
            image.alt = item.label;
            image.className = "max-h-[82vh] sm:max-h-[86vh] w-auto max-w-full rounded-lg";
            viewerFrame.appendChild(image);
        }

        function openViewerAt(index, trigger) {
            if (!mediaViewer.hidden) return;
            lastFocusedTrigger = trigger || document.activeElement;
            renderViewer(index);
            prevOverflow = document.body.style.overflow;
            document.body.style.overflow = "hidden";
            setBackgroundInert(true);
            mediaViewer.hidden = false;
            mediaViewer.focus();
        }

        function closeViewer() {
            if (mediaViewer.hidden) return;
            stopActiveVideo();
            mediaViewer.hidden = true;
            viewerFrame.innerHTML = "";
            document.body.style.overflow = prevOverflow;
            setBackgroundInert(false);

            if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === "function" && lastFocusedTrigger.isConnected) {
                lastFocusedTrigger.focus();
            }
            lastFocusedTrigger = null;
        }

        function moveViewer(direction) {
            if (!hasMultiple) return;
            const total = mediaItems.length;
            renderViewer((activeMediaIndex + direction + total) % total);
        }

        galleryButtons.forEach((button, index) => {
            button.addEventListener("click", () => openViewerAt(index, button));
        });

        closeBtn?.addEventListener("click", closeViewer);
        prevBtn?.addEventListener("click", () => moveViewer(-1));
        nextBtn?.addEventListener("click", () => moveViewer(1));

        mediaViewer.addEventListener("click", (event) => {
            if (!(event.target instanceof Element)) return;
            if (!event.target.closest("#viewer-frame img, #viewer-frame video, button, #viewer-label")) {
                closeViewer();
            }
        });

        if (hasMultiple) {
            mediaViewer.addEventListener("touchstart", (event) => {
                if (mediaViewer.hidden || event.touches.length !== 1) {
                    touchStartX = null;
                    return;
                }
                if (event.target instanceof Element && event.target.closest("video, button")) {
                    touchStartX = null;
                    return;
                }
                touchStartX = event.touches[0].clientX;
                touchStartY = event.touches[0].clientY;
            }, { passive: true });

            mediaViewer.addEventListener("touchend", (event) => {
                if (touchStartX === null || !event.changedTouches.length) return;
                const dx = event.changedTouches[0].clientX - touchStartX;
                const dy = event.changedTouches[0].clientY - touchStartY;
                touchStartX = null;
                touchStartY = null;
                if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                    moveViewer(dx < 0 ? 1 : -1);
                }
            }, { passive: true });
        }

        // capture phase prevents native video controls from swallowing escape
        window.addEventListener("keydown", (event) => {
            if (mediaViewer.hidden) return;

            if (event.key === "Escape") {
                if (document.fullscreenElement) return;
                event.preventDefault();
                event.stopPropagation();
                closeViewer();
                return;
            }

            if (event.key === "Tab") {
                const focusables = mediaViewer.querySelectorAll('button:not([disabled]):not([hidden]), [tabindex]:not([tabindex="-1"]), video[controls]');
                if (focusables.length > 0) {
                    const first = focusables[0];
                    const last = focusables[focusables.length - 1];
                    if (event.shiftKey) {
                        if (document.activeElement === first || document.activeElement === mediaViewer) {
                            event.preventDefault();
                            last.focus();
                        }
                    } else if (document.activeElement === last) {
                        event.preventDefault();
                        first.focus();
                    }
                }
                return;
            }

            const isVideoActive = document.activeElement?.tagName === "VIDEO" || event.target?.tagName === "VIDEO";
            if (isVideoActive) return;

            if (event.key === "ArrowLeft") {
                event.preventDefault();
                moveViewer(-1);
            } else if (event.key === "ArrowRight") {
                event.preventDefault();
                moveViewer(1);
            } else if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
                if (event.target instanceof Element && event.target.tagName === "BUTTON") return;
                event.preventDefault();
                moveViewer(1);
            }
        }, true);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initMediaViewer);
    } else {
        initMediaViewer();
    }
})();