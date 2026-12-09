import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../lib/firebase';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isFirebaseEnabled: boolean;
  useLocalMode: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  continueInLocalMode: () => void;
  exitLocalMode: () => void;
}

const LOCAL_MODE_KEY = 'lavendr_force_local_mode';

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [useLocalMode, setUseLocalMode] = useState<boolean>(() => {
    if (!isFirebaseConfigured) return true;
    try {
      return localStorage.getItem(LOCAL_MODE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        setUseLocalMode(false);
        try {
          localStorage.removeItem(LOCAL_MODE_KEY);
        } catch {
          // ignore
        }
      }
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const signInWithGoogle = async () => {
    if (!auth) throw new Error('Firebase is not configured');
    await signInWithPopup(auth, googleProvider);
  };

  const signInWithEmail = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase is not configured');
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signUpWithEmail = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase is not configured');
    await createUserWithEmailAndPassword(auth, email, password);
  };

  const signOut = async () => {
    if (auth && user) {
      await firebaseSignOut(auth);
    }
    setUser(null);
  };

  const continueInLocalMode = () => {
    setUseLocalMode(true);
    try {
      localStorage.setItem(LOCAL_MODE_KEY, 'true');
    } catch {
      // ignore
    }
  };

  const exitLocalMode = () => {
    if (!isFirebaseConfigured) return;
    setUseLocalMode(false);
    try {
      localStorage.removeItem(LOCAL_MODE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isFirebaseEnabled: isFirebaseConfigured,
        useLocalMode: !isFirebaseConfigured || useLocalMode,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signOut,
        continueInLocalMode,
        exitLocalMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
