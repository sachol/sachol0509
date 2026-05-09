// 관리자 대시보드
import { renderHeader, renderFooter } from "./header.js";
import { db } from "./firebase-config.js";
import { requireAdmin } from "./auth.js";
import {
  collection, query, where, getDocs, doc, addDoc, updateDoc, deleteDoc,
  serverTimestamp, orderBy
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import {
  showToast, formatDate, formatPrice, escapeHtml, statusBadge, paymentBadge, levelBadge, setLoading
} from "./common.js";

renderHeader("admin");
renderFooter();

const state = {
  user: null,
  profile: null,
  applications: [],
  certifications: [],
  programs: [],
  users: [],
  appFilter: ""
};

async function init() {
  const result = await requireAdmin("../index.html");
  if (!result) return;
  state.user = result.user;
  state.profile = result.profile;

  document.getElementById("loadingBlock").classList.add("hidden");
  document.getElementById("adminContent").classList.remove("hidden");

  await Promise.all([
    loadApplications(),
    loadCertifications(),
    loadPrograms(),
    loadUsers()
  ]);

  renderStats();
  renderApplications();
  renderCertifications();
  renderPrograms();
  renderUsers();
  attachEvents();
}

// ===== 데이터 로드 =====
async function loadApplications() {
  try {
    const snap = await getDocs(collection(db, "applications"));
    state.applications = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    state.applications.sort((a, b) => {
      const ta = a.appliedAt?.toDate ? a.appliedAt.toDate() : 0;
      const tb = b.appliedAt?.toDate ? b.appliedAt.toDate() : 0;
      return tb - ta;
    });
  } catch (err) { console.error("applications load fail", err); state.applications = []; }
}

async function loadCertifications() {
  try {
    const snap = await getDocs(collection(db, "certifications"));
    state.certifications = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (err) { console.error("certs load fail", err); state.certifications = []; }
}

async function loadPrograms() {
  try {
    const snap = await getDocs(collection(db, "programs"));
    state.programs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (err) { console.error("programs load fail", err); state.programs = []; }
}

async function loadUsers() {
  try {
    const snap = await getDocs(collection(db, "users"));
    state.users = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (err) { console.error("users load fail", err); state.users = []; }
}

// ===== Stats =====
function renderStats() {
  const total = state.applications.length;
  const pending = state.applications.filter(a => a.status === "pending").length;
  const approved = state.applications.filter(a => a.status === "approved").length;
  const rejected = state.applications.filter(a => a.status === "rejected").length;

  document.getElementById("adminStats").innerHTML = `
    <div class="stat-card"><div class="stat-icon stat-icon-blue"><i class="ti ti-file-text"></i></div><div><div class="stat-label">전체 신청</div><div class="stat-value">${total}건</div></div></div>
    <div class="stat-card"><div class="stat-icon stat-icon-amber"><i class="ti ti-clock"></i></div><div><div class="stat-label">대기중</div><div class="stat-value">${pending}건</div></div></div>
    <div class="stat-card"><div class="stat-icon stat-icon-green"><i class="ti ti-check"></i></div><div><div class="stat-label">승인됨</div><div class="stat-value">${approved}건</div></div></div>
    <div class="stat-card"><div class="stat-icon stat-icon-red"><i class="ti ti-x"></i></div><div><div class="stat-label">거부됨</div><div class="stat-value">${rejected}건</div></div></div>
  `;
}

// ===== 신청 관리 =====
function renderApplications() {
  const filtered = state.appFilter
    ? state.applications.filter(a => a.status === state.appFilter)
    : state.applications;

  const container = document.getElementById("applicationsTable");
  if (filtered.length === 0) {
    container.innerHTML = `<div style="text-align:center;padding:48px;color:var(--neutral-500)"><i class="ti ti-inbox" style="font-size:36px;color:var(--neutral-300)"></i><div>신청 내역이 없습니다.</div></div>`;
    return;
  }
  const rows = filtered.map(a => `
    <tr>
      <td>${formatDate(a.appliedAt)}</td>
      <td><b>${escapeHtml(a.userName || "-")}</b><br><small style="color:var(--neutral-500)">${escapeHtml(a.userEmail || "")}</small></td>
      <td>${escapeHtml(a.certName || a.certId || "-")}</td>
      <td>${a.programTitle ? escapeHtml(a.programTitle) : '<span class="text-muted">-</span>'}</td>
      <td>${formatPrice(a.totalFee || 0)}</td>
      <td>${paymentBadge(a.paymentStatus)}</td>
      <td>${statusBadge(a.status)}</td>
      <td>
        <button class="action-btn btn-secondary" data-app-detail="${a.id}"><i class="ti ti-eye"></i> 상세</button>
      </td>
    </tr>
  `).join("");
  container.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead><tr><th>신청일</th><th>신청자</th><th>자격증</th><th>프로그램</th><th>금액</th><th>결제</th><th>상태</th><th>관리</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
  container.querySelectorAll("[data-app-detail]").forEach(btn => {
    btn.addEventListener("click", () => openAppDetail(btn.dataset.appDetail));
  });
}

function openAppDetail(id) {
  const app = state.applications.find(a => a.id === id);
  if (!app) return;
  const body = document.getElementById("appDetailBody");
  const footer = document.getElementById("appDetailFooter");
  body.innerHTML = `
    <div style="display:grid;grid-template-columns:120px 1fr;gap:16px;align-items:start">
      <img src="${app.profileImageUrl || ""}" style="width:120px;height:160px;object-fit:cover;border-radius:var(--radius-md);background:var(--neutral-100);border:1px solid var(--neutral-200)" onerror="this.style.display='none'">
      <div>
        <table class="info-table" style="width:100%">
          <tbody>
            <tr><th>신청자</th><td><b>${escapeHtml(app.userName)}</b></td></tr>
            <tr><th>이메일</th><td>${escapeHtml(app.userEmail || "")}</td></tr>
            <tr><th>연락처</th><td>${escapeHtml(app.userPhone || "")}</td></tr>
            <tr><th>생년월일</th><td>${escapeHtml(app.birthDate || "")}</td></tr>
            <tr><th>자격증</th><td>${escapeHtml(app.certName || app.certId)} ${formatPrice(app.certFee || 0)}</td></tr>
            <tr><th>교육 프로그램</th><td>${app.programTitle ? `${escapeHtml(app.programTitle)} ${formatPrice(app.programPrice)}` : "<span class='text-muted'>-</span>"}</td></tr>
            <tr><th>총 금액</th><td><b style="color:var(--primary-600)">${formatPrice(app.totalFee)}</b></td></tr>
            <tr><th>신청 메모</th><td>${app.memo ? escapeHtml(app.memo) : "<span class='text-muted'>-</span>"}</td></tr>
            <tr><th>현재 상태</th><td>${statusBadge(app.status)} ${paymentBadge(app.paymentStatus)}</td></tr>
            <tr><th>신청일</th><td>${formatDate(app.appliedAt)}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
    <div class="form-group" style="margin-top:24px">
      <label class="form-label">관리자 메모</label>
      <textarea class="form-input" id="adminNoteInput" rows="2">${escapeHtml(app.adminNote || "")}</textarea>
    </div>
    <div class="form-group">
      <label class="form-label">결제 상태</label>
      <select class="form-input form-select" id="paymentStatusSelect">
        <option value="unpaid" ${app.paymentStatus === "unpaid" ? "selected" : ""}>미결제</option>
        <option value="paid" ${app.paymentStatus === "paid" ? "selected" : ""}>결제완료</option>
      </select>
    </div>
  `;
  footer.innerHTML = `
    <button class="btn btn-ghost btn-md" data-close-modal>닫기</button>
    <button class="btn btn-danger btn-md" data-app-action="reject" data-app-id="${app.id}"><i class="ti ti-x"></i> 거부</button>
    <button class="btn btn-success btn-md" data-app-action="approve" data-app-id="${app.id}"><i class="ti ti-check"></i> 승인</button>
    <button class="btn btn-primary btn-md" data-app-action="save" data-app-id="${app.id}"><i class="ti ti-device-floppy"></i> 메모/결제 저장</button>
  `;
  footer.querySelectorAll("[data-app-action]").forEach(btn => {
    btn.addEventListener("click", () => handleAppAction(btn.dataset.appAction, btn.dataset.appId, btn));
  });
  document.getElementById("appDetailModal").classList.add("show");
}

async function handleAppAction(action, id, btn) {
  setLoading(btn, true);
  try {
    const note = document.getElementById("adminNoteInput")?.value || "";
    const paymentStatus = document.getElementById("paymentStatusSelect")?.value || "unpaid";
    const update = { adminNote: note, paymentStatus, updatedAt: serverTimestamp() };
    if (action === "approve") update.status = "approved";
    else if (action === "reject") update.status = "rejected";
    await updateDoc(doc(db, "applications", id), update);
    Object.assign(state.applications.find(a => a.id === id), update, { adminNote: note, paymentStatus });
    showToast("저장되었습니다", "success");
    document.getElementById("appDetailModal").classList.remove("show");
    await loadApplications();
    renderStats();
    renderApplications();
  } catch (err) {
    console.error(err);
    showToast(`처리 실패: ${err.message}`, "error");
  } finally {
    setLoading(btn, false);
  }
}

// ===== 자격증 관리 =====
function renderCertifications() {
  const container = document.getElementById("certsTable");
  if (state.certifications.length === 0) {
    container.innerHTML = `
      <div style="text-align:center;padding:48px;color:var(--neutral-500)">
        <i class="ti ti-award-off" style="font-size:36px;color:var(--neutral-300)"></i>
        <div>등록된 자격증이 없습니다.</div>
        <button class="btn btn-primary btn-sm mt-4" id="initCertsBtn"><i class="ti ti-seeding"></i> 기본 자격증 생성 (1급/2급)</button>
      </div>`;
    document.getElementById("initCertsBtn")?.addEventListener("click", initSeedCerts);
    return;
  }
  const rows = state.certifications.map(c => `
    <tr>
      <td><b>${escapeHtml(c.name)}</b></td>
      <td>${levelBadge(c.level)}</td>
      <td>${escapeHtml(c.examMethod || "-")}</td>
      <td>${escapeHtml(c.requirements || "-")}</td>
      <td>${formatPrice(c.examFee || 0)}</td>
      <td>
        <button class="action-btn btn-secondary" data-cert-edit="${c.id}"><i class="ti ti-edit"></i></button>
        <button class="action-btn btn-danger" data-cert-del="${c.id}" style="color:white;background:var(--error-500)"><i class="ti ti-trash"></i></button>
      </td>
    </tr>
  `).join("");
  container.innerHTML = `<div class="table-wrap"><table><thead><tr><th>자격증명</th><th>등급</th><th>시험방식</th><th>응시자격</th><th>검정료</th><th>관리</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  container.querySelectorAll("[data-cert-edit]").forEach(b => b.addEventListener("click", () => openCertForm(b.dataset.certEdit)));
  container.querySelectorAll("[data-cert-del]").forEach(b => b.addEventListener("click", () => deleteCert(b.dataset.certDel)));
}

function openCertForm(id = null) {
  const form = document.getElementById("certForm");
  form.reset();
  if (id) {
    const c = state.certifications.find(x => x.id === id);
    if (c) {
      form.id.value = c.id;
      form.name.value = c.name || "";
      form.level.value = c.level || "1급";
      form.description.value = c.description || "";
      form.requirements.value = c.requirements || "";
      form.examMethod.value = c.examMethod || "";
      form.examFee.value = c.examFee || 0;
      document.getElementById("certFormTitle").textContent = "자격증 수정";
    }
  } else {
    form.id.value = "";
    document.getElementById("certFormTitle").textContent = "자격증 추가";
  }
  document.getElementById("certFormModal").classList.add("show");
}

async function saveCert() {
  const btn = document.getElementById("saveCertBtn");
  setLoading(btn, true);
  try {
    const form = document.getElementById("certForm");
    const fd = new FormData(form);
    const data = {
      name: fd.get("name").trim(),
      level: fd.get("level"),
      description: fd.get("description").trim(),
      requirements: fd.get("requirements").trim(),
      examMethod: fd.get("examMethod").trim(),
      examFee: Number(fd.get("examFee") || 0),
      updatedAt: serverTimestamp()
    };
    if (!data.name) { showToast("자격증명을 입력해 주세요", "error"); setLoading(btn, false); return; }
    const id = form.id.value;
    if (id) {
      await updateDoc(doc(db, "certifications", id), data);
    } else {
      data.createdAt = serverTimestamp();
      await addDoc(collection(db, "certifications"), data);
    }
    showToast("저장되었습니다", "success");
    document.getElementById("certFormModal").classList.remove("show");
    await loadCertifications();
    renderCertifications();
  } catch (err) {
    showToast(`저장 실패: ${err.message}`, "error");
  } finally {
    setLoading(btn, false);
  }
}

async function deleteCert(id) {
  if (!confirm("정말 삭제하시겠습니까?")) return;
  try {
    await deleteDoc(doc(db, "certifications", id));
    showToast("삭제되었습니다", "success");
    await loadCertifications();
    renderCertifications();
  } catch (err) {
    showToast(`삭제 실패: ${err.message}`, "error");
  }
}

async function initSeedCerts() {
  try {
    await addDoc(collection(db, "certifications"), {
      name: "AI영상콘텐츠제작전문가",
      level: "1급",
      description: "AI 도구를 활용한 고품질 영상 콘텐츠 제작 전 과정을 수행할 수 있는 전문가 자격",
      requirements: "2급 취득자 또는 동등 경력",
      examMethod: "필기 + 실기 + 포트폴리오",
      examFee: 100000,
      createdAt: serverTimestamp()
    });
    await addDoc(collection(db, "certifications"), {
      name: "AI영상콘텐츠제작전문가",
      level: "2급",
      description: "AI 도구를 활용한 영상 콘텐츠 제작의 기본 능력을 검정",
      requirements: "제한 없음",
      examMethod: "필기 + 실기",
      examFee: 70000,
      createdAt: serverTimestamp()
    });
    showToast("기본 자격증이 생성되었습니다", "success");
    await loadCertifications();
    renderCertifications();
  } catch (err) {
    showToast(`생성 실패: ${err.message}`, "error");
  }
}

// ===== 프로그램 관리 =====
function renderPrograms() {
  const container = document.getElementById("programsTable");
  if (state.programs.length === 0) {
    container.innerHTML = `<div style="text-align:center;padding:48px;color:var(--neutral-500)"><i class="ti ti-school" style="font-size:36px;color:var(--neutral-300)"></i><div>등록된 프로그램이 없습니다. [시드 데이터 생성]을 누르면 기본 4개 프로그램이 추가됩니다.</div></div>`;
    return;
  }
  const rows = state.programs.map(p => `
    <tr>
      <td><b>${escapeHtml(p.title)}</b></td>
      <td>${escapeHtml(p.level || "-")}</td>
      <td>${p.targetCertId === "level1" ? "1급" : p.targetCertId === "level2" ? "2급" : "-"}</td>
      <td>${escapeHtml(p.duration || "-")}</td>
      <td>${formatPrice(p.price)}</td>
      <td>${p.status === "active" ? '<span class="badge badge-success">활성</span>' : '<span class="badge badge-neutral">종료</span>'}</td>
      <td>
        <button class="action-btn btn-secondary" data-prog-edit="${p.id}"><i class="ti ti-edit"></i></button>
        <button class="action-btn btn-danger" data-prog-del="${p.id}" style="color:white;background:var(--error-500)"><i class="ti ti-trash"></i></button>
      </td>
    </tr>
  `).join("");
  container.innerHTML = `<div class="table-wrap"><table><thead><tr><th>프로그램명</th><th>레벨</th><th>대상</th><th>기간</th><th>가격</th><th>상태</th><th>관리</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  container.querySelectorAll("[data-prog-edit]").forEach(b => b.addEventListener("click", () => openProgramForm(b.dataset.progEdit)));
  container.querySelectorAll("[data-prog-del]").forEach(b => b.addEventListener("click", () => deleteProgram(b.dataset.progDel)));
}

function openProgramForm(id = null) {
  const form = document.getElementById("programForm");
  form.reset();
  if (id) {
    const p = state.programs.find(x => x.id === id);
    if (p) {
      form.id.value = p.id;
      form.title.value = p.title || "";
      form.level.value = p.level || "기초";
      form.targetCertId.value = p.targetCertId || "";
      form.duration.value = p.duration || "";
      form.schedule.value = p.schedule || "";
      form.price.value = p.price || 0;
      form.capacity.value = p.capacity || 0;
      form.description.value = p.description || "";
      form.status.value = p.status || "active";
      document.getElementById("programFormTitle").textContent = "프로그램 수정";
    }
  } else {
    form.id.value = "";
    document.getElementById("programFormTitle").textContent = "프로그램 추가";
  }
  document.getElementById("programFormModal").classList.add("show");
}

async function saveProgram() {
  const btn = document.getElementById("saveProgramBtn");
  setLoading(btn, true);
  try {
    const form = document.getElementById("programForm");
    const fd = new FormData(form);
    const data = {
      title: fd.get("title").trim(),
      level: fd.get("level"),
      targetCertId: fd.get("targetCertId") || "",
      duration: fd.get("duration").trim(),
      schedule: fd.get("schedule").trim(),
      price: Number(fd.get("price") || 0),
      capacity: Number(fd.get("capacity") || 0),
      description: fd.get("description").trim(),
      status: fd.get("status") || "active",
      updatedAt: serverTimestamp()
    };
    if (!data.title) { showToast("프로그램명을 입력해 주세요", "error"); setLoading(btn, false); return; }
    const id = form.id.value;
    if (id) {
      await updateDoc(doc(db, "programs", id), data);
    } else {
      data.createdAt = serverTimestamp();
      await addDoc(collection(db, "programs"), data);
    }
    showToast("저장되었습니다", "success");
    document.getElementById("programFormModal").classList.remove("show");
    await loadPrograms();
    renderPrograms();
  } catch (err) {
    showToast(`저장 실패: ${err.message}`, "error");
  } finally {
    setLoading(btn, false);
  }
}

async function deleteProgram(id) {
  if (!confirm("정말 삭제하시겠습니까?")) return;
  try {
    await deleteDoc(doc(db, "programs", id));
    showToast("삭제되었습니다", "success");
    await loadPrograms();
    renderPrograms();
  } catch (err) {
    showToast(`삭제 실패: ${err.message}`, "error");
  }
}

async function seedPrograms() {
  if (!confirm("기본 4개 프로그램을 생성하시겠습니까?")) return;
  const seeds = [
    { title: "AI 영상제작 입문", level: "기초", targetCertId: "", duration: "4주 (16시간)", schedule: "매주 토 14:00-18:00", price: 0, capacity: 20, description: "AI 도구를 활용한 영상 제작의 기초를 배우는 입문 과정", status: "active" },
    { title: "AI영상콘텐츠 2급 대비반", level: "자격대비", targetCertId: "level2", duration: "8주 (32시간)", schedule: "매주 화·목 19:00-21:00", price: 300000, capacity: 30, description: "2급 자격증 합격을 위한 8주 집중 과정", status: "active" },
    { title: "AI영상콘텐츠 1급 대비반", level: "자격대비", targetCertId: "level1", duration: "12주 (48시간)", schedule: "매주 월·수·금 19:00-21:00", price: 500000, capacity: 20, description: "1급 자격증을 목표로 하는 12주 심화 과정", status: "active" },
    { title: "포트폴리오 실전 워크숍", level: "심화", targetCertId: "level1", duration: "6주 (24시간)", schedule: "매주 토 10:00-14:00", price: 400000, capacity: 15, description: "취업·이직을 위한 영상 콘텐츠 포트폴리오 제작 워크숍", status: "active" }
  ];
  try {
    for (const s of seeds) {
      await addDoc(collection(db, "programs"), { ...s, createdAt: serverTimestamp() });
    }
    showToast("기본 프로그램이 생성되었습니다", "success");
    await loadPrograms();
    renderPrograms();
  } catch (err) {
    showToast(`생성 실패: ${err.message}`, "error");
  }
}

// ===== 회원 관리 =====
function renderUsers() {
  const container = document.getElementById("usersTable");
  if (state.users.length === 0) {
    container.innerHTML = `<div style="text-align:center;padding:48px;color:var(--neutral-500)">등록된 회원이 없습니다.</div>`;
    return;
  }
  const rows = state.users.map(u => {
    const myAppCount = state.applications.filter(a => a.userId === u.id).length;
    return `
      <tr>
        <td><b>${escapeHtml(u.name || "-")}</b></td>
        <td>${escapeHtml(u.email || "-")}</td>
        <td>${escapeHtml(u.phone || "-")}</td>
        <td>${u.role === "admin" ? '<span class="badge badge-solid-primary">관리자</span>' : '<span class="badge badge-neutral">일반</span>'}</td>
        <td>${myAppCount}건</td>
        <td>${formatDate(u.createdAt)}</td>
      </tr>
    `;
  }).join("");
  container.innerHTML = `<div class="table-wrap"><table><thead><tr><th>이름</th><th>이메일</th><th>휴대폰</th><th>역할</th><th>신청수</th><th>가입일</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

// ===== 이벤트 =====
function attachEvents() {
  // 탭
  document.querySelectorAll(".admin-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".admin-tab").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      document.querySelectorAll(".tab-content").forEach(c => c.classList.add("hidden"));
      document.getElementById(`tab-${tab.dataset.tab}`).classList.remove("hidden");
    });
  });

  // 모달 닫기
  document.querySelectorAll("[data-close-modal]").forEach(btn => {
    btn.addEventListener("click", () => {
      btn.closest(".modal-backdrop")?.classList.remove("show");
    });
  });
  document.querySelectorAll(".modal-backdrop").forEach(bd => {
    bd.addEventListener("click", (e) => {
      if (e.target === bd) bd.classList.remove("show");
    });
  });

  // 신청 필터
  document.getElementById("appStatusFilter").addEventListener("change", (e) => {
    state.appFilter = e.target.value;
    renderApplications();
  });
  document.getElementById("refreshAppsBtn").addEventListener("click", async () => {
    await loadApplications();
    renderStats();
    renderApplications();
    showToast("새로고침 완료", "success");
  });

  // 자격증
  document.getElementById("addCertBtn").addEventListener("click", () => openCertForm());
  document.getElementById("saveCertBtn").addEventListener("click", saveCert);

  // 프로그램
  document.getElementById("addProgramBtn").addEventListener("click", () => openProgramForm());
  document.getElementById("saveProgramBtn").addEventListener("click", saveProgram);
  document.getElementById("seedProgramsBtn").addEventListener("click", seedPrograms);
}

init();
