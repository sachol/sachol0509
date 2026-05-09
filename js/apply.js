// 자격증 신청 모듈
import { renderHeader, renderFooter } from "./header.js";
import { db } from "./firebase-config.js";
import { requireAuth, getUserProfile } from "./auth.js";
import { uploadImage } from "./cloudinary-config.js";
import { showToast, formatPrice, escapeHtml, setLoading } from "./common.js";
import {
  collection, addDoc, getDocs, query, where, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

renderHeader("apply");
renderFooter();

const CERT_LABELS = {
  level1: { name: "AI영상콘텐츠제작전문가 1급", fee: 100000 },
  level2: { name: "AI영상콘텐츠제작전문가 2급", fee: 70000 }
};

const state = {
  step: 1,
  user: null,
  profile: null,
  formData: {},
  photoFile: null,
  photoUrl: null,
  programs: []
};

async function init() {
  // 인증 확인
  const user = await requireAuth("login.html");
  if (!user) return;
  state.user = user;

  try {
    state.profile = await getUserProfile(user.uid);
  } catch (e) {
    console.warn("프로필 로드 실패", e);
  }

  // 사용자 정보로 폼 prefill
  const form = document.getElementById("applyForm");
  if (state.profile?.name) form.name.value = state.profile.name;
  if (state.profile?.phone) form.phone.value = state.profile.phone;
  form.email.value = user.email || state.profile?.email || "";

  // 프로그램 목록 로드
  try {
    const q = query(collection(db, "programs"), where("status", "==", "active"));
    const snap = await getDocs(q);
    state.programs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (e) {
    console.warn("프로그램 로드 실패", e);
  }

  // 프로그램 셀렉트 옵션 채우기
  const programSelect = form.programId;
  state.programs.forEach(p => {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = `${p.title} (${formatPrice(p.price)})`;
    programSelect.appendChild(opt);
  });

  document.getElementById("loadingBlock").classList.add("hidden");
  document.getElementById("step1").classList.remove("hidden");

  attachEvents();
}

function attachEvents() {
  // Step 1 → 2
  document.getElementById("applyForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    state.formData = {
      certId: fd.get("certId"),
      programId: fd.get("programId") || null,
      name: fd.get("name").trim(),
      birthDate: fd.get("birthDate"),
      phone: fd.get("phone").trim(),
      memo: fd.get("memo")?.trim() || ""
    };
    if (!state.formData.certId) {
      showToast("자격증을 선택해 주세요", "error");
      return;
    }
    goToStep(2);
  });

  // Step 2: 사진 업로드 영역
  const photoArea = document.getElementById("photoArea");
  const photoInput = document.getElementById("photoInput");

  photoArea.addEventListener("click", () => photoInput.click());
  photoArea.addEventListener("dragover", (e) => {
    e.preventDefault();
    photoArea.style.borderColor = "var(--primary-500)";
    photoArea.style.background = "var(--primary-50)";
  });
  photoArea.addEventListener("dragleave", () => {
    photoArea.style.borderColor = "";
    photoArea.style.background = "";
  });
  photoArea.addEventListener("drop", (e) => {
    e.preventDefault();
    photoArea.style.borderColor = "";
    photoArea.style.background = "";
    const file = e.dataTransfer.files[0];
    if (file) handlePhotoSelect(file);
  });
  photoInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) handlePhotoSelect(file);
  });
  document.getElementById("changePhoto").addEventListener("click", () => {
    photoInput.value = "";
    state.photoFile = null;
    state.photoUrl = null;
    document.getElementById("photoPreview").classList.add("hidden");
    document.getElementById("photoArea").classList.remove("hidden");
    document.getElementById("step2NextBtn").disabled = true;
  });

  // Step 2 → 3 (이미지 업로드 후 진행)
  document.getElementById("step2NextBtn").addEventListener("click", async () => {
    const btn = document.getElementById("step2NextBtn");
    if (!state.photoFile) {
      showToast("증명사진을 선택해 주세요", "error");
      return;
    }
    if (state.photoUrl) {
      goToStep(3);
      return;
    }
    setLoading(btn, true);
    document.getElementById("uploadStatus").innerHTML = `<span style="color:var(--info-500)"><i class="ti ti-cloud-upload"></i> 이미지 업로드 중...</span>`;
    try {
      const result = await uploadImage(state.photoFile, { folder: "applications" });
      state.photoUrl = result.url;
      document.getElementById("uploadStatus").innerHTML = `<span style="color:var(--success-500)"><i class="ti ti-check"></i> 업로드 완료</span>`;
      setLoading(btn, false);
      goToStep(3);
    } catch (err) {
      document.getElementById("uploadStatus").innerHTML = `<span style="color:var(--error-500)"><i class="ti ti-x"></i> ${escapeHtml(err.message)}</span>`;
      setLoading(btn, false);
    }
  });

  // 이전 버튼
  document.querySelectorAll("[data-prev]").forEach(btn => {
    btn.addEventListener("click", () => goToStep(parseInt(btn.dataset.prev, 10)));
  });

  // Step 3 → 4 (Firestore submit)
  document.getElementById("submitBtn").addEventListener("click", submitApplication);
}

