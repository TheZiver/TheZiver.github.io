"use strict";
(function () {
    const DATA_URL = "https://gist.githubusercontent.com/TheZiver/9fdd3f8c495098ffa0beceece373d382/raw";
    const FALLBACK = 'images/fish_known.png';
    const CACHE_TTL = 30 * 60 * 1000;
    const CONSENT_KEY = 'aquarium-fish-consent';
    const MAX_FISH_OTHER_PAGES = 24;
    let fish = [];
    let animId = null;
    let cache = null;
    let cacheTime = 0;
    function rand(max) { return Math.random() * max; }
    function status(tags) {
        if (!tags || !Array.isArray(tags))
            return 'FISH_KNOWN';
        if (tags.includes('FISH_VERIFIED'))
            return 'FISH_VERIFIED';
        if (tags.includes('FISH_CERTIFIED'))
            return 'FISH_CERTIFIED';
        if (tags.includes('FISH'))
            return 'FISH';
        if (tags.includes('SYSTEM'))
            return 'SYSTEM';
        return 'FISH_KNOWN';
    }
    function size(s) {
        if (s === 'FISH_VERIFIED' || s === 'SYSTEM')
            return 'size-large';
        if (s === 'FISH_CERTIFIED')
            return 'size-medium';
        return 'size-small';
    }
    async function fetchGroups() {
        const now = Date.now();
        if (cache && cache.length && now - cacheTime < CACHE_TTL)
            return cache;
        try {
            const r = await fetch(DATA_URL);
            if (!r.ok)
                return [];
            const d = await r.json();
            cache = d.community_groups || [];
            cacheTime = now;
            return cache;
        }
        catch {
            return [];
        }
    }
    async function spawn(container) {
        container.innerHTML = '';
        fish = [];
        const groups = await fetchGroups();
        const allWithIcons = groups.filter(function (g) { return Boolean(g.icon_url); });
        const aquarium = document.body.classList.contains('theme-aquarium');
        const shown = aquarium ? allWithIcons : allWithIcons.slice(0, MAX_FISH_OTHER_PAGES);
        if (!shown.length)
            return;
        const sw = window.innerWidth, sh = window.innerHeight;
        const cols = Math.ceil(Math.sqrt(shown.length * (sw / sh)));
        const cw = sw / cols, ch = sh / Math.ceil(shown.length / cols);
        shown.forEach(function (g, i) {
            const el = document.createElement('img');
            el.className = 'swimming-image';
            el.alt = '＜＞＜';
            el.src = g.icon_url || FALLBACK;
            el.onerror = function () { this.src = FALLBACK; this.onerror = null; };
            const s = status(g.tags);
            el.classList.add(size(s));
            el.classList.add('status-' + s.toLowerCase());
            const px = (i % cols) * cw + rand(cw * 0.7);
            const py = Math.floor(i / cols) * ch + rand(ch * 0.7);
            el.style.transform = 'translate3d(' + px + 'px, ' + py + 'px, 0)';
            container.appendChild(el);
            fish.push({
                el: el,
                x: px,
                y: py,
                sx: 0.3 + rand(0.4),
                sy: 0.2 + rand(0.3),
                dx: rand(1) > 0.5 ? 1 : -1,
                dy: rand(1) > 0.5 ? 1 : -1,
                wo: i * 1.5 + rand(5),
                w: 60,
                h: 60
            });
        });
        // Measure once after appending instead of every animation frame.
        fish.forEach(function (f) {
            f.w = f.el.offsetWidth || 60;
            f.h = f.el.offsetHeight || 60;
        });
    }
    function tick() {
        if (!fish.length) {
            animId = null;
            return;
        }
        if (document.hidden) {
            if (animId !== null) {
                cancelAnimationFrame(animId);
            }
            animId = null;
            return;
        }
        const t = Date.now() / 1000;
        const sw = window.innerWidth, sh = window.innerHeight;
        for (let i = 0; i < fish.length; i++) {
            const f = fish[i];
            let x = f.x;
            let y = f.y;
            let dx = f.dx;
            let dy = f.dy;
            x += dx * f.sx + (dx * Math.sin((t + f.wo + 2) * 0.5) * 0.2);
            y += dy * f.sy + (Math.sin((t + f.wo) * 0.3) * 1.0);
            // Wrap only in the direction of travel and land on the far edge.
            if (dx > 0 && x > sw) {
                x = -f.w;
                y += rand(40) - 20;
            }
            else if (dx < 0 && x < -f.w) {
                x = sw;
                y += rand(40) - 20;
            }
            // Aim the fish inward on contact so it cannot stick to the edges.
            if (y < 0) {
                y = 0;
                dy = 1;
            }
            else if (y > sh - f.h) {
                y = sh - f.h;
                dy = -1;
            }
            if (rand(1) < 0.001)
                dx *= -1;
            if (rand(1) < 0.001)
                dy *= -1;
            f.x = x;
            f.y = y;
            f.dx = dx;
            f.dy = dy;
            f.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px, 0) scaleX(' + (dx > 0 ? '1' : '-1') + ') rotate(' + (Math.sin(t + f.wo) * 3).toFixed(2) + 'deg)';
        }
        animId = requestAnimationFrame(tick);
    }
    function getContainer() {
        let c = document.getElementById('swimming-images-background');
        if (!c) {
            c = document.createElement('div');
            c.id = 'swimming-images-background';
            c.className = 'swimming-images-container';
            const body = document.body;
            body.insertBefore(c, body.firstChild);
        }
        return c;
    }
    function start(container) {
        spawn(container).then(function () {
            if (animId !== null)
                cancelAnimationFrame(animId);
            tick();
        });
    }
    function hasConsent() {
        try {
            return window.sessionStorage.getItem(CONSENT_KEY) === '1';
        }
        catch {
            return false;
        }
    }
    function rememberConsent() {
        try {
            window.sessionStorage.setItem(CONSENT_KEY, '1');
        }
        catch { /* ignore */ }
    }
    // Mobile-only warning: the aquarium downloads image data.
    function showConsent() {
        return new Promise(function (resolve) {
            const overlay = document.createElement('div');
            overlay.className = 'fish-consent-overlay';
            overlay.innerHTML =
                '<div class="fish-consent-modal" role="dialog" aria-modal="true" aria-labelledby="fish-consent-title">' +
                    '<h2 id="fish-consent-title" class="fish-consent-title">⚠️WARNING⚠️</h2>' +
                    '<p class="fish-consent-text">The aquarium loads many images. It may use a lot of mobile data and lag.</p>' +
                    '<div class="fish-consent-actions">' +
                    '<button type="button" class="fish-consent-btn fish-consent-accept">Continue</button>' +
                    '<button type="button" class="fish-consent-btn fish-consent-decline">Not now</button>' +
                    '</div>' +
                    '</div>';
            document.body.appendChild(overlay);
            document.body.classList.add('fish-consent-open');
            const accept = overlay.querySelector('.fish-consent-accept');
            const decline = overlay.querySelector('.fish-consent-decline');
            function close(result) {
                overlay.remove();
                document.body.classList.remove('fish-consent-open');
                resolve(result);
            }
            if (accept) {
                accept.addEventListener('click', function () { close(true); });
                accept.focus();
            }
            if (decline)
                decline.addEventListener('click', function () { close(false); });
        });
    }
    function showLoadButton(onClick) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fish-load-button';
        btn.textContent = 'Load the fish';
        btn.addEventListener('click', function () {
            btn.remove();
            onClick();
        });
        document.body.appendChild(btn);
    }
    function init() {
        const mobile = window.innerWidth <= 768;
        // Detect via the body class (URL may be "/aquarium" without ".html").
        const aquarium = document.body.classList.contains('theme-aquarium');
        if (mobile && !aquarium)
            return;
        const c = getContainer();
        if (mobile) {
            if (hasConsent()) {
                start(c);
                return;
            }
            showConsent().then(function (accepted) {
                if (accepted) {
                    rememberConsent();
                    start(c);
                }
                else {
                    showLoadButton(function () {
                        rememberConsent();
                        start(c);
                    });
                }
            });
            return;
        }
        start(c);
    }
    function stopAnimation() {
        if (animId !== null) {
            cancelAnimationFrame(animId);
            animId = null;
        }
        fish = [];
    }
    document.addEventListener('DOMContentLoaded', init);
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            if (animId !== null) {
                cancelAnimationFrame(animId);
                animId = null;
            }
        }
        else if (fish.length && animId === null) {
            tick();
        }
    });
    window.addEventListener('pagehide', function () {
        if (animId !== null) {
            cancelAnimationFrame(animId);
            animId = null;
        }
    });
    window.addEventListener('pageshow', function (e) {
        if (e.persisted && fish.length && animId === null) {
            tick();
        }
    });
    window.addEventListener('beforeunload', function () {
        if (animId !== null) {
            cancelAnimationFrame(animId);
            animId = null;
        }
    });
    window.__fishAnimation = {
        get isAnimating() { return animId !== null; },
        get fishCount() { return fish.length; },
        stop: stopAnimation
    };
})();
