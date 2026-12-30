(function () {
    "use strict";

    function init() {
        const toggle = document.getElementById("theme-toggle");
        const sunIcon = document.getElementById("icon-sun");
        const moonIcon = document.getElementById("icon-moon");
        if (!toggle || !sunIcon || !moonIcon) return;

        let spamCount = 0;
        let lastClick = 0;

        function updateUI() {
            const isDark = document.documentElement.classList.contains("dark");
            sunIcon.classList.toggle("hidden", isDark);
            moonIcon.classList.toggle("hidden", !isDark);
            toggle.setAttribute("aria-pressed", String(isDark));
            toggle.title = isDark ? "Switch to light mode (lmao)" : "Switch to dark mode";
        }

        updateUI();

        toggle.addEventListener("click", () => {
            const now = Date.now();
            spamCount = (now - lastClick < 1500) ? spamCount + 1 : 1;
            lastClick = now;
            const isDark = document.documentElement.classList.toggle("dark");
            try {
                localStorage.setItem("theme", isDark ? "dark" : "light");
            } catch (e) {}
            updateUI();
            if (spamCount >= 6) {
                window.dispatchEvent(new CustomEvent("theme:spam"));
            }
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();