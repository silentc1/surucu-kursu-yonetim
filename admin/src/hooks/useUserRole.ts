import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useUserRole = () => {
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserRole = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data, error } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', user.id)
            .single(); // .maybeSingle() yerine .single() daha net olabilir

          if (error) throw error;
          
          setRole(data?.role ?? null);
        }
      } catch (error) {
        console.error("Kullanıcı rolü alınırken hata:", error);
        setRole(null); // Hata durumunda rolü null yap
      } finally {
        setLoading(false);
      }
    };

    fetchUserRole();
  }, []);

  return { role, loading };
};