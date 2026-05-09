// 공통 헤더/푸터 렌더링
import { watchAuthState, signOut, getUserProfile } from "./auth.js";

const SITE_INFO = {
  name: "뉴콘텐츠능력개발원",
  ceo: "김미영",
  phone: "063-717-1001",
  email: "dpham@nate.com",
  address: "전북특별자치도 전주시 완산구 기린대로 219"
};

export function renderHeader(activePage = "") {
  const isRoot = !window.location.pathname.includes("/pages/");
  const base = isRoot ? "" : "../";

  const html = `
    <header class="site-header">
      <div class="nav-top-bar">
        <div>고객센터 ${SITE_INFO.phone} · 평일 09:00-18:00</div>
        <div id="navTopUser">불러오는 중...</div>
      </div>
      <nav class="nav-main">
        <a class="nav-logo" href="${base}index.html">
          <div class="nav-logo-mark"><i class="ti ti-video"></i></div>
          <span class="nav-logo-text">${SITE_INFO.name}</span>
        </a>
        <div class="nav-links" id="navLinks">
          <a class="nav-link ${activePage === "about" ? "active" : ""}" href="${base}pages/about.html">기관소개</a>
          <a class="nav-link ${activePage === "certifications" ? "active" : ""}" href="${base}pages/certifications.html">자격증안내</a>
          <a class="nav-link ${activePage === "programs" ? "active" : ""}" href="${base}pages/programs.html">교육프로그램</a>
          <a class="nav-link ${activePage === "apply" ? "active" : ""}" href="${base}pages/apply.html">자격증신청</a>
          <a class="nav-link ${activePage === "mypage" ? "active" : ""} hidden" id="navMyPage" href="${base}pages/mypage.html">마이페이지</a>
          <a class="nav-link ${activePage === "admin" ? "active" : ""} hidden" id="navAdmin" href="${base}pages/admin.html">관리자</a>
        </div>
        <div class="nav-actions" id="navActions">
          <a class="btn btn-outline-light btn-sm" id="navLoginBtn" href="${base}pages/login.html">로그인</a>
          <a class="btn btn-accent btn-sm" href="${base}pages/apply.html"><i class="ti ti-pencil"></i> 자격증 신청</a>
        </div>
        <button class="nav-toggle" id="navToggle" aria-label="메뉴"><i class="ti ti-menu-2"></i></button>
      </nav>
    </header>
  `;

  const placeholder = document.getElementById("siteHeader");
  if (placeholder) placeholder.innerHTML = html;
  else document.body.insertAdjacentHTML("afterbegin", html);

  // 모바일 메뉴 토글
  const toggle = document.getElementById("navToggle");
  const links = document.getElementById("navLinks");
  if (toggle && links) {
    toggle.addEventListener("click", () => links.classList.toggle("show"));
  }

  // 인증 상태 반영
  watchAuthState(async (user) => {
    const navTopUser = document.getElementById("navTopUser");
    const navLoginBtn = document.getElementById("navLoginBtn");
    const navMyPage = document.getElementById("navMyPage");
    const navAdmin = document.getElementById("navAdmin");

    if (user) {
      let profile = null;
      try { profile = await getUserProfile(user.uid); } catch (e) { /* ignore */ }
      const name = profile?.name || user.displayName || user.email;

      if (navTopUser) {
        navTopUser.innerHTML = `
          <span><b>${name}</b>님 환영합니다</span>
          <a href="#" id="navSignOut">로그아웃</a>
        `;
        document.getElementById("navSignOut")?.addEventListener("click", async (e) => {
          e.preventDefault();
          await signOut();
          window.location.href = `${base}index.html`;
        });
      }
      if (navLoginBtn) {
        navLoginBtn.textContent = "로그아웃";
        navLoginBtn.href = "#";
        navLoginBtn.onclick = async (e) => {
          e.preventDefault();
          await signOut();
          window.location.href = `${base}index.html`;
        };
      }
      if (navMyPage) navMyPage.classList.remove("hidden");
      if (profile?.role === "admin" && navAdmin) navAdmin.classList.remove("hidden");
    } else {
      if (navTopUser) navTopUser.innerHTML = `
        <a href="${base}pages/login.html">로그인</a>
        <a href="${base}pages/login.html?tab=signup">회원가입</a>
      `;
      if (navMyPage) navMyPage.classList.add("hidden");
      if (navAdmin) navAdmin.classList.add("hidden");
    }
  });
}

export function renderFooter() {
  const isRoot = !window.location.pathname.includes("/pages/");
  const base = isRoot ? "" : "../";

  const html = `
    <footer class="site-footer">
      <div class="footer-inner">
        <div>
          <div class="footer-brand">
            <div class="footer-brand-mark"><i class="ti ti-video"></i></div>
            <div class="footer-brand-text">${SITE_INFO.name}</div>
          </div>
          <div class="footer-info">
            <div><strong>대표</strong>${SITE_INFO.ceo}</div>
            <div><strong>연락처</strong>${SITE_INFO.phone}</div>
            <div><strong>이메일</strong>${SITE_INFO.email}</div>
            <div><strong>주소</strong>${SITE_INFO.address}</div>
          </div>
        </div>
        <div class="footer-col">
          <div class="footer-col-title">바로가기</div>
          <a href="${base}pages/about.html">기관소개</a>
          <a href="${base}pages/certifications.html">자격증안내</a>
          <a href="${base}pages/programs.html">교육프로그램</a>
          <a href="${base}pages/apply.html">자격증신청</a>
        </div>
        <div class="footer-col">
          <div class="footer-col-title">고객지원</div>
          <a href="${base}pages/login.html">로그인</a>
          <a href="${base}pages/login.html?tab=signup">회원가입</a>
          <a href="${base}pages/mypage.html">마이페이지</a>
          <a href="mailto:${SITE_INFO.email}">문의하기</a>
        </div>
      </div>
      <div class="footer-bottom">
        © ${new Date().getFullYear()} ${SITE_INFO.name}. All rights reserved.
      </div>
    </footer>
  `;

  const placeholder = document.getElementById("siteFooter");
  if (placeholder) placeholder.innerHTML = html;
  else document.body.insertAdjacentHTML("beforeend", html);
}

export const SITE = SITE_INFO;
