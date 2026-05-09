// 마이페이지
import { renderHeader, renderFooter } from "./header.js";
import { db } from "./firebase-config.js";
import { requireAuth, getUserProfile, updateUserProfile } from "./auth.js";
import {
  collection, query, where, orderBy, getDocs
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import {
  showToast, formatDate, formatPrice, escapeHtml, statusBadge, paymentBadge, setLoading
} from "./common.js";

renderHeader("mypage");
renderFooter();

const state = { user: null, profile: null };

async function init() {
  const user = await requireAuth("login.html");
  if (!user) return;
  state.user = user;
  state.profile = await getUserProfile(user.uid);

  document.getElementById("loadingBlock").classList.add("hidden");
  document.getElementById("content").classList.remove("hidden");

  renderProfile();
  loadApplications();
  attachEvents();
}

function renderProfile() {
  const p = state.profile || {};
  const rows = [
    ["이름", escapeHtml(p.name || "-")],
    ["이메일", escapeHtml(p.email || state.user.email || "-")],
    ["휴대폰", escapeHtml(p.phone || "-")],
    ["회원유형", p.role === "admin" ? '<span class="badge badge-solid-primary">관리자</span>' : '<span class="badge badge-neutral">일반회원</span>'],
    ["가입일", p.createdAt ? formatDate(p.createdAt) : "-"]
  ];
  document.getElementById("profileTable").innerHTML = `<tbody>${rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join("")}</tbody>`;
}

async function loadApplications() {
  const container = document.getElementById("applicationsContainer");
  try {
    // orderBy 사용 시 인덱스 요구 가능 → 클라이언트 정렬로 우회
    const q = query(collection(db, "applications"), where("userId", "==", state.user.uid));
    const snap = await getDocs(q);
    const apps = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    apps.sort((a, b) => {
      const ta = a.appliedAt?.toDate ? a.appliedAt.toDate() : 0;
      const tb = b.appliedAt?.toDate ? b.appliedAt.toDate() : 0;
      return tb - ta;
    });

    if (apps.length === 0) {
      container.innerHTML = `
        <div style="text-align:center;padding:48px 24px;color:var(--neutral-500)">
          <i class="ti ti-inbox" style="font-size:48px;color:var(--neutral-300);margin-bottom:8px"></i>
          <div>아직 신청 내역이 없습니다.</div>
          <a href="apply.html" class="btn btn-primary btn-md mt-4"><i class="ti ti-pencil"></i> 자격증 신청하기</a>
        </div>`;
      return;
    }

    const rows = apps.map(a => `
      <tr>
        <td>${formatDate(a.appliedAt)}</td>
        <td><b>${escapeHtml(a.certName || a.certId)}</b></td>
        <td>${a.programTitle ? escapeHtml(a.programTitle) : '<span class="text-muted">-</span>'}</td>
        <td>${formatPrice(a.totalFee || a.certFee || 0)}</td>
        <td>${paymentBadge(a.paymentStatus)}</td>
        <td>${statusBadge(a.status)}</td>
      </tr>
    `).join("");

    container.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>신청일</th><th>자격증</th><th>교육 프로그램</th><th>총 금액</th><th>결제</th><th>처리상태</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  } catch (err) {
    console.error(err);
    container.innerHTML = `<div class="alert alert-error"><i class="ti ti-alert-circle"></i><div>신청 내역을 불러오지 못했습니다: ${escapeHtml(err.message)}</div></div>`;
  }
}

function attachEvents() {
  const modal = document.getElementById("profileModal");
  const form = document.getElementById("profileForm");

  document.getElementById("editProfileBtn").addEventListener("click", () => {
    form.name.value = state.profile?.name || "";
    form.phone.value = state.profile?.phone || "";
    modal.classList.add("show");
  });
  document.getElementById("closeProfileModal").addEventListener("click", () => modal.classList.remove("show"));
  document.getElementById("cancelProfileBtn").addEventListener("click", () => modal.classList.remove("show"));
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.remove("show"); });

  document.getElementById("saveProfileBtn").addEventListener("click", async () => {
    const btn = document.getElementById("saveProfileBtn");
    setLoading(btn, true);
    try {
      const data = {
        name: form.name.value.trim(),
        phone: form.phone.value.trim()
      };
      await updateUserProfile(state.user.uid, data);
      Object.assign(state.profile, data);
      renderProfile();
      modal.classList.remove("show");
      showToast("정보가 수정되었습니다", "success");
    } catch (err) {
      showToast(`수정 실패: ${err.message}`, "error");
    } finally {
      setLoading(btn, false);
    }
  });
}

init();
