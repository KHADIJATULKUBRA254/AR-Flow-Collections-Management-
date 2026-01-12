import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyC_KVRu2Eb4qIyvuUneFtFfaJaN3dUUBvk",
  authDomain: "finance-c414c.firebaseapp.com",
  projectId: "finance-c414c",
  storageBucket: "finance-c414c.firebasestorage.app",
  messagingSenderId: "885572699548",
  appId: "1:885572699548:web:27c684609775f69301b459"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);