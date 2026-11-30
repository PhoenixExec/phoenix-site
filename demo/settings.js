// bono my thread safety is gone
// Somehow Palpatine has returned, again.
window.workspaceSettings = (() => {
  const fields = [
    [
      "Execution",
      "clearOutputOnRun",
      "Clear output on run",
      "Start each run with an empty output panel.",
      "boolean",
      false,
    ],
    [
      "Execution",
      "revealOutputOnRun",
      "Show output on run",
      "Open the output panel when sending a script.",
      "boolean",
      false,
    ],
    [
      "General",
      "alwaysOnTop",
      "Always on top",
      "Keep Phoenix above the game.",
      "boolean",
      false,
    ],
    [
      "General",
      "rememberWindowSize",
      "Remember window size",
      "Restore the window size on the next launch.",
      "boolean",
      true,
    ],
    [
      "General",
      "notifications",
      "Notifications",
      "Show non-execution notices. Script feedback stays in Output.",
      "boolean",
      true,
    ],
    [
      "Editor",
      "fontFamily",
      "Font",
      "Choose an installed code font.",
      ["Cascadia Mono", "Consolas", "Cascadia Code", "JetBrains Mono"],
      "Cascadia Mono",
    ],
    [
      "Editor",
      "fontSize",
      "Font size",
      "Size of text in the editor.",
      [12, 13, 14, 15, 16, 18, 20],
      14,
    ],
    [
      "Editor",
      "lineHeight",
      "Line height",
      "Space between lines of code.",
      [1.4, 1.5, 1.6, 1.8, 2],
      1.6,
    ],
    [
      "Editor",
      "fontLigatures",
      "Font ligatures",
      "Join supported character pairs.",
      "boolean",
      false,
    ],
    ["Editor", "tabSize", "Tab size", "Indentation width.", [2, 4, 8], 4],
    [
      "Editor",
      "insertSpaces",
      "Indent with spaces",
      "Use spaces when indenting.",
      "boolean",
      true,
    ],
    [
      "Editor",
      "wordWrap",
      "Word wrap",
      "Keep long lines inside the editor.",
      "boolean",
      false,
    ],
    [
      "Editor",
      "minimap",
      "Minimap",
      "Show a compact code overview.",
      "boolean",
      false,
    ],
    [
      "Editor",
      "lineNumbers",
      "Line numbers",
      "Choose how line numbers appear.",
      ["on", "relative", "off"],
      "on",
    ],
    [
      "Editor",
      "bracketColors",
      "Bracket pair colours",
      "Colour matching brackets by depth.",
      "boolean",
      true,
    ],
    [
      "Editor",
      "indentGuides",
      "Indent guides",
      "Show indentation guides.",
      "boolean",
      true,
    ],
    [
      "Editor",
      "highlightLine",
      "Highlight current line",
      "Highlight the line containing the cursor.",
      "boolean",
      true,
    ],
    [
      "Editor",
      "smoothScrolling",
      "Smooth scrolling",
      "Animate scrolling in the editor.",
      "boolean",
      false,
    ],
    [
      "Editor",
      "cursorStyle",
      "Cursor style",
      "Shape of the editor cursor.",
      ["line", "block", "underline"],
      "line",
    ],
    [
      "Editor",
      "cursorBlinking",
      "Cursor blinking",
      "Choose the cursor animation.",
      ["blink", "smooth", "solid"],
      "blink",
    ],
    [
      "Editor",
      "autoClose",
      "Auto-close brackets and quotes",
      "Insert matching brackets and quotes.",
      "boolean",
      true,
    ],
    [
      "Editor",
      "quickSuggestions",
      "Suggestions",
      "Show available editor suggestions while typing.",
      "boolean",
      true,
    ],
    [
      "Editor",
      "stickyScroll",
      "Sticky scroll",
      "Keep the current code scope in view.",
      "boolean",
      false,
    ],
    [
      "Editor",
      "folding",
      "Code folding",
      "Collapse blocks of code.",
      "boolean",
      true,
    ],
    [
      "Editor",
      "whitespace",
      "Show whitespace",
      "Make spaces and tabs visible.",
      ["none", "boundary", "all"],
      "none",
    ],
    [
      "Appearance",
      "theme",
      "Accent",
      "Use the Phoenix ember accent, or choose another colour.",
      ["ember", "graphite", "blue"],
      "ember",
    ],
    [
      "Appearance",
      "explorerSide",
      "Explorer side",
      "Place the script explorer on either side.",
      ["right", "left"],
      "right",
    ],
    [
      "Appearance",
      "explorerHidden",
      "Show explorer",
      "Keep saved scripts beside your editor.",
      "inverted",
      false,
    ],
    [
      "Appearance",
      "outputHidden",
      "Show output",
      "Keep the output panel open.",
      "inverted",
      false,
    ],
    [
      "Appearance",
      "statusBar",
      "Status bar",
      "Show cursor position and connection status.",
      "boolean",
      true,
    ],
    [
      "Appearance",
      "compactLayout",
      "Compact layout",
      "Use smaller file rows and settings spacing.",
      "boolean",
      false,
    ],
    [
      "Appearance",
      "reduceMotion",
      "Reduce motion",
      "Disable interface and editor animation.",
      "boolean",
      false,
    ],
    [
      "Output",
      "timestamps",
      "Timestamps",
      "Show the time beside each message.",
      "boolean",
      true,
    ],
    [
      "Output",
      "outputLimit",
      "Message limit",
      "Maximum messages retained in this session.",
      [500, 2000, 5000],
      2000,
    ],
    [
      "Output",
      "autoRevealErrors",
      "Reveal errors",
      "Open Output when a script cannot be sent.",
      "boolean",
      true,
    ],
  ];
  const categories = [
    "General",
    "Editor",
    "Execution",
    "Appearance",
    "Output",
    "Connection",
    "Keybinds",
  ];
  const defaults = {
    accentDefaultVersion: 2,
    ...Object.fromEntries(fields.map((field) => [field[1], field[5]])),
  };
  function restore(saved, current) {
    const result = { ...current };
    for (const [, key, , , type, fallback] of fields) {
      const value = saved?.[key];
      result[key] = Array.isArray(type)
        ? type.includes(value)
          ? value
          : fallback
        : typeof value === "boolean"
          ? value
          : fallback;
    }
    if (saved?.accentDefaultVersion !== 2)
      result.theme = "ember";
    result.accentDefaultVersion = 2;
    return result;
  }
  function mount(root) {
    root.innerHTML =
      '<aside class="settings-nav"><div class="settings-nav-title">Settings</div><input id="settingsSearch" type="search" placeholder="Search settings…" aria-label="Search settings"><nav id="settingsCategories" aria-label="Settings categories"></nav></aside><div class="settings-content"><div class="settings-heading"><div><h1 id="settingsHeading">General</h1><p id="settingsSubtitle">Make Phoenix work your way.</p></div><button id="closeSettings" class="icon-button" aria-label="Close settings" data-icon="close"></button></div><div id="settingsFields"></div><div id="settingsConnection" hidden><h2>Installed components</h2><p class="muted">Custom builds can be selected here.</p><label class="field-label" for="dllPath">Module</label><div class="path-row"><input id="dllPath" readonly><button id="pickDll" class="button">Browse</button></div><label class="field-label" for="injectorPath">Injector</label><div class="path-row"><input id="injectorPath" readonly><button id="pickInjector" class="button">Browse</button></div><div class="component-line"><span>Decompiler</span><span id="decompilerStatus">Checking installation</span></div><h2 class="diagnostics-heading">Connection details</h2><div class="diagnostics"><span>Client PID</span><code id="robloxPidLabel">—</code><span>Module port</span><code id="modulePortLabel">—</code><span>Output listener</span><code id="consoleStatus">Starting</code></div><p class="muted">Account names become available once a client is attached. Identification works independently of the output listener.</p></div><div id="settingsKeybinds" hidden><table class="keybind-table"><tbody></tbody></table></div><p id="settingsEmpty" class="muted" hidden>No settings match your search.</p></div>';
    root.querySelector("#settingsSearch").placeholder =
      `Search ${fields.length} settings…`;
    const nav = root.querySelector("#settingsCategories"),
      container = root.querySelector("#settingsFields");
    for (const category of categories) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.category = category;
      button.textContent = category;
      nav.append(button);
    }
    for (const [category, key, label, description, type] of fields) {
      const row = document.createElement("label");
      row.className = "setting-row";
      row.dataset.category = category;
      row.dataset.search = `${category} ${label} ${description}`.toLowerCase();
      const copy = document.createElement("div"),
        name = document.createElement("strong"),
        detail = document.createElement("p");
      name.textContent = label;
      detail.textContent = description;
      copy.append(name, detail);
      const control = document.createElement(
        Array.isArray(type) ? "select" : "input",
      );
      control.id = key;
      control.dataset.preference = key;
      control.setAttribute("aria-label", label);
      if (Array.isArray(type)) {
        for (const value of type) {
          const option = document.createElement("option");
          option.value = String(value);
          option.textContent = String(value).replace(/^./, (s) =>
            s.toUpperCase(),
          );
          control.append(option);
        }
      } else {
        control.type = "checkbox";
        control.className = "setting-switch";
        control.setAttribute("role", "switch");
      }
      row.append(copy, control);
      container.append(row);
    }
    const keys = [
      ["Ctrl+N", "New document"],
      ["Ctrl+O", "Open file"],
      ["Ctrl+S", "Save"],
      ["Ctrl+Shift+S", "Save as"],
      ["Ctrl+W", "Close document"],
      ["Ctrl+P", "Find script"],
      ["Ctrl+B", "Toggle explorer"],
      ["Ctrl+J", "Toggle output"],
      ["F5 / Ctrl+Enter", "Run selected document"],
    ];
    const body = root.querySelector(".keybind-table tbody");
    for (const [key, action] of keys) {
      const row = document.createElement("tr"),
        a = document.createElement("td"),
        b = document.createElement("td");
      a.textContent = action;
      b.textContent = key;
      row.append(a, b);
      body.append(row);
    }
    let selected = "General";
    function filter() {
      const query = root
        .querySelector("#settingsSearch")
        .value.trim()
        .toLowerCase();
      let visible = 0;
      for (const row of container.children) {
        row.hidden = query
          ? !row.dataset.search.includes(query)
          : row.dataset.category !== selected;
        if (!row.hidden) visible++;
      }
      for (const button of nav.children) {
        button.classList.toggle(
          "active",
          !query && button.dataset.category === selected,
        );
        button.setAttribute(
          "aria-current",
          !query && button.dataset.category === selected ? "page" : "false",
        );
      }
      root.querySelector("#settingsHeading").textContent = query
        ? "Search results"
        : selected;
      root.querySelector("#settingsSubtitle").textContent = query
        ? "Matching options across your workspace."
        : {
            General: "Window behaviour and notifications.",
            Editor: "Font, indentation and the way you write.",
            Execution: "Keep execution feedback where you want it.",
            Appearance: "A quieter workspace, arranged your way.",
            Output: "Choose how messages appear.",
            Connection: "Installed components and the selected client.",
            Keybinds: "Keep your hands on the keyboard.",
          }[selected];
      root.querySelector("#settingsConnection").hidden =
        !!query || selected !== "Connection";
      root.querySelector("#settingsKeybinds").hidden =
        !!query || selected !== "Keybinds";
      root.querySelector("#settingsEmpty").hidden =
        visible > 0 ||
        (!query && ["Connection", "Keybinds"].includes(selected));
    }
    for (const button of nav.children)
      button.onclick = () => {
        selected = button.dataset.category;
        root.querySelector("#settingsSearch").value = "";
        root.querySelector(".settings-content").scrollTop = 0;
        filter();
      };
    root.querySelector("#settingsSearch").oninput = filter;
    filter();
  }
  function bind(onChange) {
    for (const [, key, , , type] of fields) {
      const control = document.getElementById(key);
      control.onchange = () => {
        let value = Array.isArray(type)
          ? typeof type[0] === "number"
            ? Number(control.value)
            : control.value
          : type === "inverted"
            ? !control.checked
            : control.checked;
        onChange(key, value);
      };
    }
  }
  function sync(preferences) {
    for (const [, key, , , type] of fields) {
      const control = document.getElementById(key);
      if (Array.isArray(type)) control.value = String(preferences[key]);
      else
        control.checked =
          type === "inverted" ? !preferences[key] : preferences[key];
    }
  }
  function editorOptions(p) {
    return {
      fontFamily: `${p.fontFamily}, Consolas, monospace`,
      fontSize: p.fontSize,
      lineHeight: Math.round(p.fontSize * p.lineHeight),
      fontLigatures: p.fontLigatures,
      tabSize: p.tabSize,
      insertSpaces: p.insertSpaces,
      wordWrap: p.wordWrap ? "on" : "off",
      minimap: { enabled: p.minimap },
      lineNumbers: p.lineNumbers,
      bracketPairColorization: { enabled: p.bracketColors },
      guides: { indentation: p.indentGuides },
      renderLineHighlight: p.highlightLine ? "line" : "none",
      smoothScrolling: p.smoothScrolling && !p.reduceMotion,
      cursorStyle: p.cursorStyle,
      cursorBlinking: p.reduceMotion ? "solid" : p.cursorBlinking,
      autoClosingBrackets: p.autoClose ? "languageDefined" : "never",
      autoClosingQuotes: p.autoClose ? "languageDefined" : "never",
      quickSuggestions: p.quickSuggestions,
      stickyScroll: { enabled: p.stickyScroll },
      folding: p.folding,
      renderWhitespace: p.whitespace,
    };
  }
  return { defaults, restore, mount, bind, sync, editorOptions };
})();
