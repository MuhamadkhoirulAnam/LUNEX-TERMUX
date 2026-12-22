(() => {
    'use strict';

    const SELECTORS = 'select';

    function iconFor(value, label) {
        const v = String(value || '').toLowerCase();
        const l = String(label || '').toLowerCase();

        if (v === 'node' || l.includes('node')) return '⬢';
        if (v === 'python' || l.includes('python')) return '🐍';
        if (v === 'php' || l.includes('php')) return '🐘';
        if (l.includes('server')) return '▣';
        if (l.includes('select')) return '⌄';
        return '◈';
    }

    function enhance(select) {
        if (select.dataset.customSelect === 'true') return;

        const wrapper = document.createElement('div');
        wrapper.className = 'lunex-select';

        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'lunex-select-trigger';
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');

        const current = document.createElement('span');
        current.className = 'lunex-select-current';

        const arrow = document.createElement('span');
        arrow.className = 'lunex-select-arrow';
        arrow.textContent = '⌄';

        trigger.append(current, arrow);

        const menu = document.createElement('div');
        menu.className = 'lunex-select-menu';
        menu.setAttribute('role', 'listbox');
        menu.hidden = true;

        wrapper._lunexMenu = menu;

        select.parentNode.insertBefore(wrapper, select);
        wrapper.append(select, trigger, menu);

        select.dataset.customSelect = 'true';
        select.classList.add('lunex-native-select');

        function close() {
            wrapper.classList.remove('open');
            menu.classList.remove('in-modal');
            menu.hidden = true;
            trigger.setAttribute('aria-expanded', 'false');

            if (menu.parentNode === document.body) {
                wrapper.appendChild(menu);
            }

            menu.style.left = '';
            menu.style.top = '';
            menu.style.width = '';
            menu.style.maxHeight = '';
        }

        function positionMenu() {
            if (menu.hidden || menu.parentNode !== document.body) return;

            const rect = trigger.getBoundingClientRect();
            const gap = 8;
            const spaceBelow = window.innerHeight - rect.bottom - gap;
            const spaceAbove = rect.top - gap;

            const openAbove =
                spaceBelow < 180 && spaceAbove > spaceBelow;

            const available = openAbove ? spaceAbove : spaceBelow;
            const height = Math.max(100, Math.min(280, available));

            menu.style.left = `${rect.left}px`;
            menu.style.width = `${rect.width}px`;
            menu.style.maxHeight = `${height}px`;
            menu.style.top = openAbove
                ? `${Math.max(0, rect.top - height - gap)}px`
                : `${rect.bottom + gap}px`;
        }

        function refresh() {
            const selected = select.options[select.selectedIndex];

            current.replaceChildren();

            const icon = document.createElement('span');
            icon.className = 'lunex-select-icon';
            icon.textContent = selected
                ? iconFor(selected.value, selected.textContent)
                : '◈';

            const text = document.createElement('span');
            text.className = 'lunex-select-label';
            text.textContent = selected?.textContent || 'Select an option';

            current.append(icon, text);
            menu.replaceChildren();

            Array.from(select.options).forEach((option, index) => {
                if (option.hidden) return;

                const item = document.createElement('button');
                item.type = 'button';
                item.className = 'lunex-select-option';
                item.setAttribute('role', 'option');
                item.setAttribute(
                    'aria-selected',
                    String(index === select.selectedIndex)
                );

                item.disabled = option.disabled;

                const itemIcon = document.createElement('span');
                itemIcon.className = 'lunex-select-icon';
                itemIcon.textContent = iconFor(
                    option.value,
                    option.textContent
                );

                const itemText = document.createElement('span');
                itemText.className = 'lunex-select-label';
                itemText.textContent = option.textContent;

                const check = document.createElement('span');
                check.className = 'lunex-select-check';
                check.textContent =
                    index === select.selectedIndex ? '✓' : '';

                item.append(itemIcon, itemText, check);

                item.addEventListener('click', () => {
                    if (select.selectedIndex !== index) {
                        select.selectedIndex = index;
                        select.dispatchEvent(
                            new Event('change', { bubbles: true })
                        );
                    }

                    refresh();
                    close();
                });

                menu.appendChild(item);
            });

            trigger.disabled = select.disabled;
        }

        trigger.addEventListener('click', () => {
            if (select.disabled) return;

            if (!menu.hidden) {
                close();
                return;
            }

            document.querySelectorAll('.lunex-select.open')
                .forEach(node => {
                    if (node !== wrapper) {
                        node._lunexMenu?.setAttribute('hidden', '');
                        node.classList.remove('open');

                        const oldTrigger =
                            node.querySelector('.lunex-select-trigger');

                        oldTrigger?.setAttribute('aria-expanded', 'false');

                        if (node._lunexMenu?.parentNode === document.body) {
                            node.appendChild(node._lunexMenu);
                        }
                    }
                });

            wrapper.classList.add('open');
            trigger.setAttribute('aria-expanded', 'true');

            if (wrapper.closest('.modal')) {
                menu.classList.add('in-modal');
            } else {
                menu.classList.remove('in-modal');
            }

            menu.hidden = false;
            document.body.appendChild(menu);
            positionMenu();
        });

        select.addEventListener('change', refresh);

        const observer = new MutationObserver(refresh);
        observer.observe(select, {
            childList: true,
            subtree: true,
            attributes: true
        });

        refresh();
    }

    function init() {
        document.querySelectorAll(SELECTORS).forEach(enhance);

        const observer = new MutationObserver(records => {
            records.forEach(record => {
                record.addedNodes.forEach(node => {
                    if (node.nodeType !== 1) return;

                    if (node.matches?.(SELECTORS)) enhance(node);
                    node.querySelectorAll?.(SELECTORS).forEach(enhance);
                });
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        document.addEventListener('click', event => {
            if (
                event.target.closest('.lunex-select') ||
                event.target.closest('.lunex-select-menu')
            ) return;

            document.querySelectorAll('.lunex-select.open')
                .forEach(wrapper => {
                    wrapper.classList.remove('open');

                    const menu = wrapper._lunexMenu;
                    const trigger =
                        wrapper.querySelector('.lunex-select-trigger');

                    if (menu) {
                        menu.hidden = true;

                        if (menu.parentNode === document.body) {
                            wrapper.appendChild(menu);
                        }

                        menu.style.left = '';
                        menu.style.top = '';
                        menu.style.width = '';
                        menu.style.maxHeight = '';
                    }

                    trigger?.setAttribute('aria-expanded', 'false');
                });
        });

        document.addEventListener('keydown', event => {
            if (event.key !== 'Escape') return;

            document.querySelectorAll('.lunex-select.open')
                .forEach(wrapper => {
                    wrapper.querySelector('.lunex-select-trigger')
                        ?.click();
                });
        });

        window.addEventListener('resize', () => {
            document.querySelectorAll('.lunex-select.open')
                .forEach(wrapper => {
                    const menu = wrapper._lunexMenu;
                    if (menu?.parentNode === document.body) {
                        const rect = wrapper
                            .querySelector('.lunex-select-trigger')
                            .getBoundingClientRect();

                        menu.style.left = `${rect.left}px`;
                        menu.style.width = `${rect.width}px`;
                    }
                });
        });

        window.addEventListener('scroll', () => {
            document.querySelectorAll('.lunex-select.open')
                .forEach(wrapper => {
                    const menu = wrapper._lunexMenu;
                    if (menu?.parentNode === document.body) {
                        const trigger =
                            wrapper.querySelector('.lunex-select-trigger');
                        const rect = trigger.getBoundingClientRect();

                        menu.style.left = `${rect.left}px`;
                        menu.style.width = `${rect.width}px`;
                        menu.style.top = `${rect.bottom + 8}px`;
                    }
                });
        }, true);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
