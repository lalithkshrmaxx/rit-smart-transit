import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';
import { getFirestore } from 'firebase/firestore';

// Direct production credentials with env fallback so it works everywhere on Netlify / Vercel
const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBgpKzyAST2-AnBoqGjhmAahLqqKJX7Tgg",
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "rit-smart-transit.firebaseapp.com",
  databaseURL:       import.meta.env.VITE_FIREBASE_DATABASE_URL || "https://rit-smart-transit-default-rtdb.firebaseio.com",
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID || "rit-smart-transit",
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "rit-smart-transit.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "382930322463",
  appId:             import.meta.env.VITE_FIREBASE_APP_ID || "1:382930322463:web:8975b870dd61ee8ef7012a",
};

const app = initializeApp(firebaseConfig);

export const rtdb = getDatabase(app);
export const db   = getFirestore(app);
export default app;
