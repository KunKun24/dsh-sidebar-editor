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
    const ORDER_KEY = STORE_KEY + ':order';
    const GROUPS_KEY = STORE_KEY + ':groups';
    const GROUP_ORDER = ['', '常用', '插件', '系统', 'Agent'];
    const groupName = (key) => (key === '' ? (isZh() ? '未分组' : 'Ungrouped') : key);
    const STYLE_ID = 'dsh-sidebar-editor-style';
    const PIN_RE = /^(?:固定到侧边栏|从侧边栏取消固定)(.+)$/;
    const PIN_EN_RE = /^(?:Unpin|Pin)\s+(.+?)\s+(?:from|to)\s+sidebar$/i;
    const CREATE_RE = /^(?:创建你的插件|Create your plugin)$/;

    const isZh = () => (navigator.language || '').toLowerCase().startsWith('zh');
    const ownLabel = () => (isZh() ? '编辑侧边栏' : 'Edit sidebar');

    let memHidden = null;

    function readHidden() {
      if (memHidden) return memHidden.slice();
      try {
        const raw = window.localStorage.getItem(STORE_KEY);
        const list = raw ? JSON.parse(raw) : [];
        const clean = Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
        memHidden = clean.slice();
        return clean;
      } catch {
        return [];
      }
    }

    function readOrder() {
      try {
        const raw = window.localStorage.getItem(ORDER_KEY);
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
      } catch {
        return [];
      }
    }

    function writeOrder(list) {
      try {
        window.localStorage.setItem(ORDER_KEY, JSON.stringify(list));
      } catch {
        /* ignore quota / private mode */
      }
    }

    function readGroups() {
      try {
        const raw = window.localStorage.getItem(GROUPS_KEY);
        const doc = raw ? JSON.parse(raw) : {};
        const out = {};
        if (doc && typeof doc === 'object') {
          for (const k of Object.keys(doc)) if (typeof doc[k] === 'string') out[k] = doc[k];
        }
        return out;
      } catch {
        return {};
      }
    }

    function writeGroups(doc) {
      try {
        window.localStorage.setItem(GROUPS_KEY, JSON.stringify(doc));
        return true;
      } catch {
        return false;
      }
    }

    function orderedLabels(all) {
      const order = readOrder();
      if (!order.length) return all.slice();
      const rank = new Map(order.map((label, i) => [label, i]));
      return all
        .map((label, i) => ({ label, i }))
        .sort((a, b) => {
          const ra = rank.has(a.label) ? rank.get(a.label) : 1e9;
          const rb = rank.has(b.label) ? rank.get(b.label) : 1e9;
          return ra === rb ? a.i - b.i : ra - rb;
        })
        .map((x) => x.label);
    }

    function writeHidden(list) {
      memHidden = list.slice();
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(list));
        return true;
      } catch {
        return false;
      }
    }


    const VERSION = '0.5.1';
    const REPO = 'KunKun24/dsh-sidebar-editor';

    /** 弹窗打开时顺手比对 GitHub 最新 Release；失败静默，不阻塞、不弹错。 */
    function checkUpdate(onNewer) {
      const key = 'dsh-update:' + REPO;
      try {
        const cached = JSON.parse(window.localStorage.getItem(key) || 'null');
        if (cached && Date.now() - cached.at < 6 * 3600 * 1000) {
          if (cached.latest && compareVersions(cached.latest, VERSION) > 0) onNewer(cached.latest);
          return;
        }
      } catch (e) { /* ignore */ }
      fetch('https://api.github.com/repos/' + REPO + '/releases/latest', {
        headers: { accept: 'application/vnd.github+json' },
      }).then((r) => (r.ok ? r.json() : null)).then((d) => {
        const tag = String((d && d.tag_name) || '').replace(/^v/, '');
        if (!tag) return;
        try { window.localStorage.setItem(key, JSON.stringify({ at: Date.now(), latest: tag })); } catch (e) {}
        if (compareVersions(tag, VERSION) > 0) onNewer(tag);
      }).catch(() => { /* silent */ });
    }

    function compareVersions(a, b) {
      const pa = String(a || '').replace(/^v/, '').split('.').map((x) => Number(x) || 0);
      const pb = String(b || '').replace(/^v/, '').split('.').map((x) => Number(x) || 0);
      for (let i = 0; i < 3; i += 1) {
        const d = (pa[i] || 0) - (pb[i] || 0);
        if (d) return d > 0 ? 1 : -1;
      }
      return 0;
    }

    function escapeAttr(value) {
      return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    }

    function pinLabelOf(button) {
      const aria = (button && button.getAttribute('aria-label')) || '';
      const hit = PIN_RE.exec(aria) || PIN_EN_RE.exec(aria);
      return hit ? hit[1].trim() : '';
    }

    /**
     * 侧栏里所有可隐藏的条目名。
     * 0.3.0 起侧栏行结构稳定为 panelEntry > button.panelRow[aria-label]，直接按行读；
     * 读不到再退回旧的「固定/取消固定」按钮反推（0.2.x 中英文都兼容）。
     */
    function sidebarLabels() {
      const seen = new Set();
      for (const button of document.querySelectorAll('[class*="panelEntry"] > button[class*="panelRow"][aria-label]')) {
        if (button.getAttribute('aria-haspopup') === 'menu') continue;
        const label = (button.getAttribute('aria-label') || '').trim();
        if (label && label !== 'More' && label !== '更多') seen.add(label);
      }
      if (!seen.size) {
        for (const button of document.querySelectorAll('button[aria-label]')) {
          const label = pinLabelOf(button);
          if (label) seen.add(label);
        }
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
      return [...document.querySelectorAll('button[aria-label]')].find((button) => pinLabelOf(button) === label);
    }

    /** 整行（按钮 + 固定按钮）一起藏，避免只剩一个图钉飘在原处。 */
    function rowContainer(button) {
      const label = (button.getAttribute('aria-label') || '').trim();
      const entry = button.closest('[class*="panelEntry"]');
      if (entry) return entry;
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


    /** 侧栏行的显式排序：按存储顺序重排整行（按钮 + 图钉），React 重渲染后由 tick 重放。 */
    function applyOrder() {
      const order = readOrder();
      if (!order.length) return;
      const rows = [];
      for (const label of order) {
        const button = rowButton(label);
        if (!button) continue;
        const row = rowContainer(button) || button;
        if (row && !rows.includes(row)) rows.push(row);
      }
      if (rows.length < 2) return;
      const parent = rows[0].parentElement;
      if (!parent || rows.some((row) => row.parentElement !== parent)) return;
      const children = [...parent.children];
      const firstIndex = Math.min(...rows.map((row) => children.indexOf(row)).filter((i) => i >= 0));
      const anchor = children.slice(firstIndex).find((child) => !rows.includes(child)) || null;
      for (const row of rows) parent.insertBefore(row, anchor);
    }

    let cssSignature = null;

    function renderCss() {
      const style = ensureStyle();
      const hidden = readHidden();
      const signature = hidden.join('\u0000');
      if (cssSignature === signature && style.textContent) {
        return style;
      }
      cssSignature = signature;
      const rules = hidden.map(
        (label) =>
          `button[aria-label="${escapeAttr(label)}"]{display:none !important}`,
      );
      style.textContent = [
        ...rules,
        '[data-se-fallback]{display:flex;align-items:center;gap:6px;width:100%;min-height:34px;border:0;background:transparent;cursor:pointer;font:inherit;font-size:13px;line-height:20px;color:inherit;text-align:left;padding:6px 8px;border-radius:12px}',
        '[data-se-sep]{height:1px;margin:6px 8px;background:var(--dsw-alias-border-subtle,rgba(127,127,127,.22))}',
        'dialog[data-se-dialog]::backdrop{background:rgba(0,0,0,.44)}',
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
        makeItem(ownLabel() + '…', { skin, iconId: 'dsw-icon-edit-outline-regular', onClick: () => openDialog() }),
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

    const DIALOG_ATTR = 'data-se-dialog';
    let dialogTimer = null;

    function dialogOpen() {
      return !!document.querySelector('[' + DIALOG_ATTR + ']');
    }

    function closeDialog() {
      const root = document.querySelector('[' + DIALOG_ATTR + ']');
      if (root) {
        if (typeof root.close === 'function' && root.open) {
          try {
            root.close();
          } catch {
            /* already closed */
          }
        }
        root.remove();
      }
      if (dialogTimer) {
        clearInterval(dialogTimer);
        dialogTimer = null;
      }
      window.removeEventListener('keydown', onDialogKey, true);
    }

    function onDialogKey(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDialog();
      }
    }

    function makeSwitch(checked, onClick) {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.setAttribute('role', 'switch');
      sw.setAttribute('aria-checked', checked ? 'true' : 'false');
      sw.style.cssText = [
        'width:38px', 'height:22px', 'flex:0 0 auto', 'padding:0', 'border:0',
        'border-radius:999px', 'cursor:pointer', 'position:relative',
        'background:' + (checked ? 'var(--dsw-alias-state-success-primary,#16a34a)' : 'var(--dsw-alias-bg-neutral,rgba(127,127,127,.28))'),
        'transition:background .15s ease',
      ].join(';');
      const knob = document.createElement('span');
      knob.style.cssText = [
        'position:absolute', 'top:2px', 'left:' + (checked ? '18px' : '2px'),
        'width:18px', 'height:18px', 'border-radius:999px', 'background:#fff',
        'transition:left .15s ease', 'box-shadow:0 1px 2px rgba(0,0,0,.2)',
      ].join(';');
      sw.appendChild(knob);
      sw.addEventListener('click', onClick);
      return sw;
    }

    function openDialog() {
      if (dialogOpen()) return;
      const zh = isZh();
      renderCss();
      applyHiding();

      const overlay = document.createElement('dialog');
      overlay.setAttribute(DIALOG_ATTR, '1');
      overlay.style.cssText = [
        'position:fixed', 'inset:0', 'z-index:2147483640', 'margin:auto',
        'padding:16px', 'border:0', 'background:transparent',
        'width:100%', 'max-width:none', 'height:100%', 'max-height:none',
        'display:flex', 'align-items:center', 'justify-content:center',
        'overflow:auto', 'color:inherit',
      ].join(';');

      const card = document.createElement('div');
      card.setAttribute('role', 'dialog');
      card.setAttribute('aria-modal', 'true');
      card.style.cssText = [
        'width:min(520px,100%)', 'max-height:min(78vh,640px)',
        'display:flex', 'flex-direction:column',
        'background:var(--dsw-alias-bg-base,#fff)',
        'color:var(--dsw-alias-label-primary,#111)',
        'border-radius:16px', 'overflow:hidden',
        'box-shadow:0 24px 64px rgba(0,0,0,.3)',
      ].join(';');

      const head = document.createElement('div');
      head.style.cssText = 'display:flex;align-items:center;gap:12px;padding:16px 18px 12px;';
      const title = document.createElement('div');
      title.textContent = zh ? '侧边栏编辑器' : 'Sidebar editor';
      title.style.cssText = 'flex:1;min-width:0;font-size:15px;font-weight:600;';
      const close = document.createElement('button');
      close.type = 'button';
      close.setAttribute('data-se-dialog-close', '1');
      close.setAttribute('aria-label', zh ? '关闭' : 'Close');
      close.textContent = '✕';
      close.style.cssText = [
        'width:32px', 'height:32px', 'flex:0 0 auto', 'padding:0', 'border:0',
        'border-radius:8px', 'background:transparent', 'color:inherit',
        'opacity:.55', 'cursor:pointer', 'font-size:15px', 'line-height:32px',
      ].join(';');
      const tiny = (text, onClick, attrs) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = text;
        if (attrs) for (const [k, v] of Object.entries(attrs)) btn.setAttribute(k, v);
        btn.style.cssText = [
          'flex:0 0 auto', 'border:1px solid var(--dsw-alias-border-subtle,rgba(127,127,127,.28))',
          'background:transparent', 'color:inherit', 'border-radius:8px',
          'padding:5px 10px', 'font-size:12px', 'cursor:pointer',
        ].join(';');
        btn.addEventListener('click', onClick);
        return btn;
      };
      const exportBtn = tiny(zh ? '导出' : 'Export', () => {
        try {
          const blob = new Blob([JSON.stringify({ hidden: readHidden() }, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'dsh-sidebar-editor.json';
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 2000);
        } catch (e) { /* ignore */ }
      }, { 'data-se-export': '1' });
      const importBtn = tiny(zh ? '导入' : 'Import', () => picker.click(), { 'data-se-import': '1' });
      const picker = document.createElement('input');
      picker.type = 'file';
      picker.accept = 'application/json,.json';
      picker.style.display = 'none';
      picker.addEventListener('change', async () => {
        const file = picker.files && picker.files[0];
        picker.value = '';
        if (!file) return;
        try {
          const data = JSON.parse(await file.text());
          const incoming = Array.isArray(data) ? data : (data && data.hidden) || [];
          const known = new Set(sidebarLabels());
          const merged = Array.from(new Set([
            ...readHidden(),
            ...incoming.filter((x) => typeof x === 'string' && known.has(x)),
          ]));
          const ok = writeHidden(merged);
          renderCss();
          applyHiding();
          renderRows();
          setHint(ok);
        } catch (e) { /* ignore malformed files */ }
      });

      close.addEventListener('click', closeDialog);
      head.appendChild(title);
      head.appendChild(exportBtn);
      head.appendChild(importBtn);
      head.appendChild(picker);
      head.appendChild(close);
      checkUpdate((latest) => {
        const link = document.createElement('a');
        link.setAttribute('data-se-update', '1');
        link.href = 'https://github.com/' + REPO + '/releases/latest';
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'v' + latest + (zh ? ' 可用' : ' available');
        link.style.cssText = [
          'flex:0 0 auto', 'font-size:11.5px', 'padding:2px 8px', 'border-radius:999px',
          'text-decoration:none', 'color:#1a7f37', 'background:rgba(46,160,67,.12)',
          'border:1px solid rgba(46,160,67,.3)',
        ].join(';');
        head.insertBefore(link, close);
      });
      head.style.flexWrap = 'wrap';

      const body = document.createElement('div');
      body.setAttribute('data-se-body', '1');
      body.style.cssText = [
        'overflow-y:auto', 'overscroll-behavior:contain',
        '-webkit-overflow-scrolling:touch', 'padding:2px 18px 10px',
      ].join(';');

      const foot = document.createElement('div');
      foot.style.cssText = [
        'display:flex', 'align-items:center', 'gap:12px',
        'padding:10px 18px 12px',
        'border-top:1px solid var(--dsw-alias-border-subtle,rgba(127,127,127,.16))',
      ].join(';');
      const hint = document.createElement('div');
      hint.style.cssText = 'flex:1;min-width:0;font-size:11.5px;line-height:16px;opacity:.55;';
      hint.textContent = zh ? '关掉的条目仍可在「更多」里打开' : 'Turned-off entries stay reachable from More';
      const normalHint = hint.textContent;
      const warnHint = zh
        ? '浏览器拒绝了本地存储，这次改动刷新后会丢失'
        : 'Local storage is blocked, so these changes will be lost after a reload';
      const setHint = (ok) => {
        hint.textContent = ok ? normalHint : warnHint;
        hint.style.opacity = ok ? '.55' : '.85';
      };
      const reset = document.createElement('button');
      reset.type = 'button';
      reset.setAttribute('data-se-reset', '1');
      reset.textContent = zh ? '全部显示' : 'Show all';
      reset.style.cssText = [
        'flex:0 0 auto', 'border:1px solid var(--dsw-alias-border-subtle,rgba(127,127,127,.28))',
        'background:transparent', 'color:inherit', 'border-radius:8px',
        'padding:5px 11px', 'font-size:12px', 'cursor:pointer',
      ].join(';');
      reset.addEventListener('click', () => {
        const ok = writeHidden([]);
        renderCss();
        applyHiding();
        renderRows();
        setHint(ok);
      });
      foot.appendChild(hint);
      foot.appendChild(reset);

      card.appendChild(head);
      card.appendChild(body);
      card.appendChild(foot);
      overlay.appendChild(card);
      overlay.addEventListener('pointerdown', (event) => {
        if (event.target === overlay) closeDialog();
      });
      overlay.addEventListener('cancel', (event) => {
        event.preventDefault();
        closeDialog();
      });

      let signature = '';
      let query = '';
      let dragging = '';

      const search = document.createElement('input');
      search.type = 'search';
      search.setAttribute('data-se-search', '1');
      search.placeholder = zh ? '搜索条目…' : 'Filter entries…';
      search.style.cssText = [
        'width:100%', 'box-sizing:border-box', 'margin:0 0 8px',
        'padding:7px 10px', 'font:inherit', 'font-size:12.5px', 'line-height:18px',
        'border-radius:8px', 'border:1px solid var(--dsw-alias-border-subtle,rgba(127,127,127,.28))',
        'background:transparent', 'color:inherit', 'outline:none',
      ].join(';');
      search.addEventListener('input', () => {
        query = search.value.trim().toLowerCase();
        signature = '';
        renderRows();
      });
      body.appendChild(search);

      function renderRows() {
        const all = orderedLabels(sidebarLabels());
        const hidden = readHidden();
        const groups = readGroups();
        const rank = (label) => {
          const idx = GROUP_ORDER.indexOf(groups[label] || '');
          return idx < 0 ? GROUP_ORDER.length : idx;
        };
        const sorted = all.slice().sort((a, b) => {
          const ra = rank(a);
          const rb = rank(b);
          return ra === rb ? all.indexOf(a) - all.indexOf(b) : ra - rb;
        });
        const labels = query ? sorted.filter((x) => x.toLowerCase().includes(query)) : sorted;
        const next = all.join('\u0001') + '\u0000' + hidden.join('\u0001') + '\u0000' + query + '\u0000' + readOrder().join('\u0001') + '\u0000' + JSON.stringify(groups);
        if (next === signature) return;
        signature = next;

        body.textContent = '';
        body.appendChild(search);
        if (!labels.length) {
          const empty = document.createElement('div');
          empty.style.cssText = 'padding:18px 0;font-size:12.5px;opacity:.55;';
          empty.textContent = query
            ? (zh ? '没有匹配的条目' : 'No matching entries')
            : (zh ? '正在读取侧边栏…' : 'Reading the sidebar…');
          body.appendChild(empty);
          return;
        }

        let lastGroup = null;
        labels.forEach((label, index) => {
          const group = groups[label] || '';
          if (group !== lastGroup) {
            lastGroup = group;
            const cap = document.createElement('div');
            cap.setAttribute('data-se-group', group || 'none');
            cap.style.cssText = 'font-size:11px;letter-spacing:.04em;text-transform:uppercase;opacity:.5;padding:14px 0 4px;';
            cap.textContent = groupName(group);
            body.appendChild(cap);
          }
          const isHidden = hidden.includes(label);
          const row = document.createElement('div');
          row.setAttribute('data-se-label', label);
          row.style.cssText = [
            'display:flex', 'align-items:center', 'gap:12px', 'padding:11px 0',
            index ? 'border-top:1px solid var(--dsw-alias-border-subtle,rgba(127,127,127,.14))' : '',
          ].join(';');

          const text = document.createElement('div');
          text.style.cssText = 'flex:1;min-width:0;';
          const name = document.createElement('div');
          name.style.cssText = 'font-size:13.5px;line-height:20px;';
          name.textContent = label;
          const state = document.createElement('div');
          state.style.cssText = 'font-size:11.5px;line-height:16px;opacity:.55;margin-top:2px;';
          state.textContent = isHidden
            ? (zh ? '已隐藏，仍可在「更多」里打开' : 'Hidden — still reachable from More')
            : (zh ? '显示在左侧栏' : 'Shown in the sidebar');
          text.appendChild(name);
          text.appendChild(state);

          row.draggable = true;
          row.setAttribute('data-se-drag', label);
          row.style.cursor = 'grab';
          row.addEventListener('dragstart', (event) => {
            dragging = label;
            try {
              event.dataTransfer.setData('text/plain', label);
              event.dataTransfer.effectAllowed = 'move';
            } catch (error) {
              /* ignore */
            }
          });
          row.addEventListener('dragover', (event) => {
            if (!dragging || dragging === label) return;
            event.preventDefault();
            row.style.boxShadow = 'inset 0 2px 0 0 var(--dsw-alias-brand-primary, #4d6bfe)';
          });
          row.addEventListener('dragleave', () => {
            row.style.boxShadow = '';
          });
          row.addEventListener('drop', (event) => {
            if (!dragging) return;
            event.preventDefault();
            row.style.boxShadow = '';
            const current = orderedLabels(sidebarLabels());
            const from = dragging;
            dragging = '';
            if (!current.includes(from)) return;
            const rest = current.filter((x) => x !== from);
            const target = rest.indexOf(label);
            if (target < 0) return;
            rest.splice(target, 0, from);
            writeOrder(rest);
            signature = '';
            applyOrder();
            renderRows();
            applyHiding();
          });
          row.addEventListener('dragend', () => {
            dragging = '';
            row.style.boxShadow = '';
          });

          const picker = document.createElement('select');
          picker.setAttribute('data-se-group-pick', label);
          picker.title = zh ? '分组' : 'Group';
          picker.style.cssText = 'flex:none;font:inherit;font-size:12px;padding:3px 4px;border-radius:8px;border:1px solid var(--dsw-alias-border-subtle,rgba(127,127,127,.28));background:transparent;color:inherit;';
          for (const key of GROUP_ORDER) {
            const opt = document.createElement('option');
            opt.value = key;
            opt.textContent = groupName(key);
            if ((groups[label] || '') === key) opt.selected = true;
            picker.appendChild(opt);
          }
          picker.addEventListener('change', () => {
            const doc = readGroups();
            if (picker.value) doc[label] = picker.value;
            else delete doc[label];
            writeGroups(doc);
            signature = '';
            renderRows();
          });

          row.appendChild(text);
          row.appendChild(picker);
          row.appendChild(makeSwitch(!isHidden, () => {
            const list = readHidden();
            const nextList = list.includes(label) ? list.filter((x) => x !== label) : [...list, label];
            const ok = writeHidden(nextList);
            renderCss();
            applyHiding();
            renderRows();
            setHint(ok);
          }));
          body.appendChild(row);
        });
      }

      applyOrder();
      renderRows();
      document.body.appendChild(overlay);
      if (typeof overlay.showModal === 'function') {
        try {
          overlay.showModal();
        } catch {
          /* fall through: the dialog still renders as a fixed overlay */
        }
      }
      window.addEventListener('keydown', onDialogKey, true);
      dialogTimer = setInterval(renderRows, 900);
    }

    function apply(ctx) {
      renderCss();
      applyHiding();

      let queued = false;
      const tick = () => {
        queued = false;
        renderCss();
        if (menuRoot()) decorate(ctx);
        applyOrder();
        applyHiding();
      };
      const schedule = () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(tick);
      };

      const start = () => {
        tick();
        const observer = new MutationObserver(schedule);
        observer.observe(document.body, { childList: true, subtree: true });
        return observer;
      };

      let observer = null;
      if (document.body) observer = start();
      else document.addEventListener('DOMContentLoaded', () => { observer = start(); }, { once: true });

      const timer = setInterval(schedule, 900);
      const onVisible = () => {
        if (document.visibilityState === 'visible') tick();
      };
      document.addEventListener('visibilitychange', onVisible);
      const onStorage = () => {
        renderCss();
        applyOrder();
        applyHiding();
      };
      window.addEventListener('storage', onStorage);

      if (ctx && typeof ctx.effect === 'function') {
        ctx.effect(() => () => {
          clearInterval(timer);
          if (observer) observer.disconnect();
          document.removeEventListener('visibilitychange', onVisible);
          window.removeEventListener('storage', onStorage);
          closeDialog();
          const style = document.getElementById(STYLE_ID);
          if (style) style.remove();
        });
      }
    }

    return { apply };
  },
});
