// Firebase 초기화
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCISVErkiWkTAyysunU-5z3qjJP6yFp1bs",
  authDomain: "n8n-gpters.firebaseapp.com",
  projectId: "n8n-gpters",
  storageBucket: "n8n-gpters.firebasestorage.app",
  messagingSenderId: "957831509529",
  appId: "1:957831509529:web:6950887038c898e8bf9c88"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
