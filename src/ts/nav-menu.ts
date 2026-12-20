(function() {
    function init(): void {
        const nav = document.querySelector('nav.main-nav') as HTMLElement | null;
        if (!nav) return;
        const list = nav.querySelector('ul');
        if (!list) return;

        const navEl = nav;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'main-nav-toggle';
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', 'main-nav-list');
        btn.setAttribute('aria-label', 'Toggle navigation menu');
        btn.innerHTML = '<i class="fa-solid fa-bars" aria-hidden="true"></i><span>MENU</span>';
        list.id = 'main-nav-list';
        navEl.insertBefore(btn, list);

        // Mobile: quick links share the menu-button row. Desktop: keep them centered below the nav.
        const quickBar = navEl.parentElement ? navEl.parentElement.querySelector(':scope > .quick-bar') : null;
        const mobileNav = window.matchMedia('(max-width: 900px)');
        if (quickBar) {
            quickBar.querySelectorAll<HTMLAnchorElement>('.quick-bar-btn').forEach(function(link: HTMLAnchorElement): void {
                const label = link.querySelector('span') ? (link.querySelector('span') as HTMLElement).textContent?.trim() : '';
                if (label && !link.getAttribute('aria-label')) link.setAttribute('aria-label', label);
                if (label && !link.title) link.title = label;
            });
        }
        function placeQuickBar(mobile: boolean): void {
            if (!quickBar) return;
            if (mobile) navEl.insertBefore(quickBar, list);
            else if (navEl.parentElement) navEl.parentElement.insertBefore(quickBar, navEl.nextSibling);
        }
        placeQuickBar(mobileNav.matches);
        if (typeof mobileNav.addEventListener === 'function') mobileNav.addEventListener('change', function(event: MediaQueryListEvent): void {
            placeQuickBar(event.matches);
        });
        navEl.classList.add('nav-menu-ready');

        function setOpen(open: boolean): void {
            navEl.classList.toggle('nav-open', open);
            btn.setAttribute('aria-expanded', String(open));
        }

        btn.addEventListener('click', function(): void {
            setOpen(!navEl.classList.contains('nav-open'));
        });

        document.addEventListener('keydown', function(event: KeyboardEvent): void {
            if (event.key === 'Escape' && navEl.classList.contains('nav-open')) {
                setOpen(false);
                btn.focus();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
