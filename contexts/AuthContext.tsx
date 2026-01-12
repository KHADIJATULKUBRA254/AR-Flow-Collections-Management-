import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UserRole } from '../types';
import { auth, db } from '../services/firebase';
import { onAuthStateChanged, User, signOut } from 'firebase/auth';
import { ref, get, set } from 'firebase/database';

interface AuthContextType {
  user: User | null;
  role: UserRole;
  loading: boolean;
  canEdit: boolean;
  canViewOnly: boolean;
  isAdmin: boolean;
  isAgent: boolean;
  logout: () => Promise<void>;
  setUserRole: (uid: string, role: UserRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole>(UserRole.VIEWER);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Fetch user role from DB
        const roleRef = ref(db, `users/${currentUser.uid}/role`);
        const snapshot = await get(roleRef);
        if (snapshot.exists()) {
          setRole(snapshot.val() as UserRole);
        } else {
          setRole(UserRole.VIEWER);
        }
      } else {
        setRole(UserRole.VIEWER);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const logout = async () => {
    await signOut(auth);
  };

  const setUserRole = async (uid: string, newRole: UserRole) => {
    await set(ref(db, `users/${uid}/role`), newRole);
    setRole(newRole);
  };

  const isAdmin = role === UserRole.ADMIN;
  const isAgent = role === UserRole.AGENT;
  const canEdit = isAdmin || isAgent;
  const canViewOnly = role === UserRole.VIEWER;

  return (
    <AuthContext.Provider value={{ user, role, loading, canEdit, canViewOnly, isAdmin, isAgent, logout, setUserRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};