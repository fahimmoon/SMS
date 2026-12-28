(function () {
  "use strict";

  var SESSION_KEY = "school_parent_portal_session_v1";
  function readSession() {
    try {
      var raw = window.localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
  }
  function saveSession() {
    try {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify({
        activeParentId: activeParentId,
        activeTeacherId: activeTeacher && activeTeacher.id ? activeTeacher.id : "",
        childId: childId,
        parentPage: parentPage,
        adminTab: adminTab,
        teacherTab: teacherTab,
        manageSubtab: window.PortalAdmin && window.PortalAdmin.getManageSubtab ? window.PortalAdmin.getManageSubtab() : "students"
      }));
    } catch (e) {}
  }

  var root = document.getElementById("main");
  var data = window.PortalStorage.readData();
  var savedSession = readSession();
  var role = readRole();
  var activeParentId = (savedSession.activeParentId && (data.parents || []).some(function (p) { return p.id === savedSession.activeParentId; }))
    ? savedSession.activeParentId
    : (data.parents && data.parents[0] ? data.parents[0].id : (data.parent ? data.parent.id : "parent-1"));
  var activeTeacher = (function () {
    var list = Array.isArray(data.teachers) ? data.teachers : [];
    var found = savedSession.activeTeacherId ? list.find(function (t) { return t.id === savedSession.activeTeacherId; }) : null;
    var chosen = found || list[0];
    return chosen ? { id: chosen.id, name: chosen.name, email: chosen.email } : null;
  }());
  var sessionToken = role ? window.PortalStorage.makeId("tok") : "";
  var childId = (function () {
    var kids = window.PortalParent && window.PortalParent.linkedChildren ? window.PortalParent.linkedChildren(data, activeParentId) : data.children;
    if (savedSession.childId && kids.some(function (k) { return k.id === savedSession.childId; })) return savedSession.childId;
    return kids[0] ? kids[0].id : "";
  }());
  var parentPage = savedSession.parentPage || "dashboard";
  var adminTab = savedSession.adminTab || "overview";
  var teacherTab = savedSession.teacherTab || "classes";
  if (savedSession.manageSubtab && window.PortalAdmin && window.PortalAdmin.setManageSubtab) {
    window.PortalAdmin.setManageSubtab(savedSession.manageSubtab);
  }
  var teacherClassId = "";
  var tabId = window.PortalStorage.makeId("tab");
  var lastSyncId = data._sync && data._sync.id ? data._sync.id : "";
  var toastTimer = 0;
  var activeModal = null;
  var mobileMoreOpen = false;
  var mobileMoreRotation = 0;
  var selectedMoreIndex = 0;
  var mobileMoreDrag = null;
  var suppressMoreClick = false;
  var suppressMoreClickTimer = 0;
  var mobileMoreWheelTimer = 0;
  var mobileMoreActivateTimer = 0;
  var railBubble = createRailBubble();
  var moreBubble = createMoreBubble();
  var mountedRole = "";
  var lastNavState = { role: "", key: "", index: -1, visible: false, isMobile: false };
  var railGlideTimer = 0;
  var railGlideRaf = 0;
  var metricAnimId = 0;
  var lastSubtabRect = null;
  var syncFlashTimer = 0;

  function readRole() {
    var hash = window.location.hash.slice(1).toLowerCase();
    return hash === "parent" || hash === "teacher" || hash === "admin" ? hash : "";
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function today() {
    var parts = new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    var values = {};
    parts.forEach(function (part) { if (part.type !== "literal") values[part.type] = part.value; });
    return values.year + "-" + values.month + "-" + values.day;
  }

  function date(value) {
    if (!value) return "Not set";
    var parsed = new Date(value + "T12:00:00");
    return isNaN(parsed.getTime()) ? String(value) : new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric" }).format(parsed);
  }

  function weekday(value) {
    if (!value) return "";
    var parsed = new Date(value + "T12:00:00+05:00");
    return isNaN(parsed.getTime()) ? "" : new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", weekday: "long" }).format(parsed);
  }

  function dateTime(value) {
    var parsed = new Date(value);
    return !value || isNaN(parsed.getTime()) ? "Recently" : new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).format(parsed).replace(/\b(am|pm)\b/gi, function (match) { return match.toUpperCase(); });
  }

  function money(value) {
    var amount = Number(value || 0);
    return "PKR " + new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 }).format(isFinite(amount) ? amount : 0);
  }

  window.PortalUI = { escape: escapeHtml, today: today, date: date, weekday: weekday, dateTime: dateTime, money: money };

  function createRailBubble() {
    var bubble = document.createElement("div");
    bubble.className = "rail-bubble";
    bubble.id = "railBubble";
    bubble.setAttribute("aria-hidden", "true");
    var pill = document.createElement("span");
    pill.className = "rail-bubble-pill";
    bubble.appendChild(pill);
    return bubble;
  }

  function createMoreBubble() {
    var bubble = document.createElement("span");
    bubble.className = "mobile-more-bubble";
    bubble.setAttribute("aria-hidden", "true");
    return bubble;
  }

  function currentNavKey() {
    if (role === "parent") return parentPage;
    if (role === "teacher") return teacherTab;
    if (role === "admin") return adminTab;
    return "";
  }

  function activeNavIndex(nav) {
    if (!nav) return -1;
    var buttons = Array.prototype.slice.call(nav.querySelectorAll(".admin-side-link, .nav-link")).filter(function (button) {
      return window.getComputedStyle(button).display !== "none";
    });
    return buttons.findIndex(function (button) { return button.classList.contains("is-active"); });
  }

  function moveRailBubble(instant) {
    var nav = root.querySelector(".admin-side-nav, .main-nav");
    if (!nav || !railBubble.parentNode) return false;
    var isMobile = window.matchMedia("(max-width: 767px)").matches;
    var activeButton = nav.querySelector(".admin-side-link.is-active, .nav-link.is-active");
    if (activeButton && isMobile && window.getComputedStyle(activeButton).display === "none") {
      railBubble.style.display = "none";
      return false;
    }
    railBubble.style.removeProperty("display");
    if (!activeButton || window.getComputedStyle(railBubble).display === "none") return false;
    if (instant) railBubble.classList.add("is-instant");
    railBubble.style.removeProperty("width");
    railBubble.style.removeProperty("height");
    if (isMobile && !document.body.classList.contains("mobile-nav-open")) {
      var bubbleWidth = railBubble.offsetWidth || 58;
      var x = activeButton.offsetLeft + (activeButton.offsetWidth - bubbleWidth) / 2;
      railBubble.style.setProperty("--bubble-x", x + "px");
      railBubble.style.setProperty("--bubble-y", "0px");
      railBubble.style.setProperty("--pill-x", "0px");
    } else {
      var y = activeButton.offsetTop + (activeButton.offsetHeight - railBubble.offsetHeight) / 2;
      var pillX = activeButton.offsetLeft + activeButton.offsetWidth / 2 - (railBubble.offsetLeft + railBubble.offsetWidth / 2);
      railBubble.style.setProperty("--bubble-x", "0px");
      railBubble.style.setProperty("--pill-x", pillX + "px");
      railBubble.style.setProperty("--bubble-y", Math.max(0, y) + "px");
    }
    if (instant) {
      void railBubble.offsetWidth;
      railBubble.classList.remove("is-instant");
    }
    return true;
  }

  function initials(name) {
    return String(name || "").split(/\s+/).filter(Boolean).map(function (part) {
      return part.charAt(0);
    }).join("").slice(0, 2).toUpperCase();
  }

  function mobileMoreTools() {
    var tools = [];
    if (role === "teacher") {
      tools.push(
        { label: "Switch to School Admin", icon: "shield", action: "switch-role", role: "admin" },
        { label: "Switch to Parent", icon: "users", action: "switch-role", role: "parent" }
      );
    } else if (role === "admin") {
      tools.push(
        { label: "Switch to Teacher", icon: "graduation", action: "switch-role", role: "teacher" },
        { label: "Switch to Parent", icon: "users", action: "switch-role", role: "parent" },
        { label: "Reset data", icon: "refresh", action: "reset" }
      );
    } else {
      var message = root.querySelector('.sidebar-action[data-action="open-message"]');
      tools.push({
        label: "Message class teacher",
        icon: "notice",
        action: "open-message",
        teacher: message ? message.getAttribute("data-teacher") : "Class teacher",
        classId: message ? message.getAttribute("data-class-id") : ""
      });
      tools.push({ label: "Help & contact", icon: "help", action: "open-help" });
      tools.push(
        { label: "Switch to Teacher", icon: "graduation", action: "switch-role", role: "teacher" },
        { label: "Switch to School Admin", icon: "shield", action: "switch-role", role: "admin" },
        { label: "Reset data", icon: "refresh", action: "reset" }
      );
    }
    tools.push({ label: "Sign out", icon: "logout", action: "logout" });
    return tools;
  }

  function mobileMoreOptions() {
    var items = mobileMoreTools();
    if (role === "parent") {
      var myKids = window.PortalParent.linkedChildren(data, activeParentId);
      items.unshift(
        { label: "Notifications", icon: "bell", page: "notifications", badge: data.notifications.filter(function (item) { return item.parentId === activeParentId && !item.isRead; }).length },
        { label: "Circulars & events", icon: "calendar", page: "circulars" }
      );
      myKids.forEach(function (student) {
        items.push({ label: "Switch to " + student.name, icon: "users", childId: student.id, active: student.id === childId, initials: initials(student.name) });
      });
    }
    return items;
  }

  function mobileMoreOption(item, index, count, radius) {
    var visibleCount = Math.min(7, count);
    var slot = (index - mobileMoreRotation) % count;
    if (slot < 0) slot += count;
    if (slot > count - 0.5) slot -= count;
    var visible = slot >= -0.5 && slot <= visibleCount - 0.5;
    var position = Math.max(0, Math.min(visibleCount - 1, slot));
    var angle = visibleCount === 1 ? 180 : 95 + (265 - 95) * position / (visibleCount - 1);
    var radians = angle * Math.PI / 180;
    var x = Math.round(Math.cos(radians) * radius);
    var y = Math.round(-Math.sin(radians) * radius);
    var attrs = "";
    var classes = "mobile-more-option" + (item.active ? " is-current" : "") + (index === selectedMoreIndex ? " is-wheel-selected" : "") + (visible ? "" : " is-wheel-hidden");
    if (item.page) {
      attrs = ' data-page="' + escapeHtml(item.page) + '"' + (item.page === parentPage ? ' aria-current="page"' : "");
    } else if (item.childId) {
      attrs = ' data-action="switch-child" data-child-id="' + escapeHtml(item.childId) + '" aria-pressed="' + String(Boolean(item.active)) + '"';
    } else {
      attrs = ' data-action="' + escapeHtml(item.action) + '"';
      if (item.role) attrs += ' data-role="' + escapeHtml(item.role) + '"';
      if (item.teacher) attrs += ' data-teacher="' + escapeHtml(item.teacher) + '"';
      if (item.classId) attrs += ' data-class-id="' + escapeHtml(item.classId) + '"';
    }
    var icon = item.initials
      ? '<span class="mobile-more-initials" aria-hidden="true">' + escapeHtml(item.initials) + "</span>"
      : window.PortalParent.icon(item.icon, 18);
    var badge = item.badge ? '<small class="mobile-more-badge">' + (item.badge > 99 ? "99+" : item.badge) + "</small>" : "";
    return '<button class="' + classes + '" type="button" data-wheel-index="' + index + '" data-wheel-label="' + escapeHtml(item.label) + '" title="' + escapeHtml(item.label) + '" aria-label="' + escapeHtml(item.label) + '"' + (visible ? "" : ' aria-hidden="true" tabindex="-1"') + ' style="--fan-x:' + x + 'px;--fan-y:' + y + 'px;--fan-delay:' + Math.max(0, Math.round(position * 18)) + 'ms"' + attrs + '>' +
      '<span class="mobile-more-icon">' + icon + badge + "</span><span class=\"sr-only\">" + escapeHtml(item.label) + "</span></button>";
  }

  function mobileMoreRadius() {
    return Math.min(220, Math.max(90, (document.documentElement.clientHeight - 360) / 2));
  }

  function updateMoreBubble(target) {
    if (!target || !moreBubble.parentNode) return;
    var radius = mobileMoreRadius();
    var x = parseFloat(target.style.getPropertyValue("--fan-x")) || 0;
    var y = parseFloat(target.style.getPropertyValue("--fan-y")) || 0;
    moreBubble.style.left = (radius + x) + "px";
    moreBubble.style.top = (radius + y) + "px";
  }

  function normalizeMoreRotation(rotation, count) {
    return ((rotation % count) + count) % count;
  }

  function updateMoreWheel(keepSelection) {
    var wheel = root.querySelector(".mobile-more-wheel");
    if (!wheel) return;
    var options = Array.prototype.slice.call(wheel.querySelectorAll(".mobile-more-option"));
    var count = options.length;
    if (!count) return;
    mobileMoreRotation = normalizeMoreRotation(mobileMoreRotation, count);
    var radius = mobileMoreRadius();
    var visibleCount = Math.min(7, count);
    var centerSlot = Math.floor((visibleCount - 1) / 2);
    if (keepSelection) selectedMoreIndex = normalizeMoreRotation(selectedMoreIndex, count);
    else selectedMoreIndex = normalizeMoreRotation(Math.round(mobileMoreRotation) + centerSlot, count);
    options.forEach(function (button, index) {
      var slot = (index - mobileMoreRotation) % count;
      if (slot < 0) slot += count;
      if (slot > count - 0.5) slot -= count;
      var visible = slot >= -0.5 && slot <= visibleCount - 0.5;
      var position = Math.max(0, Math.min(visibleCount - 1, slot));
      var angle = visibleCount === 1 ? 180 : 95 + (265 - 95) * position / (visibleCount - 1);
      var radians = angle * Math.PI / 180;
      button.style.setProperty("--fan-x", Math.round(Math.cos(radians) * radius) + "px");
      button.style.setProperty("--fan-y", Math.round(-Math.sin(radians) * radius) + "px");
      button.style.setProperty("--fan-delay", Math.max(0, Math.round(position * 18)) + "ms");
      button.classList.toggle("is-wheel-selected", index === selectedMoreIndex);
      button.classList.toggle("is-wheel-hidden", !visible);
      button.setAttribute("aria-hidden", String(!visible));
      button.tabIndex = visible ? 0 : -1;
    });
    var title = wheel.querySelector(".mobile-more-title");
    var selectedOption = wheel.querySelector('[data-wheel-index="' + selectedMoreIndex + '"]');
    if (title && selectedOption) title.textContent = selectedOption.getAttribute("data-wheel-label");
    updateMoreBubble(selectedOption);
  }

  function snapMoreWheel() {
    var wheel = root.querySelector(".mobile-more-wheel");
    var count = root.querySelectorAll(".mobile-more-option").length;
    if (!wheel || !count) return;
    window.clearTimeout(mobileMoreWheelTimer);
    wheel.classList.remove("is-spinning");
    mobileMoreRotation = normalizeMoreRotation(Math.round(mobileMoreRotation), count);
    updateMoreWheel(false);
  }

  function rotateMoreWheel(direction) {
    var count = root.querySelectorAll(".mobile-more-option").length;
    if (count < 2) return;
    mobileMoreRotation = normalizeMoreRotation(Math.round(mobileMoreRotation) + direction, count);
    snapMoreWheel();
  }

  function activateMobileMoreOption(option) {
    var count = root.querySelectorAll(".mobile-more-option").length;
    if (!mobileMoreOpen || !count) return false;
    var index = Number(option.getAttribute("data-wheel-index"));
    var centerSlot = Math.floor((Math.min(7, count) - 1) / 2);
    var slot = (index - mobileMoreRotation) % count;
    if (slot < 0) slot += count;
    if (slot > count - 0.5) slot -= count;
    if (Math.abs(slot - centerSlot) < 0.04 && Math.abs(mobileMoreRotation - Math.round(mobileMoreRotation)) < 0.04) return false;
    window.clearTimeout(mobileMoreActivateTimer);
    mobileMoreRotation = normalizeMoreRotation(index - centerSlot, count);
    selectedMoreIndex = index;
    var wheel = root.querySelector(".mobile-more-wheel");
    if (wheel) wheel.classList.remove("is-spinning");
    updateMoreWheel(true);
    mobileMoreActivateTimer = window.setTimeout(function () {
      if (!mobileMoreOpen) return;
      var centeredOption = root.querySelector('.mobile-more-option[data-wheel-index="' + index + '"]');
      if (centeredOption) centeredOption.click();
    }, 420);
    return true;
  }

  function mobileMoreMarkup() {
    var items = mobileMoreOptions();
    var radius = mobileMoreRadius();
    if (selectedMoreIndex >= items.length) selectedMoreIndex = 0;
    mobileMoreRotation = normalizeMoreRotation(mobileMoreRotation, items.length);
    var options = items.map(function (item, index) {
      return mobileMoreOption(item, index, items.length, radius);
    }).join("");
    var close = '<button class="mobile-more-close" type="button" data-action="close-mobile-more" aria-label="Close More menu">' + window.PortalParent.icon("x", 17) + "</button>";
    var title = selectedMoreIndex < items.length ? items[selectedMoreIndex].label : "More options";
    return '<div class="mobile-more-layer"' + (mobileMoreOpen ? "" : " hidden") + '><button class="mobile-more-scrim" type="button" data-action="close-mobile-more" aria-label="Close More menu"></button><div class="mobile-more-wheel" id="mobile-more-panel" style="--wheel-radius:' + radius + 'px;--wheel-height:' + radius * 2 + 'px" role="dialog" aria-modal="true" aria-labelledby="mobile-more-title" tabindex="-1"><p class="mobile-more-title" id="mobile-more-title" aria-live="polite">' + escapeHtml(title) + "</p><small class=\"mobile-more-hint\" aria-hidden=\"true\">Scroll or drag</small>" + close + options + "</div></div>";
  }

  function mobileMoreToggleMarkup(overflowActive) {
    var label = overflowActive ? "More navigation, current page: " + (parentPage === "circulars" ? "Circulars and events" : "Notifications") : "More navigation and tools";
    return '<button class="mobile-more-fab' + (mobileMoreOpen || overflowActive ? " is-active" : "") + '" type="button" data-action="mobile-more" aria-label="' + escapeHtml(label) + '" aria-expanded="' + String(mobileMoreOpen) + '" aria-controls="mobile-more-panel">' + window.PortalParent.icon("more", 23) + '<span class="sr-only">More</span></button>';
  }

  function focusSelectedMoreOption() {
    window.requestAnimationFrame(function () {
      var option = root.querySelector('.mobile-more-option.is-wheel-selected:not(.is-wheel-hidden)');
      if (option) option.focus();
    });
  }

  function focusMoreToggle() {
    window.requestAnimationFrame(function () {
      var toggle = root.querySelector(".mobile-more-fab");
      if (toggle) toggle.focus();
    });
  }

  function loginAccountsForRole(loginRole) {
    if (loginRole === "admin") {
      var admins = (data.users || []).filter(function (u) { return u.role === "admin"; }).map(function (u) { return { name: u.fullName, email: u.email }; });
      return admins.length ? admins : [{ name: "Bilal Ahmed", email: "bilal.ahmed@sedna.edu" }];
    }
    if (loginRole === "teacher") {
      var teachers = (data.teachers || []).filter(function (t) { return t.email; }).map(function (t) { return { name: t.name, email: t.email }; });
      return teachers.length ? teachers : [{ name: "Ms. Sana Malik", email: "sana.malik@sedna.edu" }];
    }
    var parents = (data.parents || []).filter(function (p) { return p.email; }).map(function (p) { return { name: p.name, email: p.email }; });
    return parents.length ? parents : [{ name: "Ayesha Khan", email: "ayesha.khan@sedna.edu" }];
  }

  function loginMeta(loginRole) {
    var accounts = loginAccountsForRole(loginRole);
    var first = accounts[0] || { name: "User", email: "" };
    if (loginRole === "admin") return { email: first.email, person: first.name, cta: "Sign in as School Admin", accounts: accounts };
    if (loginRole === "teacher") return { email: first.email, person: first.name, cta: "Sign in as Teacher", accounts: accounts };
    var p = window.PortalParent.resolveParent(data, activeParentId);
    return { email: p.email, person: p.name, cta: "Sign in as Parent", accounts: accounts };
  }

  function loginAccountOptionsMarkup(accounts, selectedEmail) {
    return (accounts || []).map(function (acc) {
      var sel = String(acc.email || "").toLowerCase() === String(selectedEmail || "").toLowerCase() ? " selected" : "";
      return '<option value="' + escapeHtml(acc.email) + '" data-person="' + escapeHtml(acc.name) + '"' + sel + ">" + escapeHtml(acc.name + " (" + acc.email + ")") + "</option>";
    }).join("");
  }

  function loginView() {
    var chosen = document.querySelector('input[name="login-role"]:checked');
    var loginRole = chosen ? chosen.value : "parent";
    var meta = loginMeta(loginRole);
    var showAccountPicker = meta.accounts && meta.accounts.length > 1;
    return `<section class="login-layout">
      <div class="login-aside">
        <div class="login-crest-stage">
          <img class="login-crest-only" src="assets/school-crest.png" alt="Sedna Education System official school crest" width="340" height="340" fetchpriority="high" decoding="async">
        </div>
      </div>
      <div class="login-main">
        <section class="login-card" aria-labelledby="login-heading">
          <div class="login-card-top">
            <span class="login-brand-eyebrow">SEDNA</span>
            <span class="term-pill">Term 2 · 2026–27</span>
          </div>
          <h1 id="login-heading" class="login-title">Sign in to SEDNA</h1>
          <p class="login-description">Choose your workspace to open live school records</p>
          <form id="login-form" method="post" novalidate>
            <div class="form-error-banner" data-form-error="login-form" role="alert" hidden></div>
            <fieldset class="role-selector"><legend class="sr-only">Select workspace role</legend>
              <label class="role-option${loginRole === "parent" ? " selected" : ""}"><input class="sr-only" type="radio" name="login-role" value="parent"${loginRole === "parent" ? " checked" : ""}><span class="role-option-icon">${window.PortalParent.icon("users", 18)}</span><span class="role-option-copy"><strong>Parent</strong><small>Attendance, homework, results, and fee challans</small></span><span class="role-check" aria-hidden="true">${window.PortalParent.icon("check", 14)}</span></label>
              <label class="role-option${loginRole === "teacher" ? " selected" : ""}"><input class="sr-only" type="radio" name="login-role" value="teacher"${loginRole === "teacher" ? " checked" : ""}><span class="role-option-icon">${window.PortalParent.icon("graduation", 18)}</span><span class="role-option-copy"><strong>Teacher</strong><small>Assigned classes, homework, daily register, and marks</small></span><span class="role-check" aria-hidden="true">${window.PortalParent.icon("check", 14)}</span></label>
              <label class="role-option${loginRole === "admin" ? " selected" : ""}"><input class="sr-only" type="radio" name="login-role" value="admin"${loginRole === "admin" ? " checked" : ""}><span class="role-option-icon">${window.PortalParent.icon("shield", 18)}</span><span class="role-option-copy"><strong>School Admin</strong><small>Users, classes, results, billing, and circulars</small></span><span class="role-check" aria-hidden="true">${window.PortalParent.icon("check", 14)}</span></label>
            </fieldset>
            <div class="field login-email-field" id="login-account-picker-wrap"${showAccountPicker ? "" : " hidden"}>
              <div class="login-field-head"><label for="login-account-select">Select registered account</label><span class="login-account-tag">${meta.accounts.length} accounts</span></div>
              <select id="login-account-select" data-login-account-select>${loginAccountOptionsMarkup(meta.accounts, meta.email)}</select>
            </div>
            <div class="login-cred-grid">
              <div class="field login-email-field">
                <div class="login-field-head"><label for="login-email">School email</label><span class="login-account-tag" id="login-account-name">${escapeHtml(meta.person)}</span></div>
                <div class="login-input-wrap">
                  <span class="login-input-icon" aria-hidden="true">${window.PortalParent.icon("mail", 16)}</span>
                  <input id="login-email" name="email" type="email" value="${escapeHtml(meta.email)}" autocomplete="username" required>
                </div>
                <small class="field-error" data-field-error="login-email" hidden></small>
              </div>
              <div class="field login-email-field">
                <div class="login-field-head"><label for="login-password">Password</label><span class="login-account-tag">Hashed auth</span></div>
                <div class="login-input-wrap">
                  <span class="login-input-icon" aria-hidden="true">${window.PortalParent.icon("lock", 16)}</span>
                  <input id="login-password" name="password" type="password" value="sedna123" autocomplete="current-password" required>
                </div>
                <small class="field-error" data-field-error="login-password" hidden></small>
              </div>
            </div>
            <button class="button button-primary login-submit" type="submit"><span id="login-submit-label">${escapeHtml(meta.cta)}</span>${window.PortalParent.icon("arrow", 16)}</button>
          </form>
          <div class="login-divider"><span>Quick access</span></div>
          <div class="quick-entry-row" role="group" aria-label="Direct workspace access">
            <button class="button button-quiet button-small quick-role-btn" type="button" data-login-role="parent">Parent</button>
            <button class="button button-quiet button-small quick-role-btn" type="button" data-login-role="teacher">Teacher</button>
            <button class="button button-quiet button-small quick-role-btn" type="button" data-login-role="admin">Admin</button>
          </div>
        </section>
      </div>
    </section>`;
  }

  function syncNavButtons(railNav) {
    if (!railNav) return;
    if (role === "parent") {
      railNav.querySelectorAll(".nav-link[data-page]").forEach(function (button) {
        var active = button.getAttribute("data-page") === parentPage;
        button.classList.toggle("is-active", active);
        if (active) button.setAttribute("aria-current", "page");
        else button.removeAttribute("aria-current");
      });
    } else if (role === "teacher") {
      railNav.querySelectorAll(".admin-side-link[data-teacher-tab]").forEach(function (button) {
        var active = button.getAttribute("data-teacher-tab") === teacherTab;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-selected", String(active));
      });
    } else if (role === "admin") {
      railNav.querySelectorAll(".admin-side-link[data-admin-tab]").forEach(function (button) {
        var active = button.getAttribute("data-admin-tab") === adminTab;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-selected", String(active));
      });
    }
  }

  function syncMobileMore() {
    if (!role) return;
    var overflowActive = role === "parent" && (parentPage === "circulars" || parentPage === "notifications");
    var fab = root.querySelector(".mobile-more-fab");
    if (fab) {
      var label = overflowActive ? "More navigation, current page: " + (parentPage === "circulars" ? "Circulars and events" : "Notifications") : "More navigation and tools";
      fab.classList.toggle("is-active", mobileMoreOpen || overflowActive);
      fab.setAttribute("aria-expanded", String(mobileMoreOpen));
      fab.setAttribute("aria-label", label);
    }
    var oldLayer = root.querySelector(".mobile-more-layer");
    if (oldLayer) oldLayer.remove();
    root.insertAdjacentHTML("beforeend", mobileMoreMarkup());
    var moreWheel = root.querySelector(".mobile-more-wheel");
    if (moreWheel) {
      moreWheel.insertBefore(moreBubble, moreWheel.querySelector(".mobile-more-option"));
      if (mobileMoreOpen) {
        updateMoreWheel();
        window.requestAnimationFrame(function () {
          var wheel = root.querySelector(".mobile-more-wheel");
          if (wheel && mobileMoreOpen) wheel.classList.add("is-open");
        });
      }
    }
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function animateMetrics(container) {
    if (!container || prefersReducedMotion()) return;
    metricAnimId += 1;
    var runId = metricAnimId;
    var nodes = container.querySelectorAll(".kpi-value, .attendance-summary strong, .balance-card strong, .admin-class-summary strong");
    var targets = [];
    nodes.forEach(function (el) {
      var unitEl = el.querySelector(".kpi-unit");
      var rawText = el.textContent.trim();
      var moneyMatch = rawText.match(/^PKR\s+([\d,]+)$/);
      var pctMatch = rawText.match(/^(\d+)%$/);
      var intMatch = rawText.match(/^(\d+)$/);
      if (moneyMatch) {
        var amount = Number(moneyMatch[1].replace(/,/g, ""));
        if (isFinite(amount) && amount > 0) targets.push({ el: el, type: "money", end: amount, start: Math.round(amount * 0.72) });
      } else if (pctMatch) {
        var pct = Number(pctMatch[1]);
        if (isFinite(pct) && pct > 0) targets.push({ el: el, type: "pct", end: pct, start: Math.round(pct * 0.65), hasUnit: Boolean(unitEl) });
      } else if (intMatch) {
        var num = Number(intMatch[1]);
        if (isFinite(num) && num > 1) targets.push({ el: el, type: "int", end: num, start: Math.max(0, Math.floor(num * 0.5)) });
      }
    });
    if (!targets.length) return;
    var duration = 360;
    var startTime = performance.now();
    var fmt = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });
    function frame(now) {
      if (runId !== metricAnimId) return;
      var t = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - t, 3);
      targets.forEach(function (item) {
        var val = Math.round(item.start + (item.end - item.start) * eased);
        if (item.type === "money") {
          item.el.textContent = "PKR " + fmt.format(val);
        } else if (item.type === "pct") {
          if (item.hasUnit) item.el.innerHTML = val + '<span class="kpi-unit">%</span>';
          else item.el.textContent = val + "%";
        } else {
          item.el.textContent = String(val);
        }
      });
      if (t < 1) window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  function syncSubtabIndicator(animate) {
    var tabs = root.querySelector(".subtabs");
    if (!tabs) { lastSubtabRect = null; return; }
    var active = tabs.querySelector(".subtab.is-active");
    if (!active) return;
    var indicator = tabs.querySelector(".subtab-indicator");
    if (!indicator) {
      indicator = document.createElement("span");
      indicator.className = "subtab-indicator";
      indicator.setAttribute("aria-hidden", "true");
      tabs.appendChild(indicator);
    }
    tabs.classList.add("has-indicator");
    var nextRect = { left: active.offsetLeft, width: active.offsetWidth };
    if (animate && lastSubtabRect && !prefersReducedMotion()) {
      indicator.classList.add("is-instant");
      indicator.style.transform = "translate3d(" + lastSubtabRect.left + "px, 0, 0)";
      indicator.style.width = lastSubtabRect.width + "px";
      void indicator.offsetWidth;
      indicator.classList.remove("is-instant");
    } else {
      indicator.classList.add("is-instant");
    }
    indicator.style.transform = "translate3d(" + nextRect.left + "px, 0, 0)";
    indicator.style.width = nextRect.width + "px";
    if (!animate || !lastSubtabRect) {
      void indicator.offsetWidth;
      indicator.classList.remove("is-instant");
    }
    lastSubtabRect = nextRect;
  }

  function syncHeaderBadge() {
    if (role !== "parent") return;
    var btn = root.querySelector(".topbar .notification-button");
    if (!btn) return;
    var unread = data.notifications.filter(function (item) { return item.parentId === activeParentId && !item.isRead; }).length;
    btn.setAttribute("aria-label", "Notifications, " + unread + " unread");
    var badge = btn.querySelector(".notification-badge");
    if (unread) {
      if (!badge) {
        badge = document.createElement("span");
        badge.className = "notification-badge";
        btn.appendChild(badge);
      }
      badge.textContent = String(unread);
    } else if (badge) {
      badge.remove();
    }
  }

  function flashSynced() {
    var portalContent = root.querySelector("#portal-content");
    if (!portalContent || prefersReducedMotion()) return;
    window.clearTimeout(syncFlashTimer);
    portalContent.classList.remove("is-synced");
    void portalContent.offsetWidth;
    portalContent.classList.add("is-synced");
    syncFlashTimer = window.setTimeout(function () {
      portalContent.classList.remove("is-synced");
    }, 900);
  }

  function syncModal() {
    var oldModal = root.querySelector(".modal-layer");
    var markup = modalView();
    if (!markup) {
      if (!oldModal) return;
      if (prefersReducedMotion()) { oldModal.remove(); return; }
      oldModal.classList.add("is-closing");
      window.setTimeout(function () {
        if (oldModal.parentNode && oldModal.classList.contains("is-closing")) oldModal.remove();
      }, 170);
      return;
    }
    if (oldModal) oldModal.remove();
    root.insertAdjacentHTML("beforeend", markup);
    var dialog = root.querySelector('[role="dialog"]');
    if (dialog) dialog.focus();
  }

  function syncChildChrome() {
    if (role !== "parent") return;
    var myKids = window.PortalParent.linkedChildren(data, activeParentId);
    var student = myKids.find(function (item) { return item.id === childId; }) || myKids[0];
    if (!student) return;
    childId = student.id;
    var tone = student.id === "student-2" ? "rose" : "blue";
    var init = initials(student.name);
    var switcher = root.querySelector(".child-switcher");
    if (switcher) {
      switcher.classList.remove("is-open");
      var trigger = switcher.querySelector(".child-switcher-current");
      if (trigger) {
        trigger.setAttribute("aria-expanded", "false");
        trigger.setAttribute("aria-label", "Switch child, currently " + student.name);
        var avatar = trigger.querySelector(".avatar");
        if (avatar) {
          avatar.className = "avatar tone-" + tone;
          avatar.textContent = init;
        }
        var sr = trigger.querySelector(".sr-only");
        if (sr) sr.textContent = student.name + " · " + student.grade + " · Section " + student.section;
      }
      switcher.querySelectorAll(".child-switcher-option[data-child-id]").forEach(function (btn) {
        var active = btn.getAttribute("data-child-id") === student.id;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }
    root.querySelectorAll(".mobile-child-pill[data-child-id]").forEach(function (btn) {
      var active = btn.getAttribute("data-child-id") === student.id;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    var msgBtn = root.querySelector('.sidebar-action[data-action="open-message"]');
    if (msgBtn) {
      var teacherClass = data.classes.find(function (item) {
        var ids = Array.isArray(item.studentIds) ? item.studentIds : [item.studentId];
        return ids.indexOf(student.id) !== -1;
      });
      var teacherName = teacherClass ? teacherClass.teacher : "class teacher";
      msgBtn.setAttribute("data-teacher", teacherClass ? teacherClass.teacher : "Class teacher");
      msgBtn.setAttribute("data-class-id", teacherClass ? teacherClass.id : "");
      msgBtn.setAttribute("aria-label", "Message " + teacherName);
      msgBtn.setAttribute("title", "Message " + teacherName);
      var msgLabel = msgBtn.querySelector("span");
      if (msgLabel) msgLabel.textContent = "Message " + teacherName;
    }
  }

  function updateInPlace(animateNav, mode) {
    if (!role || mountedRole !== role) return render();
    var portalContent = root.querySelector("#portal-content");
    var railNav = root.querySelector(".admin-side-nav, .main-nav");
    if (!portalContent || !railNav) return render();

    var nextKey = currentNavKey();
    var isMobile = window.matchMedia("(max-width: 767px)").matches;
    var navChanged = lastNavState.key !== nextKey;

    syncNavButtons(railNav);
    var nextIndex = activeNavIndex(railNav);

    portalContent.innerHTML = role === "parent" ? window.PortalParent.renderContent(data, childId, parentPage, activeParentId) :
      role === "teacher" ? window.PortalTeacher.renderContent(data, teacherTab, teacherClassId, activeTeacher) :
      window.PortalAdmin.renderContent(data, adminTab, teacherClassId);

    portalContent.classList.remove("is-nav-entering", "is-panel-switching");
    if ((animateNav && navChanged) || mode === "child") {
      void portalContent.offsetWidth;
      portalContent.classList.add("is-nav-entering");
      animateMetrics(portalContent);
      if (animateNav && navChanged && window.scrollY > 0) window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    } else if (mode === "panel") {
      void portalContent.offsetWidth;
      portalContent.classList.add("is-panel-switching");
    }

    syncHeaderBadge();
    syncSubtabIndicator(mode === "panel");
    syncMobileMore();
    updateSidebarAccessibility();

    window.clearTimeout(railGlideTimer);
    window.cancelAnimationFrame(railGlideRaf);

    var shouldGlide = animateNav && navChanged && lastNavState.visible && lastNavState.isMobile === isMobile && nextIndex >= 0;
    if (shouldGlide) {
      railBubble.classList.remove("is-instant", "is-gliding");
      void railBubble.offsetWidth;
      railBubble.classList.add("is-gliding");
      var visibleNow = moveRailBubble(false);
      lastNavState = { role: role, key: nextKey, index: nextIndex, visible: visibleNow, isMobile: isMobile };
      railGlideTimer = window.setTimeout(function () {
        railBubble.classList.remove("is-gliding");
      }, 420);
    } else {
      var visibleInstant = moveRailBubble(true);
      lastNavState = { role: role, key: nextKey, index: nextIndex, visible: visibleInstant, isMobile: isMobile };
    }
  }

  function render() {
    var nextKey = currentNavKey();
    var isMobile = window.matchMedia("(max-width: 767px)").matches;
    var view = role === "parent" ? window.PortalParent.render(data, childId, parentPage, activeParentId) :
      role === "teacher" ? window.PortalTeacher.render(data, teacherTab, teacherClassId, activeTeacher) :
      role === "admin" ? window.PortalAdmin.render(data, adminTab, teacherClassId) : loginView();
    root.innerHTML = view + modalView();
    root.querySelectorAll(".login-crest-only, .brand-crest").forEach(function (img) {
      if (!img.complete) {
        img.classList.add("is-loading");
        var done = function () { img.classList.remove("is-loading"); };
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", done, { once: true });
      }
    });
    mountedRole = role;
    var railNav = root.querySelector(".admin-side-nav, .main-nav");
    var nextIndex = -1;
    if (railNav) {
      if (role === "parent") {
        railNav.querySelectorAll('[data-page="circulars"], [data-page="notifications"]').forEach(function (button) {
          button.setAttribute("data-mobile-overflow", "true");
        });
      }
      var overflowActive = role === "parent" && (parentPage === "circulars" || parentPage === "notifications");
      railNav.insertBefore(railBubble, railNav.firstChild);
      nextIndex = activeNavIndex(railNav);
      if (role) root.insertAdjacentHTML("beforeend", mobileMoreToggleMarkup(overflowActive));
    }
    if (role) root.insertAdjacentHTML("beforeend", mobileMoreMarkup());
    var moreWheel = root.querySelector(".mobile-more-wheel");
    if (moreWheel) {
      moreWheel.insertBefore(moreBubble, moreWheel.querySelector(".mobile-more-option"));
      if (mobileMoreOpen) updateMoreWheel();
    }
    updateSidebarAccessibility();
    window.clearTimeout(railGlideTimer);
    window.cancelAnimationFrame(railGlideRaf);
    if (railNav) {
      var visibleInstant = moveRailBubble(true);
      lastNavState = { role: role, key: nextKey, index: nextIndex, visible: visibleInstant, isMobile: isMobile };
      var shellEl = root.querySelector(".portal-shell");
      if (shellEl) shellEl.classList.add("is-shell-entering");
      var initialContent = root.querySelector("#portal-content");
      if (initialContent) {
        initialContent.classList.add("is-nav-entering");
        animateMetrics(initialContent);
      }
      syncSubtabIndicator(false);
    } else {
      lastNavState = { role: role, key: nextKey, index: -1, visible: false, isMobile: isMobile };
      lastSubtabRect = null;
    }
    railGlideRaf = window.requestAnimationFrame(function () {
      var wheel = root.querySelector(".mobile-more-wheel");
      if (wheel && mobileMoreOpen) wheel.classList.add("is-open");
    });
    if (activeModal) {
      var dialog = root.querySelector('[role="dialog"]');
      if (dialog) dialog.focus();
    }
  }

  function updateSidebarAccessibility() {
    var sidebar = root.querySelector(".sidebar");
    if (!sidebar) return;
    if (window.matchMedia("(max-width: 767px)").matches) {
      sidebar.setAttribute("aria-hidden", "false");
      sidebar.removeAttribute("inert");
      var menuButton = root.querySelector(".mobile-menu-button");
      if (menuButton) {
        var isOpen = document.body.classList.contains("mobile-nav-open");
        menuButton.setAttribute("aria-expanded", String(isOpen));
        menuButton.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
      }
    } else {
      sidebar.removeAttribute("aria-hidden");
      sidebar.removeAttribute("inert");
    }
  }

  function openModal(type, details) {
    activeModal = Object.assign({ type: type, id: "", teacher: "", classId: "", recordType: "", label: "" }, details || {});
    if (role && mountedRole === role) syncModal();
    else render();
  }

  function closeModal() {
    if (!activeModal) return;
    activeModal = null;
    if (role && mountedRole === role) syncModal();
    else render();
  }

  function copyPaymentId(value) {
    function fallbackCopy() {
      try {
        var field = document.createElement("textarea");
        field.value = value;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        var copied = document.execCommand("copy");
        field.remove();
        if (copied) toast("Consumer ID copied.");
        else toast("Could not copy the consumer ID. Select and copy it manually.", "warning");
      } catch (error) {
        toast("Could not copy the consumer ID. Select and copy it manually.", "warning");
      }
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(function () { toast("Consumer ID copied."); }).catch(fallbackCopy);
      } else fallbackCopy();
    } catch (error) {
      fallbackCopy();
    }
  }

  function dismissToast() {
    var region = document.getElementById("toast-region");
    if (!region) return;
    window.clearTimeout(toastTimer);
    var current = region.querySelector(".toast");
    if (!current || prefersReducedMotion()) { region.innerHTML = ""; return; }
    current.classList.add("is-leaving");
    window.setTimeout(function () {
      if (current.parentNode === region) region.innerHTML = "";
    }, 180);
  }

  function toast(message, kind) {
    var region = document.getElementById("toast-region");
    var cls = kind === "error" ? "toast toast-error" : kind === "warning" ? "toast toast-warning" : "toast";
    region.innerHTML = `<div class="${cls}" role="status"><span class="toast-mark" aria-hidden="true">${window.PortalParent.icon(kind === "error" || kind === "warning" ? "alert" : "checkCircle", 18)}</span><p>${escapeHtml(message)}</p><button type="button" class="toast-close" aria-label="Dismiss message">${window.PortalParent.icon("x", 15)}</button><span class="toast-bar" aria-hidden="true"></span></div>`;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(dismissToast, 4800);
  }

  function modalView() {
    if (!activeModal) return "";
    var title = "Portal information";
    var content = "";
    var student = data.children.find(function (item) { return item.id === childId; }) || data.children[0];
    if (activeModal.type === "payment") {
      var bill = data.billing.find(function (item) { return item.id === activeModal.id && window.PortalData.feeBalance(item) > 0; });
      if (bill) {
        var billStudent = data.children.find(function (item) { return item.id === bill.studentId; }) || student;
        var roll = String(billStudent ? (billStudent.rollNumber || billStudent.id) : bill.studentId).replace(/\D/g, "");
        var consumerId = "1" + roll.padStart(9, "0");
        var year = String(bill.dueDate || today()).slice(0, 4);
        var challanNo = "SD-" + year + "-" + roll;
        var totalDue = window.PortalData.feeDue(bill);
        var alreadyPaid = window.PortalData.feePaid(bill);
        var balance = window.PortalData.feeBalance(bill);
        var feeStatus = window.PortalData.computeFeeStatus(bill, today());
        title = "Record fee payment";
        content = `<p class="modal-intro">${escapeHtml(bill.title)} for ${escapeHtml(billStudent ? billStudent.name : "Student")} · Current status: <strong>${escapeHtml(feeStatus)}</strong></p>
          <dl class="reference-list">
            <div><dt>Challan No.</dt><dd>${escapeHtml(challanNo)}</dd></div>
            <div><dt>1Bill / KuickPay consumer ID</dt><dd class="reference-consumer">${escapeHtml(consumerId)} <button class="button button-quiet button-small" type="button" data-action="copy-payment-id" data-copy-id="${escapeHtml(consumerId)}">Copy ID</button></dd></div>
            <div><dt>Total billed · Paid</dt><dd>${escapeHtml(window.PortalUI.money(totalDue))} · ${escapeHtml(window.PortalUI.money(alreadyPaid))}</dd></div>
            <div><dt>Remaining balance</dt><dd><strong>${escapeHtml(window.PortalUI.money(balance))}</strong></dd></div>
          </dl>
          <form id="payment-form" class="portal-form modal-form" method="post" novalidate style="margin-top:16px">
            <div class="form-error-banner" data-form-error="payment-form" role="alert" hidden></div>
            <input type="hidden" name="billId" value="${escapeHtml(bill.id)}">
            <div class="field"><label for="payment-amount">Payment amount (PKR) — enter full or partial amount</label><input id="payment-amount" name="amount" type="number" min="1" max="${balance}" step="1" value="${balance}" required><small class="field-hint">Max remaining balance: ${escapeHtml(window.PortalUI.money(balance))}. Partial payment updates status to Partial.</small></div>
            <div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">Record payment</button></div>
          </form>`;
      } else {
        title = "No open balance";
        content = `<p class="modal-intro">This invoice is already paid in full.</p><div class="modal-actions"><button class="button button-primary" type="button" data-action="close-modal">Close</button></div>`;
      }
    } else if (activeModal.type === "delete") {
      var targetLabel = activeModal.label || "this record";
      var warningNote = activeModal.recordType === "student"
        ? "This will permanently remove linked attendance, fee challans, parent links, and exam results from the system."
        : activeModal.recordType === "class"
        ? "This will permanently remove linked homework, attendance, and class exam records."
        : "This record will be permanently removed from SEDNA.";
      title = "Confirm Record Deletion (FR1 / UC-02)";
      content = `<div class="form-error-banner" role="alert"><strong>Delete "${escapeHtml(targetLabel)}"?</strong><span>${escapeHtml(warningNote)} This action cannot be undone.</span></div><div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Cancel</button><button class="button button-danger" type="button" data-action="execute-delete" data-record-type="${escapeHtml(activeModal.recordType)}" data-record-id="${escapeHtml(activeModal.id)}">Confirm Delete</button></div>`;
    } else if (activeModal.type === "message") {
      var teacherName = activeModal.teacher || "Class teacher";
      title = "Message " + teacherName;
      var sentHistory = (Array.isArray(data.messages) ? data.messages : []).filter(function (msg) {
        return student && msg.studentId === student.id;
      }).slice(0, 3);
      var historyBlock = sentHistory.length
        ? `<div class="modal-thread"><p class="modal-thread-title">Recent sent messages</p>${sentHistory.map(function (msg) {
          return `<div class="modal-thread-item"><div><strong>${escapeHtml(msg.subject)}</strong><small>${escapeHtml(window.PortalUI.dateTime(msg.sentAt))}</small></div><p>${escapeHtml(msg.body)}</p></div>`;
        }).join("")}</div>`
        : "";
      content = `<p class="modal-intro">Messages save to SEDNA and appear immediately in the teacher workspace</p><form id="message-form" class="portal-form modal-form" method="post"><input type="hidden" name="studentId" value="${escapeHtml(student ? student.id : "")}"><input type="hidden" name="classId" value="${escapeHtml(activeModal.classId || "")}"><input type="hidden" name="teacher" value="${escapeHtml(teacherName)}"><div class="field"><label for="message-subject">Subject</label><input id="message-subject" name="subject" type="text" maxlength="120" required value="Question about ${escapeHtml(student ? student.name : "student")}"></div><div class="field"><label for="message-body">Message</label><textarea id="message-body" name="body" maxlength="1200" required placeholder="Write your message to the class teacher"></textarea></div><div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">Send message</button></div></form>${historyBlock}`;
    } else if (activeModal.type === "help") {
      title = "Help & contact";
      content = `<p class="modal-intro">SEDNA support is available on school days, 8:00 AM–3:00 PM.</p><div class="contact-list"><p><strong>School office</strong><a href="mailto:office@sedna.edu">office@sedna.edu</a><span>+92 21 5550 1200</span></p><p><strong>Accounts office</strong><a href="mailto:accounts@sedna.edu">accounts@sedna.edu</a><span>Billing and payment questions</span></p></div><div class="modal-actions"><button class="button button-primary" type="button" data-action="close-modal">Done</button></div>`;
    } else if (activeModal.type === "preview") {
      var attachment = data.homework.find(function (item) { return item.id === activeModal.id; });
      title = "Attachment preview";
      if (!attachment) content = `<p class="modal-intro">This attachment is no longer available.</p>`;
      else {
        var rawData = typeof attachment.fileData === "string" ? attachment.fileData : "";
        var isImageData = /^data:image\/(?:png|jpeg|jpg|gif|webp);base64,/i.test(rawData);
        var isPdfData = /^data:application\/pdf;base64,/i.test(rawData);
        var isTextData = /^data:text\/plain(?:;charset=[^;,]+)?;base64,/i.test(rawData);
        var isAnySafeData = /^data:[a-z0-9.+-]+\/[a-z0-9.+-]+(?:;charset=[^;,]+)?;base64,/i.test(rawData);
        var preview = "";
        var downloadBtn = "";
        if (isImageData) {
          preview = `<img class="attachment-preview-image" src="${escapeHtml(rawData)}" alt="${escapeHtml(attachment.fileName || attachment.title)}">`;
          downloadBtn = `<a class="button button-secondary" href="${escapeHtml(rawData)}" download="${escapeHtml(attachment.fileName || "attachment")}">Download file</a>`;
        } else if (isPdfData) {
          preview = `<iframe class="attachment-preview-frame" title="Preview of ${escapeHtml(attachment.fileName || attachment.title)}" src="${escapeHtml(rawData)}"></iframe>`;
          downloadBtn = `<a class="button button-secondary" href="${escapeHtml(rawData)}" download="${escapeHtml(attachment.fileName || "attachment.pdf")}">Download PDF</a>`;
        } else if (isTextData) {
          var decodedText = "";
          try {
            var b64 = rawData.split(",")[1] || "";
            var bin = window.atob(b64);
            var bytes = new Uint8Array(bin.length);
            for (var bi = 0; bi < bin.length; bi += 1) bytes[bi] = bin.charCodeAt(bi);
            decodedText = typeof TextDecoder !== "undefined" ? new TextDecoder("utf-8").decode(bytes) : bin;
          } catch (decodeErr) {
            decodedText = "Unable to decode text preview.";
          }
          preview = `<pre class="attachment-preview-text">${escapeHtml(decodedText)}</pre>`;
          downloadBtn = `<a class="button button-secondary" href="${escapeHtml(rawData)}" download="${escapeHtml(attachment.fileName || "attachment.txt")}">Download file</a>`;
        } else if (isAnySafeData) {
          var sizeLabel = attachment.fileSize ? " · " + Math.max(1, Math.round(Number(attachment.fileSize) / 1024)) + " KB" : "";
          preview = `<div class="attachment-empty">${window.PortalParent.icon("file", 36)}<p>${escapeHtml(attachment.fileName || "Attached document")}</p><span>${escapeHtml((attachment.fileType || "Document file") + sizeLabel)} — ready to download and view.</span></div>`;
          downloadBtn = `<a class="button button-secondary" href="${escapeHtml(rawData)}" download="${escapeHtml(attachment.fileName || "attachment")}">Download file</a>`;
        } else if (attachment.filePreviewText) {
          preview = `<pre class="attachment-preview-text">${escapeHtml(attachment.filePreviewText)}</pre>`;
        } else {
          preview = `<div class="attachment-empty">${window.PortalParent.icon("file", 36)}<p>Preview details</p><span>${attachment.fileName ? "The attachment is listed, but no local preview data is available." : "No file was attached to this assignment."}</span></div>`;
        }
        content = `<p class="modal-intro">${escapeHtml(attachment.fileName || attachment.title)}</p><div class="attachment-preview">${preview}</div><div class="modal-actions">${downloadBtn}<button class="button button-primary" type="button" data-action="close-modal">Close preview</button></div>`;
      }
    } else if (activeModal.type === "reset") {
      title = "Reset portal data?";
      content = `<p class="modal-intro">This restores the SEDNA starter records in this browser. Current attendance, invoices, messages, and other saved changes will be replaced.</p><div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Keep my data</button><button class="button button-primary" type="button" data-action="confirm-reset">Reset Data</button></div>`;
    }
    return `<div class="modal-layer"><button class="modal-scrim" type="button" data-action="close-modal" aria-label="Close dialog"></button><section class="portal-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1"><div class="modal-heading"><h2 id="modal-title">${escapeHtml(title)}</h2><button class="icon-button" type="button" data-action="close-modal" aria-label="Close dialog">${window.PortalParent.icon("x", 18)}</button></div><div class="modal-body">${content}</div></section></div>`;
  }

  function commit(next, message) {
    var saved = window.PortalStorage.saveData(next, { origin: tabId, message: message });
    if (!saved) return false;
    data = saved;
    lastSyncId = saved._sync.id;
    if (role && mountedRole === role) {
      var navMoved = currentNavKey() !== lastNavState.key;
      syncModal();
      syncChildChrome();
      updateInPlace(navMoved, navMoved ? "nav" : "panel");
    } else {
      render();
    }
    if (message) toast(message);
    return true;
  }

  function changeRole(next, accountUser) {
    if (next !== "parent" && next !== "teacher" && next !== "admin") return;
    role = next;
    sessionToken = window.PortalStorage.makeId("tok");
    if (next === "parent") {
      var pMatch = accountUser ? (data.parents || []).find(function (p) { return String(p.email || "").toLowerCase() === String(accountUser.email || "").toLowerCase(); }) : null;
      activeParentId = pMatch ? pMatch.id : (data.parents && data.parents[0] ? data.parents[0].id : "parent-1");
      var kids = window.PortalParent.linkedChildren(data, activeParentId);
      childId = kids[0] ? kids[0].id : "";
    }
    if (next === "teacher") {
      var tMatch = accountUser ? (data.teachers || []).find(function (t) { return String(t.email || "").toLowerCase() === String(accountUser.email || "").toLowerCase(); }) : null;
      var defTeacher = tMatch || (data.teachers && data.teachers[0]) || { id: "teacher-1", name: window.PortalTeacher.name, email: window.PortalTeacher.email };
      activeTeacher = { id: defTeacher.id, name: defTeacher.name, email: defTeacher.email };
      teacherTab = "classes";
      teacherClassId = "";
    }
    if (next === "admin") adminTab = "overview";
    saveSession();
    if (window.location.hash !== "#" + next) window.location.hash = next;
    render();
  }

  function showFormError(form, message) {
    var banner = form && form.querySelector("[data-form-error]");
    if (!banner) return;
    if (!message) { banner.hidden = true; banner.textContent = ""; return; }
    banner.hidden = false;
    banner.innerHTML = window.PortalParent.icon("alert", 16) + "<span>" + escapeHtml(message) + "</span>";
  }

  function setLoginFieldError(form, fieldId, message) {
    if (!form) return;
    var input = form.querySelector("#" + fieldId);
    var err = form.querySelector('[data-field-error="' + fieldId + '"]');
    if (input) input.classList.toggle("is-invalid", Boolean(message));
    if (err) {
      err.hidden = !message;
      err.textContent = message || "";
    }
  }

  function clearLoginErrors(form) {
    if (!form) return;
    setLoginFieldError(form, "login-email", "");
    setLoginFieldError(form, "login-password", "");
    showFormError(form, "");
  }

  function authenticateLogin(form) {
    clearLoginErrors(form);
    var email = String(form.querySelector('input[name="email"]').value || "").trim().toLowerCase();
    var password = String(form.querySelector('input[name="password"]').value || "");
    if (!email) {
      setLoginFieldError(form, "login-email", "Email address is required.");
      if (!password.trim()) setLoginFieldError(form, "login-password", "Password is required.");
      showFormError(form, "Email address is required.");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setLoginFieldError(form, "login-email", "Please enter a valid email address.");
      showFormError(form, "Please enter a valid email address.");
      return false;
    }
    if (!password.trim()) {
      setLoginFieldError(form, "login-password", "Password is required.");
      showFormError(form, "Password is required.");
      return false;
    }
    var users = Array.isArray(data.users) ? data.users : [];
    var matched = users.find(function (u) { return String(u.email || "").toLowerCase() === email; });
    if (!matched || !window.PortalData.verifyPassword(password, matched.passwordHash)) {
      sessionToken = "";
      showFormError(form, "Invalid email or password. Access denied.");
      return false;
    }
    clearLoginErrors(form);
    changeRole(matched.role, matched);
    toast("Signed in as " + matched.fullName + " (" + matched.role + ").");
    return true;
  }

  function values(form) {
    var result = {};
    new FormData(form).forEach(function (value, key) { result[key] = value; });
    return result;
  }

  function classStudentIds(clazz) {
    var ids = Array.isArray(clazz.studentIds) ? clazz.studentIds.slice() : [];
    if (clazz.studentId && ids.indexOf(clazz.studentId) === -1) ids.unshift(clazz.studentId);
    return ids;
  }

  function classHasStudent(clazz, studentId) {
    return classStudentIds(clazz).indexOf(studentId) !== -1;
  }

  function classStudents(clazz) {
    return classStudentIds(clazz).map(function (studentId) {
      return data.children.find(function (student) { return student.id === studentId; });
    }).filter(Boolean);
  }

  function updateAttendanceRoster(form) {
    var classId = form.querySelector('select[name="classId"]').value;
    var dateInput = form.querySelector('input[name="date"]');
    var dayLabel = form.querySelector("[data-attendance-weekday]");
    if (dayLabel) dayLabel.textContent = weekday(dateInput.value);
    form.querySelectorAll("[data-class-roster]").forEach(function (roster) {
      var rosterClassId = roster.getAttribute("data-class-roster");
      var visible = rosterClassId === classId;
      roster.hidden = !visible;
      roster.querySelectorAll("[data-attendance-student]").forEach(function (select) {
        select.disabled = !visible;
        if (!visible) return;
        var saved = data.attendance.find(function (record) {
          return record.classId === rosterClassId && record.studentId === select.getAttribute("data-attendance-student") && record.date === dateInput.value;
        });
        select.value = saved ? saved.status : "";
      });
    });
  }

  function updateAttendanceHistory(form) {
    var classId = form.querySelector('select[name="classId"]').value;
    root.querySelectorAll("[data-attendance-history-class]").forEach(function (section) {
      section.hidden = section.getAttribute("data-attendance-history-class") !== classId;
    });
  }

  function updateResultsRoster(form) {
    var classId = form.querySelector('select[name="classId"]').value;
    form.querySelectorAll("[data-results-roster]").forEach(function (roster) {
      var visible = roster.getAttribute("data-results-roster") === classId;
      roster.hidden = !visible;
      roster.querySelectorAll("[data-result-marks], [data-result-total]").forEach(function (input) {
        input.disabled = !visible;
      });
    });
    root.querySelectorAll("[data-results-history-class]").forEach(function (section) {
      section.hidden = section.getAttribute("data-results-history-class") !== classId;
    });
    prefillResultMarks(form);
    validateResultsForm(form, false);
  }

  function prefillResultMarks(form) {
    var classId = form.querySelector('select[name="classId"]').value;
    var term = form.querySelector('input[name="term"]').value.trim();
    form.querySelectorAll("[data-result-marks]").forEach(function (marksField) {
      var studentId = marksField.getAttribute("data-result-marks");
      var saved = data.results.find(function (record) {
        return record.classId === classId && record.studentId === studentId && record.term === term;
      });
      var totalField = Array.prototype.slice.call(form.querySelectorAll("[data-result-total]")).find(function (input) {
        return input.getAttribute("data-result-total") === studentId;
      });
      if (saved) {
        marksField.value = saved.marks;
        marksField.setAttribute("data-prefilled-term", term);
        if (totalField) {
          totalField.value = saved.total;
          totalField.setAttribute("data-prefilled-term", term);
        }
      } else if (marksField.getAttribute("data-prefilled-term")) {
        marksField.value = "";
        marksField.removeAttribute("data-prefilled-term");
        if (totalField) {
          totalField.value = "100";
          totalField.removeAttribute("data-prefilled-term");
        }
      }
    });
  }

  function canManageClass(clazz) {
    var tName = activeTeacher ? activeTeacher.name : window.PortalTeacher.name;
    return !!clazz && (role !== "teacher" || clazz.teacher === tName);
  }

  function linkedParentsForStudents(dataset, students) {
    var links = Array.isArray(dataset.parentStudents) ? dataset.parentStudents : [];
    var seen = {};
    var recipients = [];
    students.forEach(function (student) {
      var studentLinks = links.filter(function (row) { return row.studentId === student.id; });
      if (studentLinks.length) {
        studentLinks.forEach(function (row) {
          if (!seen[row.parentId]) {
            seen[row.parentId] = true;
            recipients.push({ parentId: row.parentId, studentId: student.id });
          }
        });
      } else if (student.parentId && !seen[student.parentId]) {
        seen[student.parentId] = true;
        recipients.push({ parentId: student.parentId, studentId: student.id });
      }
    });
    return recipients;
  }

  var SAMPLE_HOMEWORK_FILES = {
    "sample-math-worksheet.txt": {
      name: "sample-math-worksheet.txt",
      type: "text/plain",
      text: "SEDNA Mathematics Practice Worksheet\n\nSection A — Show all working:\n1. 3/4 + 5/8 = ?\n2. 7/12 - 1/4 = ?\n3. Solve for x: 4x + 6 = 26\n\nPlease bring your completed notebook to class."
    },
    "sample-science-notes.txt": {
      name: "sample-science-notes.txt",
      type: "text/plain",
      text: "SEDNA Science Lab Notes\n\nTopic: States of Matter & Observation Log\n1. Record room temperature before heating.\n2. Note melting and boiling transitions.\n3. Draw a labeled diagram of particle spacing."
    }
  };

  function encodeUtf8Base64(text) {
    var str = String(text || "");
    if (typeof TextEncoder !== "undefined") {
      var bytes = new TextEncoder().encode(str);
      var bin = "";
      for (var i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
      return window.btoa(bin);
    }
    return window.btoa(unescape(encodeURIComponent(str)));
  }

  function saveHomework(form) {
    var input = form.querySelector('input[name="file"]');
    var file = input.files[0] || null;
    var formData = values(form);
    if (!String(formData.title || "").trim()) {
      showFormError(form, "Assignment title is required before uploading homework.");
      return;
    }
    if (!String(formData.dueDate || "").trim()) {
      showFormError(form, "Due date is required before uploading homework.");
      return;
    }
    if (file && file.size > 1048576) {
      showFormError(form, "The attachment exceeds the 1 MB limit.");
      return;
    }
    showFormError(form, "");
    var sampleChoice = !file && formData.sampleFile ? SAMPLE_HOMEWORK_FILES[formData.sampleFile] : null;
    function finish(fileData, meta) {
      var clazz = data.classes.find(function (item) { return item.id === formData.classId; });
      var students = clazz ? classStudents(clazz) : [];
      if (!canManageClass(clazz) || !students.length) return showFormError(form, "Select an assigned class with enrolled students.");
      var homework = {
        id: window.PortalStorage.makeId("hw"),
        classId: clazz.id,
        teacherId: activeTeacher ? activeTeacher.id : (clazz.teacherId || "teacher-1"),
        title: formData.title.trim(),
        description: String(formData.description || "").trim(),
        dueDate: formData.dueDate,
        fileName: meta ? meta.name : "",
        uploadedAt: today(),
        status: "Pending"
      };
      if (fileData) {
        homework.fileData = fileData;
        homework.fileType = (meta && meta.type) || "application/octet-stream";
        if (meta && meta.size != null) homework.fileSize = meta.size;
      }
      var next = JSON.parse(JSON.stringify(data));
      next.homework.push(homework);
      var recipients = linkedParentsForStudents(next, students);
      recipients.forEach(function (rec) {
        next.notifications.unshift({
          id: window.PortalStorage.makeId("notification"),
          parentId: rec.parentId,
          studentId: rec.studentId,
          hwId: homework.id,
          message: clazz.subject + " homework uploaded: " + homework.title,
          sentAt: new Date().toISOString(),
          isRead: false
        });
      });
      commit(next, "Homework uploaded and " + recipients.length + " parent" + (recipients.length === 1 ? "" : "s") + " notified.");
    }
    if (!file) {
      if (sampleChoice) {
        var sampleDataUri = "data:text/plain;charset=utf-8;base64," + encodeUtf8Base64(sampleChoice.text);
        return finish(sampleDataUri, { name: sampleChoice.name, type: sampleChoice.type, size: sampleChoice.text.length });
      }
      return finish("", null);
    }
    var reader = new FileReader();
    reader.onload = function () { finish(String(reader.result || ""), { name: file.name, type: file.type || "application/octet-stream", size: file.size }); };
    reader.onerror = function () { toast("The selected attachment could not be read.", "error"); };
    reader.readAsDataURL(file);
  }

  function saveAttendance(form) {
    var classId = form.querySelector('select[name="classId"]').value;
    var dateValue = form.querySelector('input[name="date"]').value;
    var clazz = data.classes.find(function (row) { return row.id === classId; });
    if (!canManageClass(clazz) || !dateValue) return toast("Choose an assigned class and a valid attendance date.", "error");
    var roster = clazz ? classStudents(clazz) : [];
    var selectedRoster = Array.prototype.slice.call(form.querySelectorAll("[data-class-roster]")).find(function (section) {
      return section.getAttribute("data-class-roster") === classId;
    });
    var statuses = selectedRoster ? Array.prototype.slice.call(selectedRoster.querySelectorAll("[data-attendance-student]")) : [];
    if (!roster.length || statuses.length !== roster.length) return toast("The selected class roster is unavailable. Refresh and try again.", "error");
    var records = [];
    for (var index = 0; index < statuses.length; index += 1) {
      var studentId = statuses[index].getAttribute("data-attendance-student");
      var status = statuses[index].value;
      if (!classHasStudent(clazz, studentId) || !["Present", "Absent", "Late", "Leave"].includes(status)) {
        return toast("Choose Present, Absent, Late, or Leave for every student in this class.", "error");
      }
      records.push({ studentId: studentId, status: status });
    }
    var next = JSON.parse(JSON.stringify(data));
    records.forEach(function (entry) {
      var existingIndex = next.attendance.findIndex(function (row) {
        return row.date === dateValue && row.studentId === entry.studentId && row.classId === classId;
      });
      var record = { id: existingIndex >= 0 ? next.attendance[existingIndex].id : window.PortalStorage.makeId("att"), date: dateValue, studentId: entry.studentId, classId: classId, status: entry.status };
      if (existingIndex >= 0) next.attendance[existingIndex] = record;
      else next.attendance.push(record);
    });
    commit(next, "Attendance saved for " + records.length + " students on " + weekday(dateValue) + ", " + PortalUI.date(dateValue) + ".");
  }

  function grade(marks, total) {
    var percent = Number(marks) / Number(total) * 100;
    if (percent >= 90) return "A+";
    if (percent >= 80) return "A";
    if (percent >= 75) return "B+";
    if (percent >= 70) return "B";
    if (percent >= 60) return "C";
    if (percent >= 50) return "D";
    return "F";
  }

  function validateResultsForm(form, requireFilled) {
    if (!form) return true;
    var classId = form.querySelector('select[name="classId"]').value;
    var activeRoster = Array.prototype.slice.call(form.querySelectorAll("[data-results-roster]")).find(function (section) {
      return section.getAttribute("data-results-roster") === classId;
    });
    var errorCount = 0;
    var rangeErrorCount = 0;
    if (activeRoster) {
      activeRoster.querySelectorAll("[data-result-marks]").forEach(function (marksInput) {
        var studentId = marksInput.getAttribute("data-result-marks");
        var totalInput = activeRoster.querySelector('[data-result-total="' + studentId + '"]');
        var errEl = activeRoster.querySelector('[data-field-error="marks-' + studentId + '"]');
        var raw = marksInput.value.trim();
        var total = totalInput ? Number(totalInput.value) : 100;
        var invalid = false;
        var msg = "";
        if (raw === "") {
          if (requireFilled) { invalid = true; msg = "Enter marks between 0 and " + total + "."; }
        } else {
          var num = Number(raw);
          if (!isFinite(num) || num < 0 || num > 100 || num > total) {
            invalid = true;
            rangeErrorCount += 1;
            msg = "Error: Marks must be between 0 and " + Math.min(100, total) + " (CHECK 0..100).";
          }
        }
        marksInput.classList.toggle("is-invalid", invalid);
        if (errEl) { errEl.hidden = !invalid; errEl.textContent = msg; }
        if (invalid) errorCount += 1;
      });
    }
    var submitBtn = form.querySelector("[data-results-submit]");
    if (submitBtn) submitBtn.disabled = rangeErrorCount > 0;
    showFormError(form, errorCount > 0 ? "Please fix " + errorCount + " validation error" + (errorCount === 1 ? "" : "s") + " before saving." : "");
    return errorCount === 0;
  }

  function saveResult(form) {
    if (!validateResultsForm(form, true)) return;
    var classId = form.querySelector('select[name="classId"]').value;
    var term = form.querySelector('input[name="term"]').value.trim();
    var clazz = data.classes.find(function (row) { return row.id === classId; });
    var selectedRoster = Array.prototype.slice.call(form.querySelectorAll("[data-results-roster]")).find(function (section) {
      return section.getAttribute("data-results-roster") === classId;
    });
    var students = clazz ? classStudents(clazz) : [];
    if (!canManageClass(clazz) || !term || !selectedRoster || !students.length) {
      return showFormError(form, "Enter an assessment term and select a class with enrolled students.");
    }
    var marksFields = Array.prototype.slice.call(selectedRoster.querySelectorAll("[data-result-marks]"));
    var totalFields = Array.prototype.slice.call(selectedRoster.querySelectorAll("[data-result-total]"));
    var records = [];
    for (var index = 0; index < students.length; index += 1) {
      var student = students[index];
      var marksField = marksFields.find(function (input) { return input.getAttribute("data-result-marks") === student.id; });
      var totalField = totalFields.find(function (input) { return input.getAttribute("data-result-total") === student.id; });
      var marks = marksField ? Number(marksField.value) : NaN;
      var total = totalField ? Number(totalField.value) : NaN;
      if (!classHasStudent(clazz, student.id) || !isFinite(marks) || !isFinite(total) || total <= 0 || total > 100 || marks < 0 || marks > total) {
        return validateResultsForm(form, true);
      }
      records.push({ studentId: student.id, marks: marks, total: total, grade: grade(marks, total) });
    }
    var next = JSON.parse(JSON.stringify(data));
    var recordedAt = new Date().toISOString();
    records.forEach(function (entry) {
      var existingIndex = next.results.findIndex(function (record) {
        return record.classId === classId && record.studentId === entry.studentId && record.term === term;
      });
      var record = {
        id: existingIndex >= 0 ? next.results[existingIndex].id : window.PortalStorage.makeId("result"),
        studentId: entry.studentId,
        classId: classId,
        term: term,
        marks: entry.marks,
        total: entry.total,
        grade: entry.grade,
        recordedAt: recordedAt
      };
      if (existingIndex >= 0) next.results[existingIndex] = record;
      else next.results.push(record);
    });
    commit(next, "Results saved for " + records.length + " students in " + clazz.subject + ".");
  }

  function saveBilling(form) {
    var item = values(form);
    var amountDue = Number(item.amount);
    var amountPaid = Number(item.amountPaid || 0);
    if (!String(item.studentId || "").trim()) return showFormError(form, "Select a student before creating an invoice.");
    if (!String(item.title || "").trim()) return showFormError(form, "Enter an invoice title.");
    if (!isFinite(amountDue) || amountDue <= 0) return showFormError(form, "Amount due must be greater than 0 PKR.");
    if (!isFinite(amountPaid) || amountPaid < 0 || amountPaid > amountDue) return showFormError(form, "Initial paid amount must be between 0 and " + amountDue + " PKR.");
    if (!String(item.dueDate || "").trim()) return showFormError(form, "Due date is required.");
    showFormError(form, "");
    var next = JSON.parse(JSON.stringify(data));
    var bill = {
      id: window.PortalStorage.makeId("bill"),
      studentId: item.studentId,
      title: item.title.trim(),
      amount: amountDue,
      amountDue: amountDue,
      amountPaid: amountPaid,
      dueDate: item.dueDate,
      status: "Unpaid"
    };
    bill.status = window.PortalData.computeFeeStatus(bill, today());
    next.billing.push(bill);
    commit(next, "Invoice saved (" + bill.status + ").");
  }

  function savePaymentForm(form) {
    var item = values(form);
    var payAmount = Number(item.amount);
    var next = JSON.parse(JSON.stringify(data));
    var invoice = next.billing.find(function (row) { return row.id === item.billId; });
    if (!invoice) return showFormError(form, "This invoice is no longer available.");
    var balance = window.PortalData.feeBalance(invoice);
    if (!isFinite(payAmount) || payAmount <= 0) {
      return showFormError(form, "Error: Payment must be a positive amount (CHECK >= 0).");
    }
    if (payAmount > balance) {
      return showFormError(form, "Error: Payment exceeds remaining balance of " + window.PortalUI.money(balance) + ".");
    }
    invoice.amountDue = window.PortalData.feeDue(invoice);
    invoice.amount = invoice.amountDue;
    invoice.amountPaid = window.PortalData.feePaid(invoice) + payAmount;
    invoice.status = window.PortalData.computeFeeStatus(invoice, today());
    invoice.paidAt = new Date().toISOString();
    invoice.paymentMethod = "1Bill / KuickPay";
    activeModal = null;
    var rem = window.PortalData.feeBalance(invoice);
    commit(next, "Recorded " + window.PortalUI.money(payAmount) + " · Status: " + invoice.status + (rem > 0 ? " (" + window.PortalUI.money(rem) + " remaining)" : "") + ".");
  }

  function saveInlinePayment(form) {
    var billId = form.getAttribute("data-bill-id") || "";
    var amountInput = form.querySelector('input[name="amount"]');
    var payAmount = Number(amountInput ? amountInput.value : 0);
    var next = JSON.parse(JSON.stringify(data));
    var invoice = next.billing.find(function (row) { return row.id === billId; });
    if (!invoice) return toast("This invoice is no longer available.", "error");
    var balance = window.PortalData.feeBalance(invoice);
    if (!isFinite(payAmount) || payAmount <= 0) {
      if (amountInput) amountInput.classList.add("is-invalid");
      return toast("Payment must be greater than 0 PKR.", "error");
    }
    if (payAmount > balance) {
      if (amountInput) amountInput.classList.add("is-invalid");
      return toast("Payment exceeds remaining balance of " + window.PortalUI.money(balance) + ".", "error");
    }
    if (amountInput) amountInput.classList.remove("is-invalid");
    invoice.amountDue = window.PortalData.feeDue(invoice);
    invoice.amount = invoice.amountDue;
    invoice.amountPaid = window.PortalData.feePaid(invoice) + payAmount;
    invoice.status = window.PortalData.computeFeeStatus(invoice, today());
    invoice.paidAt = new Date().toISOString();
    invoice.paymentMethod = "Admin Counter";
    var rem = window.PortalData.feeBalance(invoice);
    commit(next, "Recorded " + window.PortalUI.money(payAmount) + " · Status: " + invoice.status + (rem > 0 ? " (" + window.PortalUI.money(rem) + " remaining)" : "") + ".");
  }

  function saveCircular(form) {
    var item = values(form);
    var type = item.type === "Event" ? "Event" : "Circular";
    var dateVal = String(item.date || "").trim();
    var titleVal = String(item.title || "").trim();
    var bodyVal = String(item.body || "").trim();
    var timeVal = String(item.time || "").trim();
    var locationVal = String(item.location || "").trim();
    if (!dateVal) return showFormError(form, "Date is required before publishing.");
    if (!titleVal) return showFormError(form, "Title is required before publishing a circular or event.");
    if (!bodyVal) return showFormError(form, "Details are required before publishing.");
    showFormError(form, "");
    var next = JSON.parse(JSON.stringify(data));
    if (!Array.isArray(next.circulars)) next.circulars = [];
    var record = { id: window.PortalStorage.makeId("circ"), type: type, title: titleVal, date: dateVal, body: bodyVal };
    if (type === "Event") {
      if (timeVal) record.time = timeVal;
      if (locationVal) record.location = locationVal;
    }
    next.circulars.unshift(record);
    commit(next, type + " published to the parent portal.");
  }

  function saveStudentCrud(form) {
    var item = values(form);
    var name = String(item.name || "").trim();
    var gradeVal = String(item.grade || "").trim();
    var sectionVal = String(item.section || "").trim();
    var rollNumber = String(item.rollNumber || "").trim();
    var dob = String(item.dateOfBirth || "").trim();
    if (!name) return showFormError(form, "Student full name is required.");
    if (!gradeVal) return showFormError(form, "Grade is required.");
    if (!sectionVal) return showFormError(form, "Section is required.");
    var editId = String(item.recordId || item.id || "").trim();
    if (!rollNumber) return showFormError(form, "Roll number is required.");
    var next = JSON.parse(JSON.stringify(data));
    if (!Array.isArray(next.children)) next.children = [];
    if (next.children.some(function (s) { return s.id !== editId && String(s.rollNumber || "").trim().toLowerCase() === rollNumber.toLowerCase(); })) {
      return showFormError(form, "Another student already uses roll number " + rollNumber + ".");
    }
    showFormError(form, "");
    if (editId) {
      var existing = next.children.find(function (s) { return s.id === editId; });
      if (!existing) return showFormError(form, "This student record is no longer available.");
      existing.name = name;
      existing.grade = gradeVal;
      existing.section = sectionVal;
      existing.rollNumber = rollNumber;
      existing.dateOfBirth = dob || existing.dateOfBirth || "2015-05-01";
      window.PortalAdmin.clearEditing();
      return commit(next, "Student record updated.");
    }
    var newId = window.PortalStorage.makeId("student");
    var pid = item.parentId || (next.parents && next.parents[0] ? next.parents[0].id : "parent-1");
    next.children.push({
      id: newId,
      parentId: pid,
      name: name,
      grade: gradeVal,
      section: sectionVal,
      rollNumber: rollNumber,
      dateOfBirth: dob || "2015-05-01"
    });
    if (!Array.isArray(next.parentStudents)) next.parentStudents = [];
    if (pid) next.parentStudents.push({ parentId: pid, studentId: newId, relationship: item.relationship || "Guardian" });
    var enrolledClasses = 0;
    (next.classes || []).forEach(function (clazz) {
      var sameGrade = String(clazz.className || "").trim().toLowerCase() === gradeVal.toLowerCase();
      var sameSec = String(clazz.section || "").trim().toLowerCase() === sectionVal.toLowerCase();
      if (sameGrade && sameSec) {
        if (!Array.isArray(clazz.studentIds)) clazz.studentIds = clazz.studentId ? [clazz.studentId] : [];
        if (clazz.studentIds.indexOf(newId) === -1) {
          clazz.studentIds.push(newId);
          if (!clazz.studentId) clazz.studentId = newId;
          enrolledClasses += 1;
        }
      }
    });
    commit(next, "Student added, linked to parent" + (enrolledClasses ? ", and enrolled in " + enrolledClasses + " matching class" + (enrolledClasses === 1 ? "" : "es") : "") + ".");
  }

  function saveTeacherCrud(form) {
    var item = values(form);
    var name = String(item.name || "").trim();
    var email = String(item.email || "").trim().toLowerCase();
    var specialty = String(item.subjectSpecialty || "").trim();
    var password = String(item.password || "").trim();
    var editId = String(item.recordId || item.id || "").trim();
    if (!name) return showFormError(form, "Teacher full name is required.");
    if (!email) return showFormError(form, "School email is required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showFormError(form, "Please enter a valid email address.");
    if (!specialty) return showFormError(form, "Subject specialty is required.");
    if (!editId && password.length < 4) return showFormError(form, "Account password must be at least 4 characters.");
    if (editId && password && password.length < 4) return showFormError(form, "New password must be at least 4 characters.");
    var next = JSON.parse(JSON.stringify(data));
    if (!Array.isArray(next.teachers)) next.teachers = [];
    if (!Array.isArray(next.users)) next.users = [];
    if (editId) {
      var existing = next.teachers.find(function (t) { return t.id === editId; });
      if (!existing) return showFormError(form, "This teacher record is no longer available.");
      if (next.users.some(function (u) { return u.id !== existing.userId && String(u.email || "").toLowerCase() === email; })) {
        return showFormError(form, "Another account already uses this email address.");
      }
      showFormError(form, "");
      var oldName = existing.name;
      existing.name = name;
      existing.email = email;
      existing.subjectSpecialty = specialty;
      (next.classes || []).forEach(function (c) { if (c.teacher === oldName) c.teacher = existing.name; });
      var user = next.users.find(function (u) { return u.id === existing.userId; });
      if (user) {
        user.fullName = existing.name;
        user.email = email;
        if (password) user.passwordHash = window.PortalData.hashPassword(password, user.id);
      }
      window.PortalAdmin.clearEditing();
      return commit(next, "Teacher record updated.");
    }
    if (next.users.some(function (u) { return String(u.email || "").toLowerCase() === email; })) {
      return showFormError(form, "An account with this email address already exists.");
    }
    showFormError(form, "");
    var uid = window.PortalStorage.makeId("user");
    var tid = window.PortalStorage.makeId("teacher");
    next.users.push({ id: uid, fullName: name, email: email, passwordHash: window.PortalData.hashPassword(password || "sedna123", uid), role: "teacher", createdAt: today() });
    next.teachers.push({ id: tid, userId: uid, name: name, email: email, subjectSpecialty: specialty });
    commit(next, "Teacher account created with hashed password.");
  }

  function saveParentCrud(form) {
    var item = values(form);
    var name = String(item.name || "").trim();
    var email = String(item.email || "").trim().toLowerCase();
    var phone = String(item.phone || "").trim();
    var password = String(item.password || "").trim();
    var editId = String(item.recordId || item.id || "").trim();
    if (!name) return showFormError(form, "Parent full name is required.");
    if (!email) return showFormError(form, "Email address is required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showFormError(form, "Please enter a valid email address.");
    if (!phone) return showFormError(form, "Phone number is required.");
    if (!editId && password.length < 4) return showFormError(form, "Account password must be at least 4 characters.");
    if (editId && password && password.length < 4) return showFormError(form, "New password must be at least 4 characters.");
    var next = JSON.parse(JSON.stringify(data));
    if (!Array.isArray(next.parents)) next.parents = [];
    if (!Array.isArray(next.users)) next.users = [];
    if (editId) {
      var existing = next.parents.find(function (p) { return p.id === editId; });
      if (!existing) return showFormError(form, "This parent record is no longer available.");
      if (next.users.some(function (u) { return u.id !== existing.userId && String(u.email || "").toLowerCase() === email; })) {
        return showFormError(form, "Another account already uses this email address.");
      }
      showFormError(form, "");
      existing.name = name;
      existing.email = email;
      existing.phone = phone;
      if (next.parent && next.parent.id === existing.id) { next.parent.name = existing.name; next.parent.email = existing.email; next.parent.phone = existing.phone; }
      var user = next.users.find(function (u) { return u.id === existing.userId; });
      if (user) {
        user.fullName = existing.name;
        user.email = email;
        if (password) user.passwordHash = window.PortalData.hashPassword(password, user.id);
      }
      window.PortalAdmin.clearEditing();
      return commit(next, "Parent account updated.");
    }
    if (next.users.some(function (u) { return String(u.email || "").toLowerCase() === email; })) {
      return showFormError(form, "An account with this email address already exists.");
    }
    showFormError(form, "");
    var uid = window.PortalStorage.makeId("user");
    var pid = window.PortalStorage.makeId("parent");
    next.users.push({ id: uid, fullName: name, email: email, passwordHash: window.PortalData.hashPassword(password || "sedna123", uid), role: "parent", createdAt: today() });
    next.parents.push({ id: pid, userId: uid, name: name, email: email, phone: phone });
    commit(next, "Parent account created with hashed password.");
  }

  function saveClassCrud(form) {
    var item = values(form);
    var className = String(item.className || "").trim();
    var sectionVal = String(item.section || "").trim();
    var academicYear = String(item.academicYear || "").trim();
    var subjectVal = String(item.subject || "").trim();
    var teacherVal = String(item.teacher || "").trim();
    if (!className) return showFormError(form, "Grade / class name is required.");
    if (!sectionVal) return showFormError(form, "Section is required.");
    if (!subjectVal) return showFormError(form, "Subject is required.");
    showFormError(form, "");
    var checkedIds = Array.prototype.slice.call(form.querySelectorAll('input[name="studentIds"]:checked')).map(function (cb) { return cb.value; });
    var editId = String(item.recordId || item.id || "").trim();
    var next = JSON.parse(JSON.stringify(data));
    if (!Array.isArray(next.classes)) next.classes = [];
    var tObj = (next.teachers || []).find(function (t) { return t.name === teacherVal; });
    if (editId) {
      var existing = next.classes.find(function (c) { return c.id === editId; });
      if (!existing) return showFormError(form, "This class record is no longer available.");
      existing.className = className;
      existing.section = sectionVal;
      existing.academicYear = academicYear || "2026-2027";
      existing.subject = subjectVal;
      existing.teacher = teacherVal;
      existing.teacherId = tObj ? tObj.id : "";
      existing.schedule = String(item.schedule || "").trim();
      existing.studentIds = checkedIds;
      existing.studentId = checkedIds[0] || "";
      window.PortalAdmin.clearEditing();
      return commit(next, "Class updated.");
    }
    var finalStudentIds = checkedIds.slice();
    if (!finalStudentIds.length) {
      (next.children || []).forEach(function (stu) {
        if (String(stu.grade || "").trim().toLowerCase() === className.toLowerCase() && String(stu.section || "").trim().toLowerCase() === sectionVal.toLowerCase()) {
          finalStudentIds.push(stu.id);
        }
      });
    }
    next.classes.push({
      id: window.PortalStorage.makeId("class"),
      className: className,
      section: sectionVal,
      academicYear: academicYear || "2026-2027",
      subject: subjectVal,
      teacherId: tObj ? tObj.id : "",
      teacher: teacherVal,
      schedule: String(item.schedule || "").trim() || "Mon, Wed · 10:00 AM",
      studentId: finalStudentIds[0] || "",
      studentIds: finalStudentIds
    });
    commit(next, "Class saved (" + className + ", Section " + sectionVal + ", " + finalStudentIds.length + " student" + (finalStudentIds.length === 1 ? "" : "s") + ").");
  }

  function saveParentLink(form) {
    var item = values(form);
    if (!item.parentId || !item.studentId) return showFormError(form, "Select both a parent account and a student.");
    showFormError(form, "");
    var next = JSON.parse(JSON.stringify(data));
    if (!Array.isArray(next.parentStudents)) next.parentStudents = [];
    var existing = next.parentStudents.find(function (row) { return row.parentId === item.parentId && row.studentId === item.studentId; });
    if (existing) {
      existing.relationship = item.relationship || "Guardian";
      return commit(next, "Parent-child relationship updated.");
    }
    next.parentStudents.push({ parentId: item.parentId, studentId: item.studentId, relationship: item.relationship || "Guardian" });
    var stu = (next.children || []).find(function (s) { return s.id === item.studentId; });
    if (stu && !stu.parentId) stu.parentId = item.parentId;
    commit(next, "Student linked to parent account.");
  }

  function executeDelete(recordType, recordId) {
    var next = JSON.parse(JSON.stringify(data));
    if (recordType === "student") {
      next.children = next.children.filter(function (s) { return s.id !== recordId; });
      next.parentStudents = (next.parentStudents || []).filter(function (row) { return row.studentId !== recordId; });
      next.classes.forEach(function (c) {
        c.studentIds = (c.studentIds || []).filter(function (id) { return id !== recordId; });
        if (c.studentId === recordId) c.studentId = c.studentIds[0] || "";
      });
      next.attendance = next.attendance.filter(function (a) { return a.studentId !== recordId; });
      next.results = next.results.filter(function (r) { return r.studentId !== recordId; });
      next.billing = next.billing.filter(function (b) { return b.studentId !== recordId; });
      next.notifications = next.notifications.filter(function (n) { return n.studentId !== recordId; });
    } else if (recordType === "teacher") {
      var t = (next.teachers || []).find(function (row) { return row.id === recordId; });
      next.teachers = (next.teachers || []).filter(function (row) { return row.id !== recordId; });
      if (t) {
        (next.classes || []).forEach(function (c) {
          if (c.teacherId === recordId || c.teacher === t.name) {
            c.teacherId = "";
            c.teacher = "Unassigned";
          }
        });
      }
      if (t && t.userId) next.users = (next.users || []).filter(function (u) { return u.id !== t.userId; });
    } else if (recordType === "parent") {
      var p = (next.parents || []).find(function (row) { return row.id === recordId; });
      next.parents = (next.parents || []).filter(function (row) { return row.id !== recordId; });
      next.parentStudents = (next.parentStudents || []).filter(function (row) { return row.parentId !== recordId; });
      if (p && p.userId) next.users = (next.users || []).filter(function (u) { return u.id !== p.userId; });
    } else if (recordType === "class") {
      next.classes = next.classes.filter(function (c) { return c.id !== recordId; });
      next.homework = next.homework.filter(function (h) { return h.classId !== recordId; });
      next.attendance = next.attendance.filter(function (a) { return a.classId !== recordId; });
      next.results = next.results.filter(function (r) { return r.classId !== recordId; });
    } else if (recordType === "circular") {
      next.circulars = next.circulars.filter(function (c) { return c.id !== recordId; });
    }
    if (recordType === "parent" && activeParentId === recordId) {
      activeParentId = next.parents && next.parents[0] ? next.parents[0].id : "";
    }
    if (recordType === "student" && childId === recordId) {
      var remainingKids = window.PortalParent.linkedChildren(next, activeParentId);
      childId = remainingKids[0] ? remainingKids[0].id : "";
    }
    if (recordType === "teacher" && activeTeacher && activeTeacher.id === recordId) {
      var nextT = next.teachers && next.teachers[0];
      activeTeacher = nextT ? { id: nextT.id, name: nextT.name, email: nextT.email } : null;
    }
    saveSession();
    window.PortalAdmin.clearEditing();
    activeModal = null;
    commit(next, "Record deleted permanently.");
  }

  function saveMessage(form) {
    var item = values(form);
    var subjectVal = String(item.subject || "").trim();
    var bodyVal = String(item.body || "").trim();
    if (!item.studentId || !subjectVal || !bodyVal) return toast("Add a subject and message before sending.", "error");
    var student = data.children.find(function (row) { return row.id === item.studentId; });
    if (!student) return toast("The selected student is no longer available.", "error");
    var next = JSON.parse(JSON.stringify(data));
    if (!Array.isArray(next.messages)) next.messages = [];
    next.messages.unshift({
      id: window.PortalStorage.makeId("message"),
      parentId: student.parentId,
      studentId: student.id,
      classId: item.classId,
      teacher: item.teacher,
      subject: subjectVal,
      body: bodyVal,
      sentAt: new Date().toISOString()
    });
    activeModal = null;
    commit(next, "Your message was saved and synced to the school portal.");
  }

  function submit(event) {
    var form = event.target;
    if (!form || form.tagName !== "FORM") return;
    var formId = form.getAttribute ? (form.getAttribute("id") || "") : "";
    var isPortalForm = form.hasAttribute("data-inline-payment-form") || [
      "login-form", "homework-form", "attendance-form", "results-form",
      "billing-form", "payment-form", "circular-form", "message-form",
      "student-crud-form", "teacher-crud-form", "parent-crud-form",
      "class-crud-form", "parent-link-form"
    ].indexOf(formId) !== -1;
    if (!isPortalForm) return;
    event.preventDefault();
    try {
      if (form.hasAttribute("data-inline-payment-form")) { saveInlinePayment(form); return; }
      if (formId === "login-form") { authenticateLogin(form); }
      else if (formId === "homework-form") { saveHomework(form); }
      else if (formId === "attendance-form") { saveAttendance(form); }
      else if (formId === "results-form") { saveResult(form); }
      else if (formId === "billing-form") { saveBilling(form); }
      else if (formId === "payment-form") { savePaymentForm(form); }
      else if (formId === "circular-form") { saveCircular(form); }
      else if (formId === "message-form") { saveMessage(form); }
      else if (formId === "student-crud-form") { saveStudentCrud(form); }
      else if (formId === "teacher-crud-form") { saveTeacherCrud(form); }
      else if (formId === "parent-crud-form") { saveParentCrud(form); }
      else if (formId === "class-crud-form") { saveClassCrud(form); }
      else if (formId === "parent-link-form") { saveParentLink(form); }
    } catch (err) {
      console.error("Form submission error:", err);
      toast("Could not save changes. Please check the form fields and try again.", "error");
    }
  }

  function action(target) {
    var name = target.getAttribute("data-action");
    if (name === "mobile-more") {
      mobileMoreOpen = !mobileMoreOpen;
      if (mobileMoreOpen) {
        window.clearTimeout(mobileMoreWheelTimer);
        window.clearTimeout(mobileMoreActivateTimer);
        window.clearTimeout(suppressMoreClickTimer);
        suppressMoreClick = false;
        var optionCount = mobileMoreOptions().length;
        var centerSlot = Math.floor((Math.min(7, optionCount) - 1) / 2);
        mobileMoreRotation = 0;
        selectedMoreIndex = centerSlot;
        if (role === "parent" && (parentPage === "circulars" || parentPage === "notifications")) {
          selectedMoreIndex = parentPage === "notifications" ? 0 : 1;
          mobileMoreRotation = (selectedMoreIndex - centerSlot + optionCount) % optionCount;
        }
      }
      if (role && mountedRole === role) syncMobileMore();
      else render();
      if (mobileMoreOpen) focusSelectedMoreOption();
      else focusMoreToggle();
      return;
    }
    if (name === "close-mobile-more") {
      mobileMoreOpen = false;
      window.clearTimeout(mobileMoreWheelTimer);
      window.clearTimeout(mobileMoreActivateTimer);
      window.clearTimeout(suppressMoreClickTimer);
      suppressMoreClick = false;
      if (role && mountedRole === role) syncMobileMore();
      else render();
      focusMoreToggle();
      return;
    }
    if (mobileMoreOpen) {
      mobileMoreOpen = false;
      window.clearTimeout(mobileMoreWheelTimer);
      window.clearTimeout(mobileMoreActivateTimer);
      window.clearTimeout(suppressMoreClickTimer);
      suppressMoreClick = false;
      if (role && mountedRole === role) syncMobileMore();
    }
    if (name === "mobile-menu") {
      document.body.classList.toggle("mobile-nav-open");
      updateSidebarAccessibility();
      moveRailBubble();
      return;
    }
    if (name === "close-mobile-menu") {
      document.body.classList.remove("mobile-nav-open");
      updateSidebarAccessibility();
      moveRailBubble();
      return;
    }
    if (name === "switch-role") return changeRole(target.getAttribute("data-role") || (role === "parent" ? "teacher" : "parent"));
    if (name === "switch-parent") {
      var targetParentId = target.getAttribute("data-parent-id");
      var foundParent = (data.parents || []).find(function (p) { return p.id === targetParentId; });
      if (!foundParent) return;
      activeParentId = foundParent.id;
      var pKids = window.PortalParent.linkedChildren(data, activeParentId);
      childId = pKids[0] ? pKids[0].id : "";
      saveSession();
      render();
      return toast("Switched to " + foundParent.name + " (Parent).");
    }
    if (name === "switch-teacher") {
      var targetTeacherId = target.getAttribute("data-teacher-id");
      var foundTeacher = (data.teachers || []).find(function (t) { return t.id === targetTeacherId; });
      if (!foundTeacher) return;
      activeTeacher = { id: foundTeacher.id, name: foundTeacher.name, email: foundTeacher.email };
      teacherTab = "classes";
      teacherClassId = "";
      saveSession();
      render();
      return toast("Switched to " + foundTeacher.name + " (Teacher).");
    }
    if (name === "switch-child") {
      var nextChildId = target.getAttribute("data-child-id") || childId;
      window.PortalParent.setChildMenuOpen(false);
      document.body.classList.remove("mobile-nav-open");
      if (nextChildId === childId && mountedRole === "parent") {
        syncChildChrome();
        return;
      }
      childId = nextChildId;
      saveSession();
      if (role === "parent" && mountedRole === "parent") {
        syncChildChrome();
        return updateInPlace(false, "child");
      }
      return render();
    }
    if (name === "toggle-child-menu") {
      window.PortalParent.toggleChildMenu();
      var switcher = root.querySelector(".child-switcher");
      if (switcher) {
        var opened = switcher.classList.toggle("is-open");
        var trigger = switcher.querySelector(".child-switcher-current");
        if (trigger) trigger.setAttribute("aria-expanded", String(opened));
        return;
      }
      return render();
    }
    if (name === "open-payment") return openModal("payment", { id: target.getAttribute("data-bill-id") });
    if (name === "confirm-delete") {
      return openModal("delete", {
        recordType: target.getAttribute("data-record-type") || "",
        id: target.getAttribute("data-record-id") || "",
        label: target.getAttribute("data-record-label") || ""
      });
    }
    if (name === "execute-delete") {
      return executeDelete(target.getAttribute("data-record-type") || "", target.getAttribute("data-record-id") || "");
    }
    if (name === "edit-record") {
      window.PortalAdmin.setEditing(target.getAttribute("data-record-type"), target.getAttribute("data-record-id"));
      return updateInPlace(false, "panel");
    }
    if (name === "cancel-edit") {
      window.PortalAdmin.clearEditing();
      return updateInPlace(false, "panel");
    }
    if (name === "unlink-parent-student") {
      var pId = target.getAttribute("data-parent-id");
      var sId = target.getAttribute("data-student-id");
      var unlinked = JSON.parse(JSON.stringify(data));
      unlinked.parentStudents = (unlinked.parentStudents || []).filter(function (row) {
        return !(row.parentId === pId && row.studentId === sId);
      });
      return commit(unlinked, "Parent-child link removed.");
    }
    if (name === "open-message" || name === "open-help") {
      document.body.classList.remove("mobile-nav-open");
      var hiddenSidebar = document.querySelector(".sidebar");
      if (window.matchMedia("(max-width: 767px)").matches && hiddenSidebar) hiddenSidebar.setAttribute("aria-hidden", "true");
      return name === "open-message"
        ? openModal("message", { teacher: target.getAttribute("data-teacher"), classId: target.getAttribute("data-class-id") })
        : openModal("help");
    }
    if (name === "close-modal") return closeModal();
    if (name === "reset") return openModal("reset");
    if (name === "confirm-reset") {
      activeModal = null;
      var reset = window.PortalStorage.resetData({ origin: tabId });
      if (!reset) return;
      data = reset;
      activeParentId = (data.parents && data.parents[0] && data.parents[0].id) || (data.parent && data.parent.id) || "parent-1";
      var firstTeacher = data.teachers && data.teachers[0];
      activeTeacher = firstTeacher ? { id: firstTeacher.id, name: firstTeacher.name, email: firstTeacher.email } : { id: "teacher-1", name: "Ms. Sana Malik", email: "sana.malik@sedna.edu" };
      window.PortalAdmin.clearEditing();
      childId = data.children[0] ? data.children[0].id : "";
      parentPage = "dashboard";
      adminTab = "overview";
      teacherTab = "classes";
      teacherClassId = "";
      lastSyncId = reset._sync.id;
      saveSession();
      render();
      return toast("Starter data restored. Other open tabs are syncing now.");
    }
    if (name === "copy-payment-id") return copyPaymentId(target.getAttribute("data-copy-id") || "");
    if (name === "record-payment") {
      var billId = target.getAttribute("data-bill-id");
      var nextPayment = JSON.parse(JSON.stringify(data));
      var invoice = nextPayment.billing.find(function (item) { return item.id === billId && window.PortalData.feeBalance(item) > 0; });
      if (!invoice) { activeModal = null; render(); return toast("This invoice is already paid in full.", "warning"); }
      var dueAmount = window.PortalData.feeDue(invoice);
      invoice.amountDue = dueAmount;
      invoice.amount = dueAmount;
      invoice.amountPaid = dueAmount;
      invoice.status = "Paid";
      invoice.paidAt = new Date().toISOString();
      invoice.paymentMethod = "1Bill / KuickPay";
      activeModal = null;
      return commit(nextPayment, "Payment recorded and synced across open tabs.");
    }
    if (name === "open-monthly-attendance") {
      parentPage = "attendance";
      window.PortalParent.setSubtab("monthly");
      return updateInPlace(true);
    }
    if (name === "toggle-notification-filter") {
      window.PortalParent.toggleNotificationFilter();
      return updateInPlace(false, "panel");
    }
    if (name === "mark-notification-read") {
      var notificationId = target.getAttribute("data-notification-id");
      var marked = JSON.parse(JSON.stringify(data));
      var notification = marked.notifications.find(function (item) { return item.id === notificationId; });
      if (!notification || notification.isRead) return;
      notification.isRead = true;
      return commit(marked, "Notification marked as read.");
    }
    if (name === "logout") {
      role = "";
      sessionToken = "";
      window.PortalAdmin.clearEditing();
      parentPage = "dashboard";
      window.location.hash = "";
      render();
      return toast("You have logged out.");
    }
    if (name === "mark-all-read") {
      var marked = JSON.parse(JSON.stringify(data));
      marked.notifications.forEach(function (item) { if (item.parentId === activeParentId) item.isRead = true; });
      return commit(marked, "All notifications marked as read.");
    }
    if (name === "open-homework") {
      var id = target.getAttribute("data-notification-id");
      var next = JSON.parse(JSON.stringify(data));
      var notice = next.notifications.find(function (item) { return item.id === id; });
      if (notice) notice.isRead = true;
      childId = target.getAttribute("data-student-id") || childId;
      parentPage = "classes";
      if (notice) commit(next, "Homework opened; notification marked as read.");
      else render();
      return;
    }
    if (name === "toggle-homework-status") {
      var hwId = target.getAttribute("data-homework-id");
      var nextHw = JSON.parse(JSON.stringify(data));
      var hw = nextHw.homework.find(function (item) { return item.id === hwId; });
      if (!hw) return;
      hw.status = hw.status === "Submitted" ? "Pending" : "Submitted";
      return commit(nextHw, hw.status === "Submitted" ? "Assignment marked as submitted." : "Assignment marked as pending.");
    }
    if (name === "preview-file") {
      return openModal("preview", { id: target.getAttribute("data-homework-id") });
    }
  }

  document.addEventListener("submit", submit);
  root.addEventListener("pointerout", function (event) {
    var tipTrigger = event.target && event.target.closest ? event.target.closest(".admin-side-link, .nav-link, .sidebar-action, .staff-chip") : null;
    if (!tipTrigger) return;
    if (event.relatedTarget && tipTrigger.contains(event.relatedTarget)) return;
    tipTrigger.classList.remove("tooltip-dismissed");
  });
  root.addEventListener("click", function (event) {
    var clickedTip = event.target && event.target.closest ? event.target.closest(".admin-side-link, .nav-link, .sidebar-action, .staff-chip") : null;
    if (clickedTip) {
      clickedTip.classList.add("tooltip-dismissed");
      if (typeof clickedTip.blur === "function") clickedTip.blur();
    }
    if (event.target.closest("[data-account-toggle]")) {
      var menu = document.querySelector("[data-account-menu]");
      if (menu) {
        var open = menu.classList.toggle("is-open");
        event.target.closest("[data-account-toggle]").setAttribute("aria-expanded", String(open));
      }
      return;
    }
    if (suppressMoreClick && event.target.closest(".mobile-more-option")) {
      event.preventDefault();
      suppressMoreClick = false;
      window.clearTimeout(suppressMoreClickTimer);
      return;
    }
    var wheelOption = event.target.closest(".mobile-more-option");
    if (wheelOption && activateMobileMoreOption(wheelOption)) return;
    var quick = event.target.closest("[data-login-role]");
    if (quick) { changeRole(quick.getAttribute("data-login-role")); return toast("Signed in to SEDNA"); }
    var markAllPresent = event.target.closest("[data-mark-all-present]");
    if (markAllPresent) {
      var attendanceForm = markAllPresent.closest("#attendance-form");
      var activeRoster = attendanceForm && attendanceForm.querySelector("[data-class-roster]:not([hidden])");
      if (activeRoster) activeRoster.querySelectorAll("[data-attendance-student]").forEach(function (select) { select.value = "Present"; });
      return;
    }
    var actionButton = event.target.closest("[data-action]");
    if (actionButton) return action(actionButton);
    var pageButton = event.target.closest("[data-page]");
    if (pageButton) {
      var nextPage = pageButton.getAttribute("data-page");
      var openResults = pageButton.hasAttribute("data-open-results");
      var wasMoreOpen = mobileMoreOpen;
      mobileMoreOpen = false;
      document.body.classList.remove("mobile-nav-open");
      if (openResults) window.PortalParent.setSubtab("results");
      if (nextPage === parentPage && !openResults) {
        if (wasMoreOpen) syncMobileMore();
        updateSidebarAccessibility();
        return;
      }
      parentPage = nextPage;
      saveSession();
      return updateInPlace(true);
    }
    var adminButton = event.target.closest("[data-admin-tab]");
    if (adminButton) {
      var nextAdminTab = adminButton.getAttribute("data-admin-tab");
      var wasMoreOpenAdmin = mobileMoreOpen;
      mobileMoreOpen = false;
      document.body.classList.remove("mobile-nav-open");
      if (nextAdminTab === adminTab) {
        if (wasMoreOpenAdmin) syncMobileMore();
        updateSidebarAccessibility();
        return;
      }
      adminTab = nextAdminTab;
      saveSession();
      return updateInPlace(true);
    }
    var teacherButton = event.target.closest("[data-teacher-tab]");
    if (teacherButton) {
      var nextTeacherTab = teacherButton.getAttribute("data-teacher-tab");
      var hasClassTarget = teacherButton.hasAttribute("data-class-id");
      var wasMoreOpenTeacher = mobileMoreOpen;
      mobileMoreOpen = false;
      document.body.classList.remove("mobile-nav-open");
      if (hasClassTarget) teacherClassId = teacherButton.getAttribute("data-class-id");
      if (nextTeacherTab === teacherTab && !hasClassTarget) {
        if (wasMoreOpenTeacher) syncMobileMore();
        updateSidebarAccessibility();
        return;
      }
      teacherTab = nextTeacherTab;
      saveSession();
      return updateInPlace(true);
    }
    var subtab = event.target.closest("[data-parent-subtab]");
    if (subtab) { window.PortalParent.setSubtab(subtab.getAttribute("data-parent-subtab")); return updateInPlace(false, "panel"); }
    var adminSubtab = event.target.closest("[data-admin-subtab]");
    if (adminSubtab) { window.PortalAdmin.setManageSubtab(adminSubtab.getAttribute("data-admin-subtab")); saveSession(); return updateInPlace(false, "panel"); }
    var filter = event.target.closest("[data-circular-filter]");
    if (filter) { window.PortalParent.setCircularFilter(filter.getAttribute("data-circular-filter")); return updateInPlace(false, "panel"); }
  });

  root.addEventListener("input", function (event) {
    var form = event.target && event.target.form;
    if (!form) return;
    var formId = form.getAttribute ? (form.getAttribute("id") || "") : "";
    if (form.hasAttribute("data-inline-payment-form")) {
      event.target.classList.remove("is-invalid");
      return;
    }
    if (formId === "results-form") validateResultsForm(form, false);
    else if (formId === "login-form") {
      clearLoginErrors(form);
    } else if (formId === "circular-form" || formId === "billing-form" || formId === "payment-form" || formId === "homework-form" || formId === "student-crud-form" || formId === "teacher-crud-form" || formId === "parent-crud-form" || formId === "class-crud-form" || formId === "parent-link-form") {
      showFormError(form, "");
    }
  });

  root.addEventListener("wheel", function (event) {
    var wheel = event.target.closest(".mobile-more-wheel");
    var count = root.querySelectorAll(".mobile-more-option").length;
    if (!mobileMoreOpen || !wheel || count < 2) return;
    event.preventDefault();
    wheel.classList.add("is-spinning");
    mobileMoreRotation = normalizeMoreRotation(mobileMoreRotation + event.deltaY / 90, count);
    updateMoreWheel(false);
    window.clearTimeout(mobileMoreWheelTimer);
    mobileMoreWheelTimer = window.setTimeout(snapMoreWheel, 170);
  }, { passive: false });

  root.addEventListener("focusin", function (event) {
    var option = event.target.closest(".mobile-more-option");
    if (!mobileMoreOpen || !option) return;
    selectedMoreIndex = Number(option.getAttribute("data-wheel-index")) || 0;
    updateMoreWheel(true);
  });
  root.addEventListener("pointerover", function (event) {
    var option = event.target.closest(".mobile-more-option");
    if (!mobileMoreOpen || !option) return;
    selectedMoreIndex = Number(option.getAttribute("data-wheel-index")) || 0;
    updateMoreWheel(true);
  });
  root.addEventListener("pointerdown", function (event) {
    var wheel = event.target.closest(".mobile-more-wheel");
    if (!mobileMoreOpen || !wheel || event.target.closest(".mobile-more-close")) return;
    mobileMoreDrag = { pointerId: event.pointerId, lastY: event.clientY, totalY: 0, moved: false };
    wheel.classList.add("is-spinning");
    var captureTarget = event.target.closest(".mobile-more-option") || wheel;
    captureTarget.setPointerCapture(event.pointerId);
  });
  root.addEventListener("pointermove", function (event) {
    if (!mobileMoreDrag || mobileMoreDrag.pointerId !== event.pointerId) return;
    var deltaY = event.clientY - mobileMoreDrag.lastY;
    if (!deltaY) return;
    mobileMoreDrag.totalY += deltaY;
    if (!mobileMoreDrag.moved && Math.abs(mobileMoreDrag.totalY) < 5) {
      mobileMoreDrag.lastY = event.clientY;
      return;
    }
    mobileMoreDrag.moved = true;
    var count = root.querySelectorAll(".mobile-more-option").length;
    mobileMoreRotation = normalizeMoreRotation(mobileMoreRotation + deltaY / 40, count);
    mobileMoreDrag.lastY = event.clientY;
    updateMoreWheel(false);
    event.preventDefault();
  });
  root.addEventListener("pointerup", function (event) {
    if (mobileMoreDrag && mobileMoreDrag.pointerId === event.pointerId) {
      var dragged = mobileMoreDrag.moved;
      mobileMoreDrag = null;
      snapMoreWheel();
      if (dragged) {
        suppressMoreClick = true;
        window.clearTimeout(suppressMoreClickTimer);
        suppressMoreClickTimer = window.setTimeout(function () { suppressMoreClick = false; }, 100);
      } else {
        focusSelectedMoreOption();
      }
    }
  });
  root.addEventListener("pointercancel", function (event) {
    if (mobileMoreDrag && mobileMoreDrag.pointerId === event.pointerId) {
      mobileMoreDrag = null;
      snapMoreWheel();
    }
  });

  root.addEventListener("change", function (event) {
    if (event.target.name === "login-role") {
      var selectedRole = event.target.value;
      var meta = loginMeta(selectedRole);
      root.querySelectorAll(".role-option").forEach(function (label) {
        var input = label.querySelector('input[name="login-role"]');
        label.classList.toggle("selected", Boolean(input && input.value === selectedRole));
      });
      var emailInput = document.getElementById("login-email");
      if (emailInput) emailInput.value = meta.email;
      var accountName = document.getElementById("login-account-name");
      if (accountName) accountName.textContent = meta.person;
      var submitLabel = document.getElementById("login-submit-label");
      if (submitLabel) submitLabel.textContent = meta.cta;
      var pickerWrap = document.getElementById("login-account-picker-wrap");
      var pickerSelect = document.getElementById("login-account-select");
      if (pickerWrap && pickerSelect) {
        pickerWrap.hidden = !(meta.accounts && meta.accounts.length > 1);
        pickerSelect.innerHTML = loginAccountOptionsMarkup(meta.accounts, meta.email);
        var countTag = pickerWrap.querySelector(".login-account-tag");
        if (countTag) countTag.textContent = meta.accounts.length + " accounts";
      }
      clearLoginErrors(event.target.form);
      return;
    }
    if (event.target.hasAttribute("data-login-account-select")) {
      var pickedEmail = event.target.value;
      var selectedOpt = event.target.options[event.target.selectedIndex];
      var pickedPerson = selectedOpt ? selectedOpt.getAttribute("data-person") : "";
      var emailField = document.getElementById("login-email");
      if (emailField) emailField.value = pickedEmail;
      var accNameEl = document.getElementById("login-account-name");
      if (accNameEl && pickedPerson) accNameEl.textContent = pickedPerson;
      clearLoginErrors(event.target.form);
      return;
    }
    if (event.target.hasAttribute("data-circular-type")) {
      var eventMetaFields = event.target.form && event.target.form.querySelector("[data-event-meta-fields]");
      if (eventMetaFields) eventMetaFields.hidden = event.target.value !== "Event";
      return;
    }
    if (event.target.hasAttribute("data-teacher-class")) {
      teacherClassId = event.target.value;
      return updateInPlace(false, "panel");
    }
    if (event.target.name === "classId") {
      teacherClassId = event.target.value;
      var changedFormId = event.target.form && event.target.form.getAttribute ? (event.target.form.getAttribute("id") || "") : "";
      if (changedFormId === "attendance-form") {
        updateAttendanceRoster(event.target.form);
        updateAttendanceHistory(event.target.form);
      } else if (changedFormId === "results-form") {
        updateResultsRoster(event.target.form);
      }
      return;
    }
    var targetFormId = event.target.form && event.target.form.getAttribute ? (event.target.form.getAttribute("id") || "") : "";
    if (event.target.name === "date" && targetFormId === "attendance-form") {
      updateAttendanceRoster(event.target.form);
      return;
    }
    if (event.target.name === "term" && targetFormId === "results-form") {
      prefillResultMarks(event.target.form);
    }
  });

  document.addEventListener("click", function (event) {
    if (event.target.closest(".toast-close")) { dismissToast(); return; }
    if (event.target.closest("[data-account-menu]") || event.target.closest("[data-account-toggle]")) return;
    var menu = document.querySelector("[data-account-menu]");
    var toggle = document.querySelector("[data-account-toggle]");
    if (menu) menu.classList.remove("is-open");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
    var childMenu = document.querySelector(".child-switcher.is-open");
    if (childMenu && !event.target.closest(".child-switcher")) {
      window.PortalParent.setChildMenuOpen(false);
      childMenu.classList.remove("is-open");
      var childTrigger = childMenu.querySelector(".child-switcher-current");
      if (childTrigger) childTrigger.setAttribute("aria-expanded", "false");
    }
  });

  window.addEventListener("hashchange", function () {
    activeModal = null;
    mobileMoreOpen = false;
    window.clearTimeout(mobileMoreWheelTimer);
    window.clearTimeout(mobileMoreActivateTimer);
    window.clearTimeout(suppressMoreClickTimer);
    suppressMoreClick = false;
    role = readRole();
    render();
  });
  window.addEventListener("resize", function () {
    updateSidebarAccessibility();
    if (mobileMoreOpen) {
      if (window.matchMedia("(max-width: 767px)").matches) syncMobileMore();
      else {
        mobileMoreOpen = false;
        syncMobileMore();
      }
    }
    var visible = moveRailBubble(true);
    lastNavState.visible = visible;
    lastNavState.isMobile = window.matchMedia("(max-width: 767px)").matches;
    syncSubtabIndicator(false);
  });
  window.addEventListener("portal:remote-update", function (event) {
    var detail = event.detail || {};
    if (!detail.data) return;
    var change = detail.change || detail.data._sync || {};
    if (change.id && change.id === lastSyncId) return;
    data = detail.data;
    lastSyncId = change.id || lastSyncId;
    var scopedChildren = window.PortalParent.linkedChildren(data, activeParentId);
    if (!scopedChildren.some(function (item) { return item.id === childId; })) childId = scopedChildren[0] ? scopedChildren[0].id : "";
    if (role && mountedRole === role) {
      syncChildChrome();
      updateInPlace(false, "panel");
      flashSynced();
    } else {
      render();
    }
    if (role === "parent") toast(change.message ? change.message + " Your portal is up to date." : "Portal data synced from another tab.");
    else if (change.origin !== tabId) toast("Portal data synced from another tab.");
  });
  window.addEventListener("portal:storage-error", function (event) { toast(event.detail.message || "Browser storage is unavailable.", "error"); });
  window.addEventListener("portal:sync-warning", function (event) { toast(event.detail.message || "A cross-tab sync feature is unavailable.", "warning"); });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && mobileMoreOpen) {
      event.preventDefault();
      mobileMoreOpen = false;
      window.clearTimeout(mobileMoreWheelTimer);
      window.clearTimeout(mobileMoreActivateTimer);
      window.clearTimeout(suppressMoreClickTimer);
      suppressMoreClick = false;
      if (role && mountedRole === role) syncMobileMore();
      else render();
      focusMoreToggle();
      return;
    }
    if (mobileMoreOpen && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      event.preventDefault();
      rotateMoreWheel(event.key === "ArrowLeft" ? -1 : 1);
      focusSelectedMoreOption();
      return;
    }
    var dialog = root.querySelector('[role="dialog"]');
    if (!dialog) return;
    if (event.key === "Escape") { event.preventDefault(); closeModal(); return; }
    if (event.key !== "Tab") return;
    var focusable = dialog.querySelectorAll('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]');
    if (!focusable.length) { event.preventDefault(); dialog.focus(); return; }
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  render();
}());
