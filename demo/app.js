// bono my thread safety is gone
// Phoenix workspace. The stack trace has entered the chat.
"use strict";
const $ = (id) => document.getElementById(id);
const host = window.chrome?.webview;
workspaceSettings.mount($("settingsPage"));
const icons = {
  minimize: "M5 12h14",
  maximize: "M5 5h14v14H5Z",
  restore: "M8 4h12v12M4 8h12v12H4Z",
  users: "M15 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM17 4a4 4 0 0 1 0 8M21 21v-2a4 4 0 0 0-3-3.87",
  flame:
    "M12 3c-1 4-5 6-5 10a5 5 0 0 0 10 0c0-2-1-3-2-4 0 2-1 3-2 3 0-3-1-6-1-9Z",
  files: "M8 7V3h12v14h-4M4 7h12v14H4Z",
  file: "M6 3h8l4 4v14H6ZM14 3v5h4",
  folder: "M3 6h7l2 2h9v12H3Z",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM16 16l5 5",
  settings:
    "M9 3h6l1 4 4 1v8l-4 1-1 4H9l-1-4-4-1V8l4-1ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  terminal: "M3 4h18v16H3ZM7 9l3 3-3 3M13 15h4",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M18 6 6 18",
  save: "M4 3h13l3 3v15H4ZM8 3v6h8V3M8 21v-8h8v8",
  open: "M3 8V4h7l2 3h8v3M3 10h19l-3 10H3Z",
  run: "M7 4v16l13-8Z",
  copy: "M8 8h13v13H8ZM16 8V3H3v13h5",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7",
  refresh: "M20 8a8 8 0 1 0 0 8M20 3v5h-5",
  chevron: "m6 9 6 6 6-6",
};
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.6");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("d", icons[name] || icons.file);
  svg.append(path);
  return svg;
}
document
  .querySelectorAll("[data-icon]")
  .forEach((node) => node.append(icon(node.dataset.icon)));
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
const state = {
  scripts: [],
  clients: [],
  modulePort: 0,
  robloxPid: 0,
  connectionState: "checking",
  consoleUp: false,
  injecting: false,
};
const sessionKey = "phoenix.workspace.v1";
let documents = [],
  activeId,
  editor,
  monacoReady = false,
  changingModel = false,
  recoveryTimer,
  settingsOpen = false;
let appliedAccent;
let logs = [],
  logTimer,
  unreadErrors = 0,
  persistWarning = false;
