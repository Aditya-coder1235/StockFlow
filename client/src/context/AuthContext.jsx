import { createContext, useEffect, useState } from "react";
import authService from "../services/authService";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Ask the backend who is logged in when the app first loads.
  useEffect(() => {
    let isActive = true;

    const loadUser = async () => {
      try {
        const data = await authService.getMe();
        if (isActive) setUser(data.user);
      } catch {
        if (isActive) setUser(null);
      } finally {
        if (isActive) setLoading(false);
      }
    };

    loadUser();

    // The API interceptor fires this event when a session expires.
    const handleUnauthorized = () => setUser(null);
    window.addEventListener("stockflow:unauthorized", handleUnauthorized);

    return () => {
      isActive = false;
      window.removeEventListener("stockflow:unauthorized", handleUnauthorized);
    };
  }, []);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    setUser(data.user);
    return data.user;
  };

  const googleLogin = async (idToken) => {
    const data = await authService.googleLogin(idToken);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  };

  const updateProfile = async (payload) => {
    const data = await authService.updateProfile(payload);
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        googleLogin,
        logout,
        updateProfile,
        isAdmin: user?.role === "admin",
        isStaff: user?.role === "staff",
        isCustomer: user?.role === "customer",
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
