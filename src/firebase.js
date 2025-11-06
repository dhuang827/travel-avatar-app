import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBkdvNpktgDv6bh1zWrOzPQjOx5Wu2Wl4g",
  authDomain: "travel-avatar-app.firebaseapp.com",
  projectId: "travel-avatar-app",
  storageBucket: "travel-avatar-app.firebasestorage.app",
  messagingSenderId: "830801594095",
  appId: "1:830801594095:web:9e0745e154fc92876abd1a",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);