const calcForm = document.getElementById('calc-form');
const result = document.getElementById('result');

function calculate(event) {
    if (event) event.preventDefault();

    const length = parseFloat(document.getElementById('length').value.replace(',', '.'));
    const height = parseFloat(document.getElementById('height').value.replace(',', '.'));
    const unit = document.getElementById('unit').value;

    if (!Number.isFinite(length) || length <= 0 || !Number.isFinite(height) || height <= 0) {
        result.className = 'calc-result error';
        result.innerHTML = 'Укажите длину стен и высоту потолка больше нуля.';
        result.hidden = false;
        return;
    }

    const area = length * height;
    const panels = Math.ceil(length / 3.2);
    const unitName = unit === 'premium' ? 'Юнит Премиум' : 'Юнит Эконом';
    const panelHeight = height.toLocaleString('ru-RU', { maximumFractionDigits: 2 });

    result.className = 'calc-result';
    result.innerHTML =
        'Площадь стен: <strong>' + area.toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' м²</strong><br>' +
        'Полотен шириной 3,2 м (высота ' + panelHeight + ' м): <strong>' + panels + ' шт.</strong><br>' +
        'Акустических юнитов «' + unitName + '»: <strong>' + panels + ' шт.</strong>' +
        '<small>Предварительная оценка. Точный комплект и стоимость — после замера.</small>';
    result.hidden = false;
}

calcForm.addEventListener('submit', calculate);

const burger = document.querySelector('.burger');
const mobileMenu = document.getElementById('mobile-menu');

function setMenu(open) {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    mobileMenu.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
}

burger.addEventListener('click', () => {
    setMenu(burger.getAttribute('aria-expanded') !== 'true');
});

mobileMenu.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setMenu(false);
});

document.addEventListener('click', (event) => {
    if (!event.target.closest('.header-inner')) setMenu(false);
});

const catalog = document.querySelector('.catalog');

if (catalog) {
    const track = catalog.querySelector('.catalog-track');
    const cards = Array.from(track.children);
    const filters = Array.from(catalog.querySelectorAll('.catalog-filter'));
    const prev = catalog.querySelector('.catalog-arrow[data-dir="-1"]');
    const next = catalog.querySelector('.catalog-arrow[data-dir="1"]');
    const counter = catalog.querySelector('.catalog-counter');
    let visibleCards = cards;

    const pad = (n) => String(n).padStart(2, '0');

    function stepSize() {
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        return visibleCards[0].getBoundingClientRect().width + gap;
    }

    function updateCatalog() {
        const max = track.scrollWidth - track.clientWidth;
        prev.disabled = track.scrollLeft <= 2;
        next.disabled = track.scrollLeft >= max - 2;
        const step = stepSize();
        const current = step > 0 ? Math.min(visibleCards.length, Math.round(track.scrollLeft / step) + 1) : 1;
        counter.textContent = pad(current) + ' / ' + pad(visibleCards.length);
    }

    function showCollection(name) {
        filters.forEach((button) => {
            const active = button.dataset.filter === name;
            button.classList.toggle('is-active', active);
            button.setAttribute('aria-pressed', String(active));
        });
        cards.forEach((card) => {
            card.hidden = name !== 'all' && card.dataset.collection !== name;
        });
        visibleCards = cards.filter((card) => !card.hidden);
        track.scrollLeft = 0;
        updateCatalog();
    }

    filters.forEach((button) => {
        button.addEventListener('click', () => showCollection(button.dataset.filter));
    });

    [prev, next].forEach((button) => {
        button.addEventListener('click', () => {
            track.scrollBy({ left: Number(button.dataset.dir) * stepSize(), behavior: 'smooth' });
        });
    });

    track.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            event.preventDefault();
            track.scrollBy({ left: (event.key === 'ArrowRight' ? 1 : -1) * stepSize(), behavior: 'smooth' });
        }
    });

    let ticking = false;
    track.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(() => {
                updateCatalog();
                ticking = false;
            });
            ticking = true;
        }
    }, { passive: true });

    window.addEventListener('resize', updateCatalog);
    showCollection('all');
}

