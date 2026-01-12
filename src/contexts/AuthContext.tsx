import React, { createContext, useContext, useState } from "react";

type UserRole = "admin" | "steward" | "chef" | null;

interface AuthContextValue {
  isAuthenticated: boolean;
  userRole: UserRole;
  userEmail: string | null;
  setAuthAfterLogin: (payload: {
    token: string;
    role?: UserRole;
    email?: string;
  }) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

interface Props {
  children: React.ReactNode;
}

export function AuthProvider({ children }: Props) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return !!sessionStorage.getItem("token");
  });

  const [userRole, setUserRole] = useState<UserRole>(() => {
    return (sessionStorage.getItem("userRole") as UserRole) || null;
  });

  const [userEmail, setUserEmail] = useState<string | null>(() => {
    return sessionStorage.getItem("userEmail");
  });

  const setAuthAfterLogin = ({ token, role, email }: {
    token: string;
    role?: UserRole;
    email?: string;
  }) => {
    sessionStorage.setItem("token", token);

    if (role) sessionStorage.setItem("userRole", role);
    if (email) sessionStorage.setItem("userEmail", email);

    setIsAuthenticated(true);
    setUserRole(role ?? null);
    setUserEmail(email ?? null);
  };


  const logout = () => {
    sessionStorage.clear();

    setIsAuthenticated(false);
    setUserRole(null);
    setUserEmail(null);
  };

  const value: AuthContextValue = {
    isAuthenticated,
    userRole,
    userEmail,
    setAuthAfterLogin,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
