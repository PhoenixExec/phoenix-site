// bono my thread safety is gone
// The front fell off.
"use strict";
const accountManager = (() => {
  const dialog = document.createElement("section");
  dialog.id = "accountsDialog";
  dialog.className = "accounts-dialog";
  dialog.hidden = true;
  dialog.setAttribute("aria-labelledby", "accountsTitle");
  dialog.innerHTML = `
    <header class="accounts-header"><div><h2 id="accountsTitle">Account manager</h2><p>Save your accounts and launch them into the same game.</p></div><button id="closeAccounts" class="icon-button" aria-label="Close account manager">×</button></header>
    <div class="accounts-body">
      <div class="accounts-toolbar"><div class="accounts-tools"><button id="addAccount" class="button primary">Add account</button><button id="importAccounts" class="button">Import CSV</button><button id="checkAccounts" class="button" title="Check selected accounts, or all accounts if none are selected">Check statuses</button><button id="refreshSessions" class="button" title="Check selected or all sessions, and sign in to those needing renewal">Refresh sessions</button></div><label class="accounts-multi"><span>Multiple instances</span><input id="multiInstance" type="checkbox" role="switch"></label></div>
      <p class="accounts-hint">Interactive preview with sample accounts. Account sign-in and CSV import are available in the desktop app.</p>
      <p class="accounts-hint">Enable multiple instances before opening Roblox, and keep Phoenix open while using it.</p>
      <div id="accountsMessage" class="accounts-message" role="status" hidden></div>
      <div class="accounts-list-heading"><label><input type="checkbox" id="selectAllAccounts"> Select matches</label><input id="accountSearch" type="search" placeholder="Search accounts…" aria-label="Search accounts"><span id="accountsCount">0 accounts</span></div>
      <div id="accountList" class="account-list"></div>
      <div class="accounts-paging" id="accountsPaging" hidden><button id="previousAccounts" class="button">Previous</button><span id="accountsPage"></span><button id="nextAccounts" class="button">Next</button></div>
      <div class="accounts-target"><label for="accountTarget">Game URL or place ID</label><input id="accountTarget" placeholder="https://www.roblox.com/games/…" autocomplete="off" spellcheck="false"><label for="accountServer">Server instance ID <span>(optional)</span></label><input id="accountServer" placeholder="Leave empty to find a server" autocomplete="off" spellcheck="false"></div>
    </div>
    <footer class="accounts-footer"><span id="accountSelection">Select accounts to launch</span><button id="cancelAccountLaunch" class="button" hidden>Cancel remaining</button><button id="launchAccounts" class="button primary" disabled>Launch selected</button></footer>`;
  document.querySelector(".workspace").insertBefore(dialog, document.getElementById("outputResize"));
  const get = (id) => dialog.querySelector(`#${id}`);
  const post = (action, payload = {}) => window.chrome?.webview?.postMessage({ action, payload });
  let accounts = [], busy = false, launching = false, working = false, statuses = {}, health = {};
  let page = 0;
  const selected = new Set();
  const matching = () => {
    const query = get("accountSearch").value.trim().toLocaleLowerCase();
    return accounts.filter(a => `${a.username} ${a.displayName}`.toLocaleLowerCase().includes(query));
  };
  function selection() {
    get("accountSelection").textContent = selected.size ? `${selected.size} selected` : "Select accounts to launch";
    const needsLogin = accounts.some(a => selected.has(a.id) && (a.hasSession === false || health[a.id]?.session === "Needs login"));
    get("launchAccounts").disabled = busy || !selected.size || needsLogin || !get("accountTarget").value.trim();
    if (needsLogin) get("accountSelection").textContent = `${selected.size} selected · Refresh sessions to sign in`;
    const matches = matching(), count = matches.filter(a => selected.has(a.id)).length;
    get("selectAllAccounts").checked = matches.length > 0 && count === matches.length;
    get("selectAllAccounts").indeterminate = count > 0 && count < matches.length;
  }
  function button(label, action, id) {
    const node = document.createElement("button"); node.className = "button";
    node.textContent = label; node.disabled = busy;
    node.onclick = () => post(action, { id });
    return node;
  }
  function render() {
    const list = get("accountList"); list.replaceChildren();
    for (const id of selected) if (!accounts.some(a => a.id === id)) selected.delete(id);
    const matches = matching();
    page = Math.min(page, Math.max(0, Math.ceil(matches.length / 50) - 1));
    get("accountsCount").textContent = `${matches.length} of ${accounts.length} accounts`;
    get("accountsPaging").hidden = matches.length <= 50;
    get("accountsPage").textContent = `Page ${page + 1} of ${Math.max(1, Math.ceil(matches.length / 50))}`;
    get("previousAccounts").disabled = page === 0;
    get("nextAccounts").disabled = (page + 1) * 50 >= matches.length;
    for (const account of matches.slice(page * 50, (page + 1) * 50)) {
      const row = document.createElement("div"); row.className = "account-row";
      const label = document.createElement("label"); label.className = "account-identity";
      const check = document.createElement("input"); check.type = "checkbox";
      check.checked = selected.has(account.id); check.disabled = busy;
      check.onchange = () => { check.checked ? selected.add(account.id) : selected.delete(account.id); selection(); };
      const copy = document.createElement("span"), name = document.createElement("strong"), username = document.createElement("span"), status = document.createElement("span");
      name.textContent = account.displayName || account.username;
      username.textContent = `@${account.username}`;
      status.className = "account-status";
      const checked = health[account.id];
      const badges = document.createElement("span"); badges.className = "account-badges";
      const session = document.createElement("span"); session.className = "account-badge";
      session.textContent = checked?.session || (account.hasSession === false ? "Needs login" : "Unchecked");
      session.dataset.state = session.textContent.toLowerCase().replaceAll(" ", "-");
      const presence = document.createElement("span"); presence.className = "account-presence";
      presence.textContent = `Presence: ${checked?.presence || "Unknown"}`;
      badges.append(session, presence);
      status.textContent = statuses[account.id] || checked?.detail || (account.hasSession === false ? "Imported login · sign in to create a session" : checked ? "Session checked" : account.lastLaunchedUtc ? `Last launch ${new Date(account.lastLaunchedUtc).toLocaleString()}` : "Session not checked yet");
      copy.append(name, username, badges, status);
      if (checked?.checkedUtc) {
        const time = document.createElement("span"); time.className = "account-checked";
        time.textContent = `Checked ${new Date(checked.checkedUtc).toLocaleTimeString()}`; copy.append(time);
      }
      label.append(check, copy);
      const actions = document.createElement("div"); actions.className = "account-actions";
      actions.append(button("Check status", "refreshAccount", account.id), button("Refresh session", "refreshSession", account.id));
      const remove = button("Remove", "removeAccount", account.id);
      remove.onclick = async () => {
        const approved = await showDialog({ title: `Remove @${account.username}?`, description: "Remove this saved session from Phoenix? Running Roblox clients will stay open.", confirm: "Remove" });
        if (approved) post("removeAccount", { id: account.id });
      };
      actions.append(remove); row.append(label, actions); list.append(row);
    }
    if (!matches.length) {
      const empty = document.createElement("div"); empty.className = "accounts-empty";
      const title = document.createElement("strong"), text = document.createElement("p");
      title.textContent = accounts.length ? "No matching accounts" : "Your accounts, together.";
      text.textContent = accounts.length ? "Try a different username or display name." : "Import a login CSV or add an account by signing in to Roblox.";
      empty.append(title, text); list.append(empty);
    }
    for (const id of ["addAccount", "importAccounts", "multiInstance", "selectAllAccounts", "accountTarget", "accountServer"]) get(id).disabled = busy;
    for (const id of ["checkAccounts", "refreshSessions"]) get(id).disabled = busy || !accounts.length;
    get("cancelAccountLaunch").hidden = !launching && !working;
    selection();
  }
  document.getElementById("showAccounts").onclick = () => { setView("accounts"); post("accountsState"); };
  get("closeAccounts").onclick = () => setView("editor");
  get("addAccount").onclick = () => post("addAccount");
  get("importAccounts").onclick = () => post("importAccounts");
  get("checkAccounts").onclick = () => post("checkAccounts", { ids: [...selected] });
  get("refreshSessions").onclick = () => post("refreshSessions", { ids: [...selected] });
  get("multiInstance").onchange = () => post("setMultiInstance", { enabled: get("multiInstance").checked });
  get("selectAllAccounts").onchange = () => { for (const account of matching()) get("selectAllAccounts").checked ? selected.add(account.id) : selected.delete(account.id); render(); };
  get("accountSearch").oninput = () => { page = 0; render(); };
  get("previousAccounts").onclick = () => { page--; render(); get("accountList").scrollTop = 0; };
  get("nextAccounts").onclick = () => { page++; render(); get("accountList").scrollTop = 0; };
  get("accountTarget").oninput = selection;
  get("launchAccounts").onclick = () => post("launchAccounts", { ids: [...selected], target: get("accountTarget").value.trim(), serverId: get("accountServer").value.trim() });
  get("cancelAccountLaunch").onclick = () => { post("cancelAccountLaunch"); get("cancelAccountLaunch").disabled = true; };
  render();
  return { handle(message) {
    if (message.type !== "accounts") return false;
    accounts = Array.isArray(message.accounts) ? message.accounts : [];
    busy = !!message.busy; launching = !!message.launching; working = !!message.working;
    statuses = message.statuses || {}; health = message.health || {};
    get("multiInstance").checked = !!message.multiInstance;
    get("accountsMessage").textContent = message.message || "";
    get("accountsMessage").hidden = !message.message;
    get("cancelAccountLaunch").disabled = false;
    if (!get("accountTarget").value && message.target) get("accountTarget").value = message.target;
    render(); return true;
  }};
})();