function handlePhotoSelect(file) {
  if (!file.type.startsWith("image/")) {
    showToast("이미지 파일만 업로드 가능합니다", "error");
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    showToast("파일 크기는 5MB 이하여야 합니다", "error");
    return;
  }
  state.photoFile = file;
  state.photoUrl = null;

  const reader = new FileReader();
  reader.onload = (e) => {
    document.getElementById("previewImg").src = e.target.result;
    document.getElementById("previewFilename").textContent = file.name;
    document.getElementById("previewSize").textContent = `${(file.size / 1024).toFixed(1)} KB`;
    document.getElementById("uploadStatus").innerHTML = "";
    document.getElementById("photoPreview").classList.remove("hidden");
    document.getElementById("photoArea").classList.add("hidden");
    document.getElementById("step2NextBtn").disabled = false;
  };
  reader.readAsDataURL(file);
}

function goToStep(n) {
  state.step = n;
  for (let i = 1; i <= 4; i++) {
    document.getElementById(`step${i}`).classList.toggle("hidden", i !== n);
  }
  // step indicator 갱신
  const circles = document.querySelectorAll("#stepIndicator .step-circle");
  const labels = document.querySelectorAll("#stepIndicator .step-label");
  const connectors = document.querySelectorAll("#stepIndicator .step-connector");
  circles.forEach((c, i) => {
    const stepNum = i + 1;
    c.classList.remove("done", "active", "pending");
    if (stepNum < n) c.classList.add("done");
    else if (stepNum === n) c.classList.add("active");
    else c.classList.add("pending");
  });
  labels.forEach((l, i) => l.classList.toggle("active", i + 1 === n));
  connectors.forEach((c, i) => c.classList.toggle("done", i + 1 < n));

  if (n === 3) renderConfirm();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderConfirm() {
  const cert = CERT_LABELS[state.formData.certId];
  const program = state.programs.find(p => p.id === state.formData.programId);
  const totalFee = (cert?.fee || 0) + (program?.price || 0);

  const rows = [
    ["신청 자격증", `${cert?.name || "-"} <span class="badge badge-primary" style="margin-left:6px">${formatPrice(cert?.fee)}</span>`],
    ["교육 프로그램", program ? `${escapeHtml(program.title)} <span class="badge badge-neutral" style="margin-left:6px">${formatPrice(program.price)}</span>` : "신청 안 함"],
    ["이름", escapeHtml(state.formData.name)],
    ["생년월일", escapeHtml(state.formData.birthDate)],
    ["연락처", escapeHtml(state.formData.phone)],
    ["이메일", escapeHtml(state.user.email)],
    ["증명사진", `<img src="${state.photoUrl}" style="width:80px;height:108px;object-fit:cover;border-radius:var(--radius-md);border:1px solid var(--neutral-200)">`],
    ["메모", state.formData.memo ? escapeHtml(state.formData.memo) : "-"],
    ["총 금액", `<b style="color:var(--primary-600);font-size:var(--font-size-lg)">${formatPrice(totalFee)}</b>`]
  ];

  document.getElementById("confirmTable").innerHTML = `<tbody>${rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join("")}</tbody>`;
}

async function submitApplication() {
  const btn = document.getElementById("submitBtn");
  setLoading(btn, true);
  try {
    const cert = CERT_LABELS[state.formData.certId];
    const program = state.programs.find(p => p.id === state.formData.programId);
    const totalFee = (cert?.fee || 0) + (program?.price || 0);

    await addDoc(collection(db, "applications"), {
      userId: state.user.uid,
      userName: state.formData.name,
      userEmail: state.user.email,
      userPhone: state.formData.phone,
      birthDate: state.formData.birthDate,
      certId: state.formData.certId,
      certName: cert?.name || "",
      certFee: cert?.fee || 0,
      programId: state.formData.programId,
      programTitle: program?.title || "",
      programPrice: program?.price || 0,
      totalFee,
      profileImageUrl: state.photoUrl,
      memo: state.formData.memo,
      status: "pending",
      paymentStatus: "unpaid",
      adminNote: "",
      appliedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    goToStep(4);
    showToast("신청이 완료되었습니다", "success");
  } catch (err) {
    console.error("신청 실패", err);
    showToast(`신청 실패: ${err.message}`, "error");
    setLoading(btn, false);
  }
}

init();
