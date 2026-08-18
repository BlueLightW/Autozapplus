
import { useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { ref, get } from 'firebase/database';
import { auth, rtdb } from '@/lib/firebase';

interface AdminState {
  isAdmin: boolean;
  isLoading: boolean;
  idToken: string | null;
  setIsAdmin: React.Dispatch<React.SetStateAction<boolean>>;
}

/**
 * Hook customizado para verificar o status de administrador de um usuário.
 * * NOTA: As listas de UIDs de administradores devem estar nos caminhos 'admin/uids' e/ou 'adminpleno/uids' no RTDB.
 */
export const useAdmin = (): AdminState => {
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Effect to get the current user
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  // Effect to get the ID token only when the user changes
  useEffect(() => {
    const fetchToken = async () => {
      if (currentUser) {
        try {
          const token = await currentUser.getIdToken();
          setIdToken(token);
        } catch (error) {
          console.error('useAdmin: Error fetching ID token:', error);
          setIdToken(null);
        }
      } else {
        setIdToken(null);
      }
    };
    fetchToken();
  }, [currentUser]);
  
  // Effect to check admin status when user or token changes
  useEffect(() => {
    const checkAdminStatus = async () => {
      if (!currentUser || !idToken) {
        setIsAdmin(false);
        setIsLoading(false);
        return;
      }
      
      setIsLoading(true);
      try {
        if (!rtdb) {
          console.error("useAdmin: RTDB not initialized.");
          setIsAdmin(false);
          return;
        }

        const adminRef = ref(rtdb, 'admin/uids');
        const adminPlenoRef = ref(rtdb, 'adminpleno/uids');

        const [adminSnapshot, adminPlenoSnapshot] = await Promise.all([
          get(adminRef),
          get(adminPlenoRef)
        ]);

        let isUserAdmin = false;
        if (adminSnapshot.exists() && adminSnapshot.hasChild(currentUser.uid)) {
          isUserAdmin = true;
        }
        
        if (!isUserAdmin && adminPlenoSnapshot.exists() && adminPlenoSnapshot.hasChild(currentUser.uid)) {
          isUserAdmin = true;
        }
        
        setIsAdmin(isUserAdmin);
      } catch (error) {
        console.error('useAdmin: Error checking admin status:', error);
        setIsAdmin(false);
      } finally {
        setIsLoading(false);
      }
    };
    
    checkAdminStatus();
  }, [currentUser, idToken]);

  return { isAdmin, isLoading, idToken, setIsAdmin };
};
