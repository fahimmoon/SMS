(function () {
  "use strict";

  var manageSubtab = "students";
  var editingEntity = null;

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

  function studentOptions(data, selectedStudentId) {
    return (data.children || []).map(function (student) {
      return '<option value="' + PortalUI.escape(student.id) + '"' + (student.id === selectedStudentId ? " selected" : "") + ">" + PortalUI.escape(student.name + " · " + student.grade + " · Section " + student.section) + "</option>";
    }).join("");
  }

  function parentOptions(data, selectedParentId) {
    var parents = Array.isArray(data.parents) && data.parents.length ? data.parents : (data.parent ? [data.parent] : []);
    return parents.map(function (parent) {
      return '<option value="' + PortalUI.escape(parent.id) + '"' + (parent.id === selectedParentId ? " selected" : "") + ">" + PortalUI.escape(parent.name + " (" + parent.email + ")") + "</option>";
    }).join("");
  }

  function teacherOptions(data, selectedTeacherName) {
    var teachers = Array.isArray(data.teachers) && data.teachers.length ? data.teachers : [{ id: "teacher-1", name: "Ms. Sana Malik", subjectSpecialty: "Mathematics" }];
    return teachers.map(function (teacher) {
      return '<option value="' + PortalUI.escape(teacher.name) + '"' + (teacher.name === selectedTeacherName ? " selected" : "") + ">" + PortalUI.escape(teacher.name + (teacher.subjectSpecialty ? " · " + teacher.subjectSpecialty : "")) + "</option>";
    }).join("");
  }

  function classLabel(data, clazz) {
    var students = classStudents(data, clazz);
    var first = students[0];
    var gradeLabel = clazz.className || (first ? first.grade : "");
    var sectionLabel = clazz.section || (first ? first.section : "");
    return (gradeLabel ? gradeLabel + (sectionLabel ? " · Section " + sectionLabel : "") + " · " : "") + clazz.subject + " (" + students.length + ")";
  }

  function classOptions(data, selectedClassId, teacherName) {
    return (data.classes || []).filter(function (clazz) {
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
    if (name.indexOf("math") !== -1) return "calculator";
    if (name.indexOf("science") !== -1) return "science";
    if (name.indexOf("urdu") !== -1 || name.indexOf("english") !== -1) return "book";
    return "file";
  }

  function initials(name) {
    return String(name || "ST").split(/\s+/).filter(Boolean).map(function (p) { return p.charAt(0); }).join("").slice(0, 2).toUpperCase();
  }

  function field(label, control, hint) {
    return '<div class="field"><label>' + label + control + (hint ? '<small class="field-hint">' + hint + "</small>" : "") + "</label></div>";
  }

  var DEFAULT_TEACHER_NAME = "Ms. Sana Malik";
  var DEFAULT_TEACHER_EMAIL = "sana.malik@sedna.edu";
  var ADMIN_NAME = "Bilal Ahmed";
  var ADMIN_EMAIL = "bilal.ahmed@sedna.edu";

  function resolveTeacher(data, activeTeacher) {
    if (activeTeacher && activeTeacher.name) return activeTeacher;
    var first = (data.teachers || []).find(function (t) { return t.name === DEFAULT_TEACHER_NAME; }) || (data.teachers || [])[0];
    return first ? { name: first.name, email: first.email, id: first.id } : { name: DEFAULT_TEACHER_NAME, email: DEFAULT_TEACHER_EMAIL, id: "teacher-1" };
  }

  function classDashboard(data, activeClassId, teacherInfo) {
    var teacherName = teacherInfo.name;
    var classes = data.classes.filter(function (clazz) { return clazz.teacher === teacherName; });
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
    var filter = '<section class="admin-class-toolbar"><div><p class="eyebrow">Teaching workload</p><h2>Class activity</h2><p>Review subject progress or open a class action</p></div><label class="admin-class-filter"><span>Show class</span><select data-teacher-class aria-label="Filter your classes"><option value="">All my classes</option>' + classOptions(data, activeClassId, teacherName) + "</select></label></section>";
    var cards = visibleClasses.map(function (clazz) {
      var students = classStudents(data, clazz);
      var student = students[0];
      var assignments = data.homework.filter(function (item) { return item.classId === clazz.id; });
      var pending = assignments.filter(function (item) { return item.status === "Pending"; }).length;
      var attendance = data.attendance.filter(function (item) { return item.classId === clazz.id; });
      var attended = attendance.filter(function (item) { return item.status === "Present" || item.status === "Late"; }).length;
      var attendancePercent = attendance.length ? Math.round(attended / attendance.length * 100) : null;
      var latestResult = data.results.slice().reverse().find(function (item) { return item.classId === clazz.id; });
      var lastAttendance = attendance.slice().sort(function (a, b) { return String(b.date || "").localeCompare(String(a.date || "")); })[0];
      var studentPills = students.length
        ? '<div class="admin-roster-pills" aria-label="Enrolled students">' + students.map(function (item) {
          return '<span class="roster-pill"><span class="roster-pill-initials" aria-hidden="true">' + PortalUI.escape(initials(item.name)) + '</span><span>' + PortalUI.escape(item.name) + '</span></span>';
        }).join("") + '</div>'
        : '<p class="admin-class-student">No students in this class</p>';
      var latestAttendance = lastAttendance ? lastAttendance.status + " · " + PortalUI.date(lastAttendance.date) : "Not recorded yet";
      var resultLabel = latestResult ? latestResult.grade + " · " + latestResult.marks + "/" + latestResult.total : "No results yet";
      var classData = 'data-class-id="' + PortalUI.escape(clazz.id) + '"';
      var eyebrowText = (clazz.className || (student ? student.grade : "Class")) + (clazz.section || (student ? student.section : "") ? " · Section " + (clazz.section || student.section) : "");
      return '<article class="admin-class-card subject-tone-' + subjectTone(clazz.subject) + '"><div class="card-banner"><div class="admin-class-card-heading"><span class="admin-class-icon">' + PortalParent.icon(subjectIcon(clazz.subject), 20) + '</span><div><p class="eyebrow">' + PortalUI.escape(eyebrowText) + '</p><h3>' + PortalUI.escape(clazz.subject) + '</h3></div><span class="count-pill">' + students.length + '</span></div></div><div class="admin-class-body">' + studentPills + '<p class="admin-class-schedule">' + PortalParent.icon("clock", 15) + '<span>' + PortalUI.escape(clazz.schedule || "Schedule not set") + '</span></p><dl class="admin-class-stats"><div><dt>Homework</dt><dd>' + assignments.length + (pending ? '<small>' + pending + " pending</small>" : '<small>Up to date</small>') + '</dd></div><div><dt>Attendance</dt><dd>' + (attendancePercent === null ? "—" : attendancePercent + "%") + '<small>' + PortalUI.escape(latestAttendance) + '</small></dd></div><div><dt>Latest result</dt><dd>' + PortalUI.escape(resultLabel) + '</dd></div></dl><div class="admin-class-actions"><button class="button button-primary button-small" type="button" data-teacher-tab="homework" ' + classData + ' aria-label="Add homework for ' + PortalUI.escape(clazz.subject) + ' class">Add homework</button><button class="button button-secondary button-small" type="button" data-teacher-tab="attendance" ' + classData + ' aria-label="Take attendance for ' + PortalUI.escape(clazz.subject) + ' class">Take attendance</button><button class="button button-quiet button-small" type="button" data-teacher-tab="results" ' + classData + ' aria-label="Add result for ' + PortalUI.escape(clazz.subject) + ' class">Add result</button></div></div></article>';
    }).join("");
    var empty = '<div class="empty-state"><p>No classes assigned yet</p></div>';
    var teacherMessages = (Array.isArray(data.messages) ? data.messages : []).filter(function (msg) {
      return !msg.teacher || msg.teacher === teacherName || classes.some(function (clazz) { return clazz.id === msg.classId; });
    });
    var inboxHtml = teacherMessages.length
      ? '<section class="panel teacher-inbox-panel"><div class="panel-heading"><div><p class="eyebrow">Family communication</p><h2>Parent messages <span class="count-pill">' + teacherMessages.length + '</span></h2></div></div><div class="message-list">' + teacherMessages.slice(0, 6).map(function (msg) {
        var stu = data.children.find(function (child) { return child.id === msg.studentId; });
        return '<article class="message-row"><div class="message-row-head"><strong>' + PortalUI.escape(msg.subject) + '</strong><small>' + PortalUI.escape(PortalUI.dateTime(msg.sentAt)) + '</small></div><p>' + PortalUI.escape(msg.body) + '</p><small class="message-meta">' + PortalUI.escape(stu ? stu.name + " · " + stu.grade + " · Section " + stu.section : "Parent message") + '</small></article>';
      }).join("") + '</div></section>'
      : "";
    return filter + '<section class="admin-class-summary" aria-label="Your teaching summary"><article><span>Assigned classes</span><strong>' + visibleClasses.length + '</strong></article><article><span>Students marked today</span><strong>' + markedToday + " / " + rosterSize + '</strong></article><article><span>Pending homework</span><strong>' + pendingHomework + '</strong></article></section><div class="admin-class-grid">' + (cards || empty) + "</div>" + inboxHtml;
  }

  function homeworkForm(data, classList, teacherInfo) {
    var classes = data.classes.filter(function (clazz) { return clazz.teacher === teacherInfo.name; });
    var classIds = classes.map(function (clazz) { return clazz.id; });
    var tomorrowDate = new Date(PortalUI.today() + "T12:00:00Z");
    tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
    var defaultDue = tomorrowDate.toISOString().slice(0, 10);
    var uploaded = data.homework.filter(function (item) { return classIds.indexOf(item.classId) !== -1; }).slice().sort(function (a, b) {
      return String(b.uploadedAt || "").localeCompare(String(a.uploadedAt || "")) || String(a.dueDate || "").localeCompare(String(b.dueDate || ""));
    });
    var hwRows = uploaded.map(function (item) {
      var clazz = classes.find(function (c) { return c.id === item.classId; });
      var submitted = item.status === "Submitted";
      return '<tr><td><strong>' + PortalUI.escape(item.title) + '</strong>' + (item.fileName ? '<small class="table-subline">' + PortalUI.escape(item.fileName) + '</small>' : "") + '</td><td>' + PortalUI.escape(clazz ? clazz.subject : "Class") + '</td><td>' + PortalUI.escape(PortalUI.date(item.dueDate)) + '</td><td><span class="status-badge ' + (submitted ? "status-paid" : "status-late") + '">' + PortalParent.icon(submitted ? "checkCircle" : "clock", 14) + (submitted ? "Submitted" : "Pending") + '</span></td></tr>';
    }).join("");
    return '<section class="panel form-panel"><div class="panel-heading"><div><p class="eyebrow">Class assignment</p><h2>Upload homework</h2><p>All linked parents in the selected class receive an automatic notification upon save</p></div></div><form id="homework-form" class="portal-form" method="post" novalidate><div class="form-error-banner" data-form-error="homework-form" role="alert" hidden></div>' +
      field("Class", '<select name="classId" required>' + classList + "</select>") +
      field("Assignment title", '<input name="title" type="text" maxlength="120" required autocomplete="off" placeholder="For example, Chapter 4 exercises">') +
      field("Instructions (optional)", '<textarea name="description" rows="3" maxlength="600" placeholder="Add page numbers, submission notes, or exercise instructions"></textarea>') +
      field("Due date", '<input name="dueDate" type="date" value="' + PortalUI.escape(defaultDue) + '" required>') +
      field("Attachment (optional)", '<input name="file" type="file" accept=".pdf,.txt,.png,.jpg,.jpeg,.doc,.docx">', "Upload a file (up to 1 MB) — stored with preview data for the parent portal") +
      field("Or attach a sample worksheet (optional)", '<select name="sampleFile"><option value="">No sample file</option><option value="sample-math-worksheet.txt">sample-math-worksheet.txt (Practice sheet)</option><option value="sample-science-notes.txt">sample-science-notes.txt (Lab notes)</option></select>', "Used only if no file is chosen above") +
      '<div class="form-actions"><button class="button button-primary" type="submit">' + PortalParent.icon("upload", 18) + "<span>Save homework & notify parents</span></button></div></form></section>" +
      '<section class="panel table-panel attendance-history-panel"><div class="panel-heading"><div><p class="eyebrow">Published assignments</p><h2>Recent homework log</h2><p>Live submission status synced with families</p></div><span class="count-pill">' + uploaded.length + '</span></div><div class="table-scroll"><table><thead><tr><th scope="col">Assignment</th><th scope="col">Subject</th><th scope="col">Due date</th><th scope="col">Status</th></tr></thead><tbody>' + (hwRows || '<tr><td colspan="4">No homework uploaded yet</td></tr>') + '</tbody></table></div></section>';
  }

  function attendanceForm(data, classList, selectedClassId, teacherInfo) {
    var classes = data.classes.filter(function (clazz) { return clazz.teacher === teacherInfo.name; });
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
        return '<tr><th scope="row"><span class="attendance-student-name">' + PortalUI.escape(student.name) + '</span><small>' + PortalUI.escape(studentDetail) + '</small></th><td><select class="attendance-status-select" name="attendance-' + PortalUI.escape(student.id) + '" data-attendance-student="' + PortalUI.escape(student.id) + '" aria-label="Attendance status for ' + PortalUI.escape(student.name) + '" required' + disabled + '><option value=""' + (status ? "" : " selected") + '>Select status</option><option value="Present"' + (status === "Present" ? " selected" : "") + '>Present</option><option value="Absent"' + (status === "Absent" ? " selected" : "") + '>Absent</option><option value="Late"' + (status === "Late" ? " selected" : "") + '>Late</option><option value="Leave"' + (status === "Leave" ? " selected" : "") + '>Leave</option></select></td></tr>';
      }).join("");
      return '<section class="attendance-roster"' + (hidden ? " hidden" : "") + ' data-class-roster="' + PortalUI.escape(clazz.id) + '"><div class="attendance-roster-heading"><div><p class="eyebrow">Class register</p><h3>' + PortalUI.escape(clazz.subject) + '</h3></div><span class="count-pill">' + students.length + ' students</span></div><div class="table-scroll"><table class="attendance-register"><thead><tr><th scope="col">Student</th><th scope="col">Attendance status</th></tr></thead><tbody>' + (rows || '<tr><td colspan="2">No students are enrolled in this class</td></tr>') + '</tbody></table></div></section>';
    }).join("");
    var history = attendanceHistory(data, classes, selectedClassId);
    return '<section class="panel form-panel attendance-panel"><div class="panel-heading"><div><p class="eyebrow">Daily class register</p><h2>Take attendance</h2><p>Select a class and school date, then record Present, Absent, Late, or Leave for each student</p></div></div><form id="attendance-form" class="portal-form" method="post"><div class="attendance-controls">' +
      field("Class", '<select name="classId" data-attendance-class required>' + classList + "</select>") +
      field("Attendance date", '<input name="date" type="date" value="' + PortalUI.escape(date) + '" required>', '<span data-attendance-weekday>' + PortalUI.escape(PortalUI.weekday(date)) + '</span>') +
      '<button class="button button-secondary mark-all-present" type="button" data-mark-all-present>' + PortalParent.icon("checkCircle", 17) + '<span>Mark all present</span></button></div><div class="attendance-rosters">' + rosters + '</div><div class="form-actions"><button class="button button-primary" type="submit">' + PortalParent.icon("calendarCheck", 18) + '<span>Save class attendance</span></button></div></form></section>' +
      history;
  }

  function attendanceHistory(data, classes, selectedClassId) {
    var sections = classes.map(function (clazz) {
      var records = data.attendance.filter(function (record) { return record.classId === clazz.id; }).slice().sort(function (a, b) {
        return String(b.date || "").localeCompare(String(a.date || "")) || String(a.studentId || "").localeCompare(String(b.studentId || ""));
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
          var status = ["Present", "Absent", "Late", "Leave"].indexOf(record.status) >= 0 ? record.status : "Present";
          return '<td><span class="status-badge status-' + status.toLowerCase() + '">' + PortalUI.escape(status) + "</span></td>";
        }).join("");
        return '<tr><th scope="row">' + PortalUI.escape(student.name) + "</th>" + statuses + "</tr>";
      }).join("");
      var hidden = clazz.id !== selectedClassId;
      return '<section class="attendance-history-class"' + (hidden ? " hidden" : "") + ' data-attendance-history-class="' + PortalUI.escape(clazz.id) + '"><div class="table-scroll"><table class="attendance-history-grid"><thead><tr><th scope="col">Student</th>' + (dateHeaders || '<th scope="col">No saved dates</th>') + "</tr></thead><tbody>" + (rows || '<tr><td colspan="2">No students are enrolled in this class</td></tr>') + "</tbody></table></div></section>";
    }).join("");
    return '<section class="panel table-panel attendance-history-panel"><div class="panel-heading"><div><p class="eyebrow">Saved class records</p><h2>Attendance history</h2><p>Rows show students and columns show dates, newest first</p></div></div>' + (sections || '<div class="empty-state"><p>No assigned class records available</p></div>') + "</section>";
  }

  function resultsForm(data, classList, selectedClassId, teacherName) {
    var classes = data.classes.filter(function (clazz) { return !teacherName || clazz.teacher === teacherName; });
    var rosters = classes.map(function (clazz) {
      var students = classStudents(data, clazz);
      var hidden = clazz.id !== selectedClassId;
      var rows = students.map(function (student) {
        var detail = [student.grade, student.section ? "Section " + student.section : "", student.rollNumber ? "Roll " + student.rollNumber : ""].filter(Boolean).join(" · ");
        var disabled = hidden ? " disabled" : "";
        return '<tr><th scope="row"><span class="attendance-student-name">' + PortalUI.escape(student.name) + '</span><small>' + PortalUI.escape(detail) + '</small></th><td><input name="marks-' + PortalUI.escape(student.id) + '" type="number" min="0" max="100" step="1" data-result-marks="' + PortalUI.escape(student.id) + '" aria-label="Marks earned by ' + PortalUI.escape(student.name) + '" placeholder="0–100" required' + disabled + '><small class="field-error" data-field-error="marks-' + PortalUI.escape(student.id) + '" hidden></small></td><td><input name="total-' + PortalUI.escape(student.id) + '" type="number" min="1" max="100" step="1" value="100" data-result-total="' + PortalUI.escape(student.id) + '" aria-label="Total marks for ' + PortalUI.escape(student.name) + '" required' + disabled + '></td></tr>';
      }).join("");
      return '<section class="results-class-roster"' + (hidden ? " hidden" : "") + ' data-results-roster="' + PortalUI.escape(clazz.id) + '"><div class="attendance-roster-heading"><div><p class="eyebrow">Class results</p><h3>' + PortalUI.escape(clazz.subject + " · " + (clazz.className || "")) + '</h3></div><span class="count-pill">' + students.length + ' students</span></div><div class="table-scroll"><table class="results-roster-register"><thead><tr><th scope="col">Student</th><th scope="col">Marks earned (0–100)</th><th scope="col">Total marks</th></tr></thead><tbody>' + (rows || '<tr><td colspan="3">No students are enrolled in this class</td></tr>') + '</tbody></table></div></section>';
    }).join("");
    return '<section class="panel form-panel results-panel"><div class="panel-heading"><div><p class="eyebrow">Assessment results</p><h2>Record class marks</h2><p>Enter marks between 0 and 100 for each enrolled student — grades calculate automatically</p></div></div><form id="results-form" class="portal-form" method="post" novalidate><div class="form-error-banner" data-form-error="results-form" role="alert" hidden></div><div class="results-controls">' +
      field("Class / subject", '<select name="classId" required>' + classList + "</select>") +
      field("Assessment / term", '<input name="term" type="text" maxlength="80" required placeholder="For example, Midterm 2">') +
      '</div><div class="results-rosters">' + rosters + '</div><div class="form-actions"><button class="button button-primary" type="submit" data-results-submit>' + PortalParent.icon("award", 18) + "<span>Save class results</span></button></div></form></section>" +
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
      return '<section class="results-history-class"' + (hidden ? " hidden" : "") + ' data-results-history-class="' + PortalUI.escape(clazz.id) + '"><div class="table-scroll"><table><thead><tr><th scope="col">Student</th><th scope="col">Assessment / term</th><th scope="col">Marks</th><th scope="col">Grade</th><th scope="col">Recorded</th></tr></thead><tbody>' + (rows || '<tr><td colspan="5">No results saved for this class yet</td></tr>') + "</tbody></table></div></section>";
    }).join("");
    return '<section class="panel table-panel results-history-panel"><div class="panel-heading"><div><p class="eyebrow">Saved class records</p><h2>Results history</h2><p>Assessments recorded for the selected subject class</p></div></div>' + (sections || '<div class="empty-state"><p>No class records available</p></div>') + "</section>";
  }

  function dashboardMetric(label, value, detail, icon, tone, action, actionLabel) {
    return '<article class="kpi-card ' + tone + '"><div class="kpi-top"><span>' + label + '</span><span class="kpi-icon">' + PortalParent.icon(icon, 18) + '</span></div><p class="kpi-value">' + value + '</p><p class="kpi-foot">' + detail + '</p>' + (action ? '<div class="kpi-actions"><button class="text-button" type="button" data-admin-tab="' + action + '">' + actionLabel + " " + PortalParent.icon("arrow", 15) + "</button></div>" : "") + "</article>";
  }

  function adminDashboard(data) {
    var today = PortalUI.today();
    var billedTotal = 0;
    var paidTotal = 0;
    var balanceTotal = 0;
    var openCount = 0;
    (data.billing || []).forEach(function (bill) {
      var due = window.PortalData.feeDue(bill);
      var paid = window.PortalData.feePaid(bill);
      var bal = window.PortalData.feeBalance(bill);
      billedTotal += due;
      paidTotal += paid;
      balanceTotal += bal;
      if (bal > 0) openCount += 1;
    });
    var collectedPct = billedTotal > 0 ? Math.round(paidTotal / billedTotal * 100) : 0;
    var upcomingEvent = (data.circulars || []).filter(function (item) { return item.type === "Event" && item.date && item.date >= today; }).sort(function (a, b) { return String(a.date || "").localeCompare(String(b.date || "")); })[0];
    var eventDate = upcomingEvent ? new Date(upcomingEvent.date + "T12:00:00") : null;
    var eventDay = eventDate && !isNaN(eventDate.getTime()) ? String(eventDate.getDate()) : "";
    var eventMon = eventDate && !isNaN(eventDate.getTime()) ? new Intl.DateTimeFormat("en-PK", { month: "short" }).format(eventDate) : "";
    var metrics = '<section class="kpi-grid admin-kpi-grid" aria-label="School overview">' +
      dashboardMetric("Enrolled students", data.children.length, (data.parents || []).length + " parent accounts · " + (data.teachers || []).length + " teachers", "users", "attendance-card", "manage", "Manage records") +
      dashboardMetric("Subject classes", data.classes.length, "Across active grades and sections", "book", "result-card", "manage", "Manage classes") +
      dashboardMetric("Remaining dues", PortalUI.escape(PortalUI.money(balanceTotal)), openCount + " open invoice" + (openCount === 1 ? "" : "s") + " awaiting settlement", "wallet", "billing-card" + (balanceTotal > 0 ? " has-balance" : ""), "billing", "Review invoices") +
      '<article class="kpi-card event-card"><div class="kpi-top"><span>Upcoming event</span><span class="kpi-icon">' + PortalParent.icon("calendarStar", 18) + '</span></div><div class="kpi-event-wrap">' + (eventDay ? '<div class="date-leaf" aria-hidden="true"><span class="date-leaf-month">' + PortalUI.escape(eventMon) + '</span><strong>' + PortalUI.escape(eventDay) + '</strong></div>' : "") + '<div class="kpi-event-body"><p class="kpi-event">' + PortalUI.escape(upcomingEvent ? upcomingEvent.title : "No upcoming event") + '</p><p class="kpi-foot">' + PortalUI.escape(upcomingEvent ? [PortalUI.date(upcomingEvent.date), upcomingEvent.time, upcomingEvent.location].filter(Boolean).join(" · ") : "Publish an event for families") + '</p></div></div><div class="kpi-actions"><button class="text-button" type="button" data-admin-tab="circulars">Manage updates ' + PortalParent.icon("arrow", 15) + '</button></div></article></section>';
    var collectionPanel = '<section class="panel collection-panel"><div class="panel-heading"><div><p class="eyebrow">Fee collection</p><h2>Term 2 billing standing</h2></div><button class="text-button" type="button" data-admin-tab="billing">Open billing ' + PortalParent.icon("arrow", 15) + '</button></div><div class="collection-bar-wrap"><div class="collection-stats"><span><strong>' + collectedPct + '%</strong> collected (' + PortalUI.escape(PortalUI.money(paidTotal)) + ')</span><span>' + PortalUI.escape(PortalUI.money(balanceTotal)) + ' remaining</span></div><div class="collection-track" role="progressbar" aria-valuenow="' + collectedPct + '" aria-valuemin="0" aria-valuemax="100" aria-label="Fee collection progress"><span class="collection-fill" style="width:' + collectedPct + '%"></span></div></div></section>';
    var directory = data.classes.map(function (clazz) {
      var students = classStudents(data, clazz);
      var first = students[0];
      var pills = students.map(function (student) {
        return '<span class="roster-pill"><span>' + PortalUI.escape(student.name) + '</span></span>';
      }).join("");
      var label = (clazz.className || (first ? first.grade : "Class")) + (clazz.section || (first ? first.section : "") ? " · Section " + (clazz.section || first.section) : "");
      return '<tr><td><div class="dir-section"><strong>' + PortalUI.escape(label) + '</strong><small class="table-subline">' + PortalUI.escape(clazz.academicYear || "2026-2027") + '</small><div class="admin-roster-pills">' + (pills || '<span>No students</span>') + '</div></div></td><td><strong>' + PortalUI.escape(clazz.subject) + '</strong><small class="dir-count">' + students.length + ' students</small></td><td>' + PortalUI.escape(clazz.teacher || "Unassigned") + '</td><td class="dir-schedule">' + PortalUI.escape(clazz.schedule || "Not set") + '</td></tr>';
    }).join("");
    return '<section class="page-intro"><div><p class="eyebrow">School administration</p><h1>School overview</h1><p>School-wide billing, users, communication, and class rosters</p></div><span class="term-pill">Term 2 · 2026–27</span></section>' + metrics + collectionPanel + '<section class="panel table-panel admin-directory"><div class="panel-heading"><div><p class="eyebrow">Academic structure</p><h2>Class & teacher directory</h2><p>Subject ownership and student sections across SEDNA</p></div><button class="text-button" type="button" data-admin-tab="manage">Manage directory ' + PortalParent.icon("arrow", 15) + '</button></div><div class="table-scroll"><table><thead><tr><th scope="col">Grade / section</th><th scope="col">Subject</th><th scope="col">Teacher</th><th scope="col">Schedule</th></tr></thead><tbody>' + (directory || '<tr><td colspan="4">No classes added</td></tr>') + "</tbody></table></div></section>";
  }

  function manageUsersClassesView(data) {
    var subtabs = [
      ["students", "Students (" + (data.children || []).length + ")"],
      ["teachers", "Teachers (" + (data.teachers || []).length + ")"],
      ["parents", "Parents (" + (data.parents || []).length + ")"],
      ["classes", "Classes (" + (data.classes || []).length + ")"],
      ["links", "Parent-child links (" + (data.parentStudents || []).length + ")"]
    ];
    var subtabBar = '<div class="subtabs" role="tablist" aria-label="Manage school records">' + subtabs.map(function (item) {
      var active = manageSubtab === item[0];
      return '<button type="button" class="subtab' + (active ? " is-active" : "") + '" role="tab" aria-selected="' + active + '" data-admin-subtab="' + item[0] + '">' + PortalUI.escape(item[1]) + "</button>";
    }).join("") + "</div>";

    var editItem = editingEntity && editingEntity.type === manageSubtab ? editingEntity : null;
    var body = "";

    if (manageSubtab === "students") {
      var sEdit = editItem ? data.children.find(function (row) { return row.id === editItem.id; }) : null;
      var sRows = (data.children || []).map(function (stu) {
        var linkedParents = (data.parentStudents || []).filter(function (row) { return row.studentId === stu.id; }).map(function (row) {
          var p = (data.parents || []).find(function (item) { return item.id === row.parentId; });
          return p ? p.name + " (" + row.relationship + ")" : "";
        }).filter(Boolean);
        return '<tr><td><strong>' + PortalUI.escape(stu.name) + '</strong><small class="table-subline">Roll ' + PortalUI.escape(stu.rollNumber || "—") + '</small></td><td>' + PortalUI.escape(stu.grade + " · Sec " + stu.section) + '</td><td>' + PortalUI.escape(stu.dateOfBirth ? PortalUI.date(stu.dateOfBirth) : "—") + '</td><td>' + PortalUI.escape(linkedParents.join(", ") || "Unlinked") + '</td><td class="table-action-cell"><div class="row-actions"><button class="button button-quiet button-small" type="button" data-action="edit-record" data-record-type="students" data-record-id="' + PortalUI.escape(stu.id) + '">' + PortalParent.icon("edit", 14) + '<span>Edit</span></button><button class="button button-quiet button-small button-danger-text" type="button" data-action="confirm-delete" data-record-type="student" data-record-id="' + PortalUI.escape(stu.id) + '" data-record-label="' + PortalUI.escape(stu.name + " (Roll " + (stu.rollNumber || "—") + ")") + '">' + PortalParent.icon("trash", 14) + '<span>Delete</span></button></div></td></tr>';
      }).join("");
      body = '<div class="admin-form-grid"><section class="panel form-panel"><div class="panel-heading"><div><p class="eyebrow">Student record (FR1)</p><h2>' + (sEdit ? "Edit student" : "Add student") + '</h2></div>' + (sEdit ? '<button class="button button-quiet button-small" type="button" data-action="cancel-edit">Cancel</button>' : "") + '</div><form id="student-crud-form" class="portal-form" method="post" novalidate><div class="form-error-banner" data-form-error="student-crud-form" role="alert" hidden></div><input type="hidden" name="recordId" value="' + PortalUI.escape(sEdit ? sEdit.id : "") + '">' +
        field("Full name", '<input name="name" type="text" maxlength="100" required value="' + PortalUI.escape(sEdit ? sEdit.name : "") + '" placeholder="For example, Bilal Tariq">') +
        '<div class="form-grid">' +
        field("Grade", '<input name="grade" type="text" maxlength="30" required value="' + PortalUI.escape(sEdit ? sEdit.grade : "Grade 5") + '" placeholder="Grade 5">') +
        field("Section", '<input name="section" type="text" maxlength="10" required value="' + PortalUI.escape(sEdit ? sEdit.section : "A") + '" placeholder="A">') +
        field("Roll number", '<input name="rollNumber" type="text" maxlength="30" required value="' + PortalUI.escape(sEdit ? sEdit.rollNumber : "") + '" placeholder="05-012">') +
        field("Date of birth", '<input name="dateOfBirth" type="date" required value="' + PortalUI.escape(sEdit ? sEdit.dateOfBirth || "2015-05-01" : "2015-05-01") + '">') +
        "</div>" +
        (!sEdit ? '<div class="form-grid">' + field("Link to parent", '<select name="parentId">' + parentOptions(data, data.parents && data.parents[0] ? data.parents[0].id : "") + "</select>") + field("Relationship", '<select name="relationship"><option>Mother</option><option>Father</option><option>Guardian</option></select>') + "</div>" : "") +
        '<div class="form-actions"><button class="button button-primary" type="submit">' + PortalParent.icon(sEdit ? "check" : "plus", 17) + "<span>" + (sEdit ? "Save student changes" : "Add student") + "</span></button></div></form></section>" +
        '<section class="panel table-panel"><div class="panel-heading"><div><p class="eyebrow">Directory</p><h2>Enrolled students</h2></div><span class="count-pill">' + (data.children || []).length + '</span></div><div class="table-scroll"><table><thead><tr><th scope="col">Student</th><th scope="col">Class</th><th scope="col">Birth date</th><th scope="col">Linked parent</th><th scope="col">Actions</th></tr></thead><tbody>' + (sRows || '<tr><td colspan="5">No students registered</td></tr>') + "</tbody></table></div></section></div>";
    } else if (manageSubtab === "teachers") {
      var tEdit = editItem ? (data.teachers || []).find(function (row) { return row.id === editItem.id; }) : null;
      var tRows = (data.teachers || []).map(function (teacher) {
        var classCount = (data.classes || []).filter(function (c) { return c.teacher === teacher.name; }).length;
        return '<tr><td><strong>' + PortalUI.escape(teacher.name) + '</strong><small class="table-subline">' + PortalUI.escape(teacher.email || "—") + '</small></td><td>' + PortalUI.escape(teacher.subjectSpecialty || "General") + '</td><td>' + classCount + '</td><td class="table-action-cell"><div class="row-actions"><button class="button button-quiet button-small" type="button" data-action="edit-record" data-record-type="teachers" data-record-id="' + PortalUI.escape(teacher.id) + '">' + PortalParent.icon("edit", 14) + '<span>Edit</span></button><button class="button button-quiet button-small button-danger-text" type="button" data-action="confirm-delete" data-record-type="teacher" data-record-id="' + PortalUI.escape(teacher.id) + '" data-record-label="' + PortalUI.escape(teacher.name) + '">' + PortalParent.icon("trash", 14) + '<span>Delete</span></button></div></td></tr>';
      }).join("");
      body = '<div class="admin-form-grid"><section class="panel form-panel"><div class="panel-heading"><div><p class="eyebrow">Faculty record (FR1)</p><h2>' + (tEdit ? "Edit teacher" : "Add teacher") + '</h2></div>' + (tEdit ? '<button class="button button-quiet button-small" type="button" data-action="cancel-edit">Cancel</button>' : "") + '</div><form id="teacher-crud-form" class="portal-form" method="post" novalidate><div class="form-error-banner" data-form-error="teacher-crud-form" role="alert" hidden></div><input type="hidden" name="recordId" value="' + PortalUI.escape(tEdit ? tEdit.id : "") + '">' +
        field("Full name", '<input name="name" type="text" maxlength="100" required value="' + PortalUI.escape(tEdit ? tEdit.name : "") + '" placeholder="For example, Ms. Nadia Karim">') +
        field("School email", '<input name="email" type="email" maxlength="120" required value="' + PortalUI.escape(tEdit ? tEdit.email : "") + '" placeholder="nadia.karim@sedna.edu">') +
        field("Subject specialty", '<input name="subjectSpecialty" type="text" maxlength="80" required value="' + PortalUI.escape(tEdit ? tEdit.subjectSpecialty : "") + '" placeholder="Mathematics">') +
        field(tEdit ? "New password (optional)" : "Account password", '<input name="password" type="password" minlength="4" maxlength="64"' + (tEdit ? ' placeholder="Leave blank to keep current"' : ' value="sedna123" required') + '>', "Stored with salted password hash (FR9)") +
        '<div class="form-actions"><button class="button button-primary" type="submit">' + PortalParent.icon(tEdit ? "check" : "plus", 17) + "<span>" + (tEdit ? "Save teacher changes" : "Add teacher") + "</span></button></div></form></section>" +
        '<section class="panel table-panel"><div class="panel-heading"><div><p class="eyebrow">Faculty directory</p><h2>Teachers</h2></div><span class="count-pill">' + (data.teachers || []).length + '</span></div><div class="table-scroll"><table><thead><tr><th scope="col">Teacher</th><th scope="col">Specialty</th><th scope="col">Classes</th><th scope="col">Actions</th></tr></thead><tbody>' + (tRows || '<tr><td colspan="4">No teachers registered</td></tr>') + "</tbody></table></div></section></div>";
    } else if (manageSubtab === "parents") {
      var pEdit = editItem ? (data.parents || []).find(function (row) { return row.id === editItem.id; }) : null;
      var pRows = (data.parents || []).map(function (parent) {
        var kids = PortalParent.linkedChildren(data, parent.id);
        return '<tr><td><strong>' + PortalUI.escape(parent.name) + '</strong><small class="table-subline">' + PortalUI.escape(parent.email) + '</small></td><td>' + PortalUI.escape(parent.phone || "—") + '</td><td>' + PortalUI.escape(kids.map(function (k) { return k.name; }).join(", ") || "No linked children") + '</td><td class="table-action-cell"><div class="row-actions"><button class="button button-quiet button-small" type="button" data-action="edit-record" data-record-type="parents" data-record-id="' + PortalUI.escape(parent.id) + '">' + PortalParent.icon("edit", 14) + '<span>Edit</span></button><button class="button button-quiet button-small button-danger-text" type="button" data-action="confirm-delete" data-record-type="parent" data-record-id="' + PortalUI.escape(parent.id) + '" data-record-label="' + PortalUI.escape(parent.name) + '">' + PortalParent.icon("trash", 14) + '<span>Delete</span></button></div></td></tr>';
      }).join("");
      body = '<div class="admin-form-grid"><section class="panel form-panel"><div class="panel-heading"><div><p class="eyebrow">Family account (FR1)</p><h2>' + (pEdit ? "Edit parent" : "Add parent") + '</h2></div>' + (pEdit ? '<button class="button button-quiet button-small" type="button" data-action="cancel-edit">Cancel</button>' : "") + '</div><form id="parent-crud-form" class="portal-form" method="post" novalidate><div class="form-error-banner" data-form-error="parent-crud-form" role="alert" hidden></div><input type="hidden" name="recordId" value="' + PortalUI.escape(pEdit ? pEdit.id : "") + '">' +
        field("Full name", '<input name="name" type="text" maxlength="100" required value="' + PortalUI.escape(pEdit ? pEdit.name : "") + '" placeholder="For example, Kamran Siddiqui">') +
        field("Email address", '<input name="email" type="email" maxlength="120" required value="' + PortalUI.escape(pEdit ? pEdit.email : "") + '" placeholder="kamran.siddiqui@sedna.edu">') +
        field("Phone number", '<input name="phone" type="text" maxlength="25" required value="' + PortalUI.escape(pEdit ? pEdit.phone : "") + '" placeholder="+92 300 5550144">') +
        field(pEdit ? "New password (optional)" : "Account password", '<input name="password" type="password" minlength="4" maxlength="64"' + (pEdit ? ' placeholder="Leave blank to keep current"' : ' value="sedna123" required') + '>', "Stored with salted password hash (FR9)") +
        '<div class="form-actions"><button class="button button-primary" type="submit">' + PortalParent.icon(pEdit ? "check" : "plus", 17) + "<span>" + (pEdit ? "Save parent changes" : "Add parent") + "</span></button></div></form></section>" +
        '<section class="panel table-panel"><div class="panel-heading"><div><p class="eyebrow">Family directory</p><h2>Parent accounts</h2></div><span class="count-pill">' + (data.parents || []).length + '</span></div><div class="table-scroll"><table><thead><tr><th scope="col">Parent</th><th scope="col">Phone</th><th scope="col">Linked children</th><th scope="col">Actions</th></tr></thead><tbody>' + (pRows || '<tr><td colspan="4">No parent accounts</td></tr>') + "</tbody></table></div></section></div>";
    } else if (manageSubtab === "classes") {
      var cEdit = editItem ? (data.classes || []).find(function (row) { return row.id === editItem.id; }) : null;
      var editStudentIds = cEdit ? classStudentIds(cEdit) : [];
      var rosterChecks = (data.children || []).map(function (stu) {
        var checked = editStudentIds.indexOf(stu.id) !== -1 ? " checked" : "";
        return '<label class="roster-check"><input type="checkbox" name="studentIds" value="' + PortalUI.escape(stu.id) + '"' + checked + '><span>' + PortalUI.escape(stu.name + " (" + stu.grade + " " + stu.section + ")") + "</span></label>";
      }).join("");
      var cRows = (data.classes || []).map(function (clazz) {
        var students = classStudents(data, clazz);
        return '<tr><td><strong>' + PortalUI.escape((clazz.className || "Grade") + " · Section " + (clazz.section || "A")) + '</strong><small class="table-subline">' + PortalUI.escape(clazz.academicYear || "2026-2027") + '</small></td><td><strong>' + PortalUI.escape(clazz.subject) + '</strong><small class="table-subline">' + PortalUI.escape(clazz.schedule || "Schedule TBD") + '</small></td><td>' + PortalUI.escape(clazz.teacher || "Unassigned") + '</td><td>' + students.length + '</td><td class="table-action-cell"><div class="row-actions"><button class="button button-quiet button-small" type="button" data-action="edit-record" data-record-type="classes" data-record-id="' + PortalUI.escape(clazz.id) + '">' + PortalParent.icon("edit", 14) + '<span>Edit</span></button><button class="button button-quiet button-small button-danger-text" type="button" data-action="confirm-delete" data-record-type="class" data-record-id="' + PortalUI.escape(clazz.id) + '" data-record-label="' + PortalUI.escape((clazz.className || "") + " " + (clazz.section || "") + " · " + clazz.subject) + '">' + PortalParent.icon("trash", 14) + '<span>Delete</span></button></div></td></tr>';
      }).join("");
      body = '<div class="admin-form-grid"><section class="panel form-panel"><div class="panel-heading"><div><p class="eyebrow">Academic class (FR1 / TC-03)</p><h2>' + (cEdit ? "Edit class" : "Add class") + '</h2></div>' + (cEdit ? '<button class="button button-quiet button-small" type="button" data-action="cancel-edit">Cancel</button>' : "") + '</div><form id="class-crud-form" class="portal-form" method="post" novalidate><div class="form-error-banner" data-form-error="class-crud-form" role="alert" hidden></div><input type="hidden" name="recordId" value="' + PortalUI.escape(cEdit ? cEdit.id : "") + '">' +
        '<div class="form-grid">' +
        field("Grade / class name", '<input name="className" type="text" maxlength="50" required value="' + PortalUI.escape(cEdit ? cEdit.className || "" : "") + '" placeholder="For example, Grade 5">') +
        field("Section", '<input name="section" type="text" maxlength="10" required value="' + PortalUI.escape(cEdit ? cEdit.section || "A" : "A") + '" placeholder="A">') +
        field("Academic year", '<input name="academicYear" type="text" maxlength="15" required value="' + PortalUI.escape(cEdit ? cEdit.academicYear || "2026-2027" : "2026-2027") + '" placeholder="2026-2027">') +
        field("Subject", '<input name="subject" type="text" maxlength="60" required value="' + PortalUI.escape(cEdit ? cEdit.subject : "") + '" placeholder="Computer Science">') +
        "</div>" +
        field("Assigned teacher", '<select name="teacher" required>' + teacherOptions(data, cEdit ? cEdit.teacher : "") + "</select>") +
        field("Schedule", '<input name="schedule" type="text" maxlength="80" value="' + PortalUI.escape(cEdit ? cEdit.schedule || "" : "") + '" placeholder="Mon, Wed · 10:00 AM">') +
        '<div class="field"><span class="field-group-label">Enrolled students</span><div class="roster-check-grid">' + rosterChecks + "</div></div>" +
        '<div class="form-actions"><button class="button button-primary" type="submit">' + PortalParent.icon(cEdit ? "check" : "plus", 17) + "<span>" + (cEdit ? "Save class changes" : "Add class") + "</span></button></div></form></section>" +
        '<section class="panel table-panel"><div class="panel-heading"><div><p class="eyebrow">Academic directory</p><h2>Active classes</h2></div><span class="count-pill">' + (data.classes || []).length + '</span></div><div class="table-scroll"><table><thead><tr><th scope="col">Grade / section</th><th scope="col">Subject</th><th scope="col">Teacher</th><th scope="col">Students</th><th scope="col">Actions</th></tr></thead><tbody>' + (cRows || '<tr><td colspan="5">No classes created</td></tr>') + "</tbody></table></div></section></div>";
    } else {
      var lRows = (data.parentStudents || []).map(function (link) {
        var parent = (data.parents || []).find(function (p) { return p.id === link.parentId; });
        var stu = (data.children || []).find(function (s) { return s.id === link.studentId; });
        return '<tr><td><strong>' + PortalUI.escape(parent ? parent.name : link.parentId) + '</strong><small class="table-subline">' + PortalUI.escape(parent ? parent.email : "") + '</small></td><td><strong>' + PortalUI.escape(stu ? stu.name : link.studentId) + '</strong><small class="table-subline">' + PortalUI.escape(stu ? stu.grade + " · Section " + stu.section : "") + '</small></td><td>' + PortalUI.escape(link.relationship || "Guardian") + '</td><td class="table-action-cell"><button class="button button-quiet button-small button-danger-text" type="button" data-action="unlink-parent-student" data-parent-id="' + PortalUI.escape(link.parentId) + '" data-student-id="' + PortalUI.escape(link.studentId) + '">' + PortalParent.icon("x", 14) + '<span>Unlink</span></button></td></tr>';
      }).join("");
      body = '<div class="admin-form-grid"><section class="panel form-panel"><div class="panel-heading"><div><p class="eyebrow">Multi-child linking (FR2 / UC-03)</p><h2>Link parent to student</h2><p>Link multiple children to one parent account</p></div></div><form id="parent-link-form" class="portal-form" method="post" novalidate><div class="form-error-banner" data-form-error="parent-link-form" role="alert" hidden></div>' +
        field("Parent account", '<select name="parentId" required>' + parentOptions(data, data.parents && data.parents[0] ? data.parents[0].id : "") + "</select>") +
        field("Student", '<select name="studentId" required>' + studentOptions(data, data.children && data.children[0] ? data.children[0].id : "") + "</select>") +
        field("Relationship", '<select name="relationship" required><option>Mother</option><option>Father</option><option>Guardian</option></select>') +
        '<div class="form-actions"><button class="button button-primary" type="submit">' + PortalParent.icon("link", 17) + "<span>Link student to parent</span></button></div></form></section>" +
        '<section class="panel table-panel"><div class="panel-heading"><div><p class="eyebrow">PARENT_STUDENT records</p><h2>Active family links</h2></div><span class="count-pill">' + (data.parentStudents || []).length + '</span></div><div class="table-scroll"><table><thead><tr><th scope="col">Parent</th><th scope="col">Student</th><th scope="col">Relationship</th><th scope="col">Action</th></tr></thead><tbody>' + (lRows || '<tr><td colspan="4">No parent-child links yet</td></tr>') + "</tbody></table></div></section></div>";
    }

    return '<section class="page-intro"><div><p class="eyebrow">Administration (FR1 · FR2)</p><h1>Users & classes</h1><p>Add, edit, delete, and link students, teachers, parents, and academic classes</p></div></section>' + subtabBar + body;
  }

  function adminResultsView(data, selectedClassId) {
    var firstClass = (data.classes || []).find(function (c) { return c.id === selectedClassId; }) || (data.classes || [])[0];
    var activeId = firstClass ? firstClass.id : "";
    var classList = classOptions(data, activeId, "");
    return '<section class="page-intro"><div><p class="eyebrow">Academic records (FR5 · UC-07)</p><h1>Student results</h1><p>Record and review assessment marks across all SEDNA classes</p></div></section>' + resultsForm(data, classList, activeId, "");
  }

  function billingView(data) {
    var todayKey = PortalUI.today();
    var students = studentOptions(data, data.children[0] ? data.children[0].id : "");
    var rows = (data.billing || []).slice().sort(function (a, b) { return String(b.dueDate || "").localeCompare(String(a.dueDate || "")); }).map(function (bill) {
      var student = data.children.find(function (item) { return item.id === bill.studentId; });
      var due = window.PortalData.feeDue(bill);
      var paidAmt = window.PortalData.feePaid(bill);
      var balance = window.PortalData.feeBalance(bill);
      var status = window.PortalData.computeFeeStatus(bill, todayKey);
      return "<tr><td><strong>" + PortalUI.escape(bill.title) + "</strong></td><td>" + PortalUI.escape(student ? student.name : "Student unavailable") + '</td><td class="money">' + PortalUI.escape(PortalUI.money(due)) + '</td><td class="money">' + PortalUI.escape(PortalUI.money(paidAmt)) + '</td><td class="money">' + PortalUI.escape(PortalUI.money(balance)) + '</td><td>' + PortalParent.statusBadge(status) + '</td><td class="table-action-cell">' + (balance > 0 ? '<form class="inline-payment-form" method="post" data-inline-payment-form data-bill-id="' + PortalUI.escape(bill.id) + '" novalidate><input class="inline-payment-input" name="amount" type="number" min="1" max="' + balance + '" step="1" value="' + balance + '" aria-label="Payment amount in PKR for ' + PortalUI.escape(bill.title) + '" required><button class="button button-secondary button-small" type="submit">Record payment</button></form>' : '<span class="paid-note">Cleared</span>') + "</td></tr>";
    }).join("");
    return `<section class="page-intro"><div><p class="eyebrow">Finance office (FR3 · UC-04)</p><h1>Billing & invoices</h1><p>Create school invoices, record full or partial payments, and track overdue dues</p></div></section><div class="admin-form-grid admin-finance-grid"><section class="panel form-panel"><div class="panel-heading"><div><p class="eyebrow">New fee challan</p><h2>Create invoice</h2><p>Amounts in Pakistani rupees (PKR)</p></div></div><form id="billing-form" class="portal-form" method="post" novalidate><div class="form-error-banner" data-form-error="billing-form" role="alert" hidden></div>
      ${field("Student", '<select name="studentId" required>' + students + "</select>")}
      ${field("Invoice title", '<input name="title" type="text" maxlength="100" required placeholder="For example, January tuition fee">')}
      <div class="form-grid">
        ${field("Amount due (PKR)", '<input name="amount" type="number" min="1" step="1" required placeholder="12500">')}
        ${field("Initial paid (PKR)", '<input name="amountPaid" type="number" min="0" step="1" value="0">')}
      </div>
      ${field("Due date", '<input name="dueDate" type="date" value="' + PortalUI.escape(todayKey) + '" required>')}
      <div class="form-actions"><button class="button button-primary" type="submit">${PortalParent.icon("wallet", 18)}<span>Save invoice</span></button></div></form></section><section class="panel table-panel"><div class="panel-heading"><div><p class="eyebrow">FeeRecord lifecycle</p><h2>Family invoices</h2><p>Unpaid, Partial, Overdue, and Paid states update automatically</p></div></div><div class="table-scroll"><table><thead><tr><th scope="col">Invoice</th><th scope="col">Student</th><th scope="col">Billed</th><th scope="col">Paid</th><th scope="col">Balance</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead><tbody>${rows || '<tr><td colspan="7">No invoices yet</td></tr>'}</tbody></table></div></section></div>`;
  }

  function circularsView(data) {
    var rows = (data.circulars || []).slice().sort(function (a, b) { return String(b.date || "").localeCompare(String(a.date || "")); }).map(function (item) {
      var eventMeta = [item.time, item.location].filter(Boolean).join(" · ");
      return "<tr><td><strong>" + PortalUI.escape(item.title) + "</strong>" + (eventMeta ? '<small class="table-subline">' + PortalUI.escape(eventMeta) + "</small>" : "") + '</td><td><span class="type-label' + (item.type === "Event" ? " is-event" : "") + '">' + PortalUI.escape(item.type || "Circular") + "</span></td><td>" + PortalUI.escape(PortalUI.date(item.date)) + "</td><td>" + PortalUI.escape(item.body) + '</td><td class="table-action-cell"><button class="button button-quiet button-small button-danger-text" type="button" data-action="confirm-delete" data-record-type="circular" data-record-id="' + PortalUI.escape(item.id) + '" data-record-label="' + PortalUI.escape(item.title) + '">' + PortalParent.icon("trash", 14) + "<span>Delete</span></button></td></tr>";
    }).join("");
    return `<section class="page-intro"><div><p class="eyebrow">School communication (FR8 · UC-05)</p><h1>Circulars & events</h1><p>Publish updates for families and review shared notices</p></div></section><div class="admin-form-grid admin-communication-grid"><section class="panel form-panel"><div class="panel-heading"><div><p class="eyebrow">New announcement</p><h2>Publish an update</h2></div></div><form id="circular-form" class="portal-form" method="post" novalidate><div class="form-error-banner" data-form-error="circular-form" role="alert" hidden></div>
      <div class="form-grid">
        ${field("Type", '<select name="type" data-circular-type required><option value="Circular">Circular</option><option value="Event">Event</option></select>')}
        ${field("Date", '<input name="date" type="date" value="' + PortalUI.escape(PortalUI.today()) + '" required>')}
      </div>
      <div class="form-grid" data-event-meta-fields hidden>
        ${field("Event time (optional)", '<input name="time" type="text" maxlength="40" placeholder="For example, 10:00 AM">')}
        ${field("Location (optional)", '<input name="location" type="text" maxlength="80" placeholder="For example, Main Hall">')}
      </div>
      ${field("Title", '<input name="title" type="text" maxlength="120" required placeholder="Add a clear subject">')}
      ${field("Details", '<textarea name="body" rows="4" maxlength="1200" required placeholder="Write the information families need to know"></textarea>')}
      <div class="form-actions"><button class="button button-primary" type="submit">${PortalParent.icon("notice", 18)}<span>Publish update</span></button></div></form></section><section class="panel table-panel"><div class="panel-heading"><div><p class="eyebrow">Published updates</p><h2>School bulletin</h2></div><span class="count-pill">${(data.circulars || []).length}</span></div><div class="table-scroll"><table class="circulars-table"><thead><tr><th scope="col">Title</th><th scope="col">Type</th><th scope="col">Date</th><th scope="col">Details</th><th scope="col">Action</th></tr></thead><tbody>${rows || '<tr><td colspan="5">No updates published</td></tr>'}</tbody></table></div></section></div>`;
  }

  function shell(config) {
    var sideTasks = config.tabs.map(function (item) {
      return '<button class="admin-side-link' + (config.selected === item[0] ? " is-active" : "") + '" type="button" role="tab" aria-label="' + PortalUI.escape(item[1]) + '" title="' + PortalUI.escape(item[1]) + '" aria-selected="' + (config.selected === item[0]) + '" data-' + config.role + '-tab="' + item[0] + '"><span>' + PortalParent.icon(item[2], 22) + '</span><span>' + PortalUI.escape(item[1]) + "</span></button>";
    }).join("");
    var menu = '<div class="account-menu-wrap"><button class="account-avatar" type="button" data-account-toggle aria-expanded="false" aria-label="Open account menu">' + PortalUI.escape(config.initials) + '</button><div class="account-menu" data-account-menu><div class="account-menu-heading"><strong>' + PortalUI.escape(config.name) + '</strong><small>' + PortalUI.escape(config.designation) + '</small></div>' + config.roleActions + config.adminActions + '<button type="button" data-action="logout">' + PortalParent.icon("logout", 17) + '<span>Sign out</span></button></div></div>';
    return '<div class="portal-shell admin-shell ' + config.role + '-shell"><header class="topbar"><button class="icon-button mobile-menu-button" type="button" data-action="mobile-menu" aria-label="Open navigation">' + PortalParent.icon("menu") + '</button><a class="brand" href="#' + config.role + '" aria-label="SEDNA home"><span class="brand-mark">' + PortalParent.brandMark(44) + '</span><span class="brand-text"><strong>SEDNA</strong><small>' + PortalUI.escape(config.headerLabel) + '</small></span></a><div class="topbar-actions">' + menu + '</div></header><div class="sidebar-backdrop" data-action="close-mobile-menu" aria-hidden="true"></div><div class="portal-layout admin-layout"><aside class="sidebar admin-sidebar" id="portal-sidebar" aria-label="' + PortalUI.escape(config.name + " workspace navigation") + '"><button class="sidebar-close icon-button" type="button" data-action="close-mobile-menu" aria-label="Close navigation">' + PortalParent.icon("x", 18) + '</button><div class="staff-chip" tabindex="0" aria-label="' + PortalUI.escape(config.name + ", " + config.designation) + '"><span class="avatar">' + PortalUI.escape(config.initials) + '</span><span><strong>' + PortalUI.escape(config.name) + '</strong><small>' + PortalUI.escape(config.designation) + '</small></span></div><nav class="admin-side-nav" role="tablist" aria-label="' + PortalUI.escape(config.navLabel) + '">' + sideTasks + '</nav><div class="sidebar-footer" aria-label="Live updates enabled"><span class="school-dot" aria-hidden="true"></span><span>Live updates enabled</span></div></aside><main class="admin-main" id="portal-content" tabindex="-1">' + config.content + '<footer class="portal-footer content-footer"><span>SEDNA</span>' + config.footerAction + '<span>Signed in as ' + PortalUI.escape(config.email) + '</span></footer></main></div></div>';
  }

  function teacherContent(data, activeTab, activeClassId, activeTeacher) {
    var teacherInfo = resolveTeacher(data, activeTeacher);
    var tabs = [["classes", "My classes", "graduation"], ["homework", "Homework", "upload"], ["attendance", "Attendance", "calendarCheck"], ["results", "Marks & results", "award"]];
    var selected = tabs.some(function (item) { return item[0] === activeTab; }) ? activeTab : "classes";
    var classes = data.classes.filter(function (clazz) { return clazz.teacher === teacherInfo.name; });
    var selectedClass = classes.find(function (clazz) { return clazz.id === activeClassId; }) || classes[0];
    var classList = classOptions(data, selectedClass ? selectedClass.id : "", teacherInfo.name);
    var body = selected === "classes" ? classDashboard(data, activeClassId, teacherInfo) :
      selected === "homework" ? homeworkForm(data, classList, teacherInfo) :
      selected === "attendance" ? attendanceForm(data, classList, selectedClass ? selectedClass.id : "", teacherInfo) :
      resultsForm(data, classList, selectedClass ? selectedClass.id : "", teacherInfo.name);
    var heading = selected === "classes" ? "My classes" : selected === "homework" ? "Homework" : selected === "attendance" ? "Attendance" : "Marks & results";
    var description = selected === "classes" ? "Assigned subjects, student rosters, and class activity" : "Saved to an assigned class and synced with families";
    return '<section class="page-intro"><div><p class="eyebrow">Teaching workspace</p><h1>' + heading + '</h1><p>' + description + '</p></div></section><section class="admin-tab-panel" role="tabpanel">' + body + '</section>';
  }

  function teacherRenderContent(data, activeTab, activeClassId, activeTeacher) {
    var teacherInfo = resolveTeacher(data, activeTeacher);
    return teacherContent(data, activeTab, activeClassId, teacherInfo) + '<footer class="portal-footer content-footer"><span>SEDNA</span><span>Signed in as ' + PortalUI.escape(teacherInfo.email) + '</span></footer>';
  }

  function teacherRender(data, activeTab, activeClassId, activeTeacher) {
    var teacherInfo = resolveTeacher(data, activeTeacher);
    var tabs = [["classes", "My classes", "graduation"], ["homework", "Homework", "upload"], ["attendance", "Attendance", "calendarCheck"], ["results", "Marks & results", "award"]];
    var selected = tabs.some(function (item) { return item[0] === activeTab; }) ? activeTab : "classes";
    var otherTeachers = (Array.isArray(data.teachers) ? data.teachers : []).filter(function (t) { return t.id !== teacherInfo.id; });
    var teacherSwitchItems = otherTeachers.map(function (t) {
      return '<button type="button" data-action="switch-teacher" data-teacher-id="' + PortalUI.escape(t.id) + '">' + PortalParent.icon("graduation", 17) + "<span>Switch to " + PortalUI.escape(t.name) + "</span></button>";
    }).join("");
    return shell({
      role: "teacher",
      selected: selected,
      tabs: tabs,
      name: teacherInfo.name,
      designation: "Teacher",
      initials: initials(teacherInfo.name),
      headerLabel: "Teacher workspace",
      navLabel: "Teaching tasks",
      roleActions: teacherSwitchItems + '<button type="button" data-action="switch-role" data-role="admin">' + PortalParent.icon("shield", 17) + "<span>Switch to School Admin</span></button><button type=\"button\" data-action=\"switch-role\" data-role=\"parent\">" + PortalParent.icon("users", 17) + "<span>Switch to Parent</span></button>",
      adminActions: "",
      content: teacherContent(data, selected, activeClassId, teacherInfo),
      footerAction: "",
      email: teacherInfo.email
    });
  }

  function adminContent(data, activeTab, activeClassId) {
    var tabs = [["overview", "Overview", "chart"], ["manage", "Users & classes", "users"], ["results", "Results", "award"], ["billing", "Billing", "wallet"], ["circulars", "Circulars & events", "notice"]];
    var selected = tabs.some(function (item) { return item[0] === activeTab; }) ? activeTab : "overview";
    return selected === "overview" ? adminDashboard(data)
      : selected === "manage" ? manageUsersClassesView(data)
      : selected === "results" ? adminResultsView(data, activeClassId)
      : selected === "billing" ? billingView(data)
      : circularsView(data);
  }

  function adminRenderContent(data, activeTab, activeClassId) {
    return adminContent(data, activeTab, activeClassId) + '<footer class="portal-footer content-footer"><span>SEDNA</span><button class="footer-reset" type="button" data-action="reset">Reset Data</button><span>Signed in as ' + PortalUI.escape(ADMIN_EMAIL) + '</span></footer>';
  }

  function adminRender(data, activeTab, activeClassId) {
    var tabs = [["overview", "Overview", "chart"], ["manage", "Users & classes", "users"], ["results", "Results", "award"], ["billing", "Billing", "wallet"], ["circulars", "Circulars & events", "notice"]];
    var selected = tabs.some(function (item) { return item[0] === activeTab; }) ? activeTab : "overview";
    var roleActions = '<button type="button" data-action="switch-role" data-role="teacher">' + PortalParent.icon("graduation", 17) + "<span>Switch to Teacher</span></button><button type=\"button\" data-action=\"switch-role\" data-role=\"parent\">" + PortalParent.icon("users", 17) + "<span>Switch to Parent</span></button>";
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
      adminActions: '<button type="button" data-action="reset">' + PortalParent.icon("refresh", 17) + "<span>Restore starter data</span></button>",
      content: adminContent(data, selected, activeClassId),
      footerAction: '<button class="footer-reset" type="button" data-action="reset">Reset Data</button>',
      email: ADMIN_EMAIL
    });
  }

  window.PortalTeacher = {
    name: DEFAULT_TEACHER_NAME,
    email: DEFAULT_TEACHER_EMAIL,
    render: teacherRender,
    renderContent: teacherRenderContent
  };
  window.PortalAdmin = {
    render: adminRender,
    renderContent: adminRenderContent,
    getManageSubtab: function () { return manageSubtab; },
    setManageSubtab: function (value) {
      manageSubtab = ["students", "teachers", "parents", "classes", "links"].indexOf(value) >= 0 ? value : "students";
      editingEntity = null;
    },
    setEditing: function (type, id) {
      editingEntity = type && id ? { type: type, id: id } : null;
    },
    clearEditing: function () { editingEntity = null; }
  };
}());
