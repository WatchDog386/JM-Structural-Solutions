import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from './use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useLocation } from 'react-router-dom';

export interface MaterialBasePrice {
  id: string;
  name: string;
  unit: string;
  price: number;
  category: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface RegionalMultiplier {
  id: string;
  region: string;
  multiplier: number;
  created_at: string;
  updated_at: string;
}

export interface UserMaterialPrice {
  id: string;
  material_id: string;
  user_id: string;
  region: string;
  price: number;
  created_at: string;
  updated_at: string;
}

export const useMaterialPrices = () => {
  const [materials, setMaterials] = useState<MaterialBasePrice[]>([]);
  const [multipliers, setMultipliers] = useState<RegionalMultiplier[]>([]);
  const [userPrices, setUserPrices] = useState<UserMaterialPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const location = useLocation();
  const { user, profile } = useAuth();

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [materialsResponse, multipliersResponse, userPricesResponse] = await Promise.all([
        supabase.from('material_base_prices').select('*').order('name'),
        supabase.from('regional_multipliers').select('*').order('region'),
        user ? supabase
          .from('user_material_prices')
          .select('*')
          .eq('user_id', user.id)
          .eq('region', profile?.location || 'Nairobi') : Promise.resolve({ data: null, error: null })
      ]);

      if (materialsResponse.error) throw new Error(`Materials: ${materialsResponse.error.message}`);
      if (multipliersResponse.error) throw new Error(`Multipliers: ${multipliersResponse.error.message}`);
      if (userPricesResponse?.error) throw new Error(`User prices: ${userPricesResponse.error.message}`);

      setMaterials(materialsResponse.data || []);
      setMultipliers(multipliersResponse.data || []);
      setUserPrices(userPricesResponse?.data || []);
    } catch (error) {
      console.error('Error fetching material prices:', error);
      setError(error instanceof Error ? error.message : 'Failed to load material data');
      
      // Fallback data
      setMaterials([
        { id: '1', name: 'Blocks', unit: 'pcs', price: 70, category: 'masonry', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '2', name: 'Cement', unit: 'bag', price: 600, category: 'concrete', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '3', name: 'Sand', unit: 'm³', price: 2500, category: 'concrete', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '4', name: 'Rebar', unit: 'kg', price: 120, category: 'structural', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '5', name: 'Formwork', unit: 'm²', price: 800, category: 'formwork', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '6', name: 'Plaster', unit: 'm³', price: 3000, category: 'finishing', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      ]);
      
      setMultipliers([
        { id: '1', region: 'Nairobi', multiplier: 1.0, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '2', region: 'Mombasa', multiplier: 1.2, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '3', region: 'Kisumu', multiplier: 1.1, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '4', region: 'Nakuru', multiplier: 1.05, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '5', region: 'Eldoret', multiplier: 1.08, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '6', region: 'Thika', multiplier: 1.03, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
        { id: '7', region: 'Machakos', multiplier: 1.03, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const updateMaterialPrice = async (id: string, updates: Partial<MaterialBasePrice>) => {
    try {
      const { error } = await supabase
        .from('material_base_prices')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      
      await fetchData();
      
      toast({
        title: 'Success',
        description: 'Material price updated successfully'
      });
    } catch (error) {
      console.error('Error updating material price:', error);
      toast({
        variant: 'destructive',
        title: 'Error updating price',
        description: error instanceof Error ? error.message : 'Please try again'
      });
      throw error;
    }
  };

  const updateUserMaterialPrice = async (materialId: string, price: number) => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Authentication required',
        description: 'You must be logged in to update prices'
      });
      throw new Error('User not authenticated');
    }

    try {
      const { error } = await supabase
        .from('user_material_prices')
        .upsert({
          material_id: materialId,
          user_id: user.id,
          region: profile?.location || 'Nairobi',
          price: price
        }, {
          onConflict: 'user_id, material_id, region'
        });

      if (error) throw error;
      
      await fetchData();
      
      toast({
        title: 'Success',
        description: 'Your material price updated successfully'
      });
    } catch (error) {
      console.error('Error updating user material price:', error);
      toast({
        variant: 'destructive',
        title: 'Error updating price',
        description: error instanceof Error ? error.message : 'Please try again'
      });
      throw error;
    }
  };

  const updateRegionalMultiplier = async (id: string, multiplier: number) => {
    try {
      const { error } = await supabase
        .from('regional_multipliers')
        .update({ multiplier })
        .eq('id', id);

      if (error) throw error;
      
      await fetchData();
      
      toast({
        title: 'Success',
        description: 'Regional multiplier updated successfully'
      });
    } catch (error) {
      console.error('Error updating regional multiplier:', error);
      toast({
        variant: 'destructive',
        title: 'Error updating multiplier',
        description: error instanceof Error ? error.message : 'Please try again'
      });
      throw error;
    }
  };

  const createMaterial = async (material: Omit<MaterialBasePrice, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const { error } = await supabase
        .from('material_base_prices')
        .insert([material]);

      if (error) throw error;
      
      await fetchData();
      
      toast({
        title: 'Success',
        description: 'Material created successfully'
      });
    } catch (error) {
      console.error('Error creating material:', error);
      toast({
        variant: 'destructive',
        title: 'Error creating material',
        description: error instanceof Error ? error.message : 'Please try again'
      });
      throw error;
    }
  };

  const getEffectivePrice = (materialId: string, region: string): number => {
    // First check for user-specific price
    const userPrice = userPrices.find(
      p => p.material_id === materialId && p.region === region
    );
    
    if (userPrice) {
      return userPrice.price;
    }
    
    // If no user price, use base price with regional multiplier
    const baseMaterial = materials.find(m => m.id === materialId);
    const multiplier = multipliers.find(m => m.region === region)?.multiplier || 1;
    
    if (!baseMaterial) {
      console.warn(`Material with ID ${materialId} not found`);
      return 0;
    }
    
    return baseMaterial.price * multiplier;
  };

  const resetUserPrice = async (materialId: string) => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Authentication required',
        description: 'You must be logged in to reset prices'
      });
      throw new Error('User not authenticated');
    }

    try {
      const { error } = await supabase
        .from('user_material_prices')
        .delete()
        .eq('material_id', materialId)
        .eq('user_id', user.id)
        .eq('region', profile?.location || 'Nairobi');

      if (error) throw error;
      
      await fetchData();
      
      toast({
        title: 'Success',
        description: 'Price reset to default'
      });
    } catch (error) {
      console.error('Error resetting user material price:', error);
      toast({
        variant: 'destructive',
        title: 'Error resetting price',
        description: error instanceof Error ? error.message : 'Please try again'
      });
      throw error;
    }
  };

  useEffect(() => {
    fetchData();
  }, [user, profile, location.key]);

  return {
    materials,
    multipliers,
    userPrices,
    loading,
    error,
    updateMaterialPrice,
    updateUserMaterialPrice,
    updateRegionalMultiplier,
    createMaterial,
    getEffectivePrice,
    resetUserPrice,
    refetch: fetchData
  };
};