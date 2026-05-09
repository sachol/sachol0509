// 인증 모듈
import { auth, db } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import {
  doc, setDoc, getDoc, updateDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

const googleProvider = new GoogleAuthProvider();

export async function signUp({ email, password, name, phone }) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  const user = cred.user;
  if (name) await updateProfile(user, { displayName: name });

  await setDoc(doc(db, "users", user.uid), {
    email,
    name: name || "",
    phone: phone || "",
    role: "student",
    createdAt: serverTimestamp()
  });
  return user;
}

export async function signIn(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function signInWithGoogle() {
  const cred = await signInWithPopup(auth, googleProvider);
  const user = cred.user;
  // 첫 로그인 시 users 문서 생성
  const userDocRef = doc(db, "users", user.uid);
  const snap = await getDoc(userDocRef);
  if (!snap.exists()) {
    await setDoc(userDocRef, {
      email: user.email || "",
      name: user.displayName || "",
      phone: user.phoneNumber || "",
      role: "student",
      profileImageUrl: user.photoURL || "",
      createdAt: serverTimestamp()
    });
  }
  return user;
}

export async function signOut() {
  await firebaseSignOut(auth);
}

export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email);
}

export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function updateUserProfile(uid, data) {
  await updateDoc(doc(db, "users", uid), {
    ...data,
    updatedAt: serverTimestamp()
  });
}

// 인증 상태 구독 (한번만 호출되는 Promise)
export function getCurrentUser() {
  return new Promise((resolve) => {
    const unsub = onAuthStateChanged(auth, (user) => {
      unsub();
      resolve(user);
    });
  });
}

export function watchAuthState(callback) {
  return onAuthStateChanged(auth, callback);
}

// 로그인 필수 페이지 가드
export async function requireAuth(redirectTo = "/pages/login.html") {
  const user = await getCurrentUser();
  if (!user) {
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `${redirectTo}?next=${next}`;
    return null;
  }
  return user;
}

// 관리자 가드
export async function requireAdmin(redirectTo = "/index.html") {
  const user = await requireAuth();
  if (!user) return null;
  const profile = await getUserProfile(user.uid);
  if (!profile || profile.role !== "admin") {
    alert("관리자 권한이 필요합니다.");
    window.location.href = redirectTo;
    return null;
  }
  return { user, profile };
}

// 친절한 에러 메시지
export function authErrorMessage(error) {
  const code = error?.code || "";
  const map = {
    "auth/invalid-email": "올바른 이메일 형식이 아닙니다.",
    "auth/user-not-found": "등록되지 않은 이메일입니다.",
    "auth/wrong-password": "비밀번호가 일치하지 않습니다.",
    "auth/invalid-credential": "이메일 또는 비밀번호가 올바르지 않습니다.",
    "auth/email-already-in-use": "이미 사용 중인 이메일입니다.",
    "auth/weak-password": "비밀번호는 최소 6자 이상이어야 합니다.",
    "auth/popup-closed-by-user": "로그인 창이 닫혔습니다.",
    "auth/network-request-failed": "네트워크 연결을 확인해 주세요.",
    "auth/too-many-requests": "잠시 후 다시 시도해 주세요."
  };
  return map[code] || error.message || "로그인 처리 중 오류가 발생했습니다.";
}
