// 공통 유틸리티

export function showToast(message, type = "default", duration = 2500) {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add("show"));
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

export function formatDate(timestamp) {
  if (!timestamp) return "-";
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  if (isNaN(date.getTime())) return "-";
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;
}

export function formatDateTime(timestamp) {
  if (!timestamp) return "-";
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  if (isNaN(date.getTime())) return "-";
  return `${formatDate(date)} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function formatPrice(num) {
  if (num === 0 || num === "0") return "무료";
  if (num == null) return "-";
  return new Intl.NumberFormat("ko-KR").format(num) + "원";
}

export function formatPhone(phone) {
  if (!phone) return "-";
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 11) return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
  if (digits.length === 10) return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  return phone;
}

export function escapeHtml(str) {
  if (str == null) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function statusBadge(status) {
  const map = {
    pending: { cls: "badge-warning", label: "대기중" },
    approved: { cls: "badge-success", label: "승인됨" },
    rejected: { cls: "badge-error", label: "거부됨" }
  };
  const m = map[status] || { cls: "badge-neutral", label: status || "-" };
  return `<span class="badge ${m.cls}">${m.label}</span>`;
}

export function paymentBadge(status) {
  const map = {
    paid: { cls: "badge-success", label: "결제완료" },
    unpaid: { cls: "badge-neutral", label: "미결제" }
  };
  const m = map[status] || { cls: "badge-neutral", label: status || "-" };
  return `<span class="badge ${m.cls}">${m.label}</span>`;
}

export function levelBadge(level) {
  if (level === "1급") return `<span class="badge badge-solid-primary">1급</span>`;
  if (level === "2급") return `<span class="badge badge-primary">2급</span>`;
  return `<span class="badge badge-neutral">${escapeHtml(level || "-")}</span>`;
}

export function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

export function setLoading(button, loading) {
  if (!button) return;
  if (loading) {
    button.disabled = true;
    button.dataset.originalText = button.innerHTML;
    button.innerHTML = `<span class="spinner spinner-sm"></span> 처리중...`;
  } else {
    button.disabled = false;
    if (button.dataset.originalText) button.innerHTML = button.dataset.originalText;
  }
}
