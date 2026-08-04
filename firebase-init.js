import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyD06XQ2y_aXs8NipqnBbEtvo_cL2Jwsjmg",
  authDomain: "entrcafe-b62b9.firebaseapp.com",
  projectId: "entrcafe-b62b9",
  storageBucket: "entrcafe-b62b9.firebasestorage.app",
  messagingSenderId: "934965536692",
  appId: "1:934965536692:web:bce6b7de024701724534e1"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Export instances to be used by other modules
export { db, auth, collection, getDocs, doc, setDoc, deleteDoc, onSnapshot, signInWithEmailAndPassword, onAuthStateChanged, signOut };
