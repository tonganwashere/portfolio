(function () {
    "use strict";

    function initReveal() {
        const els = document.querySelectorAll(".reveal");
        if (!els.length) return;

        const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reducedMotion || !("IntersectionObserver" in window)) {
            els.forEach(function (el) {
                el.classList.add("reveal-visible");
            });
            return;
        }

        const observer = new IntersectionObserver(function (entries, obs) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    obs.unobserve(entry.target);
                    requestAnimationFrame(function () {
                        entry.target.classList.add("reveal-visible");
                    });
                }
            });
        }, {
            threshold: 0.01,
            rootMargin: "0px"
        });

        els.forEach(function (el) {
            observer.observe(el);
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initReveal);
    } else {
        initReveal();
    }
})();