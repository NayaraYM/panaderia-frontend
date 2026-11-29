import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { 
    getFirestore, 
    collection, 
    getDocs, 
    addDoc, 
    doc, 
    setDoc,
    getDoc,
    updateDoc, 
    deleteDoc 
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";
import { 
    getAuth, 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword,
    onAuthStateChanged, 
    signOut 
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyCAbkJOqpDNOJEx30LtyGp_NLIZSdYKU4s",
    authDomain: "dulce-horno-prod.firebaseapp.com",
    projectId: "dulce-horno-prod",
    storageBucket: "dulce-horno-prod.firebasestorage.app",
    messagingSenderId: "435669369171",
    appId: "1:435669369171:web:3bfa94f589bffd889da1a6"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

export { 
    collection, 
    getDocs, 
    addDoc, 
    doc, 
    setDoc,
    getDoc,
    updateDoc, 
    deleteDoc,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    signOut
};
