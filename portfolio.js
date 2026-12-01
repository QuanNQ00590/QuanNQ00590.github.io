/**
 * portfolio.js - FULLY SYNCED WITH INDEX.HTML
 * - Filter + Search + Sort + Game Prototype sub-genre filter + #game-prototype support
 * - Hover -> show "View Project" / "Play Project" button
 * - Click -> open link in new tab
 */

document.addEventListener('DOMContentLoaded', function () {
    const items = document.querySelectorAll('.portfolio-item');
    const filters = document.querySelectorAll('.filter-btn');
    const subfilters = document.querySelectorAll('.subfilter-btn');
    const search = document.getElementById('portfolioSearch');
    const sort = document.getElementById('portfolioSort');
    const empty = document.getElementById('emptyState');

    let activeSubgenre = 'all';

    // === HOVER + CLICK BEHAVIOR ===
    items.forEach(item => {
        const overlay = item.querySelector('.portfolio-item-overlay');
        const button = overlay?.querySelector('.btn-view-details');
        const link = item.getAttribute('data-item-link');
        const hasValidLink = link && link.trim() !== '' && link !== '#';

        if (!hasValidLink) {
            if (overlay) overlay.style.display = 'none';
            item.style.cursor = 'default';
            return;
        }

        item.style.cursor = 'pointer';

        item.addEventListener('mouseenter', () => {
            if (overlay) overlay.style.opacity = '1';
            item.style.transform = 'translateY(-6px)';
            item.style.boxShadow = '0 12px 24px rgba(0,0,0,0.15)';
        });

        item.addEventListener('mouseleave', () => {
            if (overlay) overlay.style.opacity = '0';
            item.style.transform = '';
            item.style.boxShadow = '';
        });

        item.addEventListener('click', (e) => {
            e.preventDefault();
            window.open(link, '_blank', 'noopener,noreferrer');
        });

        if (button) {
            button.addEventListener('click', (e) => {
                e.stopPropagation();
                window.open(link, '_blank', 'noopener,noreferrer');
            });
        }
    });

    // === FILTER + SEARCH + SORT ===
    filters.forEach(btn => btn.addEventListener('click', () => {
        filters.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        applyFilters();
    }));

    subfilters.forEach(btn => btn.addEventListener('click', () => {
        subfilters.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeSubgenre = btn.getAttribute('data-subfilter') || 'all';
        applyFilters();
    }));

    search?.addEventListener('input', debounce(applyFilters, 300));
    sort?.addEventListener('change', applyFilters);

    function applyFilters() {
        const activeFilterBtn = document.querySelector('.filter-btn.active');
        const filter = activeFilterBtn ? activeFilterBtn.getAttribute('data-filter') : 'all';
        const query = search?.value.trim().toLowerCase() || '';
        const order = sort?.value || 'default';

        let hasVisible = false;

        document.querySelectorAll('.portfolio-category').forEach(cat => {
            const group = cat.getAttribute('data-group');
            const grid = cat.querySelector('.portfolio-grid');
            const catItems = Array.from(grid.querySelectorAll('.portfolio-item'));
            let visibleInCat = [];

            catItems.forEach(item => {
                const rawTags = item.getAttribute('data-tags') || '';
                const tagsArray = rawTags
                    .split(',')
                    .map(t => t.trim().toLowerCase().replace(/\s+/g, '-'));

                const title = item.querySelector('.portfolio-item-title')?.textContent.toLowerCase() || '';
                const desc = item.querySelector('.portfolio-item-description')?.textContent.toLowerCase() || '';

                const matchesFilter = filter === 'all' || tagsArray.includes(filter);
                const matchesSub = group !== 'game-prototype' || activeSubgenre === 'all' || tagsArray.includes(activeSubgenre);
                const matchesSearch = !query ||
                    title.includes(query) ||
                    desc.includes(query) ||
                    tagsArray.some(tag => tag.includes(query));

                if (matchesFilter && matchesSub && matchesSearch) {
                    visibleInCat.push(item);
                }
            });

            if (order === 'title-asc') {
                visibleInCat.sort((a, b) => {
                    const A = a.querySelector('.portfolio-item-title')?.textContent || '';
                    const B = b.querySelector('.portfolio-item-title')?.textContent || '';
                    return A.localeCompare(B);
                });
            } else if (order === 'title-desc') {
                visibleInCat.sort((a, b) => {
                    const A = a.querySelector('.portfolio-item-title')?.textContent || '';
                    const B = b.querySelector('.portfolio-item-title')?.textContent || '';
                    return B.localeCompare(A);
                });
            }

            catItems.forEach(item => {
                item.style.display = visibleInCat.includes(item) ? '' : 'none';
            });

            visibleInCat.forEach((item, idx) => {
                item.style.order = idx;
                grid.appendChild(item);
            });

            const shouldShow = visibleInCat.length > 0;
            cat.style.display = shouldShow ? '' : 'none';
            if (shouldShow) hasVisible = true;
        });

        if (empty) empty.style.display = hasVisible ? 'none' : 'block';
    }

    function debounce(fn, wait) {
        let t;
        return () => { clearTimeout(t); t = setTimeout(fn, wait); };
    }

    // Only filter if ?filter= or ?tab= query param is explicitly provided; #hash just scrolls while keeping all projects visible
    const params = new URLSearchParams(window.location.search);
    const requestedFilter = params.get('filter') || params.get('tab');
    if (requestedFilter) {
        const normalized = requestedFilter === 'game-porting' ? 'game-prototype' : requestedFilter;
        const targetBtn = document.querySelector(`.filter-btn[data-filter="${normalized}"]`);
        if (targetBtn) {
            filters.forEach(b => b.classList.remove('active'));
            targetBtn.classList.add('active');
        }
    }

    applyFilters();

    if (window.location.hash) {
        const targetEl = document.querySelector(window.location.hash);
        if (targetEl) {
            setTimeout(() => targetEl.scrollIntoView({ behavior: 'smooth' }), 60);
        }
    }
});
