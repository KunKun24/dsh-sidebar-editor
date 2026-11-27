/**
 * dsh-sidebar-editor — 在「更多」菜单里追加一项「编辑侧边栏」，
 * 打开一个面板，把左侧栏的按钮逐个隐藏；隐藏项仍会出现在「更多」里。
 */
window.__ModuleLoader__.load({
  id: 'dsh-sidebar-editor',
  factory: (require) => {
    const React = require('react');
    const h = React.createElement;

    const NS = 'sidebar-editor';
    const STORE_KEY = 'dsh-sidebar-editor:hidden';
    const STYLE_ID = 'dsh-sidebar-editor-style';
    const PIN_RE = /^(?:固定到侧边栏|从侧边栏取消固定)(.+)$/;
    const CREATE_RE = /^(?:创建你的插件|Create your plugin)$/;

    const isZh = () => (navigator.language || '').toLowerCase().startsWith('zh');
    const ownLabel = () => (isZh() ? '编辑侧边栏' : 'Edit sidebar');

    function readHidden() {
      try {
        const raw = window.localStorage.getItem(STORE_KEY);
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
      } catch {
        return [];
      }
    }

    function writeHidden(list) {
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(list));
      } catch {
        /* sandboxed storage still works for the session */
      }
    }

    function escapeAttr(value) {
      return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    }

    /** 侧栏里所有可隐藏的条目名：从每行的「固定/取消固定」按钮反推。 */
    function sidebarLabels() {
      const seen = new Set();
      for (const button of document.querySelectorAll('button[aria-label]')) {
        const hit = PIN_RE.exec(button.getAttribute('aria-label') || '');
        if (hit && hit[1]) seen.add(hit[1].trim());
      }
      return [...seen];
    }

    function rowButton(label) {
      return [...document.querySelectorAll('button[aria-label]')].find(
        (button) => button.getAttribute('aria-label') === label,
      );
    }

    function ensureStyle() {
      let style = document.getElementById(STYLE_ID);
      if (!style) {
        style = document.createElement('style');
        style.id = STYLE_ID;
        document.head.appendChild(style);
      }
      applyHiding();
      return style;
    }

    function pinButton(label) {
      return [...document.querySelectorAll('button[aria-label]')].find((button) => {
        const hit = PIN_RE.exec(button.getAttribute('aria-label') || '');
        return Boolean(hit) && hit[1].trim() === label;
      });
    }

    /** 整行（按钮 + 固定按钮）一起藏，避免只剩一个图钉飘在原处。 */
    function rowContainer(button) {
      const label = (button.getAttribute('aria-label') || '').trim();
      const pin = pinButton(label);
      let node = button;
      for (let depth = 0; depth < 4 && node.parentElement; depth += 1) {
        node = node.parentElement;
        if (pin ? node.contains(pin) : node.children.length > 1) return node;
      }
      return null;
    }

    /**
     * 行是 React 渲染的，内联样式会被重渲染冲掉，所以每次都要重贴一遍：
     * 先把自己上次藏过的行还原，再按当前列表重新藏。
     */
    function applyHiding() {
      for (const node of document.querySelectorAll('[data-se-hidden-row]')) {
        node.style.display = node.getAttribute('data-se-hidden-display') || '';
        node.removeAttribute('data-se-hidden-row');
        node.removeAttribute('data-se-hidden-display');
      }
      for (const label of readHidden()) {
        const button = rowButton(label);
        if (!button) continue;
        const row = rowContainer(button);
        if (!row) continue;
        if (!row.hasAttribute('data-se-hidden-row')) {
          row.setAttribute('data-se-hidden-display', row.style.display === 'none' ? '' : row.style.display);
        }
        row.setAttribute('data-se-hidden-row', '1');
        row.style.display = 'none';
      }
    }

    function renderCss() {
      const style = ensureStyle();
      const rules = readHidden().map(
        (label) =>
          `button[aria-label="${escapeAttr(label)}"]{display:none !important}`,
      );
      style.textContent = [
        ...rules,
        '[data-se-fallback]{display:flex;align-items:center;gap:6px;width:100%;min-height:34px;border:0;background:transparent;cursor:pointer;font:inherit;font-size:13px;line-height:20px;color:inherit;text-align:left;padding:6px 8px;border-radius:12px}',
        '[data-se-sep]{height:1px;margin:6px 8px;background:var(--dsw-alias-border-subtle,rgba(127,127,127,.22))}',
        '[data-se-cap]{padding:6px 8px 2px;font-size:12px;line-height:16px;color:var(--dsw-alias-label-tertiary,rgba(127,127,127,.75))}',
      ].join('\n');
      return style;
    }

    function menuRoot() {
      const menus = [...document.querySelectorAll('[role="menu"]')];
      for (const menu of menus) {
        if (menu.querySelector('[data-se-menu]')) return menu;
        const hasCreate = [...menu.querySelectorAll('button')].some((b) => CREATE_RE.test((b.textContent || '').trim()));
        if (hasCreate) return menu;
      }
      return null;
    }

    function menuItemSkeleton(anchor) {
      if (!anchor || anchor.tagName !== 'BUTTON') return null;
      const label = anchor.querySelector('[class*="itemLabel"]');
      const icon = anchor.querySelector('[class*="itemIcon"]');
      if (!label || !icon) return null;
      return { anchor, label, icon };
    }

    function makeItem(text, options) {
      const skin = options && options.skin;
      let button;
      if (skin) {
        button = skin.anchor.cloneNode(true);
        button.removeAttribute('data-dsh-automatic-focus');
        const label = button.querySelector('[class*="itemLabel"]');
        if (label) label.textContent = text;
        else button.textContent = text;
        const iconId = options && options.iconId;
        const svg = button.querySelector('svg');
        const use = svg && svg.querySelector('use');
        if (svg) {
          if (iconId === null) {
            const holder = svg.parentNode;
            if (holder) holder.removeChild(svg);
          } else if (iconId && use) {
            use.setAttribute('href', '#' + iconId);
            svg.setAttribute('data-icon', iconId);
          }
        }
      } else {
        button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('data-se-fallback', '1');
        button.textContent = text;
      }
      button.setAttribute('data-se-menu', '1');
      if (options && options.hiddenItem) button.setAttribute('data-se-hidden-item', '1');
      button.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (options && options.onClick) options.onClick();
        // the core menu only closes on an outside press, so give it one
        setTimeout(() => {
          document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
        }, 0);
      });
      return button;
    }

    function openEditor(ctx) {
      try {
        const layout = ctx && typeof ctx.get === 'function' ? ctx.get('layout') : null;
        if (layout && typeof layout.selectPanel === 'function') {
          layout.selectPanel(NS);
          return;
        }
      } catch {
        /* layout service missing: fall through to the workspace fallback */
      }
      const plugins = ctx && typeof ctx.get === 'function' ? ctx.get('uiWorkspace') : null;
      if (plugins && typeof plugins.selectPanel === 'function') plugins.selectPanel(NS);
    }

    function decorate(ctx) {
      const menu = menuRoot();
      if (!menu) return false;
      if (menu.querySelector('[data-se-menu]')) return true;

      const buttons = [...menu.querySelectorAll('button')];
      const anchor = buttons.find((b) => CREATE_RE.test((b.textContent || '').trim())) || buttons[buttons.length - 1];

      const fragment = document.createDocumentFragment();
      const officialSep = menu.querySelector('[class*="separator"]');
      const separator = officialSep ? officialSep.cloneNode(false) : document.createElement('div');
      if (!officialSep) separator.setAttribute('data-se-sep', '1');
      fragment.appendChild(separator);

      const skin = menuItemSkeleton(anchor);
      fragment.appendChild(
        makeItem(ownLabel() + '…', { skin, iconId: 'dsw-icon-edit-outline-regular', onClick: () => openEditor(ctx) }),
      );

      const hidden = readHidden();
      if (hidden.length) {
        const cap = document.createElement('div');
        cap.setAttribute('data-se-cap', '1');
        cap.textContent = isZh() ? '已隐藏' : 'Hidden';
        fragment.appendChild(cap);
        for (const label of hidden) {
          fragment.appendChild(
            makeItem(label, {
              skin,
              iconId: 'dsw-icon-eye-off-outline-regular',
              hiddenItem: true,
              onClick: () => {
                const row = rowButton(label);
                if (row) row.click();
              },
            }),
          );
        }
      }

      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(fragment, anchor.nextSibling);
      else menu.appendChild(fragment);
      return true;
    }

    function Switch(props) {
      const on = props.checked;
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': on ? 'true' : 'false',
        onClick: props.onClick,
        style: {
          width: 38, height: 22, flex: '0 0 auto', padding: 0, border: 0, borderRadius: 999,
          cursor: 'pointer', position: 'relative',
          background: on ? 'var(--dsw-alias-state-success-primary,#16a34a)' : 'var(--dsw-alias-bg-neutral,rgba(127,127,127,.28))',
          transition: 'background .15s ease',
        },
      }, h('span', {
        style: {
          position: 'absolute', top: 2, left: on ? 18 : 2, width: 18, height: 18, borderRadius: 999,
          background: '#fff', transition: 'left .15s ease', boxShadow: '0 1px 2px rgba(0,0,0,.2)',
        },
      }));
    }

    function EditorPanel() {
      const [hidden, setHidden] = React.useState([]);
      const [items, setItems] = React.useState([]);

      React.useEffect(() => {
        renderCss();
        setHidden(readHidden());
        const sync = () => {
          setItems(sidebarLabels());
          applyHiding();
        };
        sync();
        const timer = setInterval(sync, 1200);
        const observer = typeof MutationObserver === 'function' ? new MutationObserver(sync) : null;
        if (observer) observer.observe(document.body, { childList: true, subtree: true });
        return () => {
          clearInterval(timer);
          if (observer) observer.disconnect();
        };
      }, []);

      const toggle = (label) => {
        const next = hidden.includes(label) ? hidden.filter((x) => x !== label) : [...hidden, label];
        writeHidden(next);
        setHidden(next);
        renderCss();
      };

      const reset = () => {
        writeHidden([]);
        setHidden([]);
        renderCss();
      };

      const rows = items.map((label) =>
        h('div', {
          key: label,
          'data-se-label': label,
          style: {
            display: 'flex', alignItems: 'center', gap: 12, padding: '11px 2px',
            borderTop: '1px solid var(--dsw-alias-border-subtle,rgba(127,127,127,.16))',
          },
        },
          h('div', { style: { flex: 1, minWidth: 0 } },
            h('div', { style: { fontSize: 13.5 } }, label),
            h('div', { style: { fontSize: 11.5, opacity: .55, marginTop: 2 } },
              hidden.includes(label)
                ? (isZh() ? '已隐藏，仍可在「更多」里打开' : 'Hidden — still reachable from More')
                : (isZh() ? '显示在左侧栏' : 'Shown in the sidebar')),
          ),
          h(Switch, { checked: !hidden.includes(label), onClick: () => toggle(label) }),
        ),
      );

      return h('div', {
        'data-sidebar-editor': '1',
        style: {
          height: '100%', overflowY: 'auto', boxSizing: 'border-box',
          padding: '38px 28px 60px', fontSize: 13.5, lineHeight: 1.6,
          overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch',
        },
      }, h('div', { style: { maxWidth: 720, margin: '0 auto' } },
        h('h1', { style: { fontSize: 21, margin: '0 0 6px' } }, isZh() ? '侧边栏编辑器' : 'Sidebar editor'),
        h('p', { style: { margin: '0 0 22px', opacity: .62 } },
          isZh()
            ? '关掉的按钮会从左侧栏消失，下次打开也在。它们仍留在「更多」菜单里，随时能点开；想恢复就再把开关打开。'
            : 'Turned-off buttons disappear from the left sidebar and stay hidden across reloads. They remain in the More menu so you can still open them — flip the switch back to restore.'),
        h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '0 0 14px' } },
          h('div', { style: { fontSize: 12, opacity: .5 } },
            rows.length ? (isZh() ? `共 ${rows.length} 个条目` : `${rows.length} entries`) : (isZh() ? '正在读取侧边栏…' : 'Reading the sidebar…')),
          h('button', {
            type: 'button',
            onClick: reset,
            style: {
              border: '1px solid var(--dsw-alias-border-subtle,rgba(127,127,127,.28))',
              background: 'transparent', color: 'inherit', borderRadius: 6,
              padding: '5px 11px', fontSize: 12, cursor: 'pointer',
            },
          }, isZh() ? '全部显示' : 'Show all'),
        ),
        rows.length ? rows : null,
      ));
    }

    function apply(ctx) {
      renderCss();
      try {
        ctx.slots.inject('main', () =>
          ctx.slots.register({ name: 'main', key: NS }, EditorPanel),
        );
      } catch {
        /* no main slot on this host */
      }

      const start = () => {
        decorate(ctx);
        const observer = new MutationObserver(() => {
          if (menuRoot()) decorate(ctx);
          applyHiding();
        });
        observer.observe(document.body, { childList: true, subtree: true });
        return observer;
      };
      let observer = null;
      if (document.body) observer = start();
      else document.addEventListener('DOMContentLoaded', () => { observer = start(); }, { once: true });

      if (ctx && typeof ctx.effect === 'function') {
        ctx.effect(() => () => {
          if (observer) observer.disconnect();
          const style = document.getElementById(STYLE_ID);
          if (style) style.remove();
        });
      }
    }

    return { apply, inject: ['slots'] };
  },
});