/* ---------- Слайдовый дек: секции листаются по одной вместо прокрутки страницы ---------- */
(function initDeck() {
    const root = document.documentElement;
    const slides = [...document.querySelectorAll('#top > section, footer#contact')];
    if (slides.length < 2) return;

    const header = document.querySelector('.site-header');
    const dotsBox = document.getElementById('deck-dots');
    const counter = document.getElementById('deck-counter');
    const prevBtn = document.getElementById('deck-prev');
    const nextBtn = document.getElementById('deck-next');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    root.classList.add('deck');

    const pad = (n) => String(n).padStart(2, '0');
    const labels = slides.map((slide, i) => {
        const link = document.querySelector(`#mobile-menu a[href="#${slide.id}"]`);
        const text = link ? link.textContent.replace(/^\s*\d+\s*/, '').trim() : slide.id;
        return text || `Слайд ${i + 1}`;
    });
    const indexOfHash = (hash) => {
        const id = hash === '#top' ? 'hero' : hash.replace(/^#/, '');
        return slides.findIndex((s) => s.id === id);
    };

    let current = Math.max(0, indexOfHash(window.location.hash || ''));
    let lockedUntil = 0;
    let initialized = false;

    const dots = slides.map((slide, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'deck-dot';
        dot.setAttribute('aria-label', `${pad(i + 1)} — ${labels[i]}`);
        dot.title = labels[i];
        dot.addEventListener('click', () => goTo(i));
        dotsBox.appendChild(dot);
        return dot;
    });

    function updateChrome() {
        counter.textContent = `${pad(current + 1)} / ${pad(slides.length)}`;
        prevBtn.disabled = current === 0;
        nextBtn.disabled = current === slides.length - 1;
        dots.forEach((dot, i) => {
            dot.classList.toggle('is-active', i === current);
            if (i === current) dot.setAttribute('aria-current', 'true');
            else dot.removeAttribute('aria-current');
        });
    }

    function setSlideState() {
        slides.forEach((slide, i) => {
            const active = i === current;
            slide.classList.toggle('is-active', active);
            slide.classList.toggle('is-before', i < current);
            slide.classList.toggle('is-after', i > current);
            slide.setAttribute('aria-hidden', active ? 'false' : 'true');
            if ('inert' in slide) slide.inert = !active;
        });
    }

    function goTo(index, options = {}) {
        const target = Math.max(0, Math.min(slides.length - 1, index));
        const force = Boolean(options.force);
        const silent = Boolean(options.silent);
        if (initialized && target === current) {
            if (!silent && !options.keepHash) updateHash(true);
            return;
        }
        if (!force && performance.now() < lockedUntil) return;
        if (performance.now() < lockedUntil && !force) return;

        const leaving = slides[current];
        if (leaving && leaving.contains(document.activeElement)) {
            document.activeElement.blur();
        }
        const wasInitialized = initialized;
        current = target;
        initialized = true;
        setSlideState();
        slides[current].scrollTop = 0;
        updateChrome();
        lockedUntil = performance.now() + (reduceMotion.matches ? 40 : 780);

        if (!silent) updateHash(false);
        if (wasInitialized) {
            // nothing else: CSS transitions handle the slide movement
        }
    }

    function updateHash(replace) {
        const hash = '#' + slides[current].id;
        if (window.location.hash === hash) return;
        if (replace) {
            window.history.replaceState(null, '', hash);
        } else {
            window.history.pushState(null, '', hash);
        }
    }

    function goBy(delta) {
        goTo(current + delta);
    }

    function setHeaderHeight() {
        if (header) root.style.setProperty('--header-h', `${header.offsetHeight}px`);
    }

    // Клики по якорям: навигация, меню, hero-кнопки, направления, ссылки внутри слайдов
    document.addEventListener('click', (event) => {
        const link = event.target.closest('a[href^="#"]');
        if (!link) return;
        if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target) return;
        const idx = indexOfHash(link.getAttribute('href') || '');
        if (idx < 0) return;
        event.preventDefault();
        if (typeof setMenu === 'function') setMenu(false);
        if (link.closest('#mobile-menu')) link.blur();
        goTo(idx, { force: true });
    });

    // Колесо мыши / тачпад
    let wheelAccum = 0;
    let wheelResetTimer = 0;
    let lastWheelAt = 0;
    window.addEventListener('wheel', (event) => {
        if (event.ctrlKey || event.defaultPrevented) return;
        if (document.body.classList.contains('menu-open')) return;
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
        const dy = event.deltaY * unit;
        if (Math.abs(dy) <= Math.abs(event.deltaX * unit)) return;

        const slide = slides[current];
        const maxScroll = slide.scrollHeight - slide.clientHeight;
        const canScroll = maxScroll > 2;
        const atTop = slide.scrollTop <= 2;
        const atBottom = slide.scrollTop >= maxScroll - 2;
        const scrollable = canScroll && ((dy > 0 && !atBottom) || (dy < 0 && !atTop));
        if (scrollable) {
            wheelAccum = 0;
            lastWheelAt = performance.now();
            return;
        }
        if (event.cancelable) event.preventDefault();

        const now = performance.now();
        if (now < lockedUntil) {
            wheelAccum = 0;
            lastWheelAt = now;
            return;
        }
        if (now - lastWheelAt > 180) wheelAccum = 0;
        lastWheelAt = now;
        wheelAccum += dy;
        window.clearTimeout(wheelResetTimer);
        wheelResetTimer = window.setTimeout(() => { wheelAccum = 0; }, 160);
        if (Math.abs(wheelAccum) >= 30) {
            const dir = wheelAccum > 0 ? 1 : -1;
            wheelAccum = 0;
            goBy(dir);
        }
    }, { passive: false });

    // Клавиатура
    window.addEventListener('keydown', (event) => {
        if (event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
        if (document.body.classList.contains('menu-open')) return;
        const el = event.target;
        if (el instanceof Element) {
            if (el.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')) return;
            if (event.key === ' ' && el.closest('button, a, summary, [role="button"]')) return;
        }
        switch (event.key) {
            case 'ArrowDown':
            case 'PageDown':
                event.preventDefault();
                goBy(1);
                break;
            case 'ArrowUp':
            case 'PageUp':
                event.preventDefault();
                goBy(-1);
                break;
            case ' ':
                event.preventDefault();
                goBy(event.shiftKey ? -1 : 1);
                break;
            case 'Home':
                event.preventDefault();
                goTo(0);
                break;
            case 'End':
                event.preventDefault();
                goTo(slides.length - 1);
                break;
            default:
                break;
        }
    });

    // Свайпы на сенсорных экранах
    let touchStart = null;
    window.addEventListener('touchstart', (event) => {
        if (event.touches.length !== 1 || document.body.classList.contains('menu-open')) {
            touchStart = null;
            return;
        }
        const slide = slides[current];
        touchStart = {
            x: event.touches[0].clientX,
            y: event.touches[0].clientY,
            atTop: slide.scrollTop <= 2,
            atBottom: slide.scrollTop >= slide.scrollHeight - slide.clientHeight - 2,
            scrollable: slide.scrollHeight > slide.clientHeight + 2,
        };
    }, { passive: true });
    window.addEventListener('touchend', (event) => {
        if (!touchStart || !event.changedTouches.length) return;
        const t = event.changedTouches[0];
        const dy = touchStart.y - t.clientY; // >0 — свайп вверх, к следующему слайду
        const dx = touchStart.x - t.clientX;
        const s = touchStart;
        touchStart = null;
        if (Math.abs(dy) < 48 || Math.abs(dy) < Math.abs(dx) * 1.2) return;
        if (dy > 0) {
            if (!s.scrollable || s.atBottom) goBy(1);
        } else if (!s.scrollable || s.atTop) {
            goBy(-1);
        }
    }, { passive: true });

    // Кнопки и браузерная история
    prevBtn.addEventListener('click', () => { prevBtn.blur(); goBy(-1); });
    nextBtn.addEventListener('click', () => { nextBtn.blur(); goBy(1); });

    const syncFromLocation = () => {
        const idx = indexOfHash(window.location.hash || '');
        if (idx >= 0 && idx !== current) goTo(idx, { force: true, silent: true });
    };
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('resize', setHeaderHeight);

    // Старт: активируем нужный слайд без анимации
    setHeaderHeight();
    setSlideState();
    updateChrome();
    initialized = true;
    if (!window.location.hash || window.location.hash === '#top' || indexOfHash(window.location.hash) < 0) {
        updateHash(true);
    }
})();
