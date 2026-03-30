function byId(id) {
  return document.getElementById(id);
}

function setText(id, value) {
  const el = byId(id);
  if (el) {
    el.textContent = value;
  }
}

async function fetchLatest() {
  const marker = byId("l-name");
  if (!marker) {
    return;
  }

  try {
    const res = await fetch("/api/latest");
    const data = await res.json();

    setText("l-name", data.student_name || "-");
    setText("l-id", data.student_id || "-");
    setText("l-time", data.time || "-");
    setText("l-status", data.status || "-");
  } catch (err) {
    console.error("Failed to load latest recognition", err);
  }
}

async function fetchTodayRecords() {
  const body = byId("today-body");
  if (!body) {
    return;
  }

  try {
    const res = await fetch("/api/attendance_today");
    const data = await res.json();

    setText("s-total", data.stats.total_students || 0);
    setText("s-present", data.stats.present || 0);
    setText("s-late", data.stats.late || 0);
    setText("s-absent", data.stats.absent || 0);

    if (!data.records || data.records.length === 0) {
      body.innerHTML = '<tr><td colspan="7">No records yet.</td></tr>';
      return;
    }

    body.innerHTML = "";
    data.records.forEach((row, index) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${index + 1}</td>
        <td>${row.student_id}</td>
        <td>${row.student_name}</td>
        <td>${row.class_name}</td>
        <td>${row.check_date}</td>
        <td>${row.check_in_time}</td>
        <td>${row.status}</td>
      `;
      body.appendChild(tr);
    });
  } catch (err) {
    console.error("Failed to load attendance records", err);
  }
}

setInterval(fetchLatest, 2000);
setInterval(fetchTodayRecords, 2500);
fetchLatest();
fetchTodayRecords();
