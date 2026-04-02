import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    // Helper to fetch profile and set user
    const resolveUser = async (sessionUser) => {
      if (!sessionUser) {
        if (mounted) setUser(null);
        return;
      }

      try {
        console.log('AuthContext: Resolving user profile...', sessionUser.id);
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', sessionUser.id)
          .single();

        if (mounted) {
          if (error && error.code !== 'PGRST116') { // PGRST116 is 'no rows'
            console.warn('Profile fetch error:', error);
          }
          setUser({ ...sessionUser, profile: profile || null });
        }
      } catch (err) {
        console.error('Profile resolution failed:', err);
        if (mounted) setUser({ ...sessionUser, profile: null });
      }
    };

    // Initial check
    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          // Set user immediately so app can mount
          setUser({ ...session.user, profile: null });
          // Then fetch profile in background
          resolveUser(session.user);
        }
      } catch (err) {
        console.error('Initial session fetch failed:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initAuth();

    // Listen for changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('AuthContext Event:', event, session?.user?.email);
      if (session?.user) {
        setUser(prev => prev?.id === session.user.id ? prev : { ...session.user, profile: null });
        resolveUser(session.user);
      } else {
        setUser(null);
      }
      if (mounted) setLoading(false);
    });

    // Safety timeout
    const timer = setTimeout(() => {
      if (mounted && loading) {
        console.warn('Auth loading safety timeout hit');
        setLoading(false);
      }
    }, 5000);

    return () => {
      mounted = false;
      subscription?.unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
    signUp: (email, password) => supabase.auth.signUp({ email, password, options: { data: { full_name: '' } } }),
    signOut: () => supabase.auth.signOut()
  }), [user, loading]);

  return (
    <AuthContext.Provider value={value}>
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

