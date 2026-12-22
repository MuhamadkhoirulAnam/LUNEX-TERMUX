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

        select.parentNode.insertBefore(wrapper, select);
        wrapper.append(select, trigger, menu);

        select.dataset.customSelect = 'true';
        select.classList.add('lunex-native-select');

        function close() {
            wrapper.classList.remove('open');
            menu.hidden = true;
            trigger.setAttribute('aria-expanded', 'false');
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

                if (option.disabled) {
                    item.disabled = true;
                }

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
                check.textContent = index === select.selectedIndex ? '✓' : '';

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

            const opening = menu.hidden;

            document.querySelectorAll('.lunex-select.open').forEach(node => {
                if (node !== wrapper) {
                    node.classList.remove('open');
                    node.querySelector('.lunex-select-menu').hidden = true;
                    node.querySelector('.lunex-select-trigger')
                        .setAttribute('aria-expanded', 'false');
                }
            });

            if (opening) {
                menu.hidden = false;
                wrapper.classList.add('open');
                trigger.setAttribute('aria-expanded', 'true');
            } else {
                close();
            }
        });

        select.addEventListener('change', refresh);

        select.addEventListener('disabled', refresh);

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
            if (event.target.closest('.lunex-select')) return;

            document.querySelectorAll('.lunex-select.open').forEach(wrapper => {
                wrapper.classList.remove('open');

                const menu = wrapper.querySelector('.lunex-select-menu');
                const trigger = wrapper.querySelector('.lunex-select-trigger');

                if (menu) menu.hidden = true;
                if (trigger) trigger.setAttribute('aria-expanded', 'false');
            });
        });

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                document.querySelectorAll('.lunex-select.open').forEach(wrapper => {
                    wrapper.classList.remove('open');
                    wrapper.querySelector('.lunex-select-menu').hidden = true;
                    wrapper.querySelector('.lunex-select-trigger')
                        .setAttribute('aria-expanded', 'false');
                });
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
