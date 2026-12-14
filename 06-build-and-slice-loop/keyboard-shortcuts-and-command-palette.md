---
name: "Keyboard Shortcuts and Command Palette"
version: "2.1.0"
updated: "2026-12-14"
description: "Open and focus a modal command search, navigate filtered results, run registered actions and return focus safely."
---

# Keyboard shortcuts and command palette

## Choose one owner

Give the command palette or chat one shortcut registration. Keep a visible Commands button for touch, browser conflicts and users who avoid shortcuts. List only active commands in help. Leave printable characters such as `?` and `/` alone unless the user can disable or remap them or the command is scoped to a focused control.

Build the dialog, input, list, status and buttons from `@theme.tools/ui`. Supply the mounted DOM refs below to one effect. The shared component must reserve the list’s children for this adapter. If it already manages selection and focus, use its controlled API instead of adding another keyboard handler.

## Markup contract

- Give the modal dialog an accessible name and an explicit Close button. Use a labelled text input with autofocus and a uniquely identified, labelled listbox.
- Keep the status region mounted outside the listbox. Give options stable IDs during navigation. Keep DOM focus in the input while moving the active descendant.
- Supply a registry of unique string IDs, localized labels and callable actions for the current user. Rebuild it when permissions change. Validate permissions again when the action runs.

## Bind the controls

```js
export function matches(commands, query) {
  const ids = new Set();
  const needle = query.trim().toLowerCase();
  return commands.filter(({ id, label, run }) => {
    if (![id, label].every(x => typeof x === 'string' && x.trim()) ||
        ids.has(id) || typeof run !== 'function') throw Error('Invalid command');
    ids.add(id);
    return [label, id].some(text => text.toLowerCase().includes(needle));
  });
}

export function chord(e) {
  return !e.defaultPrevented && !e.isComposing && !e.repeat && !e.shiftKey && !e.altKey &&
    Boolean(e.ctrlKey) !== Boolean(e.metaKey) && e.key.toLowerCase() === 'k';
}

export function bind({ trigger, dialog, input, list, status, close }, commands) {
  if (!list.id) throw Error('Missing list ID');
  matches(commands, '');
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let previous;
  let items = [];
  let active = -1;
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-keyshortcuts', 'Control+k Meta+k');

  function select(index) {
    active = Math.max(-1, Math.min(index, items.length - 1));
    for (const [i, node] of Array.from(list.children).entries()) {
      node.setAttribute('aria-selected', String(i === active));
    }
    const node = list.children[active];
    if (!node) return input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-activedescendant', node.id);
    node.scrollIntoView({ block: 'nearest' });
  }

  function render() {
    items = matches(commands, input.value);
    list.replaceChildren(...items.map((command, i) => {
      const node = document.createElement('li');
      node.id = list.id + '-option-' + i;
      node.setAttribute('role', 'option');
      node.textContent = command.label;
      return node;
    }));
    select(items.length ? 0 : -1);
    list.hidden = !items.length;
    input.setAttribute('aria-expanded', String(!list.hidden));
    status.textContent = items.length ? '' : 'No matching commands';
  }

  function open() {
    if (dialog.open) {
      input.focus({ preventScroll: true });
      input.select();
      return;
    }
    previous = document.activeElement;
    input.value = '';
    dialog.showModal();
    input.focus({ preventScroll: true });
    render();
  }

  function dismiss() {
    if (!dialog.open) return;
    dialog.close();
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    (previous?.isConnected && previous !== document.body ? previous : trigger).focus();
  }

  function choose(index) {
    const command = items[index];
    if (!command || !dialog.open) return;
    dismiss();
    command.run();
  }

  trigger.addEventListener('click', open, options);
  close.addEventListener('click', dismiss, options);
  dialog.addEventListener('cancel', e => { e.preventDefault(); dismiss(); }, options);
  document.addEventListener('keydown', e => {
    if (!chord(e) || (!dialog.open && document.querySelector('dialog[open]'))) return;
    if (!dialog.open && e.composedPath().some(n =>
      n.isContentEditable || n.matches?.('input,textarea,select,[role="textbox"]'))) return;
    e.preventDefault();
    open();
  }, options);
  input.addEventListener('input', render, options);
  input.addEventListener('keydown', e => {
    if (e.isComposing || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'Enter') {
      if (!e.repeat) choose(active);
    } else if (items.length) {
      select(Math.max(0, active + (e.key === 'ArrowDown' ? 1 : -1)));
    }
  }, options);
  list.addEventListener('click', e => {
    choose(Array.from(list.children).indexOf(e.target));
  }, options);
  return () => { controller.abort(); dismiss(); };
}
```

## Integrate and verify

Return the disposer from the React effect. Keep the dialog mounted so opening focuses immediately. For conditional rendering focus after mount, cancel any pending animation frame on cleanup and never delay focus for an entrance effect.

- Use a responsive dialog width, a scrollable list, a visible focus ring and a non-color cue for the selected option. Respect reduced motion.
- Test both opening chords and the button. Check focus, text selection on reopen, Tab containment, arrows, no matches, Enter, click, Escape and the focus destination after navigation.
- Check typing and composition in the palette and other editors. Test help and remapping with a screen reader. Verify no duplicate callbacks after unmount and remount.
- For remote [site search](site-search.md), discard stale results and keep loading, empty and error messages distinct. Handle asynchronous command failures in the owning action.