let preferences = {
  ...workspaceSettings.defaults,
  explorerWidth: 230,
  outputHeight: 180,
  explorerHidden: false,
  outputHidden: false,
  fontSize: 14,
  wordWrap: false,
  minimap: false,
};
const pendingSaves = new Map();
const pendingReads = new Map();
const keyFor = (name) => name?.toLocaleLowerCase("en-US");
const activeDocument = () => documents.find((doc) => doc.id === activeId);
const isDirty = (doc) => doc.body !== doc.savedBody;
function notify(text) {
  if (!preferences.notifications) return;
  $("noticeText").textContent = text;
  $("notice").hidden = false;
}
function send(action, payload = {}) {
  if (host) {
    host.postMessage({ action, payload });
    return true;
  }
  notify("This action is available in the Phoenix desktop app.");
  return false;
}
function persist() {
  clearTimeout(recoveryTimer);
  try {
    localStorage.setItem(
      sessionKey,
      JSON.stringify({
        version: 1,
        activeId,
        preferences,
        documents: documents.map(
          ({ id, name, path, body, savedBody, viewState }) => ({
            id,
            name,
            path,
            body,
            savedBody,
            viewState,
          }),
        ),
      }),
    );
    $("draftStatus").textContent = "Drafts saved locally";
  } catch {
    $("draftStatus").textContent = "Recovery unavailable";
    if (!persistWarning) {
      notify(
        "Draft recovery could not be saved. Save your documents before closing Phoenix.",
      );
      persistWarning = true;
    }
  }
}
function scheduleRecovery() {
  $("draftStatus").textContent = "Saving drafts…";
  clearTimeout(recoveryTimer);
  recoveryTimer = setTimeout(persist, 250);
}
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(sessionKey) || "null");
    if (saved?.version !== 1 || !Array.isArray(saved.documents)) return;
    const ids = new Set();
    documents = saved.documents
      .filter(
        (doc) =>
          doc &&
          typeof doc.id === "string" &&
          !ids.has(doc.id) &&
          ids.add(doc.id) &&
          typeof doc.name === "string" &&
          typeof doc.body === "string" &&
          typeof doc.savedBody === "string",
      )
      .map((doc) => ({
        ...doc,
        path: typeof doc.path === "string" ? doc.path : null,
      }));
    activeId = documents.some((doc) => doc.id === saved.activeId)
      ? saved.activeId
      : documents[0]?.id;
    const p = saved.preferences || {};
    preferences = workspaceSettings.restore(p, preferences);
    for (const key of ["explorerHidden", "outputHidden", "wordWrap", "minimap"])
      if (typeof p[key] === "boolean") preferences[key] = p[key];
    preferences.explorerWidth = Math.max(
      180,
      Math.min(360, Number(p.explorerWidth) || 230),
    );
    preferences.outputHeight = Math.max(
      95,
      Math.min(400, Number(p.outputHeight) || 180),
    );
    preferences.fontSize = [12, 13, 14, 15, 16, 18, 20].includes(p.fontSize)
      ? p.fontSize
      : 14;
  } catch {
    notify(
      "The previous workspace could not be recovered. Saved script files are unchanged.",
    );
  }
}
function newDocument(body = "", name) {
  let number = 1;
  while (documents.some((doc) => doc.name === `Untitled ${number}`)) number++;
  const doc = {
    id: crypto.randomUUID(),
    name: name || `Untitled ${number}`,
    path: null,
    body,
    savedBody: "",
    viewState: null,
  };
  documents.push(doc);
  activateDocument(doc.id);
  return doc;
}
function rememberView() {
  const doc = activeDocument();
  if (doc && monacoReady) doc.viewState = editor.saveViewState();
}
function modelFor(doc) {
  if (!doc.model) {
    doc.model = monaco.editor.createModel(
      doc.body,
      "lua",
      monaco.Uri.parse(`phoenix://document/${doc.id}.lua`),
    );
    doc.listener = doc.model.onDidChangeContent(() => {
      doc.body = doc.model.getValue();
      renderTabs();
      scheduleRecovery();
    });
  }
  doc.model.updateOptions({
    tabSize: preferences.tabSize,
    insertSpaces: preferences.insertSpaces,
  });
  return doc.model;
}
function activateDocument(id) {
  if (!documents.some((doc) => doc.id === id)) return;
  rememberView();
  activeId = id;
  setSettings(false);
  const doc = activeDocument();
  changingModel = true;
  if (monacoReady) {
    editor.setModel(modelFor(doc));
    if (doc.viewState) editor.restoreViewState(doc.viewState);
  } else $("fallbackEditor").value = doc.body;
  changingModel = false;
  renderTabs();
  renderScripts();
  updateCursor();
  scheduleRecovery();
}
function renderTabs() {
  const strip = $("documentTabs");
  strip.replaceChildren();
  for (const doc of documents) {
    const tab = element(
      "div",
      "document-tab" + (doc.id === activeId ? " active" : ""),
    );
    const button = element("button");
    button.type = "button";
    button.id = `tab-${doc.id}`;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-selected", String(doc.id === activeId));
    button.tabIndex = doc.id === activeId ? 0 : -1;
    button.title = doc.name + (isDirty(doc) ? " — Unsaved changes" : "");
    button.append(icon("file"), element("span", "tab-name", doc.name));
    button.onclick = () => activateDocument(doc.id);
    button.onkeydown = (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key))
        return;
      event.preventDefault();
      const at = documents.indexOf(doc);
      const index =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? documents.length - 1
            : (at + (event.key === "ArrowRight" ? 1 : -1) + documents.length) %
              documents.length;
      activateDocument(documents[index].id);
      $(`tab-${activeId}`)?.focus();
    };
    const close = element(
      "button",
      "close-tab" + (isDirty(doc) ? " dirty" : ""),
      isDirty(doc) ? "●" : "×",
    );
    close.type = "button";
    close.setAttribute("aria-label", `Close ${doc.name}`);
    close.onclick = () => closeDocument(doc.id);
    tab.append(button, close);
    tab.onauxclick = (e) => {
      if (e.button === 1) {
        e.preventDefault();
        closeDocument(doc.id);
      }
    };
    strip.append(tab);
  }
  $("currentFile").textContent = activeDocument()?.name || "Untitled";
}
let modalResolve;
function showDialog({ title, description, value = null, confirm = "Save" }) {
  if (modalResolve) return Promise.resolve(null);
  $("dialogTitle").textContent = title;
  $("dialogDescription").textContent = description;
  $("dialogConfirm").textContent = confirm;
  $("dialogInput").hidden = value === null;
  $("dialogInputLabel").hidden = value === null;
  $("dialogInput").value = value || "";
  $("dialogError").textContent = "";
  $("fileDialog").showModal();
  if (value !== null) {
    $("dialogInput").focus();
    $("dialogInput").select();
  } else $("dialogCancel").focus();
  return new Promise((resolve) => {
    modalResolve = resolve;
  });
}
function finishDialog(value) {
  $("fileDialog").close();
  const resolve = modalResolve;
  modalResolve = null;
  resolve?.(value);
}
$("fileForm").onsubmit = (event) => {
  event.preventDefault();
  if (!$("dialogInput").hidden && !validName($("dialogInput").value.trim())) {
    $("dialogError").textContent =
      "Use a valid .lua or .luau file name, without folders.";
    return;
  }
  finishDialog($("dialogInput").hidden ? true : $("dialogInput").value.trim());
};
$("dialogCancel").onclick = () => finishDialog(null);
$("fileDialog").addEventListener("cancel", (event) => {
  event.preventDefault();
  finishDialog(null);
});
function validName(name) {
  return (
    /\.(lua|luau)$/i.test(name) &&
    !/[<>:"/\\|?*\x00-\x1f]/.test(name) &&
    !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])\./i.test(name) &&
    name.length <= 160 &&
    !name.endsWith(" ") &&
    !name.endsWith(".")
  );
}
async function closeDocument(id) {
  const doc = documents.find((d) => d.id === id);
  if (!doc) return;
  if (
    isDirty(doc) &&
    !(await showDialog({
      title: "Discard unsaved changes?",
      description: `Changes to ${doc.name} will be discarded when you close this tab.`,
      confirm: "Discard changes",
    }))
  )
    return;
  const index = documents.indexOf(doc);
  documents.splice(index, 1);
  if (activeId === id) {
    if (documents.length) {
      activeId = undefined;
      activateDocument(documents[Math.min(index, documents.length - 1)].id);
    } else {
      activeId = undefined;
      newDocument();
    }
  } else renderTabs();
  doc.listener?.dispose();
  doc.model?.dispose();
  persist();
}
async function saveDocument(saveAs = false) {
  const doc = activeDocument();
  if (!doc) return;
  let name = doc.path;
  if (!name || saveAs) {
    name = await showDialog({
      title: "Save script",
      description: "Save a copy in your local Phoenix workspace.",
      value:
        doc.path ||
        (doc.name.startsWith("Untitled ") ? "script.luau" : doc.name),
    });
    if (!name || !documents.includes(doc)) return;
  }
  if (
    state.scripts.some((existing) => keyFor(existing) === keyFor(name)) &&
    keyFor(doc.path) !== keyFor(name)
  ) {
    if (
      !(await showDialog({
        title: "Replace existing script?",
        description: `A script named ${name} already exists. Its saved contents will be replaced.`,
        confirm: "Replace script",
      }))
    )
      return;
    const open = documents.find(
      (other) => other.id !== doc.id && keyFor(other.path) === keyFor(name),
    );
    if (open) {
      notify(
        "That script is open in another tab. Choose a different name or save that tab directly.",
      );
      return;
    }
  }
  const requestId = crypto.randomUUID();
  if (send("saveScript", { name, body: doc.body, requestId })) {
    pendingSaves.set(requestId, { documentId: doc.id, name, body: doc.body });
    $("draftStatus").textContent = "Saving file…";
  }
}
function openSaved(name) {
  const existing = documents.find((doc) => keyFor(doc.path) === keyFor(name));
  if (existing) {
    activateDocument(existing.id);
    return;
  }
  if ([...pendingReads.values()].includes(keyFor(name))) return;
  const requestId = crypto.randomUUID();
  if (send("readScript", { name, requestId }))
    pendingReads.set(requestId, keyFor(name));
}
function renderScripts() {
  const list = $("scriptList");
  list.replaceChildren();
  $("scriptCount").textContent = state.scripts.length;
  const query = $("scriptSearch").value.toLocaleLowerCase();
  const names = state.scripts.filter((name) =>
    name.toLocaleLowerCase().includes(query),
  );
  if (!names.length) {
    const empty = element("div", "empty");
    empty.append(
      element(
        "strong",
        "",
        query ? "No matching scripts" : "Make room for an idea.",
      ),
      element(
        "span",
        "",
        query
          ? "Try a different file name."
          : "Your saved scripts will appear here.",
      ),
    );
    if (!query) {
      const create = element("button", "", "Create a script");
      create.onclick = () => newDocument();
      empty.append(create);
    }
    list.append(empty);
    return;
  }
  for (const name of names) {
    const row = element(
      "div",
      "script-item" +
        (keyFor(activeDocument()?.path) === keyFor(name) ? " active" : ""),
    );
    const open = element("button");
    open.type = "button";
    open.title = name;
    open.append(icon("file"), element("span", "", name));
    open.onclick = () => openSaved(name);
    const remove = element("button", "icon-button delete");
    remove.type = "button";
    remove.append(icon("trash"));
    remove.setAttribute("aria-label", `Delete ${name}`);
    remove.onclick = async () => {
      if (
        await showDialog({
          title: "Move script to Recycle Bin?",
          description: `${name} will be removed from your saved scripts. Open tabs will remain as drafts.`,
          confirm: "Move to Recycle Bin",
        })
      )
        send("deleteScript", { name });
    };
    row.append(open, remove);
    list.append(row);
  }
}
function applyLayout(save = false) {
  const root = $("app");
  root.classList.toggle("explorer-hidden", preferences.explorerHidden);
  root.classList.toggle("output-hidden", preferences.outputHidden);
  document.documentElement.style.setProperty(
    "--explorer",
    `${preferences.explorerWidth}px`,
  );
  const maxHeight = Math.max(
    95,
    Math.floor(
      document.querySelector(".workspace")?.clientHeight || window.innerHeight,
    ) - 170,
  );
  document.documentElement.style.setProperty(
    "--output",
    `${Math.min(preferences.outputHeight, maxHeight)}px`,
  );
  $("showExplorer").classList.toggle(
    "active",
    !preferences.explorerHidden && !settingsOpen && $("accountsDialog").hidden,
  );
  $("showExplorer").setAttribute(
    "aria-pressed",
    String(!preferences.explorerHidden),
  );
  workspaceSettings.sync(preferences);
  root.dataset.theme = preferences.theme;
  document.documentElement.dataset.theme = preferences.theme;
  root.classList.toggle("explorer-right", preferences.explorerSide === "right");
  root.classList.toggle("status-hidden", !preferences.statusBar);
  root.classList.toggle("compact", preferences.compactLayout);
  root.classList.toggle("reduce-motion", preferences.reduceMotion);
  root.classList.toggle("timestamps-hidden", !preferences.timestamps);
  if (monacoReady)
    editor.updateOptions(workspaceSettings.editorOptions(preferences));
  if (monacoReady) {
    const colour =
      preferences.theme === "ember"
        ? "#FF5A40"
        : preferences.theme === "blue"
          ? "#91B6EE"
          : "#E4E7ED";
    if (editor.getModel())
      editor.getModel().updateOptions({
        tabSize: preferences.tabSize,
        insertSpaces: preferences.insertSpaces,
      });
    if (appliedAccent !== colour) {
      appliedAccent = colour;
      monaco.editor.defineTheme("phoenix-custom", {
        base: "vs-dark",
        inherit: true,
        rules: [
          { token: "keyword", foreground: "B8C9E1" },
          { token: "string", foreground: "B7CA9C" },
          { token: "number", foreground: "D4B595" },
          { token: "comment", foreground: "808A9B", fontStyle: "italic" },
        ],
        colors: {
          "editor.background": "#111216",
          "editor.foreground": "#E8E9EE",
          "editorCursor.foreground": colour,
          "editorLineNumber.foreground": "#616B7B",
          "editorLineNumber.activeForeground": "#B7BDCA",
          "editor.lineHighlightBackground": "#191B21",
          "editor.selectionBackground": colour + "2E",
          "editor.inactiveSelectionBackground": colour + "18",
          "editor.findMatchBackground": colour + "40",
          "editor.findMatchBorder": colour,
          "editor.findMatchHighlightBackground": colour + "20",
          focusBorder: colour,
        },
      });
      monaco.editor.setTheme("phoenix-custom");
    }
  }
  $("fallbackEditor")?.style.setProperty(
    "font-size",
    `${preferences.fontSize}px`,
  );
  $("fallbackEditor")?.style.setProperty(
    "font-family",
    `${preferences.fontFamily}, Consolas, monospace`,
  );
  $("fallbackEditor")?.style.setProperty(
    "line-height",
    String(preferences.lineHeight),
  );
  $("fallbackEditor")?.style.setProperty(
    "tab-size",
    String(preferences.tabSize),
  );
  if (!preferences.outputHidden) {
    unreadErrors = 0;
    $("unreadErrors").textContent = "";
  }
  $("explorerResize").setAttribute("aria-valuemin", "180");
  $("explorerResize").setAttribute("aria-valuemax", "360");
  $("explorerResize").setAttribute(
    "aria-valuenow",
    String(preferences.explorerWidth),
  );
  $("outputResize").setAttribute("aria-valuemin", "95");
  $("outputResize").setAttribute(
    "aria-valuemax",
    String(Math.min(400, maxHeight)),
  );
  $("outputResize").setAttribute(
    "aria-valuenow",
    String(Math.min(preferences.outputHeight, maxHeight)),
  );
  if (save) persist();
}
function setSettings(open) {
  setView(open ? "settings" : "editor");
}
function setView(view) {
  settingsOpen = view === "settings";
  const accounts = view === "accounts";
  $("app").classList.toggle("settings-open", settingsOpen);
  $("app").classList.toggle("accounts-open", accounts);
  $("settingsPage").hidden = !settingsOpen;
  $("accountsDialog").hidden = !accounts;
  $("editorPage").hidden = settingsOpen || accounts;
  for (const [id, page] of [["showEditor", "editor"], ["showAccounts", "accounts"], ["showSettings", "settings"]]) {
    $(id).classList.toggle("active", page === view);
    if (page === view) $(id).setAttribute("aria-current", "page");
    else $(id).removeAttribute("aria-current");
  }
  $("showExplorer").classList.toggle(
    "active",
    !preferences.explorerHidden && view === "editor",
  );
  if (view === "editor" && monacoReady) requestAnimationFrame(() => editor.layout());
}
function toggleOutput() {
  preferences.outputHidden = !preferences.outputHidden;
  applyLayout(true);
}
function updateCursor() {
  let line = 1,
    column = 1;
  if (monacoReady) {
    const position = editor.getPosition();
    line = position?.lineNumber || 1;
    column = position?.column || 1;
  } else {
    const ta = $("fallbackEditor");
    const before = ta.value.slice(0, ta.selectionStart);
    const lines = before.split("\n");
    line = lines.length;
    column = lines.at(-1).length + 1;
  }
  $("cursorPosition").textContent = `Ln ${line}, Col ${column}`;
}
function renderConnection() {
  const connected =
    state.connectionState === "connected" && state.modulePort > 0;
  const busy =
    state.injecting ||
    state.connectionState === "attaching" ||
    state.connectionState === "checking";
  const labels = {
    checking: "Checking for Roblox",
    available: `Roblox · PID ${state.robloxPid}`,
    connected: `Connected · PID ${state.robloxPid}`,
    disconnected: "Connection lost",
    failed: "Connection failed",
    idle: "Open Roblox to connect",
    preview: "Desktop preview",
  };
  const label = labels[state.connectionState] || "Open Roblox to connect";
  $("clientLabel").textContent = connected
    ? "Connected"
    : busy
      ? "Connecting…"
      : "";
  $("clientLabel").hidden = !connected && !busy;
  const clients = Array.isArray(state.clients) ? state.clients : [];
  const selector = $("clientSelect");
  const signature = JSON.stringify([clients, state.robloxPid]);
  if (selector.dataset.signature !== signature) {
    selector.replaceChildren();
    if (!clients.some((client) => client.pid === state.robloxPid)) {
      const placeholder = element(
        "option",
        "",
        clients.length ? "Choose a client" : "No clients found",
      );
      placeholder.value = "";
      selector.append(placeholder);
    }
    for (const client of clients) {
      const option = element(
        "option",
        "",
        client.username
          ? `${client.displayName && client.displayName !== client.username ? `${client.displayName} (@${client.username})` : `@${client.username}`}${clients.filter((other) => other.username === client.username).length > 1 ? ` · ${client.pid}` : ""}`
          : `${client.name} ${clients.indexOf(client) + 1} · ${client.attached ? "account unavailable" : "attach to identify"}`,
      );
      option.title = `PID ${client.pid}`;
      option.value = String(client.pid);
      selector.append(option);
    }
    selector.value = state.robloxPid ? String(state.robloxPid) : "";
    selector.dataset.signature = signature;
  }
  selector.disabled = state.injecting || clients.length === 0;
  const selectedClient = clients.find(
    (client) => client.pid === state.robloxPid,
  );
  selector.title = selectedClient
    ? `${selectedClient.username ? "@" + selectedClient.username + " · " : ""}PID ${selectedClient.pid}`
    : "Choose a Roblox client";
  $("footStatus").textContent = busy
    ? "Connecting…"
    : connected
      ? "Connected"
      : state.connectionState === "idle"
        ? "Ready to write"
        : label;
  $("connectionDot").className =
    "status-dot" +
    (connected
      ? " connected"
      : busy
        ? " busy"
        : state.connectionState === "failed"
          ? " failed"
          : "");
  $("connectionStatus").classList.toggle("connected", connected);
  $("inject").disabled = busy || connected;
  $("inject").textContent = state.injecting
    ? "Attaching…"
    : connected
      ? "Attached"
      : "Attach";
  $("execute").disabled = !connected;
  $("execute").title = connected
    ? "Run active script (F5)"
    : "Attach to Roblox before running a script";
  $("consoleStatus").textContent = state.consoleUp
    ? "Listening"
    : state.consoleWhy || "Unavailable";
  $("robloxPidLabel").textContent = state.robloxPid || "—";
  $("modulePortLabel").textContent = state.modulePort || "—";
  $("dllPath").value = state.dllPath || "";
  $("injectorPath").value = state.injectorPath || "";
  $("decompilerStatus").textContent = state.decompilerPresent
    ? "Installed · starts on demand"
    : "Missing · reinstall Phoenix to repair";
}
function appendLog(level, text, ts = "") {
  logs.push({
    level: ["error", "inject"].includes(level) ? level : "info",
    text: String(text),
    ts,
  });
  if (logs.length > preferences.outputLimit)
    logs.splice(0, logs.length - preferences.outputLimit);
  if (level === "error" && preferences.outputHidden) {
    unreadErrors++;
    $("unreadErrors").textContent = `(${unreadErrors} errors)`;
  }
  if (!logTimer) logTimer = setTimeout(renderLogs, 60);
}
function filteredLogs() {
  const q = $("logSearch").value.toLocaleLowerCase();
  const level = $("logLevel").value;
  return logs.filter(
    (line) =>
      (level === "all" || line.level === level) &&
      line.text.toLocaleLowerCase().includes(q),
  );
}
function renderLogs() {
  clearTimeout(logTimer);
  logTimer = undefined;
  const list = $("log");
  const scroll = list.scrollTop;
  const filtered = filteredLogs(),
    visible = filtered.slice(-500),
    fragment = document.createDocumentFragment();
  for (const line of visible) {
    const row = element("div", `log-entry ${line.level}`);
    row.append(
      element("time", "", line.ts),
      element(
        "span",
        "level",
        { inject: "Connection", info: "Info", error: "Error" }[line.level] ||
          "Info",
      ),
      element("span", "message", line.text),
    );
    fragment.append(row);
  }
  if (!visible.length)
    fragment.append(
      element(
        "div",
        "empty",
        logs.length
          ? "No messages match your filters."
          : "Output appears here when you connect or send a script.",
      ),
    );
  list.replaceChildren(fragment);
  list.scrollTop = $("autoscroll").checked ? list.scrollHeight : scroll;
  $("outputCount").textContent = logs.length;
  const errors = logs.filter((line) => line.level === "error").length;
  $("errorCount").hidden = !errors;
  $("errorCount").textContent = `${errors} error${errors === 1 ? "" : "s"}`;
  $("logSummary").textContent =
    filtered.length > 500
      ? `Showing the latest 500 of ${filtered.length} matching messages.`
      : "";
}
function onMessage(message) {
  if (!message || typeof message !== "object") return;
  if (message.type === "windowState") {
    document.body.classList.toggle("window-maximized", !!message.maximized);
    const button = $("maximizeWindow");
    button.title = message.maximized ? "Restore" : "Maximize";
    button.setAttribute("aria-label", button.title);
    button.replaceChildren(icon(message.maximized ? "restore" : "maximize"));
    return;
  }
  if (accountManager.handle(message)) return;
  if (message.type === "init" || message.type === "state") {
    const delta = message.type === "init" ? message.state : message.delta;
    Object.assign(state, delta || {});
    for (const key of ["alwaysOnTop", "rememberWindowSize"])
      if (typeof delta?.[key] === "boolean") preferences[key] = delta[key];
    workspaceSettings.sync(preferences);
    renderConnection();
    renderScripts();
  } else if (message.type === "scripts") {
    state.scripts = message.scripts || [];
    renderScripts();
  } else if (message.type === "log")
    appendLog(message.level, message.text, message.ts);
  else if (message.type === "scriptLoaded") {
    if (message.requestId && !pendingReads.has(message.requestId)) return;
    pendingReads.delete(message.requestId);
    const existing = documents.find(
      (doc) => keyFor(doc.path) === keyFor(message.name),
    );
    if (existing) {
      activateDocument(existing.id);
      return;
    }
    const doc = newDocument(message.body || "", message.name);
    doc.path = message.name;
    doc.savedBody = doc.body;
    renderTabs();
    renderScripts();
    persist();
  } else if (message.type === "scriptImported")
    newDocument(message.body || "", message.name);
  else if (message.type === "scriptSaved") {
    const request = pendingSaves.get(message.requestId);
    if (!request) return;
    pendingSaves.delete(message.requestId);
    const doc = documents.find((d) => d.id === request.documentId);
    if (doc) {
      doc.path = message.name;
      doc.name = message.name;
      doc.savedBody = request.body;
      renderTabs();
      renderScripts();
      persist();
    }
  } else if (message.type === "scriptDeleted") {
    for (const doc of documents)
      if (keyFor(doc.path) === keyFor(message.name)) {
        doc.path = null;
        doc.savedBody = "";
      }
    renderTabs();
    persist();
  } else if (message.type === "actionError") {
    pendingSaves.delete(message.requestId);
    pendingReads.delete(message.requestId);
    notify(message.message || "The action could not be completed.");
  } else if (message.type === "executionResult") {
    if (!message.ok && preferences.autoRevealErrors) {
      preferences.outputHidden = false;
      applyLayout(true);
    }
  }
}
function runFeedback(text) {
  appendLog("error", text, new Date().toLocaleTimeString("en-GB"));
  if (preferences.autoRevealErrors) {
    preferences.outputHidden = false;
    applyLayout(true);
  }
}

