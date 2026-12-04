/*
 * Shared presentation-only slot list for the popup and sidebar.
 * Browser actions and storage remain in each view controller.
 */
(function () {
  function shortUrl(url) {
    if (!url)
      return "";

    try {
      const parsed = new URL(url);
      const path = parsed.pathname === "/" ? "" : parsed.pathname;
      return parsed.hostname + path;
    } catch (_) {
      return url;
    }
  }

  function render(container, slotViews, {
    showShortcutKeys = false,
    onJump,
    onAssign,
    onUnassign,
    onMissingShortcut,
    getJumpTooltip
  } = {}) {
    container.textContent = "";

    for (const slotView of slotViews) {
      const row = document.createElement("li");
      row.className = [
        "slot-row",
        slotView.assigned ? "" : "empty",
        slotView.isCurrentTab ? "current" : ""
      ].filter(Boolean).join(" ");

      // Assigned slots navigate; empty slots are labels, not controls.
      // Assignment and unassignment are handled exclusively by the +/- button.
      const main = document.createElement(slotView.assigned ? "button" : "div");
      main.className = "slot-main";

      if (slotView.assigned) {
        main.type = "button";
        const mainLabel = "Jump to Slot " + slotView.slot + ": " + slotView.title;
        main.setAttribute("aria-label", mainLabel);
        main.title = getJumpTooltip?.(slotView) || mainLabel;
        main.addEventListener("click", () => {
          if (onJump)
            onJump(slotView.slot);
        });
      }

      // Only an unassigned shortcut is an independent button. Otherwise the
      // badge stays inside the main element, retaining existing jump behavior.
      const shortcut = slotView.assigned
        ? slotView.jumpShortcut
        : slotView.assignShortcut;
      const missingShortcut = showShortcutKeys && !shortcut && onMissingShortcut;
      const badge = document.createElement(missingShortcut ? "button" : "span");
      badge.className = "slot-badge";
      badge.textContent = showShortcutKeys ? (shortcut || "No key") : String(slotView.slot);
      badge.classList.toggle("show-keys", showShortcutKeys);

      if (missingShortcut) {
        badge.type = "button";
        badge.classList.add("missing-shortcut");
        const purpose = slotView.assigned ? "jump to" : "assign";
        badge.title = "No shortcut assigned. Click for shortcut setup.";
        badge.setAttribute(
          "aria-label",
          `No shortcut to ${purpose} Slot ${slotView.slot}. Set up keyboard shortcuts.`
        );
        badge.addEventListener("click", () => {
          onMissingShortcut(slotView, badge);
        });
      }

      const details = document.createElement("span");
      details.className = "slot-details";

      const title = document.createElement("span");
      title.className = "slot-title";
      title.textContent = slotView.assigned ? slotView.title : "Unassigned";
      details.append(title);

      // The subtitle is always the shortened URL, never shortcut metadata.
      const urlLabel = slotView.assigned ? shortUrl(slotView.url) : "";
      if (urlLabel) {
        const subtitle = document.createElement("span");
        subtitle.className = "slot-subtitle";
        subtitle.textContent = urlLabel;
        details.append(subtitle);
      }

      const action = document.createElement("button");
      action.type = "button";
      action.className = "slot-action";
      action.textContent = slotView.assigned ? "×" : "+";
      action.title = slotView.assigned
        ? "Unassign Slot " + slotView.slot
        : "Assign active tab to Slot " + slotView.slot;
      action.setAttribute("aria-label", action.title);
      action.addEventListener("click", () => {
        const handler = slotView.assigned ? onUnassign : onAssign;
        if (handler)
          handler(slotView.slot);
      });

      if (missingShortcut) {
        // A nested button would be invalid HTML and would steal the jump
        // click. Make the No key action a sibling of the main element.
        main.append(details);
        row.append(badge, main, action);
      } else {
        main.append(badge, details);
        row.append(main, action);
      }

      container.append(row);
    }
  }

  globalThis.TabJumpSlotList = { render };
}());
