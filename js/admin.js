(function () {
  "use strict";

  function classStudentIds(clazz) {
    var ids = Array.isArray(clazz.studentIds) ? clazz.studentIds.slice() : [];
    if (clazz.studentId && ids.indexOf(clazz.studentId) === -1) ids.unshift(clazz.studentId);
    return ids;
  }

  function classStudents(data, clazz) {
    var ids = classStudentIds(clazz);
    return ids.map(function (id) {
      return data.children.find(function (student) { return student.id === id; });
    }).filter(Boolean);
  }

  function classHasStudent(clazz, studentId) {
    return classStudentIds(clazz).indexOf(studentId) !== -1;
  }

  function studentOptions(data, selectedStudentId, teacherName) {
    var teacherStudents = null;
    if (teacherName) {
      teacherStudents = [];
      data.classes.filter(function (clazz) { return clazz.teacher === teacherName; }).forEach(function (clazz) {
        classStudentIds(clazz).forEach(function (studentId) {
          if (teacherStudents.indexOf(studentId) === -1) teacherStudents.push(studentId);
        });
      });
    }
    return data.children.filter(function (student) {
      return !teacherStudents || teacherStudents.indexOf(student.id) !== -1;
    }).map(function (student) {
      return '<option value="' + PortalUI.escape(student.id) + '"' + (student.id === selectedStudentId ? " selected" : "") + ">" + PortalUI.escape(student.name + " · " + student.grade + " · Section " + student.section) + "</option>";
    }).join("");
  }

  function classLabel(data, clazz) {
    var students = classStudents(data, clazz);
    var student = students[0];
    return (student ? student.grade + " · Section " + student.section + " · " : "") + clazz.subject + " (" + students.length + ")";
  }

  function classOptions(data, selectedClassId, teacherName) {
    return data.classes.filter(function (clazz) {
      return !teacherName || clazz.teacher === teacherName;
    }).map(function (clazz) {
      return '<option value="' + PortalUI.escape(clazz.id) + '"' + (clazz.id === selectedClassId ? " selected" : "") + ">" + PortalUI.escape(classLabel(data, clazz)) + "</option>";
    }).join("");
  }

  function subjectTone(subject) {
    var name = String(subject || "").toLowerCase();
    if (name.indexOf("math") !== -1) return "math";
    if (name.indexOf("english") !== -1 || name.indexOf("urdu") !== -1) return "language";
    if (name.indexOf("science") !== -1) return "science";
    return "general";
  }

  function subjectIcon(subject) {
    var name = String(subject || "").toLowerCase();
    if (name.indexOf("math") !== -1) return "chart";
    if (name.indexOf("science") !== -1) return "science";
    if (name.indexOf("urdu") !== -1) return "book";
    return "file";
  }

  function field(label, control, hint) {
    return '<div class="field"><label>' + label + control + (hint ? '<small class="field-hint">' + hint + "</small>" : "") + "</label></div>";
  }

  var TEACHER_NAME = "Ms. Sana Malik";
  var TEACHER_EMAIL = "sana.malik@sedna.edu";
  var ADMIN_NAME = "Bilal Ahmed";
  var ADMIN_EMAIL = "bilal.ahmed@sedna.edu";

  function classDashboard(data, activeClassId) {
    var classes = data.classes.filter(function (clazz) { return clazz.teacher === TEACHER_NAME; });
    var selectedClass = classes.find(function (clazz) { return clazz.id === activeClassId; });
    var visibleClasses = selectedClass ? [selectedClass] : classes;
    var today = PortalUI.today();
    var pendingHomework = data.homework.filter(function (item) {
      return item.status === "Pending" && visibleClasses.some(function (clazz) { return clazz.id === item.classId; });
    }).length;
    var rosterSize = 0;
    var markedToday = 0;
    visibleClasses.forEach(function (clazz) {
      classStudentIds(clazz).forEach(function (studentId) {
        rosterSize += 1;
        if (data.attendance.some(function (item) { return item.classId === clazz.id && item.studentId === studentId && item.date === today; })) markedToday += 1;
      });
    });
    var filter = '<section class="admin-class-toolbar"><div><p class="eyebrow">Teaching workload</p><h2>Class activity</h2><p>Review subject progress or open a class action</p></div><label class="admin-class-filter"><span>Show class</span><select data-teacher-class aria-label="Filter your classes"><option value="">All my classes</option>' + classOptions(data, activeClassId, TEACHER_NAME) + "</select></label></section>";
    var cards = visibleClasses.map(function (clazz) {
      var students = classStudents(data, clazz);
      var student = students[0];
      var assignments = data.homework.filter(function (item) { return item.classId === clazz.id; });
      var pending = assignments.filter(function (item) { return item.status === "Pending"; }).length;
      var attendance = data.attendance.filter(function (item) { return item.classId === clazz.id; });
      var attended = attendance.filter(function (item) { return item.status === "Present" || item.status === "Late"; }).length;
      var attendancePercent = attendance.length ? Math.round(attended / attendance.length * 100) : null;
      var latestResult = data.results.slice().reverse().find(function (item) { return item.classId === clazz.id; });
      var lastAttendance = attendance.slice().sort(function (a, b) { return b.date.localeCompare(a.date); })[0];
      var studentPills = students.length
        ? '<div class="admin-roster-pills" aria-label="Enrolled students">' + students.map(function (item) {
          var init = String(item.name || "").split(/\s+/).map(function (p) { return p.charAt(0); }).join("").slice(0, 2).toUpperCase();
          return '<span class="roster-pill"><span class="roster-pill-initials" aria-hidden="true">' + PortalUI.escape(init) + '</span><span>' + PortalUI.escape(item.name) + '</span></span>';
        }).join("") + '</div>'
        : '<p class="admin-class-student">No students in this class</p>';
      var latestAttendance = lastAttendance ? lastAttendance.status + " · " + PortalUI.date(lastAttendance.date) : "Not recorded yet";
      var resultLabel = latestResult ? latestResult.grade + " · " + latestResult.marks + "/" + latestResult.total : "No results yet";
      var classData = 'data-class-id="' + PortalUI.escape(clazz.id) + '"';
      return '<article class="admin-class-card subject-tone-' + subjectTone(clazz.subject) + '"><div class="card-banner"><div class="admin-class-card-heading"><span class="admin-class-icon">' + PortalParent.icon(subjectIcon(clazz.subject), 20) + '</span><div><p class="eyebrow">' + PortalUI.escape(student ? student.grade + " · Section " + student.section : "Student class") + '</p><h3>' + PortalUI.escape(clazz.subject) + '</h3></div><span class="count-pill">' + students.length + '</span></div></div><div class="admin-class-body">' + studentPills + '<p class="admin-class-schedule">' + PortalParent.icon("calendar", 16) + '<span>' + PortalUI.escape(clazz.schedule || "Schedule not set") + '</span></p><dl class="admin-class-stats"><div><dt>Homework</dt><dd>' + assignments.length + (pending ? '<small>' + pending + " pending</small>" : '<small>Up to date</small>') + '</dd></div><div><dt>Attendance</dt><dd>' + (attendancePercent === null ? "—" : attendancePercent + "%") + '<small>' + PortalUI.escape(latestAttendance) + '</small></dd></div><div><dt>Latest result</dt><dd>' + PortalUI.escape(resultLabel) + '</dd></div></dl><div class="admin-class-actions"><button class="button button-primary button-small" type="button" data-teacher-tab="homework" ' + classData + ' aria-label="Add homework for ' + PortalUI.escape(clazz.subject) + ' class">Add homework</button><button class="button button-secondary button-small" type="button" data-teacher-tab="attendance" ' + classData + ' aria-label="Take attendance for ' + PortalUI.escape(clazz.subject) + ' class">Take attendance</button><button class="button button-quiet button-small" type="button" data-teacher-tab="results" ' + classData + ' aria-label="Add result for ' + PortalUI.escape(clazz.subject) + ' class">Add result</button></div></div></article>';
    }).join("");
    var empty = '<div class="empty-state"><p>No classes assigned yet</p></div>';
    return filter + '<section class="admin-class-summary" aria-label="Your teaching summary"><article class="summary-gold"><span>Assigned classes</span><strong>' + visibleClasses.length + '</strong></article><article class="summary-sky"><span>Students marked today</span><strong>' + markedToday + " / " + rosterSize + '</strong></article><article class="' + (pendingHomework ? "summary-amber" : "") + '"><span>Pending homework</span><strong>' + pendingHomework + '</strong></article></section><div class="admin-class-grid">' + (cards || empty) + "</div>";
  }

  function homeworkForm(classList) {
    return '<section class="panel form-panel"><div class="panel-heading"><div><p class="eyebrow">Class assignment</p><h2>Upload homework</h2><p>Parents receive an unread notification as soon as an assignment is saved.</p></div></div><form id="homework-form" class="portal-form">' +
      field("Class", '<select name="classId" required>' + classList + "</select>") +
      field("Assignment title", '<input name="title" type="text" maxlength="120" required autocomplete="off" placeholder="For example, Chapter 4 exercises">') +
      field("Due date", '<input name="dueDate" type="date" required>') +
      field("Attachment (optional)", '<input name="file" type="file" accept=".pdf,.txt,.png,.jpg,.jpeg,.doc,.docx">', "The file name will appear in the parent portal.") +
      '<div class="form-actions"><button class="button button-primary" type="submit">' + PortalParent.icon("file", 18) + "<span>Save homework & notify parent</span></button></div></form></section>";
  }

  function attendanceForm(data, classList, selectedClassId) {
    var classes = data.classes.filter(function (clazz) { return clazz.teacher === TEACHER_NAME; });
    var date = PortalUI.today();
    var rosters = classes.map(function (clazz) {
      var students = classStudents(data, clazz);
      var hidden = clazz.id !== selectedClassId;
      var rows = students.map(function (student) {
        var saved = data.attendance.find(function (item) {
          return item.classId === clazz.id && item.studentId === student.id && item.date === date;
        });
        var status = saved ? saved.status : "";
        var disabled = hidden ? " disabled" : "";
        var studentDetail = [student.grade, student.section ? "Section " + student.section : "", student.rollNumber ? "Roll " + student.rollNumber : ""].filter(Boolean).join(" · ");
        return '<tr><th scope="row"><span class="attendance-student-name">' + PortalUI.escape(student.name) + '</span><small>' + PortalUI.escape(studentDetail) + '</small></th><td><select class="attendance-status-select" name="attendance-' + PortalUI.escape(student.id) + '" data-attendance-student="' + PortalUI.escape(student.id) + '" aria-label="Attendance status for ' + PortalUI.escape(student.name) + '" required' + disabled + '><option value=""' + (status ? "" : " selected") + '>Select status</option><option value="Present"' + (status === "Present" ? " selected" : "") + '>Present</option><option value="Absent"' + (status === "Absent" ? " selected" : "") + '>Absent</option><option value="Late"' + (status === "Late" ? " selected" : "") + '>Late</option></select></td></tr>';
      }).join("");
      return '<section class="attendance-roster"' + (hidden ? " hidden" : "") + ' data-class-roster="' + PortalUI.escape(clazz.id) + '"><div class="attendance-roster-heading"><div><p class="eyebrow">Class register</p><h3>' + PortalUI.escape(clazz.subject) + '</h3></div><span class="count-pill">' + students.length + ' students</span></div><div class="table-scroll"><table class="attendance-register"><thead><tr><th scope="col">Student</th><th scope="col">Attendance status</th></tr></thead><tbody>' + (rows || '<tr><td colspan="2">No students are enrolled in this class.</td></tr>') + '</tbody></table></div></section>';
    }).join("");
    var history = attendanceHistory(data, classes, selectedClassId);
    return '<section class="panel form-panel attendance-panel"><div class="panel-heading"><div><p class="eyebrow">Daily class register</p><h2>Take attendance</h2><p>Select a class and school date, then record each student’s status. Existing marks for that date are prefilled.</p></div></div><form id="attendance-form" class="portal-form"><div class="attendance-controls">' +
      field("Class", '<select name="classId" data-attendance-class required>' + classList + "</select>") +
      field("Attendance date", '<input name="date" type="date" value="' + PortalUI.escape(date) + '" required>', '<span data-attendance-weekday>' + PortalUI.escape(PortalUI.weekday(date)) + '</span>') +
      '<button class="button button-secondary mark-all-present" type="button" data-mark-all-present>' + PortalParent.icon("check", 17) + '<span>Mark all present</span></button></div><div class="attendance-rosters">' + rosters + '</div><div class="form-actions"><button class="button button-primary" type="submit">' + PortalParent.icon("check", 18) + '<span>Save class attendance</span></button></div></form></section>' +
      history;
  }

  function attendanceHistory(data, classes, selectedClassId) {
    var sections = classes.map(function (clazz) {
      var records = data.attendance.filter(function (record) { return record.classId === clazz.id; }).slice().sort(function (a, b) {
        return b.date.localeCompare(a.date) || String(a.studentId).localeCompare(String(b.studentId));
      });
      var dates = Array.from(new Set(records.map(function (record) { return record.date; }))).sort(function (a, b) { return b.localeCompare(a); });
      var students = classStudents(data, clazz);
      var dateHeaders = dates.map(function (date) {
        return '<th scope="col"><time datetime="' + PortalUI.escape(date) + '">' + PortalUI.escape(PortalUI.date(date)) + "</time></th>";
      }).join("");
      var rows = students.map(function (student) {
        var statuses = dates.map(function (date) {
          var record = records.find(function (item) { return item.studentId === student.id && item.date === date; });
          if (!record) return '<td><span class="attendance-history-empty" aria-label="No attendance recorded">—</span></td>';
          var status = record.status === "Present" || record.status === "Absent" || record.status === "Late" ? record.status : "Unknown";
          return '<td><span class="status-badge status-' + status.toLowerCase() + '">' + PortalUI.escape(status) + "</span></td>";
        }).join("");
        return '<tr><th scope="row">' + PortalUI.escape(student.name) + "</th>" + statuses + "</tr>";
      }).join("");
      var hidden = clazz.id !== selectedClassId;
      return '<section class="attendance-history-class"' + (hidden ? " hidden" : "") + ' data-attendance-history-class="' + PortalUI.escape(clazz.id) + '"><div class="table-scroll"><table class="attendance-history-grid"><thead><tr><th scope="col">Student</th>' + (dateHeaders || '<th scope="col">No saved dates</th>') + "</tr></thead><tbody>" + (rows || '<tr><td colspan="2">No students are enrolled in this class.</td></tr>') + "</tbody></table></div></section>";
    }).join("");
    return '<section class="panel table-panel attendance-history-panel"><div class="panel-heading"><div><p class="eyebrow">Saved class records</p><h2>Attendance history</h2><p>Each row is one student. Attendance dates appear as columns, newest first.</p></div></div>' + (sections || '<div class="empty-state"><p>No assigned class records are available.</p></div>') + "</section>";
  }

  function resultsForm(data, classList, selectedClassId) {
    var classes = data.classes.filter(function (clazz) { return clazz.teacher === TEACHER_NAME; });
    var rosters = classes.map(function (clazz) {
      var students = classStudents(data, clazz);
      var hidden = clazz.id !== selectedClassId;
      var rows = students.map(function (student) {
        var detail = [student.grade, student.section ? "Section " + student.section : "", student.rollNumber ? "Roll " + student.rollNumber : ""].filter(Boolean).join(" · ");
        var disabled = hidden ? " disabled" : "";
        return '<tr><th scope="row"><span class="attendance-student-name">' + PortalUI.escape(student.name) + '</span><small>' + PortalUI.escape(detail) + '</small></th><td><input name="marks-' + PortalUI.escape(student.id) + '" type="number" min="0" step="1" data-result-marks="' + PortalUI.escape(student.id) + '" aria-label="Marks earned by ' + PortalUI.escape(student.name) + '" required' + disabled + '></td><td><input name="total-' + PortalUI.escape(student.id) + '" type="number" min="1" step="1" value="100" data-result-total="' + PortalUI.escape(student.id) + '" aria-label="Total marks for ' + PortalUI.escape(student.name) + '" required' + disabled + '></td></tr>';
      }).join("");
      return '<section class="results-class-roster"' + (hidden ? " hidden" : "") + ' data-results-roster="' + PortalUI.escape(clazz.id) + '"><div class="attendance-roster-heading"><div><p class="eyebrow">Class results</p><h3>' + PortalUI.escape(clazz.subject) + '</h3></div><span class="count-pill">' + students.length + ' students</span></div><div class="table-scroll"><table class="results-roster-register"><thead><tr><th scope="col">Student</th><th scope="col">Marks earned</th><th scope="col">Total marks</th></tr></thead><tbody>' + (rows || '<tr><td colspan="3">No students are enrolled in this class.</td></tr>') + '</tbody></table></div></section>';
    }).join("");
    return '<section class="panel form-panel results-panel"><div class="panel-heading"><div><p class="eyebrow">Assessment results</p><h2>Record class marks</h2><p>Select a subject class and enter marks for each enrolled student. Grades are calculated automatically.</p></div></div><form id="results-form" class="portal-form"><div class="results-controls">' +
      field("Class / subject", '<select name="classId" required>' + classList + "</select>") +
      field("Assessment / term", '<input name="term" type="text" maxlength="80" required placeholder="For example, Midterm 2">') +
      '</div><div class="results-rosters">' + rosters + '</div><div class="form-actions"><button class="button button-primary" type="submit">' + PortalParent.icon("chart", 18) + "<span>Save class results</span></button></div></form></section>" +
      resultsHistory(data, classes, selectedClassId);
  }

  function resultsHistory(data, classes, selectedClassId) {
    var sections = classes.map(function (clazz) {
      var records = data.results.filter(function (record) { return record.classId === clazz.id; }).slice().sort(function (a, b) {
        return String(b.recordedAt || "").localeCompare(String(a.recordedAt || "")) || String(b.term || "").localeCompare(String(a.term || ""));
      });
      var rows = records.map(function (record) {
        var student = data.children.find(function (item) { return item.id === record.studentId; });
        return "<tr><td>" + PortalUI.escape(student ? student.name : "Student unavailable") + "</td><td>" + PortalUI.escape(record.term || "Assessment") + '</td><td class="numeric">' + PortalUI.escape(record.marks + " / " + record.total) + "</td><td>" + PortalUI.escape(record.grade || "—") + '</td><td>' + PortalUI.escape(record.recordedAt ? PortalUI.dateTime(record.recordedAt) : "—") + "</td></tr>";
      }).join("");
      var hidden = clazz.id !== selectedClassId;
      return '<section class="results-history-class"' + (hidden ? " hidden" : "") + ' data-results-history-class="' + PortalUI.escape(clazz.id) + '"><div class="table-scroll"><table><thead><tr><th scope="col">Student</th><th scope="col">Assessment / term</th><th scope="col">Marks</th><th scope="col">Grade</th><th scope="col">Recorded</th></tr></thead><tbody>' + (rows || '<tr><td colspan="5">No results have been saved for this class yet.</td></tr>') + "</tbody></table></div></section>";
    }).join("");
    return '<section class="panel table-panel results-history-panel"><div class="panel-heading"><div><p class="eyebrow">Saved class records</p><h2>Results history</h2><p>Review assessments for the selected subject class.</p></div></div>' + (sections || '<div class="empty-state"><p>No assigned class records are available.</p></div>') + "</section>";
  }

  function dashboardMetric(label, value, detail, icon, tone, action, actionLabel) {
    return '<article class="kpi-card ' + tone + '"><div class="kpi-top"><span>' + label + '</span><span class="kpi-icon">' + PortalParent.icon(icon, 20) + '</span></div><p class="kpi-value">' + value + '</p><p class="kpi-foot">' + detail + '</p>' + (action ? '<div class="kpi-actions"><button class="text-button" type="button" data-admin-tab="' + action + '">' + actionLabel + ' →</button></div>' : "") + "</article>";
  }

  function adminDashboard(data) {
    var unpaid = data.billing.filter(function (bill) { return bill.status === "Unpaid"; });
    var paid = data.billing.filter(function (bill) { return bill.status === "Paid"; });
    var unpaidTotal = unpaid.reduce(function (sum, bill) { return sum + Number(bill.amount || 0); }, 0);
    var paidTotal = paid.reduce(function (sum, bill) { return sum + Number(bill.amount || 0); }, 0);
    var grandTotal = paidTotal + unpaidTotal;
    var collectedPct = grandTotal > 0 ? Math.round(paidTotal / grandTotal * 100) : 0;
    var today = PortalUI.today();
    var upcomingEvent = data.circulars.filter(function (item) { return item.type === "Event" && item.date >= today; }).sort(function (a, b) { return a.date.localeCompare(b.date); })[0];
    var eventDate = upcomingEvent ? new Date(upcomingEvent.date + "T12:00:00") : null;
    var eventDay = eventDate && !isNaN(eventDate.getTime()) ? String(eventDate.getDate()) : "";
    var eventMon = eventDate && !isNaN(eventDate.getTime()) ? new Intl.DateTimeFormat("en-PK", { month: "short" }).format(eventDate) : "";
    var metrics = '<section class="kpi-grid admin-kpi-grid" aria-label="School overview">' +
      dashboardMetric("Enrolled students", data.children.length, "Student records in the portal", "users", "attendance-card", "", "") +
      dashboardMetric("Subject classes", data.classes.length, "Across the active class roster", "book", "result-card", "", "") +
      dashboardMetric("Unpaid billing", PortalUI.escape(PortalUI.money(unpaidTotal)), unpaid.length + " invoice" + (unpaid.length === 1 ? "" : "s") + " awaiting payment", "wallet", "billing-card" + (unpaidTotal > 0 ? " has-balance" : ""), "billing", "Review invoices") +
      '<article class="kpi-card event-card"><div class="kpi-top"><span>Upcoming event</span><span class="kpi-icon is-gold">' + PortalParent.icon("calendarStar", 18) + '</span></div><div class="kpi-event-wrap">' + (eventDay ? '<div class="date-leaf" aria-hidden="true"><span class="date-leaf-month">' + PortalUI.escape(eventMon) + '</span><strong>' + PortalUI.escape(eventDay) + '</strong></div>' : "") + '<div class="kpi-event-body"><p class="kpi-event">' + PortalUI.escape(upcomingEvent ? upcomingEvent.title : "No upcoming event") + '</p><p class="kpi-foot">' + PortalUI.escape(upcomingEvent ? PortalUI.date(upcomingEvent.date) + (upcomingEvent.time ? " · " + upcomingEvent.time : "") : "Publish an event for families") + '</p></div></div><div class="kpi-actions"><button class="text-button" type="button" data-admin-tab="circulars">Manage updates →</button></div></article></section>';
    var collectionPanel = '<section class="panel collection-panel"><div class="panel-heading"><div><p class="eyebrow">Fee collection</p><h2>Term 2 billing standing</h2></div><button class="text-button" type="button" data-admin-tab="billing">Open billing →</button></div><div class="collection-bar-wrap"><div class="collection-stats"><span><strong>' + collectedPct + '%</strong> collected (' + PortalUI.escape(PortalUI.money(paidTotal)) + ')</span><span>' + PortalUI.escape(PortalUI.money(unpaidTotal)) + ' pending</span></div><div class="collection-track" role="progressbar" aria-valuenow="' + collectedPct + '" aria-valuemin="0" aria-valuemax="100" aria-label="Fee collection progress"><span class="collection-fill" style="width:' + collectedPct + '%"></span></div></div></section>';
    var directory = data.classes.map(function (clazz) {
      var students = classStudents(data, clazz);
      var first = students[0];
      var pills = students.map(function (student) {
        return '<span class="roster-pill"><span>' + PortalUI.escape(student.name) + '</span></span>';
      }).join("");
      return '<tr><td><div class="dir-section"><strong>' + PortalUI.escape(first ? first.grade + " · Section " + first.section : "Class") + '</strong><div class="admin-roster-pills">' + (pills || '<span>No students</span>') + '</div></div></td><td><strong>' + PortalUI.escape(clazz.subject) + '</strong><small class="dir-count">' + students.length + ' students</small></td><td>' + PortalUI.escape(clazz.teacher || "Unassigned") + '</td><td class="dir-schedule">' + PortalUI.escape(clazz.schedule || "Not set") + '</td></tr>';
    }).join("");
    return '<section class="page-intro"><div><p class="eyebrow">School administration</p><h1>School overview</h1><p>School-wide billing, communication, and class rosters</p></div><span class="term-pill">Term 2 · 2026–27</span></section>' + metrics + collectionPanel + '<section class="panel table-panel admin-directory"><div class="panel-heading"><div><p class="eyebrow">Academic structure</p><h2>Class & teacher directory</h2><p>Subject ownership and student sections across SEDNA</p></div></div><div class="table-scroll"><table><thead><tr><th scope="col">Student / section</th><th scope="col">Subject</th><th scope="col">Teacher</th><th scope="col">Schedule</th></tr></thead><tbody>' + (directory || '<tr><td colspan="4">No classes added</td></tr>') + "</tbody></table></div></section>";
  }

  function billingView(data) {
    var students = studentOptions(data, data.children[0] ? data.children[0].id : "");
    var rows = data.billing.slice().sort(function (a, b) { return b.dueDate.localeCompare(a.dueDate); }).map(function (bill) {
      var student = data.children.find(function (item) { return item.id === bill.studentId; });
      var paid = bill.status === "Paid";
      return "<tr><td>" + PortalUI.escape(bill.title) + "</td><td>" + PortalUI.escape(student ? student.name : "Student unavailable") + '</td><td class="money">' + PortalUI.escape(PortalUI.money(bill.amount)) + '</td><td>' + PortalUI.escape(PortalUI.date(bill.dueDate)) + '</td><td><span class="status-badge ' + (paid ? "status-paid" : "status-unpaid") + '">' + PortalParent.icon(paid ? "check" : "wallet", 15) + (paid ? "Paid" : "Unpaid") + "</span></td></tr>";
    }).join("");
    return `<section class="page-intro"><div><p class="eyebrow">Finance office</p><h1>Billing & invoices</h1><p>Create school invoices and review family payment status.</p></div></section><div class="admin-form-grid admin-finance-grid"><section class="panel form-panel"><div class="panel-heading"><div><p class="eyebrow">New charge</p><h2>Create invoice</h2><p>Amounts are stored as Pakistani rupees (PKR).</p></div></div><form id="billing-form" class="portal-form">
      ${field("Student", '<select name="studentId" required>' + students + "</select>")}
      ${field("Invoice title", '<input name="title" type="text" maxlength="100" required placeholder="For example, January tuition fee">')}
      ${field("Amount (PKR)", '<input name="amount" type="number" min="1" step="1" required>')}
      ${field("Due date", '<input name="dueDate" type="date" value="' + PortalUI.escape(PortalUI.today()) + '" required>')}
      ${field("Status", '<select name="status" required><option>Unpaid</option><option>Paid</option></select>')}
      <div class="form-actions"><button class="button button-primary" type="submit">${PortalParent.icon("wallet", 18)}<span>Save invoice</span></button></div></form></section><section class="panel table-panel"><div class="panel-heading"><div><p class="eyebrow">Account records</p><h2>Family invoices</h2></div></div><div class="table-scroll"><table><thead><tr><th scope="col">Invoice</th><th scope="col">Student</th><th scope="col">Amount</th><th scope="col">Due date</th><th scope="col">Status</th></tr></thead><tbody>${rows || '<tr><td colspan="5">No invoices yet.</td></tr>'}</tbody></table></div></section></div>`;
  }

  function circularsView(data) {
    var rows = data.circulars.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).map(function (item) {
      return "<tr><td>" + PortalUI.escape(item.title) + "</td><td>" + PortalUI.escape(item.type) + "</td><td>" + PortalUI.escape(PortalUI.date(item.date)) + "</td><td>" + PortalUI.escape(item.body) + "</td></tr>";
    }).join("");
    return `<section class="page-intro"><div><p class="eyebrow">School communication</p><h1>Circulars & events</h1><p>Publish updates for every family and review what has already been shared.</p></div></section><div class="admin-form-grid admin-communication-grid"><section class="panel form-panel"><div class="panel-heading"><div><p class="eyebrow">New announcement</p><h2>Publish an update</h2></div></div><form id="circular-form" class="portal-form">
      ${field("Type", '<select name="type" required><option>Circular</option><option>Event</option></select>')}
      ${field("Date", '<input name="date" type="date" value="' + PortalUI.escape(PortalUI.today()) + '" required>')}
      ${field("Title", '<input name="title" type="text" maxlength="120" required placeholder="Add a clear subject">')}
      ${field("Details", '<textarea name="body" rows="5" maxlength="1200" required placeholder="Write the information families need to know."></textarea>')}
      <div class="form-actions"><button class="button button-primary" type="submit">${PortalParent.icon("notice", 18)}<span>Publish update</span></button></div></form></section><section class="panel table-panel"><div class="panel-heading"><div><p class="eyebrow">Published updates</p><h2>School bulletin</h2></div></div><div class="table-scroll"><table><thead><tr><th scope="col">Title</th><th scope="col">Type</th><th scope="col">Date</th><th scope="col">Details</th></tr></thead><tbody>${rows || '<tr><td colspan="4">No updates have been published.</td></tr>'}</tbody></table></div></section></div>`;
  }

  function shell(config) {
    var sideTasks = config.tabs.map(function (item) {
      return '<button class="admin-side-link' + (config.selected === item[0] ? " is-active" : "") + '" type="button" role="tab" aria-label="' + PortalUI.escape(item[1]) + '" title="' + PortalUI.escape(item[1]) + '" aria-selected="' + (config.selected === item[0]) + '" data-' + config.role + '-tab="' + item[0] + '"><span>' + PortalParent.icon(item[2], 22) + '</span><span>' + PortalUI.escape(item[1]) + "</span></button>";
    }).join("");
    var menu = '<div class="account-menu-wrap"><button class="account-avatar" type="button" data-account-toggle aria-expanded="false" aria-label="Open account menu">' + PortalUI.escape(config.initials) + '</button><div class="account-menu" data-account-menu><div class="account-menu-heading"><strong>' + PortalUI.escape(config.name) + '</strong><small>' + PortalUI.escape(config.designation) + '</small></div>' + config.roleActions + config.adminActions + '<button type="button" data-action="logout">' + PortalParent.icon("logout", 17) + '<span>Sign out</span></button></div></div>';
    return '<div class="portal-shell admin-shell ' + config.role + '-shell"><header class="topbar"><button class="icon-button mobile-menu-button" type="button" data-action="mobile-menu" aria-label="Open navigation">' + PortalParent.icon("menu") + '</button><a class="brand" href="#' + config.role + '" aria-label="SEDNA home"><span class="brand-mark">' + PortalParent.brandMark(44) + '</span><span class="brand-text"><strong>SEDNA</strong><small>' + PortalUI.escape(config.headerLabel) + '</small></span></a><div class="topbar-actions">' + menu + '</div></header><div class="sidebar-backdrop" data-action="close-mobile-menu" aria-hidden="true"></div><div class="portal-layout admin-layout"><aside class="sidebar admin-sidebar" id="portal-sidebar" aria-label="' + PortalUI.escape(config.name + " workspace navigation") + '"><button class="sidebar-close icon-button" type="button" data-action="close-mobile-menu" aria-label="Close navigation">' + PortalParent.icon("x", 18) + '</button><div class="staff-chip" tabindex="0" aria-label="' + PortalUI.escape(config.name + ", " + config.designation) + '"><span class="avatar">' + PortalUI.escape(config.initials) + '</span><span><strong>' + PortalUI.escape(config.name) + '</strong><small>' + PortalUI.escape(config.designation) + '</small></span></div><nav class="admin-side-nav" role="tablist" aria-label="' + PortalUI.escape(config.navLabel) + '">' + sideTasks + '</nav><div class="sidebar-footer" aria-label="Live updates enabled"><span class="school-dot" aria-hidden="true"></span><span>Live updates enabled</span></div></aside><main class="admin-main" id="portal-content" tabindex="-1">' + config.content + '<footer class="portal-footer content-footer"><span>SEDNA</span>' + config.footerAction + '<span>Signed in as ' + PortalUI.escape(config.email) + '</span></footer></main></div></div>';
  }

  function teacherContent(data, activeTab, activeClassId) {
    var tabs = [["classes", "My classes", "users"], ["homework", "Homework", "file"], ["attendance", "Attendance", "check"], ["results", "Marks & results", "chart"]];
    var selected = tabs.some(function (item) { return item[0] === activeTab; }) ? activeTab : "classes";
    var classes = data.classes.filter(function (clazz) { return clazz.teacher === TEACHER_NAME; });
    var selectedClass = classes.find(function (clazz) { return clazz.id === activeClassId; }) || classes[0];
    var classList = classOptions(data, selectedClass ? selectedClass.id : "", TEACHER_NAME);
    var body = selected === "classes" ? classDashboard(data, activeClassId) :
      selected === "homework" ? homeworkForm(classList) :
      selected === "attendance" ? attendanceForm(data, classList, selectedClass ? selectedClass.id : "") : resultsForm(data, classList, selectedClass ? selectedClass.id : "");
    var heading = selected === "classes" ? "My classes" : selected === "homework" ? "Homework" : selected === "attendance" ? "Attendance" : "Marks & results";
    var description = selected === "classes" ? "Assigned subjects, student rosters, and class activity" : "Saved to an assigned class and synced with families";
    return '<section class="page-intro"><div><p class="eyebrow">Teaching workspace</p><h1>' + heading + '</h1><p>' + description + '</p></div></section><section class="admin-tab-panel" role="tabpanel">' + body + '</section>';
  }

  function teacherRenderContent(data, activeTab, activeClassId) {
    return teacherContent(data, activeTab, activeClassId) + '<footer class="portal-footer content-footer"><span>SEDNA</span><span>Signed in as ' + PortalUI.escape(TEACHER_EMAIL) + '</span></footer>';
  }

  function teacherRender(data, activeTab, activeClassId) {
    var tabs = [["classes", "My classes", "users"], ["homework", "Homework", "file"], ["attendance", "Attendance", "check"], ["results", "Marks & results", "chart"]];
    var selected = tabs.some(function (item) { return item[0] === activeTab; }) ? activeTab : "classes";
    return shell({
      role: "teacher",
      selected: selected,
      tabs: tabs,
      name: TEACHER_NAME,
      designation: "Teacher",
      initials: "SM",
      headerLabel: "Teacher workspace",
      navLabel: "Teaching tasks",
      roleActions: '<button type="button" data-action="switch-role" data-role="admin">' + PortalParent.icon("users", 17) + "<span>Switch to School Admin</span></button><button type=\"button\" data-action=\"switch-role\" data-role=\"parent\">" + PortalParent.icon("users", 17) + "<span>Switch to Parent</span></button>",
      adminActions: "",
      content: teacherContent(data, selected, activeClassId),
      footerAction: "",
      email: TEACHER_EMAIL
    });
  }

  function adminContent(data, activeTab) {
    var tabs = [["overview", "Overview", "chart"], ["billing", "Billing", "wallet"], ["circulars", "Circulars & events", "notice"]];
    var selected = tabs.some(function (item) { return item[0] === activeTab; }) ? activeTab : "overview";
    return selected === "overview" ? adminDashboard(data) : selected === "billing" ? billingView(data) : circularsView(data);
  }

  function adminRenderContent(data, activeTab) {
    return adminContent(data, activeTab) + '<footer class="portal-footer content-footer"><span>SEDNA</span><button class="footer-reset" type="button" data-action="reset">Reset Data</button><span>Signed in as ' + PortalUI.escape(ADMIN_EMAIL) + '</span></footer>';
  }

  function adminRender(data, activeTab) {
    var tabs = [["overview", "Overview", "chart"], ["billing", "Billing", "wallet"], ["circulars", "Circulars & events", "notice"]];
    var selected = tabs.some(function (item) { return item[0] === activeTab; }) ? activeTab : "overview";
    var roleActions = '<button type="button" data-action="switch-role" data-role="teacher">' + PortalParent.icon("book", 17) + "<span>Switch to Teacher</span></button><button type=\"button\" data-action=\"switch-role\" data-role=\"parent\">" + PortalParent.icon("users", 17) + "<span>Switch to Parent</span></button>";
    return shell({
      role: "admin",
      selected: selected,
      tabs: tabs,
      name: ADMIN_NAME,
      designation: "School Administrator",
      initials: "BA",
      headerLabel: "Administration",
      navLabel: "Administration tasks",
      roleActions: roleActions,
      adminActions: '<button type="button" data-action="reset">' + PortalParent.icon("arrow", 17) + "<span>Restore starter data</span></button>",
      content: adminContent(data, selected),
      footerAction: '<button class="footer-reset" type="button" data-action="reset">Reset Data</button>',
      email: ADMIN_EMAIL
    });
  }

  window.PortalTeacher = { name: TEACHER_NAME, email: TEACHER_EMAIL, render: teacherRender, renderContent: teacherRenderContent };
  window.PortalAdmin = { render: adminRender, renderContent: adminRenderContent };
}());