import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { signInWithPopup, signOut as firebaseSignOut, onAuthStateChanged } from 'firebase/auth';
import { UserProfile, UserRole } from '../types.ts';

interface AuthContextType {
  user: UserProfile | null;
  role: UserRole;
  token: string | null;
  loading: boolean;
  switchRole: (role: UserRole) => void;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEMO_PROFILES: Record<UserRole, UserProfile> = {
  customer: {
    uid: 'demo-customer-uid',
    email: 'alex.shopper@gmail.com',
    displayName: 'Alex Johnson',
    role: 'customer',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
  },
  seller: {
    uid: 'demo-seller-1-uid',
    email: 'anker.store@marketplace.com',
    displayName: 'Anker Official Seller',
    role: 'seller',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
  },
  admin: {
    uid: 'demo-admin-uid',
    email: 'admin@amazon.market',
    displayName: 'Amazon Admin Ops',
    role: 'admin',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRole] = useState<UserRole>('customer');
  const [user, setUser] = useState<UserProfile | null>(DEMO_PROFILES.customer);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const idToken = await fbUser.getIdToken();
          setToken(idToken);
          setUser({
            uid: fbUser.uid,
            email: fbUser.email || 'user@example.com',
            displayName: fbUser.displayName || 'Marketplace User',
            role: role,
            avatarUrl: fbUser.photoURL || undefined,
          });
        } catch (e) {
          console.error('Error fetching ID token:', e);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [role]);

  const switchRole = (newRole: UserRole) => {
    setRole(newRole);
    if (!token) {
      setUser(DEMO_PROFILES[newRole]);
    } else if (user) {
      setUser({ ...user, role: newRole });
    }
  };

  const signInWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await result.user.getIdToken();
      setToken(idToken);
      setUser({
        uid: result.user.uid,
        email: result.user.email || '',
        displayName: result.user.displayName || 'Marketplace User',
        role: role,
        avatarUrl: result.user.photoURL || undefined,
      });
    } catch (error) {
      console.error('Sign-in failed:', error);
      alert('Sign-in notice: Google Popup closed or restricted in preview. Using demo role credentials.');
    }
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
    } catch (e) {
      console.error(e);
    }
    setToken(null);
    setUser(DEMO_PROFILES.customer);
    setRole('customer');
  };

  return (
    <AuthContext.Provider value={{ user, role, token, loading, switchRole, signInWithGoogle, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