function runDocument() {
  const doc = activeDocument();
  if (!doc?.body.trim()) {
    runFeedback("Write a script before running it.");
    return;
  }
  if (state.connectionState !== "connected") {
    runFeedback("Attach to Roblox before running a script.");
    return;
  }
  if (preferences.clearOutputOnRun) {
    logs = [];
    unreadErrors = 0;
    $("unreadErrors").textContent = "";
    renderLogs();
  }
  if (preferences.revealOutputOnRun) {
    preferences.outputHidden = false;
    applyLayout(true);
  }
  send("execute", { script: doc.body, pid: state.robloxPid });
}
function wireResize(id, orientation) {
  const handle = $(id);
  let start;
  handle.onpointerdown = (event) => {
    if (event.button !== 0) return;
    start = {
      x: event.clientX,
      y: event.clientY,
      width: preferences.explorerWidth,
      height: preferences.outputHeight,
    };
    handle.setPointerCapture(event.pointerId);
    event.preventDefault();
  };
  handle.onpointermove = (event) => {
    if (!start) return;
    if (orientation === "vertical")
      preferences.explorerWidth = Math.max(
        180,
        Math.min(360, start.width + event.clientX - start.x),
      );
    else
      preferences.outputHeight = Math.max(
        95,
        Math.min(400, start.height + start.y - event.clientY),
      );
    applyLayout();
  };
  handle.onpointerup = () => {
    start = null;
    persist();
  };
  handle.onlostpointercapture = () => {
    start = null;
  };
  handle.onkeydown = (event) => {
    const keys =
      orientation === "vertical"
        ? ["ArrowLeft", "ArrowRight"]
        : ["ArrowDown", "ArrowUp"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const delta = event.key === keys[0] ? -10 : 10;
    if (orientation === "vertical")
      preferences.explorerWidth = Math.max(
        180,
        Math.min(360, preferences.explorerWidth + delta),
      );
    else
      preferences.outputHeight = Math.max(
        95,
        Math.min(400, preferences.outputHeight + delta),
      );
    applyLayout(true);
  };
}
$("newScript").onclick = $("newTab").onclick = () => newDocument();
$("saveScript").onclick = () => saveDocument();
$("saveAsScript").onclick = () => saveDocument(true);
$("openScript").onclick = () => send("openScript");
$("inject").onclick = () => send("inject", { pid: state.robloxPid });
$("clientSelect").onchange = () => {
  const pid = Number($("clientSelect").value);
  if (!Number.isInteger(pid) || pid <= 0) return;
  state.robloxPid = pid;
  state.modulePort = 0;
  state.connectionState = "checking";
  renderConnection();
  send("selectClient", { pid });
};
$("rediscover").onclick = $("connectionStatus").onclick = () =>
  send("rediscoverPort");
$("execute").onclick = runDocument;
$("scriptSearch").oninput = renderScripts;
$("showExplorer").onclick = () => {
  preferences.explorerHidden = !preferences.explorerHidden;
  setSettings(false);
  applyLayout(true);
};
$("showSearch").onclick = () => {
  preferences.explorerHidden = false;
  setSettings(false);
  applyLayout(true);
  $("scriptSearch").focus();
};
$("showSettings").onclick = () => setSettings(!settingsOpen);
$("showEditor").onclick = () => setView("editor");
$("closeSettings").onclick = () => setSettings(false);
for (const id of [
  "toggleOutputRail",
  "toggleOutputFooter",
  "outputHeading",
  "hideOutput",
])
  $(id).onclick = toggleOutput;
$("logSearch").oninput = $("logLevel").onchange = renderLogs;
$("autoscroll").onchange = renderLogs;
$("clearLog").onclick = () => {
  logs = [];
  unreadErrors = 0;
  $("unreadErrors").textContent = "";
  renderLogs();
};
$("copyLog").onclick = async () => {
  try {
    await navigator.clipboard.writeText(
      filteredLogs()
        .map((line) => `${line.ts} [${line.level}] ${line.text}`)
        .join("\n"),
    );
    notify("Output copied to clipboard.");
  } catch {
    notify(
      "Clipboard access is unavailable. Select output text and copy it manually.",
    );
  }
};
$("dismissNotice").onclick = () => {
  $("notice").hidden = true;
};
$("pickDll").onclick = () => send("pickDll");
$("pickInjector").onclick = () => send("pickInjector");
workspaceSettings.bind((key, value) => {
  preferences[key] = value;
  if (["alwaysOnTop", "rememberWindowSize"].includes(key))
    send("windowPreference", { key, value });
  if (key === "outputLimit" && logs.length > value)
    logs.splice(0, logs.length - value);
  if (key === "outputLimit") renderLogs();
  applyLayout(true);
});
$("fallbackEditor").oninput = () => {
  if (changingModel) return;
  const doc = activeDocument();
  if (doc) {
    doc.body = $("fallbackEditor").value;
    renderTabs();
    scheduleRecovery();
    updateCursor();
  }
};
$("fallbackEditor").onkeyup = $("fallbackEditor").onclick = updateCursor;
document.addEventListener(
  "keydown",
  (event) => {
    if ($("fileDialog").open || !$("accountsDialog").hidden) return;
    const ctrl = event.ctrlKey || event.metaKey,
      key = event.key.toLowerCase();
    if (ctrl && ["n", "o", "s", "w", "p", "b", "j"].includes(key)) {
      event.preventDefault();
      event.stopPropagation();
      if (key === "n") newDocument();
      else if (key === "o") send("openScript");
      else if (key === "s") saveDocument(event.shiftKey);
      else if (key === "w") closeDocument(activeId);
      else if (key === "p") $("showSearch").click();
      else if (key === "b") $("showExplorer").click();
      else toggleOutput();
    } else if (event.key === "F5" || (ctrl && key === "enter")) {
      event.preventDefault();
      event.stopPropagation();
      runDocument();
    }
  },
  true,
);
window.addEventListener("beforeunload", () => {
  rememberView();
  persist();
});
window.addEventListener("resize", () => applyLayout());
restore();
if (!documents.length) newDocument();
else activateDocument(activeId);
wireResize("explorerResize", "vertical");
wireResize("outputResize", "horizontal");
applyLayout();
renderLogs();
if (host) host.addEventListener("message", (event) => onMessage(event.data));
else {
  state.connectionState = "preview";
  renderConnection();
}
let editorWatchdog = setTimeout(
  () =>
    notify(
      "The code editor could not start. Your drafts are available in the plain text editor.",
    ),
  8000,
);
if (typeof require === "function") {
  require.config({ paths: { vs: new URL("vendor/monaco/vs", location.href).href } });
  require(["vs/editor/editor.main"], () => {
    clearTimeout(editorWatchdog);
    rememberView();
    monaco.editor.defineTheme("phoenix-ember", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "keyword", foreground: "D6ADDF" },
        { token: "string", foreground: "B7CA9C" },
        { token: "number", foreground: "F0B184" },
        { token: "comment", foreground: "808A9B", fontStyle: "italic" },
      ],
      colors: {
        "editor.background": "#111216",
        "editor.foreground": "#E8E9EE",
        "editorLineNumber.foreground": "#616B7B",
        "editorLineNumber.activeForeground": "#B7BDCA",
        "editorCursor.foreground": "#FF5A40",
        "editor.selectionBackground": "#543A3055",
        "editor.lineHighlightBackground": "#191B21",
        "editorIndentGuide.background1": "#242831",
        "editorWidget.background": "#191B20",
        "editorWidget.border": "#2D3038",
        focusBorder: "#FF5A40",
      },
    });
    $("fallbackEditor").hidden = true;
    editor = monaco.editor.create($("monacoHost"), {
      model: null,
      theme: "phoenix-ember",
      fontFamily: "Cascadia Mono, Consolas, monospace",
      fontSize: preferences.fontSize,
      minimap: { enabled: preferences.minimap },
      wordWrap: preferences.wordWrap ? "on" : "off",
      scrollBeyondLastLine: false,
      automaticLayout: true,
      tabSize: 4,
      padding: { top: 14 },
      smoothScrolling: false,
      occurrencesHighlight: "off",
      accessibilitySupport: "auto",
    });
    monacoReady = true;
    editor.setModel(modelFor(activeDocument()));
    if (activeDocument().viewState)
      editor.restoreViewState(activeDocument().viewState);
    editor.onDidChangeCursorPosition(updateCursor);
    applyLayout();
    updateCursor();
  }, () => {
    clearTimeout(editorWatchdog);
    notify(
      "The code editor could not start. Your drafts remain available in the plain text editor.",
    );
  });
} else {
  clearTimeout(editorWatchdog);
  notify(
    "Using the plain text editor. Reinstall Phoenix to restore the code editor.",
  );
}
send("ready");

function windowCommand(command, extra = {}) {
  if (command === "close") persist();
  send("windowCommand", { command, ...extra });
}
$("minimizeWindow").onclick = () => windowCommand("minimize");
$("maximizeWindow").onclick = () => windowCommand("maximize");
$("closeWindow").onclick = () => windowCommand("close");
