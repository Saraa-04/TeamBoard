import { useCallback, useEffect, useMemo, useState } from "react";
import { authApi } from "../services/api";
import { TOKEN_KEY } from "../config";
import { AuthContext } from "./contexts";
import { useToast } from "./hooks";

export function AuthProvider({ children }) {
  const toast = useToast();
  const [user, setUser] = useState(null);
  // While a saved token is being verified we show a splash, not the login page
  const [checking, setChecking] = useState(() => !!localStorage.getItem(TOKEN_KEY));

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem("selectedBoardId");
    setUser(null);
  }, []);

  // Verify the saved token once on load
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;

    const controller = new AbortController();

    authApi
      .me(controller.signal)
      .then((data) => setUser(data.user))
      .catch((err) => {
        if (err.name === "AbortError") return;
        // A 401 already cleared nothing yet, so do it here. A network error
        // keeps the token so a refresh can try again.
        if (err.status === 401) logout();
      })
      .finally(() => {
        if (!controller.signal.aborted) setChecking(false);
      });

    return () => controller.abort();
  }, [logout]);

  // The API client fires this when any request comes back 401
  useEffect(() => {
    const handleExpired = () => {
      if (!localStorage.getItem(TOKEN_KEY)) return;
      logout();
      toast.info("Your session expired. Please sign in again.");
    };

    window.addEventListener("auth:expired", handleExpired);
    return () => window.removeEventListener("auth:expired", handleExpired);
  }, [logout, toast]);

  const signIn = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    localStorage.setItem(TOKEN_KEY, data.token);
    setUser(data.user);
  }, []);

  const signUp = useCallback(
    async (details) => {
      await authApi.register(details);
      await signIn({ email: details.email, password: details.password });
    },
    [signIn]
  );

  const value = useMemo(
    () => ({ user, checking, signIn, signUp, logout }),
    [user, checking, signIn, signUp, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
