(function () {
  "use strict";

  var activeSubtab = "attendance";
  var circularFilter = "All";
  var currentChildNotificationsOnly = false;
  var childMenuOpen = false;
  var paths = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9.5"/><path d="M9.5 21v-6a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 15v6"/>',
    book: '<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v15.5a2 2 0 0 0-2-2H4.5A2.5 2.5 0 0 1 2 16z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v15.5a2 2 0 0 1 2-2h5.5A2.5 2.5 0 0 0 22 16z"/>',
    graduation: '<path d="M21.4 10.9 12 6 2.6 10.9a1 1 0 0 0 0 1.8L12 17.5l9.4-4.8a1 1 0 0 0 0-1.8Z"/><path d="M6 12.6V17c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.4"/><path d="M21 11.5v5.5"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    science: '<path d="M9 3h6"/><path d="M10 3v5.4a2 2 0 0 1-.4 1.2L4.7 17.4A2 2 0 0 0 6.3 20.5h11.4a2 2 0 0 0 1.6-3.1l-4.9-7.8a2 2 0 0 1-.4-1.2V3"/><path d="M7.5 15h9"/>',
    calculator: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h4"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>',
    calendarCheck: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m9 16 2 2 4-4"/>',
    calendarStar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M12 12.6 12.8 14.8 15 15.6 12.8 16.4 12 18.6 11.2 16.4 9 15.6 11.2 14.8Z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4.5M12 16h.01"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v5h6M8 13h8M8 17h5"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
    award: '<circle cx="12" cy="8.5" r="5.5"/><path d="M8.5 13.5 7 21l5-2.5L17 21l-1.5-7.5"/>',
    wallet: '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/><path d="M16 13h.01"/>',
    notice: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4M12 17h.01"/>',
    refresh: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    external: '<path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z"/><circle cx="12" cy="12" r="3"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>'
  };

  function icon(name, size) {
    return '<svg class="icon" width="' + (size || 18) + '" height="' + (size || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || paths.file) + "</svg>";
  }

  function brandMark(size) {
    var px = size || 44;
    return '<img class="brand-crest" src="assets/school-crest-sm.png" alt="School crest" width="' + px + '" height="' + px + '" fetchpriority="high" decoding="async">';
  }

  function statusBadge(status) {
    var lower = String(status || "").toLowerCase();
    var kind = status === "Paid" || status === "Present" ? "checkCircle"
      : status === "Partial" || status === "Late" ? "clock"
      : status === "Leave" ? "calendar" : "alert";
    return '<span class="status-badge status-' + PortalUI.escape(lower) + '">' + icon(kind, 15) + "<span>" + PortalUI.escape(status) + "</span></span>";
  }

  function resolveParent(data, parentId) {
    var list = Array.isArray(data.parents) && data.parents.length ? data.parents : (data.parent ? [data.parent] : []);
    if (parentId) {
      var found = list.find(function (item) { return item.id === parentId; });
      if (found) return found;
    }
    return list[0] || { id: "parent-1", name: "Ayesha Khan", email: "ayesha.khan@sedna.edu" };
  }

  function linkedChildren(data, parentId) {
    var pid = parentId || (data.parent ? data.parent.id : "parent-1");
    var links = Array.isArray(data.parentStudents) ? data.parentStudents : [];
    var linkedIds = links.filter(function (row) { return row.parentId === pid; }).map(function (row) { return row.studentId; });
    var matched = (data.children || []).filter(function (student) {
      return linkedIds.indexOf(student.id) !== -1 || (!links.length && student.parentId === pid);
    });
    return matched;
  }

  function byDate(items, property, direction) {
    return items.slice().sort(function (a, b) {
      return direction === "asc" ? String(a[property]).localeCompare(String(b[property])) : String(b[property]).localeCompare(String(a[property]));
    });
  }

  function getClass(data, id) {
    return data.classes.find(function (item) { return item.id === id; });
  }

  function classHasStudent(clazz, studentId) {
    var studentIds = Array.isArray(clazz.studentIds) ? clazz.studentIds : [clazz.studentId];
    return studentIds.indexOf(studentId) !== -1;
  }

  function subject(data, id) {
    var item = getClass(data, id);
    return item ? item.subject : "Class";
  }

  function childName(data, id) {
    var student = data.children.find(function (item) { return item.id === id; });
    return student ? student.name : "Student";
  }

  function initials(student) {
    return String(student && student.name ? student.name : "ST").split(/\s+/).filter(Boolean).map(function (part) { return part.charAt(0); }).join("").slice(0, 2).toUpperCase();
  }

  function childTone(student, index) {
    if (student && student.id === "student-2") return "rose";
    return index % 2 === 1 ? "rose" : "blue";
  }

  function subjectTone(name) {
    var lower = String(name || "").toLowerCase();
    if (lower.indexOf("math") !== -1) return "math";
    if (lower.indexOf("english") !== -1 || lower.indexOf("urdu") !== -1) return "language";
    if (lower.indexOf("science") !== -1) return "science";
    return "general";
  }

  function subjectIcon(name) {
    var lower = String(name || "").toLowerCase();
    if (lower.indexOf("math") !== -1) return "calculator";
    if (lower.indexOf("science") !== -1) return "science";
    return "book";
  }

  function eventDateParts(value) {
    if (!value) return null;
    var parsed = new Date(value + "T12:00:00");
    if (isNaN(parsed.getTime())) return null;
    return {
      day: String(parsed.getDate()),
      month: new Intl.DateTimeFormat("en-PK", { month: "short" }).format(parsed)
    };
  }

  function noticeMessage(data, item) {
    var homework = data.homework.find(function (row) { return row.id === item.hwId; });
    if (!homework) return item.message;
    return subject(data, homework.classId) + " homework uploaded: " + homework.title;
  }

  function empty(message, actionHtml) {
    return '<div class="empty-state"><span class="empty-icon">' + icon("file", 24) + "</span><p>" + PortalUI.escape(message) + "</p>" + (actionHtml || "") + "</div>";
  }

  function homeworkRow(data, item) {
    var clazz = getClass(data, item.classId);
    var tomorrow = new Date(PortalUI.today() + "T12:00:00Z");
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    var tomorrowKey = tomorrow.toISOString().slice(0, 10);
    var dueSoon = item.dueDate === tomorrowKey;
    var status = item.status === "Submitted" ? "Submitted" : "Pending";
    var descHtml = item.description ? `<p class="homework-desc">${PortalUI.escape(item.description)}</p>` : "";
    return `<article class="homework-row"><div class="homework-icon">${icon("file", 20)}</div><div class="homework-copy"><h3>${PortalUI.escape(item.title)}</h3>${descHtml}<p>${PortalUI.escape(clazz ? clazz.subject : "Class")} · Due ${PortalUI.escape(PortalUI.date(item.dueDate))}${dueSoon ? ' <span class="due-pill">Due tomorrow</span>' : ""}</p></div><div class="homework-actions"><button class="homework-status status-${status.toLowerCase()}" type="button" data-action="toggle-homework-status" data-homework-id="${PortalUI.escape(item.id)}" aria-pressed="${status === "Submitted"}" title="${status === "Submitted" ? "Mark as pending" : "Mark as submitted"}">${icon(status === "Submitted" ? "checkCircle" : "clock", 13)}<span>${status}</span></button><button class="button button-quiet button-small" type="button" data-action="preview-file" data-homework-id="${PortalUI.escape(item.id)}">${icon("external", 16)}<span>Preview file</span></button></div></article>`;
  }

  function noticeRow(data, item, compact) {
    var student = data.children.find(function (row) { return row.id === item.studentId; });
    return `<article class="notification-row${item.isRead ? "" : " is-unread"}"><button class="notification-marker${item.isRead ? " is-read" : ""}" type="button" data-action="mark-notification-read" data-notification-id="${PortalUI.escape(item.id)}" aria-label="${item.isRead ? "Notification read" : "Mark notification as read"}" title="${item.isRead ? "Read" : "Mark as read"}"></button><span class="notification-child-pill tone-${student ? childTone(student, 0) : "blue"}" aria-hidden="true">${student ? PortalUI.escape(initials(student)) : "--"}</span><div class="notification-copy"><p>${PortalUI.escape(noticeMessage(data, item))}</p><small>${PortalUI.escape(childName(data, item.studentId))} · ${PortalUI.escape(PortalUI.dateTime(item.sentAt))}</small></div>${item.hwId && !compact ? `<button class="button button-secondary button-small" type="button" data-action="open-homework" data-notification-id="${PortalUI.escape(item.id)}" data-homework-id="${PortalUI.escape(item.hwId)}" data-student-id="${PortalUI.escape(item.studentId)}">Open homework</button>` : ""}</article>`;
  }

  function nav(page) {
    var links = [
      ["dashboard", "Overview", "home"], ["classes", "Classes & homework", "book"],
      ["attendance", "Attendance & results", "chart"], ["billing", "Billing", "wallet"],
      ["circulars", "Circulars & events", "calendar"], ["notifications", "Notifications", "bell"]
    ];
    return links.map(function (item) {
      return `<button class="nav-link${page === item[0] ? " is-active" : ""}" type="button" data-page="${item[0]}" aria-label="${item[1]}" title="${item[1]}"${page === item[0] ? ' aria-current="page"' : ""}>${icon(item[2], 22)}<span>${item[1]}</span></button>`;
    }).join("");
  }

  function dashboard(data, student, parent) {
    if (!student) {
      return `<section class="page-intro"><div><p class="eyebrow">Parent overview</p><h1>No linked students</h1><p>Ask SEDNA school administration to link your children to ${PortalUI.escape(parent.email)}</p></div></section><section class="panel">${empty("No children are linked to this parent account yet")}</section>`;
    }
    var todayKey = PortalUI.today();
    var classes = data.classes.filter(function (item) { return classHasStudent(item, student.id); });
    var classIds = classes.map(function (item) { return item.id; });
    var attendances = data.attendance.filter(function (item) { return item.studentId === student.id; });
    var attended = attendances.filter(function (item) { return item.status === "Present" || item.status === "Late"; }).length;
    var percent = attendances.length ? Math.round(attended / attendances.length * 100) : 0;
    var studentBills = data.billing.filter(function (item) { return item.studentId === student.id; }).map(function (item) {
      return { raw: item, status: window.PortalData.computeFeeStatus(item, todayKey), balance: window.PortalData.feeBalance(item) };
    });
    var openBills = byDate(studentBills.filter(function (row) { return row.balance > 0; }).map(function (row) { return row.raw; }), "dueDate", "asc");
    var unpaid = studentBills.reduce(function (sum, row) { return sum + row.balance; }, 0);
    var results = data.results.filter(function (item) { return item.studentId === student.id; });
    var result = results[results.length - 1];
    var events = byDate((data.circulars || []).filter(function (item) { return item.type === "Event" && item.date && item.date >= todayKey; }), "date", "asc");
    var event = events[0];
    var homework = byDate(data.homework.filter(function (item) { return classIds.indexOf(item.classId) !== -1; }), "dueDate", "asc").slice(0, 3);
    var notifications = byDate(data.notifications.filter(function (item) { return item.parentId === parent.id; }), "sentAt", "desc").slice(0, 3);
    var dueBill = openBills[0];
    var dueStatus = dueBill ? window.PortalData.computeFeeStatus(dueBill, todayKey) : "Paid";
    var dueDate = dueBill ? PortalUI.date(dueBill.dueDate) : "No balance due";
    var subjectScores = classes.map(function (clazz) {
      var classResults = results.filter(function (item) { return item.classId === clazz.id; });
      var latest = classResults[classResults.length - 1];
      var pct = latest && Number(latest.total) > 0 ? Math.round(Number(latest.marks) / Number(latest.total) * 100) : null;
      return { clazz: clazz, latest: latest, pct: pct };
    });
    var gradedScores = subjectScores.filter(function (row) { return row.pct !== null; });
    var averageScore = gradedScores.length ? Math.round(gradedScores.reduce(function (sum, row) { return sum + row.pct; }, 0) / gradedScores.length) : null;
    var topScore = subjectScores.reduce(function (best, row) { return row.pct !== null && row.pct > best ? row.pct : best; }, -1);
    var performanceRows = subjectScores.map(function (row) {
      var isTop = row.pct !== null && row.pct === topScore && topScore > 0;
      var isHonors = row.pct !== null && row.pct >= 85;
      return `<div class="perf-row${isTop ? " is-leading" : ""}"><div class="perf-head"><div><strong>${PortalUI.escape(row.clazz.subject)}</strong><span>${PortalUI.escape(row.clazz.teacher)}</span></div><div class="perf-score">${row.latest ? `<span class="perf-marks">${row.latest.marks}/${row.latest.total}</span><span class="grade-pill${isHonors ? " is-honors" : ""}">${PortalUI.escape(row.latest.grade)}</span>` : '<span class="perf-pending">Pending exam</span>'}</div></div><div class="perf-track" aria-hidden="true"><span class="perf-fill${isHonors ? " is-honors" : ""}" style="width:${row.pct !== null ? row.pct : 0}%"></span></div></div>`;
    }).join("");
    var scheduleRows = classes.map(function (clazz) {
      return `<div class="schedule-row"><div class="schedule-copy"><strong>${PortalUI.escape(clazz.subject)}</strong><small>${PortalUI.escape(clazz.teacher)}</small></div><span class="schedule-time">${PortalUI.escape(clazz.schedule || "Schedule TBD")}</span></div>`;
    }).join("");
    var hasHonors = result && (result.grade === "A+" || result.grade === "A");
    var resultPct = result && Number(result.total) > 0 ? Math.round(Number(result.marks) / Number(result.total) * 100) : 0;
    var unreadCount = data.notifications.filter(function (item) { return item.parentId === parent.id && !item.isRead; }).length;
    var eventParts = event ? eventDateParts(event.date) : null;
    var ringRadius = 22;
    var ringCirc = 138.23;
    var ringOffset = (ringCirc * (1 - Math.max(0, Math.min(100, percent)) / 100)).toFixed(2);
    var rollDigits = String(student.rollNumber || student.id).replace(/\D/g, "");
    var challanTag = dueBill ? "SD-" + String(dueBill.dueDate || todayKey).slice(0, 4) + "-" + rollDigits : "Settled";
    var billingFoot = dueBill ? (dueStatus === "Partial" ? "Partial · Due " + PortalUI.escape(dueDate) : dueStatus === "Overdue" ? "Overdue · Was due " + PortalUI.escape(dueDate) : "Due " + PortalUI.escape(dueDate)) : "All invoices settled";
    var emptyHwAction = '<button class="button button-quiet button-small" type="button" data-page="classes">View classes</button>';
    return `<section class="page-intro student-intro"><div class="student-banner"><span class="avatar avatar-lg tone-${childTone(student, 0)}">${PortalUI.escape(initials(student))}</span><div><p class="eyebrow">Parent overview</p><h1>${PortalUI.escape(student.name)}</h1><p>${PortalUI.escape(student.grade + " · Section " + student.section)} · Roll ${PortalUI.escape(student.rollNumber)}</p></div></div><span class="student-meta-text">${classes.length} subjects · Term 2</span></section>
      <section class="kpi-grid" aria-label="Student summary">
        <article class="kpi-card attendance-card"><div class="kpi-top"><span>Attendance</span><span class="kpi-icon">${icon("calendarCheck")}</span></div><div class="kpi-hero-row"><div><p class="kpi-value">${percent}<span class="kpi-unit">%</span></p><p class="kpi-foot">${attended} of ${attendances.length} sessions attended · This week</p></div><svg class="kpi-ring" width="52" height="52" viewBox="0 0 56 56" aria-hidden="true"><circle class="kpi-ring-track" cx="28" cy="28" r="${ringRadius}"/><circle class="kpi-ring-arc" cx="28" cy="28" r="${ringRadius}" stroke-dasharray="${ringCirc}" style="--ring-circ:${ringCirc};--ring-offset:${ringOffset}" stroke-dashoffset="${ringOffset}"/></svg></div><div class="kpi-actions"><button class="text-button" type="button" data-action="open-monthly-attendance">Monthly attendance grid ${icon("arrow", 15)}</button></div></article>
        <article class="kpi-card billing-card${unpaid > 0 ? " has-balance" : ""}"><div class="kpi-top"><span>Unpaid billing</span><span class="challan-tag${unpaid > 0 ? " is-due" : " is-clear"}">${PortalUI.escape(challanTag)}</span></div><p class="kpi-value money">${PortalUI.money(unpaid)}</p><p class="kpi-foot">${billingFoot}</p><div class="kpi-actions kpi-actions-billing"><button class="text-button" type="button" data-page="billing">View challan ${icon("arrow", 15)}</button><button class="pay-chip-button" type="button" data-action="open-payment" data-bill-id="${PortalUI.escape(dueBill ? dueBill.id : "")}"${dueBill ? "" : " disabled"}>Pay via 1Bill / KuickPay</button></div></article>
        <article class="kpi-card result-card"><div class="kpi-top"><span>Latest result</span><span class="kpi-icon">${icon("award")}</span></div><p class="kpi-value">${result ? PortalUI.escape(result.grade) : "—"}</p><p class="kpi-foot">${result ? PortalUI.escape(subject(data, result.classId)) + " · " + result.marks + "/" + result.total : "No results published"}</p>${result ? `<div class="kpi-meter" aria-hidden="true"><span class="kpi-meter-fill${hasHonors ? " is-honors" : ""}" style="width:${resultPct}%"></span></div>` : ""}<div class="kpi-actions"><button class="text-button" type="button" data-page="attendance" data-open-results="true">Report card ${icon("arrow", 15)}</button></div></article>
        <article class="kpi-card event-card"><div class="kpi-top"><span>Upcoming event</span><span class="kpi-icon">${icon("calendarStar")}</span></div><div class="kpi-event-wrap">${eventParts ? `<div class="date-leaf" aria-hidden="true"><span class="date-leaf-month">${PortalUI.escape(eventParts.month)}</span><strong>${PortalUI.escape(eventParts.day)}</strong></div>` : ""}<div class="kpi-event-body"><p class="kpi-event">${event ? PortalUI.escape(event.title) : "No events scheduled"}</p><p class="kpi-foot">${event ? PortalUI.escape([PortalUI.date(event.date), event.time, event.location].filter(Boolean).join(" · ")) : "Check back for updates"}</p></div></div><div class="kpi-actions"><button class="text-button" type="button" data-page="circulars">Circulars & events ${icon("arrow", 15)}</button></div></article>
      </section>
      <section class="content-grid dashboard-primary">
        <article class="panel performance-panel"><div class="panel-heading"><div><p class="eyebrow">Academic standing</p><h2>Subject performance</h2></div><div class="panel-heading-right">${averageScore !== null ? `<span class="avg-chip">${averageScore}% avg</span>` : ""}<button class="text-button" type="button" data-page="attendance" data-open-results="true">Full report card ${icon("arrow", 16)}</button></div></div><div class="perf-list">${performanceRows || empty("No subjects enrolled yet")}</div></article>
        <article class="panel"><div class="panel-heading"><div><p class="eyebrow">Assignments</p><h2>Recent homework</h2></div><button class="text-button" type="button" data-page="classes">All classes ${icon("arrow", 16)}</button></div><div class="homework-list">${homework.length ? homework.map(function (item) { return homeworkRow(data, item); }).join("") : empty("No homework assigned yet for this week", emptyHwAction)}</div></article>
      </section>
      <section class="content-grid dashboard-secondary">
        <article class="panel"><div class="panel-heading"><div><p class="eyebrow">Updates</p><h2>Notifications ${unreadCount ? `<span class="count-pill count-pill-blue">${unreadCount} new</span>` : ""}</h2></div><button class="text-button" type="button" data-page="notifications">View all ${icon("arrow", 16)}</button></div><div class="notification-list compact">${notifications.length ? notifications.map(function (item) { return noticeRow(data, item, true); }).join("") : empty("All caught up")}</div></article>
        <article class="panel"><div class="panel-heading"><div><p class="eyebrow">Timetable</p><h2>Weekly schedule</h2></div><button class="text-button" type="button" data-page="classes">Class details ${icon("arrow", 16)}</button></div><div class="schedule-list">${scheduleRows || empty("No scheduled classes")}</div></article>
      </section>`;
  }

  function classesPage(data, student) {
    if (!student) return empty("No linked student selected");
    var classes = data.classes.filter(function (item) { return classHasStudent(item, student.id); });
    return `<section class="page-intro"><div><p class="eyebrow">Learning</p><h1>Classes & homework</h1><p>Subjects, schedules, and assignments for ${PortalUI.escape(student.name)}</p></div><span class="student-meta-text">${classes.length} active subjects</span></section><section class="subject-grid">${classes.length ? classes.map(function (clazz) {
      var assignments = byDate(data.homework.filter(function (item) { return item.classId === clazz.id; }), "dueDate", "asc");
      var classAtt = data.attendance.filter(function (item) { return item.classId === clazz.id && item.studentId === student.id; });
      var attCount = classAtt.filter(function (item) { return item.status === "Present" || item.status === "Late"; }).length;
      var attPct = classAtt.length ? Math.round(attCount / classAtt.length * 100) + "%" : "—";
      var classResults = data.results.filter(function (item) { return item.classId === clazz.id && item.studentId === student.id; });
      var latestRes = classResults[classResults.length - 1];
      return `<article class="panel subject-card subject-tone-${subjectTone(clazz.subject)}"><div class="card-banner"><div class="subject-heading"><span class="subject-mark">${icon(subjectIcon(clazz.subject), 20)}</span><div><h2>${PortalUI.escape(clazz.subject)}</h2><p>${PortalUI.escape(clazz.teacher)}</p></div><span class="grade-pill${latestRes && (latestRes.grade === "A+" || latestRes.grade === "A") ? " is-honors" : ""}">${latestRes ? PortalUI.escape(latestRes.grade) : "—"}</span></div></div><div class="subject-card-body"><div class="subject-meta-bar"><span class="schedule-line">${icon("clock", 15)}<span>${PortalUI.escape(clazz.schedule || "Schedule TBD")}</span></span><span class="subject-att-tag">Attendance ${attPct}</span></div><div class="assignment-section"><h3>Assignments <span class="count-pill">${assignments.length}</span></h3>${assignments.length ? `<div class="homework-list">${assignments.map(function (item) { return homeworkRow(data, item); }).join("")}</div>` : empty("No homework assigned yet for this subject")}</div></div></article>`;
    }).join("") : empty("No classes assigned to this student")}</section>`;
  }

  function monthlyAttendance(data, student) {
    var now = new Date();
    var year = now.getFullYear();
    var month = now.getMonth();
    var todayKey = PortalUI.today();
    var firstDay = new Date(year, month, 1).getDay();
    var dayCount = new Date(year, month + 1, 0).getDate();
    var records = data.attendance.filter(function (item) { return item.studentId === student.id; });
    var byDay = {};
    records.forEach(function (item) {
      var day = Number(String(item.date).slice(-2));
      if (!byDay[day]) byDay[day] = [];
      byDay[day].push(item.status);
    });
    var cells = [];
    for (var blank = 0; blank < firstDay; blank += 1) cells.push('<div class="attendance-day is-empty" aria-hidden="true"></div>');
    for (var dayNumber = 1; dayNumber <= dayCount; dayNumber += 1) {
      var iso = year + "-" + ("0" + (month + 1)).slice(-2) + "-" + ("0" + dayNumber).slice(-2);
      var statuses = byDay[dayNumber] || [];
      var status = statuses.indexOf("Absent") >= 0 ? "Absent" : statuses.indexOf("Leave") >= 0 ? "Leave" : statuses.indexOf("Late") >= 0 ? "Late" : statuses.length ? "Present" : "No record";
      var kind = status === "No record" ? "no-record" : status.toLowerCase();
      var isToday = iso === todayKey;
      cells.push(`<div class="attendance-day status-${kind}${isToday ? " is-today" : ""}" aria-label="${PortalUI.escape(PortalUI.date(iso))}: ${status}"><span class="attendance-day-number">${dayNumber}${isToday ? '<span class="today-dot" aria-hidden="true"></span>' : ""}</span><span class="attendance-day-status">${status === "No record" ? "—" : status}</span></div>`);
    }
    return `<section class="panel attendance-month-panel"><div class="panel-heading"><div><h2>${PortalUI.escape(new Intl.DateTimeFormat("en-PK", { month: "long", year: "numeric" }).format(now))}</h2><p>Daily attendance for ${PortalUI.escape(student.name)}</p></div></div><div class="attendance-calendar" role="grid" aria-label="Monthly attendance grid"><div class="attendance-weekday" role="columnheader">Sun</div><div class="attendance-weekday" role="columnheader">Mon</div><div class="attendance-weekday" role="columnheader">Tue</div><div class="attendance-weekday" role="columnheader">Wed</div><div class="attendance-weekday" role="columnheader">Thu</div><div class="attendance-weekday" role="columnheader">Fri</div><div class="attendance-weekday" role="columnheader">Sat</div>${cells.join("")}</div><div class="attendance-legend"><span class="status-badge status-present">${icon("checkCircle", 14)} Present</span><span class="status-badge status-late">${icon("clock", 14)} Late</span><span class="status-badge status-leave">${icon("calendar", 14)} Leave</span><span class="status-badge status-absent">${icon("alert", 14)} Absent</span></div></section>`;
  }

  function attendancePage(data, student) {
    if (!student) return empty("No linked student selected");
    var attendance = byDate(data.attendance.filter(function (item) { return item.studentId === student.id; }), "date", "desc");
    var presentCount = attendance.filter(function (item) { return item.status === "Present"; }).length;
    var lateCount = attendance.filter(function (item) { return item.status === "Late"; }).length;
    var leaveCount = attendance.filter(function (item) { return item.status === "Leave"; }).length;
    var absentCount = attendance.filter(function (item) { return item.status === "Absent"; }).length;
    var attended = presentCount + lateCount;
    var percent = attendance.length ? Math.round(attended / attendance.length * 100) : 0;
    var results = data.results.filter(function (item) { return item.studentId === student.id; });
    var avgPct = results.length ? Math.round(results.reduce(function (sum, item) { return sum + (Number(item.total) > 0 ? Number(item.marks) / Number(item.total) * 100 : 0); }, 0) / results.length) : null;
    var attendanceRows = attendance.map(function (item) {
      return `<tr><td>${PortalUI.escape(PortalUI.date(item.date))}</td><td>${PortalUI.escape(subject(data, item.classId))}</td><td>${statusBadge(item.status)}</td></tr>`;
    }).join("");
    var resultRows = results.map(function (item) {
      var pct = Number(item.total) > 0 ? Math.round(Number(item.marks) / Number(item.total) * 100) : 0;
      var honors = item.grade === "A+" || item.grade === "A";
      return `<tr><td>${PortalUI.escape(item.term)}</td><td><strong>${PortalUI.escape(subject(data, item.classId))}</strong></td><td><div class="marks-cell"><span>${item.marks} / ${item.total}</span><span class="mini-track" aria-hidden="true"><span class="mini-fill${honors ? " is-honors" : ""}" style="width:${pct}%"></span></span></div></td><td><span class="grade-pill${honors ? " is-honors" : ""}">${PortalUI.escape(item.grade)}</span></td></tr>`;
    }).join("");
    var table = activeSubtab === "attendance"
      ? `<div class="table-scroll" role="region" aria-label="Daily attendance records" tabindex="0"><table><thead><tr><th scope="col">Date</th><th scope="col">Class</th><th scope="col">Status</th></tr></thead><tbody>${attendanceRows || '<tr><td colspan="3">No attendance records available</td></tr>'}</tbody></table></div>`
      : activeSubtab === "results" ? `<div class="table-scroll" role="region" aria-label="Exam results" tabindex="0"><table><thead><tr><th scope="col">Term</th><th scope="col">Subject</th><th scope="col">Marks</th><th scope="col">Grade</th></tr></thead><tbody>${resultRows || '<tr><td colspan="4">No results published yet</td></tr>'}</tbody></table></div>` : "";
    var resultsMeta = activeSubtab === "results" && avgPct !== null ? `<span class="avg-chip">${avgPct}% average</span>` : "";
    var view = activeSubtab === "monthly" ? monthlyAttendance(data, student) : `<section class="panel table-panel"><div class="panel-heading"><div><h2>${activeSubtab === "attendance" ? "Attendance records" : "Exam results"}</h2><p>${PortalUI.escape(student.name)}</p></div>${resultsMeta}</div>${table}</section>`;
    return `<section class="page-intro"><div><p class="eyebrow">Progress</p><h1>Attendance & results</h1><p>Class attendance and published exam performance</p></div><div class="attendance-summary"><span class="summary-label">Attendance rate</span><strong>${percent}%</strong><div class="attendance-breakdown"><span class="breakdown-present">${presentCount} Present</span><span class="breakdown-late">${lateCount} Late</span>${leaveCount ? `<span class="breakdown-leave">${leaveCount} Leave</span>` : ""}<span class="breakdown-absent">${absentCount} Absent</span></div></div></section>
      <div class="subtabs" role="tablist" aria-label="Attendance and results sections"><button type="button" class="subtab${activeSubtab === "attendance" ? " is-active" : ""}" role="tab" aria-selected="${activeSubtab === "attendance"}" data-parent-subtab="attendance">Daily attendance</button><button type="button" class="subtab${activeSubtab === "monthly" ? " is-active" : ""}" role="tab" aria-selected="${activeSubtab === "monthly"}" data-parent-subtab="monthly">Monthly grid</button><button type="button" class="subtab${activeSubtab === "results" ? " is-active" : ""}" role="tab" aria-selected="${activeSubtab === "results"}" data-parent-subtab="results">Exam results</button></div>${view}`;
  }

  function billingPage(data, student) {
    if (!student) return empty("No linked student selected");
    var todayKey = PortalUI.today();
    var invoices = byDate(data.billing.filter(function (item) { return item.studentId === student.id; }), "dueDate", "desc");
    var unpaid = invoices.reduce(function (sum, item) { return sum + window.PortalData.feeBalance(item); }, 0);
    var paid = invoices.reduce(function (sum, item) { return sum + window.PortalData.feePaid(item); }, 0);
    var rollDigits = String(student.rollNumber || student.id).replace(/\D/g, "");
    var rows = invoices.map(function (item) {
      var due = window.PortalData.feeDue(item);
      var paidAmt = window.PortalData.feePaid(item);
      var balance = window.PortalData.feeBalance(item);
      var status = window.PortalData.computeFeeStatus(item, todayKey);
      var challan = "SD-" + String(item.dueDate || todayKey).slice(0, 4) + "-" + rollDigits;
      return `<tr><td><strong>${PortalUI.escape(item.title)}</strong><small class="table-subline">${PortalUI.escape(challan)}</small></td><td>${PortalUI.escape(PortalUI.date(item.dueDate))}</td><td class="money">${PortalUI.money(due)}</td><td class="money">${PortalUI.money(paidAmt)}</td><td class="money">${PortalUI.money(balance)}</td><td>${statusBadge(status)}</td><td class="table-action-cell">${balance > 0 ? `<button class="button button-secondary button-small" type="button" data-action="open-payment" data-bill-id="${PortalUI.escape(item.id)}">Pay via 1Bill</button>` : '<span class="paid-note">Cleared</span>'}</td></tr>`;
    }).join("");
    return `<section class="page-intro"><div><p class="eyebrow">Account</p><h1>Billing</h1><p>Invoice status, partial payments, and remaining dues for ${PortalUI.escape(student.name)}</p></div><div class="billing-summary-pair"><div class="balance-card balance-paid"><span>Paid this term</span><strong>${PortalUI.money(paid)}</strong></div><div class="balance-card${unpaid > 0 ? " balance-due" : ""}"><span>Remaining balance</span><strong>${PortalUI.money(unpaid)}</strong></div></div></section><section class="panel table-panel"><div class="panel-heading"><div><h2>Invoices</h2><p>Amounts in Pakistani rupees (PKR) · Supports full and partial payments</p></div></div><div class="table-scroll" role="region" aria-label="Billing invoices" tabindex="0"><table><thead><tr><th scope="col">Invoice</th><th scope="col">Due date</th><th scope="col">Billed</th><th scope="col">Paid</th><th scope="col">Balance</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead><tbody>${rows || '<tr><td colspan="7">No invoices available</td></tr>'}</tbody></table></div></section>`;
  }

  function circularsPage(data) {
    var options = ["All", "Circular", "Event"];
    var allCirculars = Array.isArray(data.circulars) ? data.circulars : [];
    var counts = {
      All: allCirculars.length,
      Circular: allCirculars.filter(function (item) { return item.type === "Circular"; }).length,
      Event: allCirculars.filter(function (item) { return item.type === "Event"; }).length
    };
    var records = allCirculars.filter(function (item) { return circularFilter === "All" || item.type === circularFilter; }).slice().sort(function (a, b) { return String(b.date || "").localeCompare(String(a.date || "")); });
    var chips = options.map(function (item) {
      return `<button type="button" class="filter-chip${circularFilter === item ? " is-active" : ""}" aria-pressed="${circularFilter === item}" data-circular-filter="${item}"><span>${item === "All" ? "All updates" : item + "s"}</span><span class="chip-count">${counts[item]}</span></button>`;
    }).join("");
    var cards = records.map(function (item) {
      var isEvent = item.type === "Event";
      var parts = isEvent ? eventDateParts(item.date) : null;
      return `<article class="panel circular-card${isEvent ? " is-event-card" : ""}">${parts ? `<div class="circular-event-row"><div class="date-leaf" aria-hidden="true"><span class="date-leaf-month">${PortalUI.escape(parts.month)}</span><strong>${PortalUI.escape(parts.day)}</strong></div><div class="circular-event-body"><div class="circular-meta"><span class="type-label is-event">${PortalUI.escape(item.type)}</span>${item.time || item.location ? `<span class="event-place">${icon("clock", 13)}<span>${PortalUI.escape([item.time, item.location].filter(Boolean).join(" · "))}</span></span>` : ""}</div><h2>${PortalUI.escape(item.title)}</h2><p>${PortalUI.escape(item.body)}</p></div></div>` : `<div class="circular-meta"><span class="type-label">${PortalUI.escape(item.type)}</span><time datetime="${PortalUI.escape(item.date)}">${PortalUI.escape(PortalUI.date(item.date))}</time></div><h2>${PortalUI.escape(item.title)}</h2><p>${PortalUI.escape(item.body)}</p>`}</article>`;
    }).join("");
    return `<section class="page-intro"><div><p class="eyebrow">School updates</p><h1>Circulars & events</h1><p>Notices and dates shared by SEDNA</p></div></section><div class="filter-chips" role="group" aria-label="Filter school updates">${chips}</div><section class="circular-grid">${cards || empty("No updates match this filter")}</section>`;
  }

  function notificationsPage(data, student, parent) {
    var items = byDate(data.notifications.filter(function (item) { return item.parentId === parent.id && (!currentChildNotificationsOnly || (student && item.studentId === student.id)); }), "sentAt", "desc");
    var unread = items.filter(function (item) { return !item.isRead; }).length;
    return `<section class="page-intro"><div><p class="eyebrow">Inbox</p><h1>Notifications</h1><p>${unread} unread update${unread === 1 ? "" : "s"} ${currentChildNotificationsOnly && student ? "for " + PortalUI.escape(student.name) : "for your family"}</p></div><div class="notification-page-actions"><button class="button button-secondary" type="button" data-action="toggle-notification-filter" aria-pressed="${currentChildNotificationsOnly}">${currentChildNotificationsOnly && student ? "Showing " + PortalUI.escape(student.name) : "All children"}</button><button class="button button-secondary" type="button" data-action="mark-all-read"${unread ? "" : " disabled"}>${icon("check", 17)}<span>Mark all as read</span></button></div></section><section class="panel notification-panel"><div class="notification-list">${items.length ? items.map(function (item) { return noticeRow(data, item, false); }).join("") : empty("No notifications yet")}</div></section>`;
  }

  function renderContent(data, childId, page, parentId) {
    var parent = resolveParent(data, parentId);
    var myChildren = linkedChildren(data, parent.id);
    var student = myChildren.find(function (item) { return item.id === childId; }) || myChildren[0] || null;
    var activePage = ["dashboard", "classes", "attendance", "billing", "circulars", "notifications"].indexOf(page) >= 0 ? page : "dashboard";
    var content = activePage === "dashboard" ? dashboard(data, student, parent) :
      activePage === "classes" ? classesPage(data, student) :
      activePage === "attendance" ? attendancePage(data, student) :
      activePage === "billing" ? billingPage(data, student) :
      activePage === "circulars" ? circularsPage(data) : notificationsPage(data, student, parent);
    return `${content}<footer class="portal-footer content-footer"><span>SEDNA</span><button class="footer-reset" type="button" data-action="reset">Reset Data</button><span>Signed in as ${PortalUI.escape(parent.email)}</span></footer>`;
  }

  function render(data, childId, page, parentId) {
    var parent = resolveParent(data, parentId);
    var myChildren = linkedChildren(data, parent.id);
    var student = myChildren.find(function (item) { return item.id === childId; }) || myChildren[0] || null;
    var activePage = ["dashboard", "classes", "attendance", "billing", "circulars", "notifications"].indexOf(page) >= 0 ? page : "dashboard";
    var unread = data.notifications.filter(function (item) { return item.parentId === parent.id && !item.isRead; }).length;
    var mainContent = renderContent(data, student ? student.id : "", activePage, parent.id);
    var childOptions = myChildren.map(function (item, index) {
      return `<button class="child-switcher-option${student && item.id === student.id ? " is-active" : ""}" type="button" data-action="switch-child" data-child-id="${PortalUI.escape(item.id)}" aria-pressed="${Boolean(student && item.id === student.id)}"><span class="avatar tone-${childTone(item, index)}">${PortalUI.escape(initials(item))}</span><span class="child-switcher-copy"><strong>${PortalUI.escape(item.name)}</strong><small>${PortalUI.escape(item.grade + " · Section " + item.section)}</small></span></button>`;
    }).join("");
    var childSwitcher = student ? `<div class="child-switcher${childMenuOpen ? " is-open" : ""}" role="group" aria-label="Choose a child"><button class="child-switcher-current" type="button" data-action="toggle-child-menu" aria-label="Switch child, currently ${PortalUI.escape(student.name)}" aria-expanded="${childMenuOpen}"><span class="avatar tone-${childTone(student, 0)}">${PortalUI.escape(initials(student))}</span><span class="sr-only">${PortalUI.escape(student.name + " · " + student.grade + " · Section " + student.section)}</span></button><div class="child-switcher-menu">${childOptions}</div></div>` : "";
    var mobileChildPills = myChildren.map(function (item, index) {
      return `<button class="mobile-child-pill${student && item.id === student.id ? " is-active" : ""}" type="button" data-action="switch-child" data-child-id="${PortalUI.escape(item.id)}" aria-pressed="${Boolean(student && item.id === student.id)}"><span class="avatar tone-${childTone(item, index)}">${PortalUI.escape(initials(item))}</span><span class="mobile-child-copy"><strong>${PortalUI.escape(item.name)}</strong><small>${PortalUI.escape(item.grade + " · " + item.section)}</small></span></button>`;
    }).join("");
    var mobileChildBar = myChildren.length > 1 ? `<div class="mobile-child-bar" role="group" aria-label="Switch child">${mobileChildPills}</div>` : "";
    var parentInit = initials(parent);
    var otherParents = (Array.isArray(data.parents) ? data.parents : []).filter(function (p) { return p.id !== parent.id; });
    var parentSwitchItems = otherParents.map(function (p) {
      return `<button type="button" data-action="switch-parent" data-parent-id="${PortalUI.escape(p.id)}">${icon("users", 17)}<span>Switch to ${PortalUI.escape(p.name)}</span></button>`;
    }).join("");
    var accountMenu = `<div class="account-menu-wrap"><button class="account-avatar" type="button" data-account-toggle aria-expanded="false" aria-label="Open account menu">${PortalUI.escape(parentInit)}</button><div class="account-menu" data-account-menu><div class="account-menu-heading"><strong>${PortalUI.escape(parent.name)}</strong><small>Parent account</small></div>${parentSwitchItems}<button type="button" data-action="switch-role" data-role="teacher">${icon("graduation", 17)}<span>Switch to Teacher</span></button><button type="button" data-action="switch-role" data-role="admin">${icon("shield", 17)}<span>Switch to School Admin</span></button><button type="button" data-action="reset">${icon("refresh", 17)}<span>Restore starter data</span></button><button type="button" data-action="logout">${icon("logout", 17)}<span>Sign out</span></button></div></div>`;
    var teacher = student ? data.classes.find(function (item) { return classHasStudent(item, student.id); }) : null;
    return `<div class="portal-shell parent-shell"><header class="topbar"><button class="icon-button mobile-menu-button" type="button" data-action="mobile-menu" aria-label="Open navigation">${icon("menu")}</button><a class="brand" href="#parent" aria-label="SEDNA home"><span class="brand-mark">${brandMark(44)}</span><span class="brand-text"><strong>SEDNA</strong><small>Parent portal</small></span></a><div class="topbar-actions"><span class="term-pill">Term 2 · 2026–27</span><button class="icon-button notification-button" type="button" data-page="notifications" aria-label="Notifications, ${unread} unread">${icon("bell")}${unread ? `<span class="notification-badge">${unread}</span>` : ""}</button>${accountMenu}</div></header>
      <div class="sidebar-backdrop" data-action="close-mobile-menu" aria-hidden="true"></div>
      <div class="portal-layout"><aside class="sidebar" id="portal-sidebar" aria-label="Parent portal navigation"><button class="sidebar-close icon-button" type="button" data-action="close-mobile-menu" aria-label="Close navigation">${icon("x", 18)}</button>${childSwitcher}<nav class="main-nav">${nav(activePage)}</nav><div class="sidebar-footer sidebar-actions"><button class="sidebar-action" type="button" data-action="open-message" data-teacher="${PortalUI.escape(teacher ? teacher.teacher : "Class teacher")}" data-class-id="${PortalUI.escape(teacher ? teacher.id : "")}" aria-label="Message ${PortalUI.escape(teacher ? teacher.teacher : "class teacher")}" title="Message ${PortalUI.escape(teacher ? teacher.teacher : "class teacher")}">${icon("notice", 21)}<span>Message ${PortalUI.escape(teacher ? teacher.teacher : "class teacher")}</span></button><button class="sidebar-action" type="button" data-action="open-help" aria-label="Help & contact" title="Help & contact">${icon("help", 21)}<span>Help & contact</span></button></div></aside>${mobileChildBar}<main class="page-content" id="portal-content" tabindex="-1">${mainContent}</main></div></div>`;
  }

  window.PortalParent = {
    render: render,
    renderContent: renderContent,
    resolveParent: resolveParent,
    linkedChildren: linkedChildren,
    statusBadge: statusBadge,
    setSubtab: function (value) { activeSubtab = value === "results" || value === "monthly" ? value : "attendance"; },
    setCircularFilter: function (value) { circularFilter = ["All", "Circular", "Event"].indexOf(value) >= 0 ? value : "All"; },
    toggleNotificationFilter: function () { currentChildNotificationsOnly = !currentChildNotificationsOnly; },
    toggleChildMenu: function () { childMenuOpen = !childMenuOpen; },
    setChildMenuOpen: function (value) { childMenuOpen = Boolean(value); },
    icon: icon,
    brandMark: brandMark
  };
}());
