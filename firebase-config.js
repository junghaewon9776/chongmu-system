// Firebase 설정 - 총무시스템
const firebaseConfig = {
  apiKey: "AIzaSyBxFVqdwOFaDUFYdwUroE7-aBa44n5-obE",
  authDomain: "gongsa-management.firebaseapp.com",
  databaseURL: "https://gongsa-management-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "gongsa-management",   // 옛 공사관리 시험판 프로젝트 — 이름만 「총무시스템」으로 바꿔 씀 (ID는 못 바꿈)
  storageBucket: "gongsa-management.firebasestorage.app",
  messagingSenderId: "817137757689",
  appId: "1:817137757689:web:316481535ed6c6892b2128"
};

firebase.initializeApp(firebaseConfig);
const fbDb = firebase.database();
const fbAuth = firebase.auth();

// 🔑 로그인 도우미(Apps Script) 주소 — 비어 있으면 예전 로그인 방식 (2026-10 보안작업 2단계, AuthHelper_GAS.js)
var SEC_AUTH_URL = "https://script.google.com/macros/s/AKfycbylFvbMgcGfy6E9fRXq-V2LPogguDKNVtfq1YI_baBES1q58SVxmJdfm54uI_MORxFa/exec";
var SEC_SYS = "chongmu";
