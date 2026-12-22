document.addEventListener('DOMContentLoaded', () => {
    // UI Logic for Sidebar and Navigation
    initializeUI();
    initializeHiddenAdminAccess();

    function initializeUI() {
        // --- Sidebar Category Toggles ---
        const categoryLinks = document.querySelectorAll('.category-list > li > .category-link');

        categoryLinks.forEach(link => {
            const subMenu = link.nextElementSibling;

            if (subMenu && subMenu.tagName === 'UL') {
                link.classList.add('has-children');

                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    const parentLi = link.parentElement;

                    // Toggle the expanded class
                    parentLi.classList.toggle('expanded');

                    // Manage Active State
                    const allCategoryLinks = document.querySelectorAll('.category-list > li > .category-link');
                    allCategoryLinks.forEach(l => l.classList.remove('active'));
                    link.classList.add('active');

                    // Update page title/subtitle if on products page
                    const categoryText = link.textContent.trim();
                    const pageTitle = document.getElementById('page-title');
                    const pageSubtitle = document.getElementById('page-subtitle');

                    if (pageTitle) pageTitle.textContent = categoryText;
                    if (pageSubtitle) pageSubtitle.textContent = `Showing all items in ${categoryText}`;

                    // Dispatch a custom event for the products module to listen to
                    window.dispatchEvent(new CustomEvent('categoryFilter', { detail: { category: link.dataset.category || categoryText } }));
                });
            }
        });

        // Handle subcategory clicks
        const subCategoryLinks = document.querySelectorAll('.category-list ul .category-link');
        const pageTitle = document.getElementById('page-title');
        const pageSubtitle = document.getElementById('page-subtitle');

        subCategoryLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();

                const subCategoryText = link.textContent;
                const parentCategoryLink = link.closest('ul').previousElementSibling;
                const parentCategoryText = parentCategoryLink.textContent.trim();

                if (pageTitle) pageTitle.textContent = `${parentCategoryText} / ${subCategoryText}`;
                if (pageSubtitle) pageSubtitle.textContent = `Showing results for ${subCategoryText}`;
                
                // Dispatch event for subcategory filter
                window.dispatchEvent(new CustomEvent('subcategoryFilter', { detail: { subcategory: subCategoryText, category: parentCategoryLink.dataset.category || parentCategoryText } }));
            });
        });

        // Handle "All Products" click
        const allProductsLink = document.getElementById('all-products-link');
        if (allProductsLink) {
            allProductsLink.addEventListener('click', (e) => {
                e.preventDefault();

                const allCategoryLinks = document.querySelectorAll('.category-list > li > .category-link');
                allCategoryLinks.forEach(l => l.classList.remove('active'));

                const allCheckboxes = document.querySelectorAll('.category-checkbox input[type="checkbox"]');
                allCheckboxes.forEach(cb => cb.checked = false);

                if (pageTitle) pageTitle.textContent = 'All Products';
                if (pageSubtitle) pageSubtitle.textContent = 'Showing all items';

                window.dispatchEvent(new CustomEvent('clearFilters'));
            });
        }
    }

    function initializeHiddenAdminAccess() {
        // showprod.html sends anyone who is not signed in to login.html.
        const openAdmin = () => {
            window.location.href = 'showprod.html';
        };

        // Hidden keyboard shortcuts:
        // - Ctrl + Shift + A (Windows/Linux)
        // - Cmd + Shift + A (Mac)
        window.addEventListener('keydown', (e) => {
            const isAKey = e.code === 'KeyA';
            const combo1 = e.ctrlKey && e.shiftKey && isAKey;
            const combo2 = e.metaKey && e.shiftKey && isAKey;
            if (combo1 || combo2) {
                e.preventDefault();
                openAdmin();
            }
        });

        // Hidden logo trigger: 5 clicks within 4 seconds
        const logoLink = document.querySelector('.logo');
        if (!logoLink) return;

        let logoClickCount = 0;
        let firstClickAt = 0;
        let clickTimer = null;
        const requiredClicks = 5;
        const windowMs = 4000;

        logoLink.addEventListener('click', (e) => {
            const now = Date.now();
            if (!firstClickAt || (now - firstClickAt) > windowMs) {
                firstClickAt = now;
                logoClickCount = 0;
            }

            // Pause normal navigation while we detect the hidden click sequence.
            e.preventDefault();
            logoClickCount += 1;
            if (logoClickCount >= requiredClicks) {
                openAdmin();
                logoClickCount = 0;
                firstClickAt = 0;
                if (clickTimer) {
                    clearTimeout(clickTimer);
                    clickTimer = null;
                }
                return;
            }

            if (clickTimer) clearTimeout(clickTimer);
            clickTimer = setTimeout(() => {
                // If sequence was not completed, continue normal logo behavior.
                window.location.href = logoLink.getAttribute('href') || 'index.html';
            }, 500);
        });
    }
});


// Header: solid background once the page scrolls (homepage overlay header),
// and a menu button for small screens.
(() => {
    const header = document.querySelector('.header');
    if (!header) return;

    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const nav = header.querySelector('nav');
    const links = header.querySelector('.nav-links');
    if (!nav || !links) return;
    links.id = links.id || 'site-menu';

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'nav-toggle';
    toggle.setAttribute('aria-label', 'Menu');
    toggle.setAttribute('aria-controls', links.id);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = '<span></span>';
    nav.appendChild(toggle);

    const setOpen = (open) => {
        header.classList.toggle('nav-open', open);
        toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', () => setOpen(!header.classList.contains('nav-open')));
    links.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
})();
