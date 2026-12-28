(function () {
    "use strict";

    function init() {
        const toggle = document.getElementById("theme-toggle");
        const sunIcon = document.getElementById("icon-sun");
        const moonIcon = document.getElementById("icon-moon");
        if (!toggle || !sunIcon || !moonIcon) return;

        function updateUI() {
            const isDark = document.documentElement.classList.contains("dark");
            sunIcon.classList.toggle("hidden", isDark);
            moonIcon.classList.toggle("hidden", !isDark);
            toggle.setAttribute("aria-pressed", String(isDark));
            toggle.title = isDark ? "Switch to light mode" : "Switch to dark mode";
        }

        updateUI();

        toggle.addEventListener("click", () => {
            const isDark = document.documentElement.classList.toggle("dark");
            try {
                localStorage.setItem("theme", isDark ? "dark" : "light");
            } catch (e) {}
            updateUI();
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();