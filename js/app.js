(function () {
  "use strict";

  var root = document.getElementById("main");
  var data = window.PortalStorage.readData();
  var role = readRole();
  var childId = data.children[0] ? data.children[0].id : "";
  var parentPage = "dashboard";
  var adminTab = "overview";
  var teacherTab = "classes";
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
        { label: "Switch to School Admin", icon: "chart", action: "switch-role", role: "admin" },
        { label: "Switch to Parent", icon: "users", action: "switch-role", role: "parent" }
      );
    } else if (role === "admin") {
      tools.push(
        { label: "Switch to Teacher", icon: "book", action: "switch-role", role: "teacher" },
        { label: "Switch to Parent", icon: "users", action: "switch-role", role: "parent" },
        { label: "Reset data", icon: "arrow", action: "reset" }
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
      tools.push({ label: "Help & contact", icon: "users", action: "open-help" });
      tools.push(
        { label: "Switch to Teacher", icon: "book", action: "switch-role", role: "teacher" },
        { label: "Switch to School Admin", icon: "chart", action: "switch-role", role: "admin" },
        { label: "Reset data", icon: "arrow", action: "reset" }
      );
    }
    tools.push({ label: "Sign out", icon: "logout", action: "logout" });
    return tools;
  }

  function mobileMoreOptions() {
    var items = mobileMoreTools();
    if (role === "parent") {
      items.unshift(
        { label: "Notifications", icon: "bell", page: "notifications", badge: data.notifications.filter(function (item) { return item.parentId === data.parent.id && !item.isRead; }).length },
        { label: "Circulars & events", icon: "calendar", page: "circulars" }
      );
      data.children.forEach(function (student) {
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

  function loginView() {
    var chosen = document.querySelector('input[name="login-role"]:checked');
    var loginRole = chosen ? chosen.value : "parent";
    var email = loginRole === "admin" ? "bilal.ahmed@sedna.edu" : loginRole === "teacher" ? "sana.malik@sedna.edu" : escapeHtml(data.parent.email);
    return `<section class="login-layout">
      <div class="login-aside">
        <img class="login-crest-only" src="assets/school-crest.png" alt="Sedna Education System official school crest" width="340" height="340" decoding="async">
      </div>
      <div class="login-main">
        <section class="login-card">
          <div class="login-card-top">
            <p class="eyebrow">SEDNA</p>
            <span class="term-pill">Term 2 · 2026–27</span>
          </div>
          <h2>Sign in to your account</h2>
          <p class="login-description">Select your role to continue</p>
          <form id="login-form">
            <fieldset class="role-selector"><legend>Select role</legend>
              <label class="role-option${loginRole === "parent" ? " selected" : ""}"><input type="radio" name="login-role" value="parent"${loginRole === "parent" ? " checked" : ""}><span class="role-option-icon">${window.PortalParent.icon("users", 18)}</span><span><strong>Parent</strong><small>Attendance, homework, results, and fee challans</small></span></label>
              <label class="role-option${loginRole === "teacher" ? " selected" : ""}"><input type="radio" name="login-role" value="teacher"${loginRole === "teacher" ? " checked" : ""}><span class="role-option-icon">${window.PortalParent.icon("book", 18)}</span><span><strong>Teacher</strong><small>Assigned classes, homework, daily register, and marks</small></span></label>
              <label class="role-option${loginRole === "admin" ? " selected" : ""}"><input type="radio" name="login-role" value="admin"${loginRole === "admin" ? " checked" : ""}><span class="role-option-icon">${window.PortalParent.icon("chart", 18)}</span><span><strong>School Admin</strong><small>School overview, invoices, and circulars</small></span></label>
            </fieldset>
            <div class="field"><label for="login-email">School email</label><input id="login-email" name="email" type="email" value="${email}" autocomplete="username" required></div>
            <button class="button button-primary login-submit" type="submit"><span>Sign in to portal</span>${window.PortalParent.icon("arrow", 16)}</button>
          </form>
          <div class="login-divider"><span>Quick role switch</span></div>
          <div class="quick-entry-row">
            <button class="button button-quiet button-small" type="button" data-login-role="parent">Parent</button>
            <button class="button button-quiet button-small" type="button" data-login-role="teacher">Teacher</button>
            <button class="button button-quiet button-small" type="button" data-login-role="admin">Admin</button>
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

  function syncModal() {
    var oldModal = root.querySelector(".modal-layer");
    if (oldModal) oldModal.remove();
    var markup = modalView();
    if (markup) {
      root.insertAdjacentHTML("beforeend", markup);
      var dialog = root.querySelector('[role="dialog"]');
      if (dialog) dialog.focus();
    }
  }

  function updateInPlace(animateNav) {
    if (!role || mountedRole !== role) return render();
    var portalContent = root.querySelector("#portal-content");
    var railNav = root.querySelector(".admin-side-nav, .main-nav");
    if (!portalContent || !railNav) return render();

    var nextKey = currentNavKey();
    var isMobile = window.matchMedia("(max-width: 767px)").matches;
    var navChanged = lastNavState.key !== nextKey;

    syncNavButtons(railNav);
    var nextIndex = activeNavIndex(railNav);

    portalContent.innerHTML = role === "parent" ? window.PortalParent.renderContent(data, childId, parentPage) :
      role === "teacher" ? window.PortalTeacher.renderContent(data, teacherTab, teacherClassId) :
      window.PortalAdmin.renderContent(data, adminTab);

    if (animateNav && navChanged) {
      portalContent.classList.remove("is-nav-entering");
      void portalContent.offsetWidth;
      portalContent.classList.add("is-nav-entering");
      if (window.scrollY > 0) window.scrollTo(0, 0);
    } else {
      portalContent.classList.remove("is-nav-entering");
    }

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
    var view = role === "parent" ? window.PortalParent.render(data, childId, parentPage) :
      role === "teacher" ? window.PortalTeacher.render(data, teacherTab, teacherClassId) :
      role === "admin" ? window.PortalAdmin.render(data, adminTab) : loginView();
    root.innerHTML = view + modalView();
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
      var initialContent = root.querySelector("#portal-content");
      if (initialContent) initialContent.classList.add("is-nav-entering");
    } else {
      lastNavState = { role: role, key: nextKey, index: -1, visible: false, isMobile: isMobile };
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
    activeModal = { type: type, id: details && details.id ? details.id : "", teacher: details && details.teacher ? details.teacher : "", classId: details && details.classId ? details.classId : "" };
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

  function toast(message, kind) {
    var region = document.getElementById("toast-region");
    var cls = kind === "error" ? "toast toast-error" : kind === "warning" ? "toast toast-warning" : "toast";
    region.innerHTML = `<div class="${cls}" role="status"><span class="toast-mark" aria-hidden="true">${window.PortalParent.icon(kind === "error" ? "notice" : "check", 18)}</span><p>${escapeHtml(message)}</p><button type="button" class="toast-close" aria-label="Dismiss message">${window.PortalParent.icon("notice", 16)}</button></div>`;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { region.innerHTML = ""; }, 4800);
  }

  function modalView() {
    if (!activeModal) return "";
    var title = "Portal information";
    var content = "";
    var student = data.children.find(function (item) { return item.id === childId; }) || data.children[0];
    if (activeModal.type === "payment") {
      var bill = data.billing.find(function (item) { return item.id === activeModal.id && item.status === "Unpaid"; });
      if (bill && student) {
        var billStudent = data.children.find(function (item) { return item.id === bill.studentId; }) || student;
        var roll = String(billStudent.rollNumber || billStudent.id).replace(/\D/g, "");
        var consumerId = "1" + roll.padStart(9, "0");
        var year = String(bill.dueDate || today()).slice(0, 4);
        var challanNo = "SD-" + year + "-" + roll;
        title = "Payment reference";
        content = `<p class="modal-intro">Use either option below to pay ${escapeHtml(bill.title)} for ${escapeHtml(billStudent.name)}.</p><dl class="reference-list"><div><dt>Challan No.</dt><dd>${escapeHtml(challanNo)}</dd></div><div><dt>1Bill / KuickPay consumer ID</dt><dd class="reference-consumer">${escapeHtml(consumerId)} <button class="button button-quiet button-small" type="button" data-action="copy-payment-id" data-copy-id="${escapeHtml(consumerId)}">Copy ID</button></dd></div><div><dt>Amount due</dt><dd>${escapeHtml(window.PortalUI.money(bill.amount))}</dd></div><div><dt>Due date</dt><dd>${escapeHtml(window.PortalUI.date(bill.dueDate))}</dd></div></dl><div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Close</button><button class="button button-primary" type="button" data-action="record-payment" data-bill-id="${escapeHtml(bill.id)}">Record payment</button></div>`;
      } else {
        title = "No unpaid invoice";
        content = `<p class="modal-intro">There is no unpaid invoice to pay for this student.</p><div class="modal-actions"><button class="button button-primary" type="button" data-action="close-modal">Close</button></div>`;
      }
    } else if (activeModal.type === "message") {
      var teacherName = activeModal.teacher || "Class teacher";
      title = "Message " + teacherName;
      content = `<p class="modal-intro">Your message will be saved to the school portal and synced to other open tabs.</p><form id="message-form" class="portal-form modal-form"><input type="hidden" name="studentId" value="${escapeHtml(student ? student.id : "")}"><input type="hidden" name="classId" value="${escapeHtml(activeModal.classId || "")}"><input type="hidden" name="teacher" value="${escapeHtml(teacherName)}"><div class="field"><label for="message-subject">Subject</label><input id="message-subject" name="subject" type="text" maxlength="120" required value="Question about ${escapeHtml(student ? student.name : "student")}"></div><div class="field"><label for="message-body">Message</label><textarea id="message-body" name="body" maxlength="1200" required placeholder="Write your message to the class teacher."></textarea></div><div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">Send message</button></div></form>`;
    } else if (activeModal.type === "help") {
      title = "Help & contact";
      content = `<p class="modal-intro">SEDNA support is available on school days, 8:00 AM–3:00 PM.</p><div class="contact-list"><p><strong>School office</strong><a href="mailto:office@sedna.edu">office@sedna.edu</a><span>+92 21 5550 1200</span></p><p><strong>Accounts office</strong><a href="mailto:accounts@sedna.edu">accounts@sedna.edu</a><span>Billing and payment questions</span></p></div><div class="modal-actions"><button class="button button-primary" type="button" data-action="close-modal">Done</button></div>`;
    } else if (activeModal.type === "preview") {
      var attachment = data.homework.find(function (item) { return item.id === activeModal.id; });
      title = "Attachment preview";
      if (!attachment) content = `<p class="modal-intro">This attachment is no longer available.</p>`;
      else {
        var safeFileData = typeof attachment.fileData === "string" && /^data:(application\/pdf|image\/(?:png|jpeg|gif|webp));base64,/i.test(attachment.fileData) ? attachment.fileData : "";
        var preview = "";
        if (safeFileData && /^data:image\//i.test(safeFileData)) preview = `<img class="attachment-preview-image" src="${escapeHtml(safeFileData)}" alt="${escapeHtml(attachment.fileName || attachment.title)}">`;
        else if (safeFileData) preview = `<iframe class="attachment-preview-frame" title="Preview of ${escapeHtml(attachment.fileName || attachment.title)}" src="${escapeHtml(safeFileData)}"></iframe>`;
        else preview = `<div class="attachment-empty">${window.PortalParent.icon("file", 36)}<p>Preview details</p><span>${attachment.fileName ? "The attachment is listed, but no local preview data is available." : "No file was attached to this assignment."}</span></div>`;
        content = `<p class="modal-intro">${escapeHtml(attachment.fileName || attachment.title)}</p><div class="attachment-preview">${preview}</div><div class="modal-actions"><button class="button button-primary" type="button" data-action="close-modal">Close preview</button></div>`;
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
    render();
    if (message) toast(message);
    return true;
  }

  function changeRole(next) {
    if (next !== "parent" && next !== "teacher" && next !== "admin") return;
    role = next;
    if (next === "teacher") teacherTab = "classes";
    if (next === "admin") adminTab = "overview";
    if (window.location.hash !== "#" + next) window.location.hash = next;
    render();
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
    return !!clazz && (role !== "teacher" || clazz.teacher === window.PortalTeacher.name);
  }

  function saveHomework(form) {
    var input = form.querySelector('input[name="file"]');
    var file = input.files[0] || null;
    var formData = values(form);
    if (!formData.title.trim()) return toast("Enter an assignment title before saving.", "error");
    if (file && file.size > 1048576) return toast("The attachment exceeds the 1 MB limit.", "error");
    function finish(fileData) {
      var clazz = data.classes.find(function (item) { return item.id === formData.classId; });
      var students = clazz ? classStudents(clazz) : [];
      if (!canManageClass(clazz) || !students.length) return toast("Select a class assigned to your teacher account with an enrolled student.", "error");
      var homework = { id: window.PortalStorage.makeId("hw"), classId: clazz.id, title: formData.title.trim(), dueDate: formData.dueDate, fileName: file ? file.name : "", uploadedAt: today(), status: "Pending" };
      if (fileData) { homework.fileData = fileData; homework.fileType = file.type || "application/octet-stream"; }
      var next = JSON.parse(JSON.stringify(data));
      next.homework.push(homework);
      students.slice().reverse().forEach(function (student) {
        next.notifications.unshift({ id: window.PortalStorage.makeId("notification"), parentId: student.parentId, studentId: student.id, hwId: homework.id, message: clazz.subject + " homework uploaded: " + homework.title, sentAt: new Date().toISOString(), isRead: false });
      });
      commit(next, "Homework uploaded and parent notified.");
    }
    if (!file) return finish("");
    var reader = new FileReader();
    reader.onload = function () { finish(String(reader.result || "")); };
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
      if (!classHasStudent(clazz, studentId) || !["Present", "Absent", "Late"].includes(status)) {
        return toast("Choose Present, Absent, or Late for every student in this class.", "error");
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
    if (percent >= 70) return "B";
    if (percent >= 60) return "C";
    if (percent >= 50) return "D";
    return "F";
  }

  function saveResult(form) {
    var classId = form.querySelector('select[name="classId"]').value;
    var term = form.querySelector('input[name="term"]').value.trim();
    var clazz = data.classes.find(function (row) { return row.id === classId; });
    var selectedRoster = Array.prototype.slice.call(form.querySelectorAll("[data-results-roster]")).find(function (section) {
      return section.getAttribute("data-results-roster") === classId;
    });
    var students = clazz ? classStudents(clazz) : [];
    if (!canManageClass(clazz) || !term || !selectedRoster || !students.length) return toast("Choose an assigned class, assessment term, and enrolled students.", "error");
    var marksFields = Array.prototype.slice.call(selectedRoster.querySelectorAll("[data-result-marks]"));
    var totalFields = Array.prototype.slice.call(selectedRoster.querySelectorAll("[data-result-total]"));
    if (marksFields.length !== students.length || totalFields.length !== students.length) return toast("The selected class roster is unavailable. Refresh and try again.", "error");
    var records = [];
    for (var index = 0; index < students.length; index += 1) {
      var student = students[index];
      var marksField = marksFields.find(function (input) { return input.getAttribute("data-result-marks") === student.id; });
      var totalField = totalFields.find(function (input) { return input.getAttribute("data-result-total") === student.id; });
      var marks = marksField ? Number(marksField.value) : NaN;
      var total = totalField ? Number(totalField.value) : NaN;
      if (!classHasStudent(clazz, student.id) || !isFinite(marks) || !isFinite(total) || total <= 0 || marks < 0 || marks > total) {
        return toast("Enter valid marks for every student. Marks cannot exceed the total.", "error");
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
    var amount = Number(item.amount);
    if (!item.title.trim() || !isFinite(amount) || amount <= 0) return toast("Enter an invoice title and a positive amount.", "error");
    var next = JSON.parse(JSON.stringify(data));
    next.billing.push({ id: window.PortalStorage.makeId("bill"), studentId: item.studentId, title: item.title.trim(), amount: amount, dueDate: item.dueDate, status: item.status });
    commit(next, "Invoice saved.");
  }

  function saveCircular(form) {
    var item = values(form);
    if (!item.title.trim() || !item.body.trim()) return toast("Add a title and details before publishing.", "error");
    var next = JSON.parse(JSON.stringify(data));
    next.circulars.unshift({ id: window.PortalStorage.makeId("circ"), type: item.type, title: item.title.trim(), date: item.date, body: item.body.trim() });
    commit(next, item.type + " published to the parent portal.");
  }

  function saveMessage(form) {
    var item = values(form);
    if (!item.studentId || !item.subject.trim() || !item.body.trim()) return toast("Add a subject and message before sending.", "error");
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
      subject: item.subject.trim(),
      body: item.body.trim(),
      sentAt: new Date().toISOString()
    });
    activeModal = null;
    commit(next, "Your message was saved and synced to the school portal.");
  }

  function submit(event) {
    var form = event.target;
    if (!form || !form.id) return;
    if (form.id === "login-form") {
      event.preventDefault();
      var choice = form.querySelector('input[name="login-role"]:checked');
      changeRole(choice ? choice.value : "parent");
      toast("Signed in to SEDNA");
    } else if (form.id === "homework-form") { event.preventDefault(); saveHomework(form); }
    else if (form.id === "attendance-form") { event.preventDefault(); saveAttendance(form); }
    else if (form.id === "results-form") { event.preventDefault(); saveResult(form); }
    else if (form.id === "billing-form") { event.preventDefault(); saveBilling(form); }
    else if (form.id === "circular-form") { event.preventDefault(); saveCircular(form); }
    else if (form.id === "message-form") { event.preventDefault(); saveMessage(form); }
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
    if (name === "switch-child") {
      childId = target.getAttribute("data-child-id") || childId;
      window.PortalParent.setChildMenuOpen(false);
      document.body.classList.remove("mobile-nav-open");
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
      childId = data.children[0] ? data.children[0].id : "";
      parentPage = "dashboard";
      adminTab = "overview";
      teacherTab = "classes";
      teacherClassId = "";
      lastSyncId = reset._sync.id;
      render();
      return toast("Starter data restored. Other open tabs are syncing now.");
    }
    if (name === "copy-payment-id") return copyPaymentId(target.getAttribute("data-copy-id") || "");
    if (name === "record-payment") {
      var billId = target.getAttribute("data-bill-id");
      var nextPayment = JSON.parse(JSON.stringify(data));
      var invoice = nextPayment.billing.find(function (item) { return item.id === billId && item.status === "Unpaid"; });
      if (!invoice) { activeModal = null; render(); return toast("This invoice is no longer unpaid.", "warning"); }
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
      return updateInPlace(false);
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
      parentPage = "dashboard";
      window.location.hash = "";
      render();
      return toast("You have logged out.");
    }
    if (name === "mark-all-read") {
      var marked = JSON.parse(JSON.stringify(data));
      marked.notifications.forEach(function (item) { if (item.parentId === marked.parent.id) item.isRead = true; });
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
    if (name === "preview-file") {
      return openModal("preview", { id: target.getAttribute("data-homework-id") });
    }
  }

  root.addEventListener("submit", submit);
  root.addEventListener("click", function (event) {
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
      return updateInPlace(true);
    }
    var subtab = event.target.closest("[data-parent-subtab]");
    if (subtab) { window.PortalParent.setSubtab(subtab.getAttribute("data-parent-subtab")); return updateInPlace(false); }
    var filter = event.target.closest("[data-circular-filter]");
    if (filter) { window.PortalParent.setCircularFilter(filter.getAttribute("data-circular-filter")); return updateInPlace(false); }
    if (event.target.closest(".toast-close")) document.getElementById("toast-region").innerHTML = "";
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
    if (event.target.name === "login-role") return render();
    if (event.target.hasAttribute("data-teacher-class")) {
      teacherClassId = event.target.value;
      return updateInPlace(false);
    }
    if (event.target.name === "classId") {
      teacherClassId = event.target.value;
      if (event.target.form && event.target.form.id === "attendance-form") {
        updateAttendanceRoster(event.target.form);
        updateAttendanceHistory(event.target.form);
      } else if (event.target.form && event.target.form.id === "results-form") {
        updateResultsRoster(event.target.form);
      }
      return;
    }
    if (event.target.name === "date" && event.target.form && event.target.form.id === "attendance-form") {
      updateAttendanceRoster(event.target.form);
      return;
    }
    if (event.target.name === "term" && event.target.form && event.target.form.id === "results-form") {
      prefillResultMarks(event.target.form);
    }
  });

  document.addEventListener("click", function (event) {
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
  });
  window.addEventListener("portal:remote-update", function (event) {
    var detail = event.detail || {};
    if (!detail.data) return;
    var change = detail.change || detail.data._sync || {};
    if (change.id && change.id === lastSyncId) return;
    data = detail.data;
    lastSyncId = change.id || lastSyncId;
    if (!data.children.some(function (item) { return item.id === childId; })) childId = data.children[0] ? data.children[0].id : "";
    render();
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
