/* Clock */
function updateClock() {
  const now = new Date();
  document.getElementById("clock").textContent = now.toLocaleTimeString("en-US", { hour12: false });
  document.getElementById("date-display").textContent = now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
setInterval(updateClock, 1000);
updateClock();

/* Camera + processing */
const rawVideo = document.getElementById("raw-video");
const canvas = document.getElementById("capture-canvas");
const streamImage = document.getElementById("video-feed");

let processing = false;
let lastStudentId = "";

function statusClass(status) {
  const s = String(status || "").toLowerCase();
  if (s === "present") return "status-present";
  if (s === "late") return "status-late";
  if (s === "absent") return "status-absent";
  if (s === "pending") return "status-pending";
  if (s === "upcoming") return "status-upcoming";
  return "status-neutral";
}

async function startCamera() {
  try {
    const media = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: "user" },
      audio: false,
    });
    rawVideo.srcObject = media;
  } catch (err) {
    console.error("Camera error:", err);
    alert("Cannot access camera. Please allow camera permission.");
  }
}

async function processFrame() {
  if (processing || !rawVideo.srcObject || rawVideo.readyState < 2) {
    return;
  }

  processing = true;
  try {
    const width = rawVideo.videoWidth || 640;
    const height = rawVideo.videoHeight || 480;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    ctx.drawImage(rawVideo, 0, 0, width, height);

    const frameData = canvas.toDataURL("image/jpeg", 0.75);
    const res = await fetch("/process_frame", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: frameData }),
    });

    if (!res.ok) {
      throw new Error("process_frame failed");
    }

    const data = await res.json();
    if (data.annotated_frame) {
      streamImage.src = data.annotated_frame;
    }

    document.getElementById("stat-total").textContent = data.stats.total;
    document.getElementById("stat-present").textContent = data.stats.present;
    document.getElementById("stat-late").textContent = data.stats.late;
    document.getElementById("stat-absent").textContent = data.stats.absent;

    const rec = data.latest || {};
    if (rec.student_id && rec.student_id !== "-" && rec.student_id !== lastStudentId) {
      lastStudentId = rec.student_id;

      document.getElementById("rec-avatar").textContent = rec.name ? rec.name.charAt(0).toUpperCase() : "?";
      document.getElementById("rec-name").textContent = rec.name || "Scanning...";
      document.getElementById("rec-id").textContent = "Student ID: " + (rec.student_id || "-");
      document.getElementById("rec-time").textContent = "Time: " + (rec.time || "-");

      const badge = document.getElementById("rec-badge");
      badge.textContent = rec.status || "-";
      badge.className = "rec-badge " + String(rec.status || "").toLowerCase().replace(/\s+/g, "-");
    }

    const tbody = document.getElementById("attendance-body");
    const count = document.getElementById("record-count");
    const records = data.records || [];

    if (records.length === 0) {
      tbody.innerHTML = '<tr class="empty-row"><td colspan="5">No attendance recorded yet.</td></tr>';
      count.textContent = "0 records";
    } else {
      count.textContent = records.length + " record" + (records.length !== 1 ? "s" : "");
      tbody.innerHTML = "";
      records.forEach((r, i) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${i + 1}</td>
          <td>${r.student_id}</td>
          <td>${r.name}</td>
          <td>${r.check_in_time}</td>
          <td><span class="${statusClass(r.status)}">${r.status}</span></td>
        `;
        tbody.appendChild(tr);
      });
    }
  } catch (err) {
    console.error("Frame processing error:", err);
  } finally {
    processing = false;
  }
}

setInterval(processFrame, 350);
startCamera();

/* Controls */
async function reloadFaces() {
  const btn = document.querySelector(".btn-reload");
  btn.disabled = true;
  btn.textContent = "Reloading...";
  try {
    const res = await fetch("/reload_faces");
    const data = await res.json();
    btn.textContent = data.message;
  } catch {
    btn.textContent = "Error - see console";
  }
  setTimeout(() => {
    btn.disabled = false;
    btn.textContent = "Reload Student Faces";
  }, 2000);
}

function openExcel() {
  alert('Attendance Excel files are saved in the "attendance/" folder.');
}
