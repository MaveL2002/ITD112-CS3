// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDkwqKfK5Rcfgdl3P4-z93ez7SaJQi9GkA",
  authDomain: "filipinoemigrantsdb-2f715.firebaseapp.com",
  projectId: "filipinoemigrantsdb-2f715",
  storageBucket: "filipinoemigrantsdb-2f715.appspot.com",
  messagingSenderId: "737736382897",
  appId: "1:737736382897:web:b5454d3244ea039aa9c590"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const db = getFirestore(app);
export const storage = getStorage(app);

// Initialize Firebase Auth and attempt anonymous sign-in.
// Some Firestore rules require request.auth != null; anonymous
// auth is a safe way to get an authenticated context for read-only
// clients during development.
export const auth = getAuth(app);
signInAnonymously(auth)
  .then((credential) => {
    console.log("Anonymous sign-in successful. uid:", credential?.user?.uid);
  })
  .catch((err) => {
    // Log but don't throw — the app should still work if rules allow public reads.
    console.warn("Anonymous sign-in failed:", err?.code || err?.message || err);
  });

// Log auth state changes for easier debugging
onAuthStateChanged(auth, (user) => {
  if (user) {
    console.log("Auth state: signed in (uid):", user.uid);
  } else {
    console.log("Auth state: signed out");
  }
});
