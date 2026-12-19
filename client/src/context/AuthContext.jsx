import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { setUnauthorizedHandler } from '../api/axios';
import { getCurrentUser, loginUser, registerUser } from '../api/auth.api';
import { TOKEN_KEY } from '../utils/constants';
import { AuthContext } from './authContext';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Only "loading" if there is a stored token we need to verify.
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    // Called by the Axios interceptor when a protected request returns 401.
    setUnauthorizedHandler(() => {
      setUser(null);
      toast.error('Your session has expired. Please log in again.');
    });

    if (!localStorage.getItem(TOKEN_KEY)) return undefined;

    let ignore = false;
    getCurrentUser()
      .then((currentUser) => {
        if (!ignore) setUser(currentUser);
      })
      .catch(() => {
        // 401s are already handled by the interceptor; other errors leave the user logged out.
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  async function login(credentials) {
    const { user: loggedInUser, token } = await loginUser(credentials);
    localStorage.setItem(TOKEN_KEY, token);
    setUser(loggedInUser);
  }

  async function register(details) {
    const { user: newUser, token } = await registerUser(details); // backend returns a token on register
    localStorage.setItem(TOKEN_KEY, token);
    setUser(newUser);
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}