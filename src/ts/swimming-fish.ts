(function() {
    const DATA_URL: string = "https://gist.githubusercontent.com/TheZiver/9fdd3f8c495098ffa0beceece373d382/raw";
    const FALLBACK: string = 'images/fish_known.png';
    const CACHE_TTL: number = 30 * 60 * 1000;
    const CONSENT_KEY: string = 'aquarium-fish-consent';
    const MAX_FISH_OTHER_PAGES: number = 24;

    interface MovingFish {
        el: HTMLImageElement;
        x: number;
        y: number;
        sx: number;
        sy: number;
        dx: number;
        dy: number;
        wo: number;
        w: number;
        h: number;
    }

    let fish: MovingFish[] = [];
    let animId: number | null = null;
    let cache: CommunityGroup[] | null = null;
    let cacheTime: number = 0;

    function rand(max: number): number { return Math.random() * max; }

    function status(tags?: string[]): FishStatus {
        if (!tags || !Array.isArray(tags)) return 'FISH_KNOWN';
        if (tags.includes('FISH_VERIFIED')) return 'FISH_VERIFIED';
        if (tags.includes('FISH_CERTIFIED')) return 'FISH_CERTIFIED';
        if (tags.includes('FISH')) return 'FISH';
        if (tags.includes('SYSTEM')) return 'SYSTEM';
        return 'FISH_KNOWN';
    }

    function size(s: FishStatus): string {
        if (s === 'FISH_VERIFIED' || s === 'SYSTEM') return 'size-large';
        if (s === 'FISH_CERTIFIED') return 'size-medium';
        return 'size-small';
    }

    async function fetchGroups(): Promise<CommunityGroup[]> {
        const now: number = Date.now();
        if (cache && cache.length && now - cacheTime < CACHE_TTL) return cache;
        try {
            const r: Response = await fetch(DATA_URL);
            if (!r.ok) return [];
            const d: CommunityGroupsResponse = await r.json() as CommunityGroupsResponse;
            cache = d.community_groups || [];
            cacheTime = now;
            return cache;
        } catch {
            return [];
        }
    }

    async function spawn(container: HTMLElement): Promise<void> {
        container.innerHTML = '';
        fish = [];
        const groups: CommunityGroup[] = await fetchGroups();
        const allWithIcons: CommunityGroup[] = groups.filter(function(g: CommunityGroup) { return Boolean(g.icon_url); });
        const aquarium: boolean = document.body.classList.contains('theme-aquarium');
        const shown: CommunityGroup[] = aquarium ? allWithIcons : allWithIcons.slice(0, MAX_FISH_OTHER_PAGES);
        if (!shown.length) return;

        const sw: number = window.innerWidth, sh: number = window.innerHeight;
        const cols: number = Math.ceil(Math.sqrt(shown.length * (sw / sh)));
        const cw: number = sw / cols, ch: number = sh / Math.ceil(shown.length / cols);

        shown.forEach(function(g: CommunityGroup, i: number) {
            const el: HTMLImageElement = document.createElement('img');
            el.className = 'swimming-image';
            el.alt = '＜＞＜';
            el.src = g.icon_url || FALLBACK;
            el.onerror = function(this: HTMLImageElement) { this.src = FALLBACK; this.onerror = null; };

            const s: FishStatus = status(g.tags);
            el.classList.add(size(s));
            el.classList.add('status-' + s.toLowerCase());

            const px: number = (i % cols) * cw + rand(cw * 0.7);
            const py: number = Math.floor(i / cols) * ch + rand(ch * 0.7);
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
        fish.forEach(function(f: MovingFish) {
            f.w = f.el.offsetWidth || 60;
            f.h = f.el.offsetHeight || 60;
        });
    }

    function tick(): void {
        if (!fish.length) { animId = null; return; }
        if (document.hidden) {
            if (animId !== null) { cancelAnimationFrame(animId); }
            animId = null;
            return;
        }

        const t: number = Date.now() / 1000;
        const sw: number = window.innerWidth, sh: number = window.innerHeight;

        for (let i: number = 0; i < fish.length; i++) {
            const f: MovingFish = fish[i];
            let x: number = f.x;
            let y: number = f.y;
            let dx: number = f.dx;
            let dy: number = f.dy;

            x += dx * f.sx + (dx * Math.sin((t + f.wo + 2) * 0.5) * 0.2);
            y += dy * f.sy + (Math.sin((t + f.wo) * 0.3) * 1.0);

            // Wrap only in the direction of travel and land on the far edge.
            if (dx > 0 && x > sw) { x = -f.w; y += rand(40) - 20; }
            else if (dx < 0 && x < -f.w) { x = sw; y += rand(40) - 20; }

            // Aim the fish inward on contact so it cannot stick to the edges.
            if (y < 0) { y = 0; dy = 1; }
            else if (y > sh - f.h) { y = sh - f.h; dy = -1; }
            if (rand(1) < 0.001) dx *= -1;
            if (rand(1) < 0.001) dy *= -1;

            f.x = x;
            f.y = y;
            f.dx = dx;
            f.dy = dy;
            f.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px, 0) scaleX(' + (dx > 0 ? '1' : '-1') + ') rotate(' + (Math.sin(t + f.wo) * 3).toFixed(2) + 'deg)';
        }

        animId = requestAnimationFrame(tick);
    }

    function getContainer(): HTMLElement {
        let c: HTMLElement | null = document.getElementById('swimming-images-background');
        if (!c) {
            c = document.createElement('div');
            c.id = 'swimming-images-background';
            c.className = 'swimming-images-container';
            const body: HTMLElement = document.body;
            body.insertBefore(c, body.firstChild);
        }
        return c;
    }

    function start(container: HTMLElement): void {
        spawn(container).then(function() {
            if (animId !== null) cancelAnimationFrame(animId);
            tick();
        });
    }

    function hasConsent(): boolean {
        try { return window.sessionStorage.getItem(CONSENT_KEY) === '1'; } catch { return false; }
    }

    function rememberConsent(): void {
        try { window.sessionStorage.setItem(CONSENT_KEY, '1'); } catch { /* ignore */ }
    }

    // Mobile-only warning: the aquarium downloads image data.
    function showConsent(): Promise<boolean> {
        return new Promise(function(resolve: (value: boolean) => void) {
            const overlay: HTMLDivElement = document.createElement('div');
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

            const accept: HTMLButtonElement | null = overlay.querySelector<HTMLButtonElement>('.fish-consent-accept');
            const decline: HTMLButtonElement | null = overlay.querySelector<HTMLButtonElement>('.fish-consent-decline');

            function close(result: boolean): void {
                overlay.remove();
                document.body.classList.remove('fish-consent-open');
                resolve(result);
            }

            if (accept) {
                accept.addEventListener('click', function() { close(true); });
                accept.focus();
            }
            if (decline) decline.addEventListener('click', function() { close(false); });
        });
    }

    function showLoadButton(onClick: () => void): void {
        const btn: HTMLButtonElement = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fish-load-button';
        btn.textContent = 'Load the fish';
        btn.addEventListener('click', function() {
            btn.remove();
            onClick();
        });
        document.body.appendChild(btn);
    }

    function init(): void {
        const mobile: boolean = window.innerWidth <= 768;
        // Detect via the body class (URL may be "/aquarium" without ".html").
        const aquarium: boolean = document.body.classList.contains('theme-aquarium');
        if (mobile && !aquarium) return;

        const c: HTMLElement = getContainer();

        if (mobile) {
            if (hasConsent()) {
                start(c);
                return;
            }
            showConsent().then(function(accepted: boolean) {
                if (accepted) {
                    rememberConsent();
                    start(c);
                } else {
                    showLoadButton(function() {
                        rememberConsent();
                        start(c);
                    });
                }
            });
            return;
        }

        start(c);
    }

    function stopAnimation(): void {
        if (animId !== null) {
            cancelAnimationFrame(animId);
            animId = null;
        }
        fish = [];
    }

    document.addEventListener('DOMContentLoaded', init);
    document.addEventListener('visibilitychange', function() {
        if (document.hidden) {
            if (animId !== null) {
                cancelAnimationFrame(animId);
                animId = null;
            }
        } else if (fish.length && animId === null) {
            tick();
        }
    });
    window.addEventListener('pagehide', function() {
        if (animId !== null) {
            cancelAnimationFrame(animId);
            animId = null;
        }
    });
    window.addEventListener('pageshow', function(e: PageTransitionEvent) {
        if (e.persisted && fish.length && animId === null) {
            tick();
        }
    });
    window.addEventListener('beforeunload', function() {
        if (animId !== null) {
            cancelAnimationFrame(animId);
            animId = null;
        }
    });

    window.__fishAnimation = {
        get isAnimating(): boolean { return animId !== null; },
        get fishCount(): number { return fish.length; },
        stop: stopAnimation
    };
})();
