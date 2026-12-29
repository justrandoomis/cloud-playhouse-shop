import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { DeliveryAddress } from '@/types';
import { useToast } from './use-toast';

export const useAddresses = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);
  const [loading, setLoading] = useState(true);

  const userId = user?.id;
  const fetchAddresses = useCallback(async () => {
    if (!userId) {
      setAddresses([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('user_addresses')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const mappedAddresses: DeliveryAddress[] = (data || []).map(addr => ({
        id: addr.id,
        name: addr.name,
        phone: addr.phone,
        province: addr.province,
        nearestLandmark: addr.nearest_landmark || '',
        fullAddress: addr.full_address || '',
        isDefault: addr.is_default || false,
      }));

      // If no addresses have isDefault set, set the first one as default
      if (mappedAddresses.length > 0 && !mappedAddresses.some(a => a.isDefault)) {
        mappedAddresses[0].isDefault = true;
        // Update in database
        await supabase
          .from('user_addresses')
          .update({ is_default: true })
          .eq('id', mappedAddresses[0].id);
      }

      setAddresses(mappedAddresses);
    } catch (err) {
      console.error('Error fetching addresses:', err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const addAddress = async (address: Omit<DeliveryAddress, 'id'>) => {
    if (!user) return null;

    try {
      // If this is the first address or isDefault is true, set all others to non-default
      if (address.isDefault || addresses.length === 0) {
        await supabase
          .from('user_addresses')
          .update({ is_default: false })
          .eq('user_id', user.id);
      }

      const { data, error } = await supabase
        .from('user_addresses')
        .insert({
          user_id: user.id,
          name: address.name,
          phone: address.phone,
          province: address.province,
          nearest_landmark: address.nearestLandmark,
          full_address: address.fullAddress,
          is_default: address.isDefault || addresses.length === 0, // First address is always default
        })
        .select()
        .single();

      if (error) throw error;

      const newAddress: DeliveryAddress = {
        id: data.id,
        name: data.name,
        phone: data.phone,
        province: data.province,
        nearestLandmark: data.nearest_landmark || '',
        fullAddress: data.full_address || '',
        isDefault: data.is_default || false,
      };

      // Update local state
      if (newAddress.isDefault) {
        setAddresses(prev => [...prev.map(a => ({ ...a, isDefault: false })), newAddress]);
      } else {
        setAddresses(prev => [...prev, newAddress]);
      }

      return newAddress;
    } catch (err) {
      console.error('Error adding address:', err);
      toast({ title: 'خطأ', description: 'فشل في إضافة العنوان', variant: 'destructive' });
      return null;
    }
  };

  const updateAddress = async (address: DeliveryAddress) => {
    if (!user) {
      toast({ title: 'خطأ', description: 'يجب تسجيل الدخول أولاً', variant: 'destructive' });
      return false;
    }

    try {
      // If setting as default, unset all others first
      if (address.isDefault) {
        const { error: clearErr } = await supabase
          .from('user_addresses')
          .update({ is_default: false })
          .eq('user_id', user.id);
        if (clearErr) throw clearErr;
      }

      const { data, error } = await supabase
        .from('user_addresses')
        .update({
          name: address.name,
          phone: address.phone,
          province: address.province,
          nearest_landmark: address.nearestLandmark,
          full_address: address.fullAddress,
          is_default: address.isDefault,
        })
        .eq('id', address.id)
        .eq('user_id', user.id)
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('لم يتم تحديث أي عنوان (تحقق من الصلاحيات)');
      }

      // Update local state
      if (address.isDefault) {
        setAddresses(prev => prev.map(a => 
          a.id === address.id ? address : { ...a, isDefault: false }
        ));
      } else {
        setAddresses(prev => prev.map(a => a.id === address.id ? address : a));
      }

      return true;
    } catch (err) {
      console.error('Error updating address:', err);
      toast({
        title: 'خطأ',
        description: err instanceof Error ? err.message : 'فشل في تحديث العنوان',
        variant: 'destructive',
      });
      return false;
    }
  };

  const deleteAddress = async (addressId: string) => {
    try {
      const { error } = await supabase
        .from('user_addresses')
        .delete()
        .eq('id', addressId);

      if (error) throw error;

      setAddresses(prev => {
        const remaining = prev.filter(a => a.id !== addressId);
        // If we deleted the default and there are still addresses, set first as default
        if (remaining.length > 0 && !remaining.some(a => a.isDefault)) {
          remaining[0].isDefault = true;
          // Update in database
          supabase
            .from('user_addresses')
            .update({ is_default: true })
            .eq('id', remaining[0].id);
        }
        return remaining;
      });

      return true;
    } catch (err) {
      console.error('Error deleting address:', err);
      toast({ title: 'خطأ', description: 'فشل في حذف العنوان', variant: 'destructive' });
      return false;
    }
  };

  const setDefaultAddress = async (addressId: string) => {
    if (!user) return false;

    try {
      // Unset all defaults first
      await supabase
        .from('user_addresses')
        .update({ is_default: false })
        .eq('user_id', user.id);

      // Set new default
      const { error } = await supabase
        .from('user_addresses')
        .update({ is_default: true })
        .eq('id', addressId);

      if (error) throw error;

      setAddresses(prev => prev.map(a => ({
        ...a,
        isDefault: a.id === addressId,
      })));

      return true;
    } catch (err) {
      console.error('Error setting default address:', err);
      return false;
    }
  };

  const getDefaultAddress = useCallback(() => addresses.find(a => a.isDefault) || addresses[0], [addresses]);

  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  return {
    addresses,
    loading,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    getDefaultAddress,
    refetch: fetchAddresses,
  };
};
