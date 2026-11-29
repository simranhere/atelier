import { createContext, useContext, useState, type ReactNode } from "react";
import type { Role, User } from "./types";

interface AuthCtx {
  user: User | null;
  signIn: (token: string, user: User) => void;
  signOut: () => void;
}

const Ctx = createContext<AuthCtx>(null!);

function read(): User | null {
  try { return JSON.parse(localStorage.getItem("atelier.user") || "null"); } catch { return null; }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => (localStorage.getItem("atelier.token") ? read() : null));

  const signIn = (token: string, u: User) => {
    localStorage.setItem("atelier.token", token);
    localStorage.setItem("atelier.user", JSON.stringify(u));
    setUser(u);
  };
  const signOut = () => {
    localStorage.removeItem("atelier.token");
    localStorage.removeItem("atelier.user");
    setUser(null);
  };
  return <Ctx.Provider value={{ user, signIn, signOut }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

export const homeFor = (r?: Role) => (r === "Tailor" ? "/studio" : r === "Admin" ? "/admin" : r === "Customer" ? "/me" : "/");
