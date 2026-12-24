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


// Header: product search. An icon button that expands into a text field,
// with a list of matching products under it as you type (by name or
// category). On products.html the grid also filters as you type (the page
// listens for 'productSearch'); on other pages Enter opens
// products.html?q=... and choosing a product opens products.html?product=id.
(() => {
    const nav = document.querySelector('.header nav');
    if (!nav) return;

    const MAX_SUGGESTIONS = 6;
    const onProductsPage = !!document.getElementById('product-grid');
    const initialQuery = onProductsPage
        ? (new URLSearchParams(window.location.search).get('q') || '').trim()
        : '';

    const form = document.createElement('form');
    form.className = 'nav-search';
    form.setAttribute('role', 'search');
    form.action = 'products.html';
    form.method = 'get';
    form.innerHTML = `
        <input type="search" name="q" id="nav-search-input" class="nav-search-input"
            placeholder="Search products" aria-label="Search products" autocomplete="off" tabindex="-1"
            role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="nav-search-results">
        <button type="button" class="nav-search-toggle" aria-label="Search products"
            aria-controls="nav-search-input" aria-expanded="false">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7"></circle>
                <line x1="20" y1="20" x2="16.65" y2="16.65"></line>
            </svg>
        </button>
        <div class="nav-search-panel" hidden>
            <ul class="nav-search-results" id="nav-search-results" role="listbox" aria-label="Matching products"></ul>
            <p class="nav-search-status" aria-live="polite"></p>
            <a class="nav-search-all" href="products.html"></a>
        </div>`;

    // Before the mobile menu button, after the links.
    nav.insertBefore(form, nav.querySelector('.nav-toggle'));

    const header = nav.closest('.header');
    const input = form.querySelector('.nav-search-input');
    const button = form.querySelector('.nav-search-toggle');
    const panel = form.querySelector('.nav-search-panel');
    const list = form.querySelector('.nav-search-results');
    const status = form.querySelector('.nav-search-status');
    const allLink = form.querySelector('.nav-search-all');

    // Loaded the first time the search opens.
    let searchModule = null;
    let loading = null;
    let products = null;
    let loadFailed = false;
    let activeIndex = -1;
    let shown = [];

    function ensureProducts() {
        if (products || loading) return;
        loadFailed = false;
        loading = import('./product-search.js')
            .then(mod => mod.loadProducts().then(items => {
                products = items;
                searchModule = mod;
                renderSuggestions();
            }))
            .catch(error => {
                console.error('Product search could not load products:', error);
                loadFailed = true;
                renderSuggestions();
            })
            .finally(() => { loading = null; });
    }

    const productUrl = product => `products.html?product=${encodeURIComponent(product.id)}`;
    const resultsUrl = query => `products.html?q=${encodeURIComponent(query)}`;

    // The product name with the typed text in bold.
    function highlighted(text, query) {
        const span = document.createElement('span');
        span.className = 'nav-search-name';
        const at = text.toLowerCase().indexOf(query.toLowerCase());
        if (at < 0 || !query) {
            span.textContent = text;
        } else {
            span.append(text.slice(0, at));
            const mark = document.createElement('mark');
            mark.textContent = text.slice(at, at + query.length);
            span.append(mark, text.slice(at + query.length));
        }
        return span;
    }

    function setActive(index) {
        const items = list.querySelectorAll('.nav-search-result');
        activeIndex = items.length ? (index + items.length) % items.length : -1;
        items.forEach((item, i) => item.setAttribute('aria-selected', String(i === activeIndex)));
        if (activeIndex >= 0) {
            input.setAttribute('aria-activedescendant', items[activeIndex].id);
            items[activeIndex].scrollIntoView({ block: 'nearest' });
        } else {
            input.removeAttribute('aria-activedescendant');
        }
    }

    function showPanel(show) {
        panel.hidden = !show;
        input.setAttribute('aria-expanded', String(show));
        if (!show) setActive(-1);
    }

    function renderSuggestions() {
        const query = input.value.trim();
        list.innerHTML = '';
        shown = [];
        activeIndex = -1;
        input.removeAttribute('aria-activedescendant');

        if (!query || !form.classList.contains('is-open')) {
            showPanel(false);
            return;
        }

        showPanel(true);
        allLink.hidden = true;

        if (loadFailed) {
            status.textContent = 'Search is unavailable right now. Press Enter to search the product page.';
            return;
        }
        if (!products) {
            status.textContent = 'Loading products…';
            ensureProducts();
            return;
        }

        const matches = searchModule.rankMatches(products, query);
        shown = matches.slice(0, MAX_SUGGESTIONS);

        if (!matches.length) {
            status.textContent = `No products match "${query}".`;
            return;
        }

        status.textContent = matches.length > shown.length
            ? `Showing ${shown.length} of ${matches.length} matches`
            : `${matches.length} ${matches.length === 1 ? 'match' : 'matches'}`;

        shown.forEach((product, i) => {
            const li = document.createElement('li');
            li.className = 'nav-search-result';
            li.id = `nav-search-result-${i}`;
            li.setAttribute('role', 'option');
            li.setAttribute('aria-selected', 'false');

            const thumb = document.createElement('span');
            thumb.className = 'nav-search-thumb';
            const src = searchModule.thumbnailUrl(product);
            if (src) {
                const img = document.createElement('img');
                img.src = src;
                img.alt = '';
                img.decoding = 'async';
                thumb.appendChild(img);
            }

            const text = document.createElement('span');
            text.className = 'nav-search-text';
            text.appendChild(highlighted(String(product.name || 'Unnamed Product'), query));
            const category = searchModule.categoryLabel(product);
            if (category) {
                const cat = document.createElement('span');
                cat.className = 'nav-search-category';
                cat.textContent = category;
                text.appendChild(cat);
            }

            li.append(thumb, text);
            // mousedown, so the field keeps focus and the panel stays open.
            li.addEventListener('mousedown', e => e.preventDefault());
            li.addEventListener('click', () => chooseProduct(product));
            li.addEventListener('mousemove', () => { if (activeIndex !== i) setActive(i); });
            list.appendChild(li);
        });

        if (onProductsPage) return; // the grid below already shows every match
        allLink.hidden = false;
        allLink.href = resultsUrl(query);
        allLink.textContent = `See all ${matches.length} ${matches.length === 1 ? 'result' : 'results'} →`;
    }

    function chooseProduct(product) {
        if (onProductsPage) {
            showPanel(false);
            window.dispatchEvent(new CustomEvent('productOpen', { detail: { id: product.id } }));
        } else {
            window.location.href = productUrl(product);
        }
    }

    const setOpen = (open, focus = true) => {
        form.classList.toggle('is-open', open);
        header?.classList.toggle('search-open', open);
        button.setAttribute('aria-expanded', String(open));
        input.tabIndex = open ? 0 : -1;
        if (open) {
            ensureProducts();
            if (focus) input.focus();
        } else {
            showPanel(false);
        }
    };

    const sendQuery = () => {
        if (!onProductsPage) return;
        const query = input.value.trim();
        window.dispatchEvent(new CustomEvent('productSearch', { detail: { query } }));
        const url = new URL(window.location.href);
        if (query) url.searchParams.set('q', query); else url.searchParams.delete('q');
        url.searchParams.delete('product');
        history.replaceState(null, '', url);
    };

    button.addEventListener('click', () => {
        if (!form.classList.contains('is-open')) {
            setOpen(true);
        } else if (input.value.trim()) {
            form.requestSubmit();
        } else {
            setOpen(false);
        }
    });

    form.addEventListener('submit', (e) => {
        if (activeIndex >= 0 && shown[activeIndex]) {
            e.preventDefault();
            chooseProduct(shown[activeIndex]);
            return;
        }
        if (!input.value.trim()) {
            e.preventDefault();
            input.focus();
            return;
        }
        if (onProductsPage) {
            e.preventDefault();
            sendQuery();
            showPanel(false);
            input.blur();
        }
    });

    input.addEventListener('input', () => {
        renderSuggestions();
        sendQuery();
    });

    input.addEventListener('focus', renderSuggestions);

    input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            if (panel.hidden) renderSuggestions();
            if (!shown.length) return;
            e.preventDefault();
            const step = e.key === 'ArrowDown' ? 1 : -1;
            setActive(activeIndex < 0 && step < 0 ? shown.length - 1 : activeIndex + step);
            return;
        }
        if (e.key !== 'Escape') return;
        e.stopPropagation();
        if (!panel.hidden) {
            showPanel(false);
            return;
        }
        if (input.value) {
            input.value = '';
            sendQuery();
        }
        setOpen(false);
        button.focus();
    });

    // Leaving the search hides the list, and closes the field if it is empty.
    form.addEventListener('focusout', () => {
        setTimeout(() => {
            if (form.contains(document.activeElement)) return;
            showPanel(false);
            if (!input.value.trim()) setOpen(false, false);
        }, 0);
    });

    if (initialQuery) {
        input.value = initialQuery;
        setOpen(true, false);
    }
})();
