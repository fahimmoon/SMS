(function () {
  "use strict";

  function dateOffset(days) {
    var parts = new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    var values = {};
    parts.forEach(function (part) { if (part.type !== "literal") values[part.type] = part.value; });
    return new Date(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day) + days)).toISOString().slice(0, 10);
  }

  function mixHash(input) {
    var h1 = 0x811c9dc5;
    var h2 = 0x01000193;
    for (var i = 0; i < input.length; i += 1) {
      var code = input.charCodeAt(i);
      h1 ^= code;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= (code + i);
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
    return ("00000000" + h1.toString(16)).slice(-8) + ("00000000" + h2.toString(16)).slice(-8);
  }

  function hashPassword(raw, salt) {
    var cleanSalt = String(salt || "sedna2026").replace(/\$/g, "");
    var digest = mixHash(cleanSalt + ":" + String(raw || "") + ":sedna-sms");
    digest = mixHash(digest + ":" + cleanSalt);
    return "sedna$v1$" + cleanSalt + "$" + digest;
  }

  function verifyPassword(raw, storedHash) {
    if (!storedHash || typeof storedHash !== "string") return false;
    var parts = storedHash.split("$");
    if (parts.length !== 4 || parts[0] !== "sedna" || parts[1] !== "v1") return false;
    return hashPassword(raw, parts[2]) === storedHash;
  }

  function feeDue(bill) {
    if (!bill) return 0;
    var raw = bill.amountDue != null ? Number(bill.amountDue) : Number(bill.amount || 0);
    return isFinite(raw) && raw > 0 ? raw : 0;
  }

  function feePaid(bill) {
    if (!bill) return 0;
    if (bill.amountPaid != null && isFinite(Number(bill.amountPaid))) {
      return Math.max(0, Math.min(feeDue(bill), Number(bill.amountPaid)));
    }
    return bill.status === "Paid" ? feeDue(bill) : 0;
  }

  function feeBalance(bill) {
    return Math.max(0, feeDue(bill) - feePaid(bill));
  }

  function computeFeeStatus(bill, todayIso) {
    var due = feeDue(bill);
    var paid = feePaid(bill);
    var balance = Math.max(0, due - paid);
    var todayKey = todayIso || dateOffset(0);
    if (balance <= 0) return "Paid";
    if (bill && bill.dueDate && String(bill.dueDate) < String(todayKey)) return "Overdue";
    if (paid > 0) return "Partial";
    return "Unpaid";
  }

  function createStarterData() {
    var defaultPass = "sedna123";
    var users = [
      { id: "user-parent-1", fullName: "Ayesha Khan", email: "ayesha.khan@sedna.edu", passwordHash: hashPassword(defaultPass, "p1"), role: "parent", createdAt: dateOffset(-90) },
      { id: "user-parent-2", fullName: "Tariq Raza", email: "tariq.raza@sedna.edu", passwordHash: hashPassword(defaultPass, "p2"), role: "parent", createdAt: dateOffset(-85) },
      { id: "user-teacher-1", fullName: "Ms. Sana Malik", email: "sana.malik@sedna.edu", passwordHash: hashPassword(defaultPass, "t1"), role: "teacher", createdAt: dateOffset(-120) },
      { id: "user-teacher-2", fullName: "Mr. Bilal Ahmed", email: "bilal.teacher@sedna.edu", passwordHash: hashPassword(defaultPass, "t2"), role: "teacher", createdAt: dateOffset(-110) },
      { id: "user-teacher-3", fullName: "Ms. Hira Shah", email: "hira.shah@sedna.edu", passwordHash: hashPassword(defaultPass, "t3"), role: "teacher", createdAt: dateOffset(-105) },
      { id: "user-teacher-4", fullName: "Ms. Nida Hassan", email: "nida.hassan@sedna.edu", passwordHash: hashPassword(defaultPass, "t4"), role: "teacher", createdAt: dateOffset(-100) },
      { id: "user-teacher-5", fullName: "Mr. Usman Raza", email: "usman.raza@sedna.edu", passwordHash: hashPassword(defaultPass, "t5"), role: "teacher", createdAt: dateOffset(-95) },
      { id: "user-admin-1", fullName: "Bilal Ahmed", email: "bilal.ahmed@sedna.edu", passwordHash: hashPassword(defaultPass, "a1"), role: "admin", createdAt: dateOffset(-180) }
    ];
    var parents = [
      { id: "parent-1", userId: "user-parent-1", name: "Ayesha Khan", email: "ayesha.khan@sedna.edu", phone: "+92 300 5550101" },
      { id: "parent-2", userId: "user-parent-2", name: "Tariq Raza", email: "tariq.raza@sedna.edu", phone: "+92 321 5550199" }
    ];
    var teachers = [
      { id: "teacher-1", userId: "user-teacher-1", name: "Ms. Sana Malik", email: "sana.malik@sedna.edu", subjectSpecialty: "Mathematics" },
      { id: "teacher-2", userId: "user-teacher-2", name: "Mr. Bilal Ahmed", email: "bilal.teacher@sedna.edu", subjectSpecialty: "English" },
      { id: "teacher-3", userId: "user-teacher-3", name: "Ms. Hira Shah", email: "hira.shah@sedna.edu", subjectSpecialty: "Science" },
      { id: "teacher-4", userId: "user-teacher-4", name: "Ms. Nida Hassan", email: "nida.hassan@sedna.edu", subjectSpecialty: "Urdu" },
      { id: "teacher-5", userId: "user-teacher-5", name: "Mr. Usman Raza", email: "usman.raza@sedna.edu", subjectSpecialty: "General Science" }
    ];
    return {
      schemaVersion: 8,
      parent: { id: "parent-1", userId: "user-parent-1", name: "Ayesha Khan", email: "ayesha.khan@sedna.edu", phone: "+92 300 5550101" },
      users: users,
      parents: parents,
      teachers: teachers,
      parentStudents: [
        { parentId: "parent-1", studentId: "student-1", relationship: "Mother" },
        { parentId: "parent-1", studentId: "student-2", relationship: "Mother" },
        { parentId: "parent-2", studentId: "student-3", relationship: "Father" },
        { parentId: "parent-2", studentId: "student-4", relationship: "Father" },
        { parentId: "parent-2", studentId: "student-5", relationship: "Guardian" },
        { parentId: "parent-2", studentId: "student-6", relationship: "Guardian" }
      ],
      children: [
        { id: "student-1", parentId: "parent-1", name: "Zara Khan", grade: "Grade 6", section: "A", rollNumber: "06-014", dateOfBirth: "2014-05-12" },
        { id: "student-2", parentId: "parent-1", name: "Hamza Khan", grade: "Grade 4", section: "B", rollNumber: "04-021", dateOfBirth: "2016-09-03" },
        { id: "student-3", parentId: "parent-2", name: "Amina Noor", grade: "Grade 6", section: "A", rollNumber: "06-018", dateOfBirth: "2014-08-19" },
        { id: "student-4", parentId: "parent-2", name: "Ali Raza", grade: "Grade 6", section: "A", rollNumber: "06-022", dateOfBirth: "2014-02-27" },
        { id: "student-5", parentId: "parent-2", name: "Hira Ahmed", grade: "Grade 4", section: "B", rollNumber: "04-025", dateOfBirth: "2016-11-14" },
        { id: "student-6", parentId: "parent-2", name: "Sameer Malik", grade: "Grade 4", section: "B", rollNumber: "04-029", dateOfBirth: "2016-04-08" }
      ],
      classes: [
        { id: "class-1", className: "Grade 6", section: "A", academicYear: "2026-2027", studentId: "student-1", studentIds: ["student-1", "student-3", "student-4"], subject: "Mathematics", teacherId: "teacher-1", teacher: "Ms. Sana Malik", schedule: "Mon, Wed · 09:00 AM" },
        { id: "class-2", className: "Grade 6", section: "A", academicYear: "2026-2027", studentId: "student-1", studentIds: ["student-1", "student-3", "student-4"], subject: "English", teacherId: "teacher-2", teacher: "Mr. Bilal Ahmed", schedule: "Tue, Thu · 10:30 AM" },
        { id: "class-3", className: "Grade 6", section: "A", academicYear: "2026-2027", studentId: "student-1", studentIds: ["student-1", "student-3", "student-4"], subject: "Science", teacherId: "teacher-3", teacher: "Ms. Hira Shah", schedule: "Mon, Fri · 11:15 AM" },
        { id: "class-4", className: "Grade 4", section: "B", academicYear: "2026-2027", studentId: "student-2", studentIds: ["student-2", "student-5", "student-6"], subject: "Mathematics", teacherId: "teacher-1", teacher: "Ms. Sana Malik", schedule: "Mon, Wed · 08:30 AM" },
        { id: "class-5", className: "Grade 4", section: "B", academicYear: "2026-2027", studentId: "student-2", studentIds: ["student-2", "student-5", "student-6"], subject: "Urdu", teacherId: "teacher-4", teacher: "Ms. Nida Hassan", schedule: "Tue, Thu · 09:45 AM" },
        { id: "class-6", className: "Grade 4", section: "B", academicYear: "2026-2027", studentId: "student-2", studentIds: ["student-2", "student-5", "student-6"], subject: "General Science", teacherId: "teacher-5", teacher: "Mr. Usman Raza", schedule: "Wed, Fri · 11:00 AM" }
      ],
      homework: [
        { id: "hw-1", classId: "class-1", teacherId: "teacher-1", title: "Fractions practice — pages 42–43", description: "Solve exercises 1 to 10 in your math notebook and show working steps.", dueDate: dateOffset(1), fileName: "fractions-practice.pdf", fileType: "text/plain", filePreviewText: "SEDNA Grade 6 Mathematics — Fractions Practice\nPages 42–43\n\n1. Simplify: 12/18, 15/25, 24/36\n2. Add and reduce: 2/5 + 3/10, 3/4 + 5/8\n3. Word problem: Zara read 3/8 of a book on Monday and 1/4 on Tuesday. What fraction remains?", uploadedAt: dateOffset(-1), status: "Pending" },
        { id: "hw-2", classId: "class-2", teacherId: "teacher-2", title: "Write a short story", description: "Write a 200-word story with a clear beginning, middle, and ending.", dueDate: dateOffset(4), fileName: "story-writing-guide.pdf", fileType: "text/plain", filePreviewText: "SEDNA Grade 6 English — Short Story Writing Guide\n\nStructure:\n- Beginning: Introduce your main character and setting.\n- Middle: Present a problem or turning point.\n- Ending: Resolve the story clearly in ~200 words.", uploadedAt: dateOffset(-2), status: "Submitted" },
        { id: "hw-3", classId: "class-4", teacherId: "teacher-1", title: "Multiplication tables review", description: "Revise tables 6 through 12 for Thursday's oral quiz.", dueDate: dateOffset(3), fileName: "", uploadedAt: dateOffset(-1), status: "Pending" }
      ],
      attendance: [
        { id: "att-1", date: dateOffset(-4), studentId: "student-1", classId: "class-1", status: "Present" },
        { id: "att-2", date: dateOffset(-3), studentId: "student-1", classId: "class-2", status: "Present" },
        { id: "att-3", date: dateOffset(-2), studentId: "student-1", classId: "class-3", status: "Late" },
        { id: "att-4", date: dateOffset(-1), studentId: "student-1", classId: "class-1", status: "Present" },
        { id: "att-5", date: dateOffset(-3), studentId: "student-2", classId: "class-4", status: "Present" },
        { id: "att-6", date: dateOffset(-2), studentId: "student-2", classId: "class-5", status: "Absent" },
        { id: "att-7", date: dateOffset(-1), studentId: "student-2", classId: "class-6", status: "Present" },
        { id: "att-8", date: dateOffset(-1), studentId: "student-3", classId: "class-1", status: "Present" },
        { id: "att-9", date: dateOffset(-1), studentId: "student-4", classId: "class-1", status: "Late" },
        { id: "att-10", date: dateOffset(-1), studentId: "student-5", classId: "class-4", status: "Present" },
        { id: "att-11", date: dateOffset(-1), studentId: "student-6", classId: "class-4", status: "Absent" }
      ],
      results: [
        { id: "result-1", studentId: "student-1", classId: "class-1", term: "Midterm · 2026", marks: 86, total: 100, grade: "A" },
        { id: "result-2", studentId: "student-1", classId: "class-2", term: "Midterm · 2026", marks: 78, total: 100, grade: "B+" },
        { id: "result-3", studentId: "student-2", classId: "class-4", term: "Midterm · 2026", marks: 91, total: 100, grade: "A+" },
        { id: "result-4", studentId: "student-3", classId: "class-1", term: "Midterm · 2026", marks: 79, total: 100, grade: "B+" },
        { id: "result-5", studentId: "student-4", classId: "class-1", term: "Midterm · 2026", marks: 88, total: 100, grade: "A" },
        { id: "result-6", studentId: "student-5", classId: "class-4", term: "Midterm · 2026", marks: 84, total: 100, grade: "A" },
        { id: "result-7", studentId: "student-6", classId: "class-4", term: "Midterm · 2026", marks: 73, total: 100, grade: "B" }
      ],
      billing: [
        { id: "bill-1", studentId: "student-1", title: "December tuition fee", amount: 12500, amountDue: 12500, amountPaid: 0, dueDate: dateOffset(7), status: "Unpaid" },
        { id: "bill-5", studentId: "student-1", title: "Science lab & transport fee", amount: 5000, amountDue: 5000, amountPaid: 2000, dueDate: dateOffset(10), status: "Partial" },
        { id: "bill-6", studentId: "student-1", title: "November tuition arrears", amount: 6500, amountDue: 6500, amountPaid: 0, dueDate: dateOffset(-5), status: "Overdue" },
        { id: "bill-2", studentId: "student-1", title: "Library and activity fee", amount: 1800, amountDue: 1800, amountPaid: 1800, dueDate: dateOffset(-12), status: "Paid" },
        { id: "bill-3", studentId: "student-2", title: "December tuition fee", amount: 11000, amountDue: 11000, amountPaid: 0, dueDate: dateOffset(7), status: "Unpaid" },
        { id: "bill-4", studentId: "student-2", title: "Term materials", amount: 2200, amountDue: 2200, amountPaid: 2200, dueDate: dateOffset(-20), status: "Paid" }
      ],
      circulars: [
        { id: "circ-1", type: "Event", title: "Winter arts showcase", date: dateOffset(6), time: "10:00 AM", location: "Main Hall", body: "Families are welcome to visit the student artwork exhibition in the main hall." },
        { id: "circ-2", type: "Circular", title: "Winter break schedule", date: dateOffset(-1), body: "The school will share the confirmed winter break dates through the class office." }
      ],
      notifications: [
        { id: "notification-1", parentId: "parent-1", studentId: "student-1", hwId: "hw-1", message: "Mathematics homework uploaded: Fractions practice — pages 42–43", sentAt: new Date().toISOString(), isRead: false },
        { id: "notification-2", parentId: "parent-1", studentId: "student-2", hwId: "hw-3", message: "Mathematics homework uploaded: Multiplication tables review", sentAt: new Date(Date.now() - 86400000).toISOString(), isRead: true }
      ],
      messages: [],
      _sync: null
    };
  }

  window.PortalData = {
    createStarterData: createStarterData,
    hashPassword: hashPassword,
    verifyPassword: verifyPassword,
    feeDue: feeDue,
    feePaid: feePaid,
    feeBalance: feeBalance,
    computeFeeStatus: computeFeeStatus
  };
}());
