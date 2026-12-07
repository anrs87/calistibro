import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import { doc, getFirestore, onSnapshot, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyAsoxbhlF0DMxykJnuM7NybZUGuX_uNbWM',
  authDomain: 'calistibro-30-anrs.firebaseapp.com',
  projectId: 'calistibro-30-anrs',
  storageBucket: 'calistibro-30-anrs.firebasestorage.app',
  messagingSenderId: '944039723334',
  appId: '1:944039723334:web:297715a76aa316dabd2547',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogle() {
  try {
    return await signInWithPopup(auth, googleProvider);
  } catch (err) {
    if (
      err?.code === 'auth/popup-blocked' ||
      err?.code === 'auth/operation-not-supported-in-this-environment'
    ) {
      return signInWithRedirect(auth, googleProvider);
    }
    throw err;
  }
}

export async function signOutUser() {
  return signOut(auth);
}

export function subscribeAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

export function subscribeUserDoc(uid, onData, onError) {
  const ref = doc(db, 'users', uid);
  return onSnapshot(
    ref,
    (snap) => {
      onData(snap.exists() ? snap.data() : null);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function saveUserDoc(uid, state) {
  const ref = doc(db, 'users', uid);
  const payload = {
    version: 1,
    settings: {
      startDate: state.settings.startDate,
      reminderTime: state.settings.reminderTime,
      geminiApiKey: state.settings.geminiApiKey || '',
      geminiModel: state.settings.geminiModel || 'gemini-3.8-flash',
    },
    days: state.days || {},
    chatHistory: Array.isArray(state.chatHistory) ? state.chatHistory.slice(-60) : [],
    updatedAt: new Date().toISOString(),
  };
  await setDoc(ref, payload);
}
