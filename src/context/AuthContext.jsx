import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const AuthContext = createContext(null);

async function authRequest(path, { method = 'GET', body, signal } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    headers['X-Dashora-Request'] = '1';
  }

  let response;
  try {
    response = await fetch(`/api/auth${path}`, {
      method,
      headers,
      credentials: 'same-origin',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Could not reach Dashora. Check that the local app and authentication server are running.');
  }

  if (response.status === 204) return null;

  let data;
  try {
    data = await response.json();
  } catch (error) {
    throw new Error(`Dashora returned an unreadable response (${response.status}).`);
  }

  if (!response.ok) {
    const requestError = new Error(data.error ?? 'The request could not be completed.');
    requestError.fields = data.fields ?? {};
    requestError.status = response.status;
    throw requestError;
  }

  return data;
}

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [status, setStatus] = useState('loading');
  const [sessionError, setSessionError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    authRequest('/me', { signal: controller.signal })
      .then(({ customer: currentCustomer }) => {
        setCustomer(currentCustomer);
        setStatus('ready');
      })
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setSessionError(error.message);
        setStatus('error');
      });

    return () => controller.abort();
  }, []);

  const signIn = useCallback(async (credentials) => {
    const { customer: signedInCustomer } = await authRequest('/login', {
      method: 'POST',
      body: credentials,
    });
    setCustomer(signedInCustomer);
    setSessionError('');
    setStatus('ready');
    return signedInCustomer;
  }, []);

  const register = useCallback(async (details) => {
    const { customer: newCustomer } = await authRequest('/register', {
      method: 'POST',
      body: details,
    });
    setCustomer(newCustomer);
    setSessionError('');
    setStatus('ready');
    return newCustomer;
  }, []);

  const signOut = useCallback(async () => {
    await authRequest('/logout', { method: 'POST', body: {} });
    setCustomer(null);
  }, []);

  const updateProfile = useCallback(async (profile) => {
    const { customer: updatedCustomer } = await authRequest('/profile', {
      method: 'PATCH',
      body: profile,
    });
    setCustomer(updatedCustomer);
    return updatedCustomer;
  }, []);

  const changePassword = useCallback(async (passwords) => {
    const { customer: updatedCustomer } = await authRequest('/password', {
      method: 'PATCH',
      body: passwords,
    });
    setCustomer(updatedCustomer);
    return updatedCustomer;
  }, []);

  const value = useMemo(() => ({
    customer,
    status,
    sessionError,
    signIn,
    register,
    signOut,
    updateProfile,
    changePassword,
  }), [customer, status, sessionError, signIn, register, signOut, updateProfile, changePassword]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
