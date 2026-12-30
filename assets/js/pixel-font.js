(function () {
    'use strict';

    var STORAGE_KEY = 'tongan_font_pixel';

    function updateButtonUI(isPixel) {
        var btn = document.getElementById('pixel-toggle');
        if (!btn) return;
        if (isPixel) {
            btn.classList.add('text-primary');
            btn.classList.remove('text-sub');
            btn.setAttribute('aria-pressed', 'true');
            btn.title = 'Switch to default font';
        } else {
            btn.classList.remove('text-primary');
            btn.classList.add('text-sub');
            btn.setAttribute('aria-pressed', 'false');
            btn.title = 'Switch to Minecraft mode';
        }
    }

    function setPixelMode(enable) {
        document.documentElement.classList.toggle('pixel', enable);
        try {
            localStorage.setItem(STORAGE_KEY, enable ? 'true' : 'false');
        } catch (e) {}

        updateButtonUI(enable);
    }

    function init() {
        var isPixel = document.documentElement.classList.contains('pixel');
        try {
            if (!isPixel && localStorage.getItem(STORAGE_KEY) === 'true') {
                isPixel = true;
                document.documentElement.classList.add('pixel');
            }
        } catch (e) {}

        var btn = document.getElementById('pixel-toggle');
        if (btn) {
            updateButtonUI(isPixel);
            btn.addEventListener('click', function () {
                var current = document.documentElement.classList.contains('pixel');
                setPixelMode(!current);
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();