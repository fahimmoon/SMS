(function () {
  "use strict";

  var STORAGE_KEY = "school_parent_portal_v1";
  var CHANNEL_NAME = "school_parent_portal_sync";
  var channel = null;
  var memoryData = null;

  function report(type, detail) {
    window.dispatchEvent(new CustomEvent(type, { detail: detail }));
  }

  function copy(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function makeId(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function dateOffset(days) {
    var parts = new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    var values = {};
    parts.forEach(function (part) { if (part.type !== "literal") values[part.type] = part.value; });
    return new Date(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day) + days)).toISOString().slice(0, 10);
  }

  function migrateData(data) {
    var changed = false;
    if (!Array.isArray(data.messages)) { data.messages = []; changed = true; }
    if (Number(data.schemaVersion || 1) < 3) {
      (data.homework || []).forEach(function (item) {
        if (!item.status) { item.status = item.id === "hw-2" ? "Submitted" : "Pending"; changed = true; }
        if (item.id === "hw-1") { item.dueDate = dateOffset(1); changed = true; }
      });
      (data.billing || []).forEach(function (item) {
        if (item.id === "bill-1" || item.id === "bill-3") { item.dueDate = dateOffset(7); changed = true; }
      });
      (data.circulars || []).forEach(function (item) {
        if (item.id === "circ-1" && item.type === "Event") {
          item.date = dateOffset(6);
          item.time = "10:00 AM";
          item.location = "Main Hall";
          changed = true;
        }
      });
      data.schemaVersion = 3;
      changed = true;
    }
    if (Number(data.schemaVersion || 1) < 4) {
      var mathTeacher = (data.classes || []).find(function (item) { return item.id === "class-1" && item.subject === "Mathematics" && item.teacher === "Ms. Sana Malik"; });
      var secondMathClass = (data.classes || []).find(function (item) { return item.id === "class-4" && item.studentId === "student-2" && item.subject === "Mathematics"; });
      if (mathTeacher && secondMathClass && secondMathClass.teacher === "Mr. Kamran Ali") secondMathClass.teacher = mathTeacher.teacher;
      data.schemaVersion = 4;
      changed = true;
    }
    if (Number(data.schemaVersion || 1) < 5) {
      var starter = window.PortalData.createStarterData();
      var demoStudentIds = ["student-3", "student-4", "student-5", "student-6"];
      if (!Array.isArray(data.children)) data.children = [];
      starter.children.filter(function (student) {
        return demoStudentIds.indexOf(student.id) !== -1;
      }).forEach(function (student) {
        if (!data.children.some(function (existing) { return existing.id === student.id; })) {
          data.children.push(copy(student));
        }
      });

      var rosters = {
        "class-1": ["student-1", "student-3", "student-4"],
        "class-2": ["student-1", "student-3", "student-4"],
        "class-3": ["student-1", "student-3", "student-4"],
        "class-4": ["student-2", "student-5", "student-6"],
        "class-5": ["student-2", "student-5", "student-6"],
        "class-6": ["student-2", "student-5", "student-6"]
      };
      (data.classes || []).forEach(function (clazz) {
        var roster = rosters[clazz.id];
        if (!roster) return;
        if (!Array.isArray(clazz.studentIds)) clazz.studentIds = clazz.studentId ? [clazz.studentId] : [];
        roster.forEach(function (studentId) {
          if (clazz.studentIds.indexOf(studentId) === -1) clazz.studentIds.push(studentId);
        });
        if (!clazz.studentId && clazz.studentIds.length) clazz.studentId = clazz.studentIds[0];
      });

      if (!Array.isArray(data.attendance)) data.attendance = [];
      starter.attendance.filter(function (record) {
        return demoStudentIds.indexOf(record.studentId) !== -1;
      }).forEach(function (record) {
        var exists = data.attendance.some(function (saved) {
          return saved.studentId === record.studentId && saved.classId === record.classId && saved.date === record.date;
        });
        if (!exists) data.attendance.push(copy(record));
      });

      if (!Array.isArray(data.results)) data.results = [];
      starter.results.filter(function (record) {
        return demoStudentIds.indexOf(record.studentId) !== -1;
      }).forEach(function (record) {
        var exists = data.results.some(function (saved) {
          return saved.studentId === record.studentId && saved.classId === record.classId && saved.term === record.term;
        });
        if (!exists) data.results.push(copy(record));
      });

      data.schemaVersion = 5;
      changed = true;
    }
    return changed;
  }

  function readData() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        memoryData = JSON.parse(raw);
        var migrated = migrateData(memoryData);
        if (memoryData.parent && (memoryData.parent.email === "parent@school.demo" || memoryData.parent.email === "ayesha.khan@northstar.edu")) {
          memoryData.parent.email = "ayesha.khan@sedna.edu";
          migrated = true;
        }
        if (migrated) {
          try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryData));
          } catch (migrationError) {
            report("portal:storage-error", { message: "Saved portal details could not be migrated.", error: migrationError });
          }
        }
        return copy(memoryData);
      }
      memoryData = window.PortalData.createStarterData();
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryData));
      } catch (writeError) {
        report("portal:storage-error", { message: "Starter data could not be saved in this browser.", error: writeError });
      }
      return copy(memoryData);
    } catch (error) {
      memoryData = window.PortalData.createStarterData();
      report("portal:storage-error", { message: "Saved portal data could not be read. The starter view is temporary until browser storage is available.", error: error });
      return copy(memoryData);
    }
  }

  function saveData(nextData, change) {
    var saved = copy(nextData);
    saved._sync = {
      id: makeId("sync"),
      origin: change && change.origin ? change.origin : "portal",
      message: change && change.message ? change.message : "Portal data was updated.",
      timestamp: new Date().toISOString()
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      memoryData = saved;
    } catch (error) {
      report("portal:storage-error", { message: "Your change could not be saved. Check browser storage availability and try again.", error: error });
      return null;
    }
    if (channel) {
      try {
        channel.postMessage({ type: "portal:update", data: saved, change: saved._sync });
      } catch (channelError) {
        report("portal:sync-warning", { message: "The change was saved, but instant tab messaging is unavailable. The storage event will still sync open tabs.", error: channelError });
      }
    }
    return copy(saved);
  }

  function resetData(change) {
    return saveData(window.PortalData.createStarterData(), {
      origin: change && change.origin ? change.origin : "reset",
      message: "Portal data was reset to the starter dataset."
    });
  }

  function initChannel() {
    if (!("BroadcastChannel" in window)) {
      report("portal:sync-warning", { message: "BroadcastChannel is unavailable; cross-tab storage sync remains enabled." });
      return;
    }
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.addEventListener("message", function (event) {
        if (event.data && event.data.type === "portal:update" && event.data.data) {
          report("portal:remote-update", { data: event.data.data, change: event.data.change || event.data.data._sync, source: "broadcast" });
        }
      });
    } catch (error) {
      channel = null;
      report("portal:sync-warning", { message: "BroadcastChannel could not be opened; cross-tab storage sync remains enabled.", error: error });
    }
  }

  try {
    window.addEventListener("storage", function (event) {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        var parsed = JSON.parse(event.newValue);
        memoryData = parsed;
        report("portal:remote-update", { data: parsed, change: parsed._sync, source: "storage" });
      } catch (error) {
        report("portal:storage-error", { message: "An update from another tab contained unreadable data.", error: error });
      }
    });
  } catch (error) {
    report("portal:sync-warning", { message: "The browser storage listener could not be registered.", error: error });
  }

  initChannel();

  window.PortalStorage = {
    key: STORAGE_KEY,
    readData: readData,
    saveData: saveData,
    resetData: resetData,
    makeId: makeId
  };
}());