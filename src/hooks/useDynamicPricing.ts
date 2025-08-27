import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLocation } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';

export interface MaterialBasePrice {
  id: string;
  name: string;
  unit: string;
  price: number;
  category: string;
  description?: string;
  type?: any[];
}

export interface UserMaterialPrice {
  id: string;
  material_id: string;
  price: number;
  region: string;
  type?: any[];
}

export interface UserLaborOverride {
  id: string;
  labor_type_id: string;
  custom_rate: number;
  region: string;
}

export interface UserServiceOverride {
  id: string;
  service_id: string;
  custom_price: number;
  region: string;
}

export interface UserEquipmentOverride {
  id: string;
  equipment_id: string;
  custom_rate: number;
  region: string;
}

export interface RegionalMultiplier {
  id: string;
  region: string;
  multiplier: number;
}

export type RebarVariant = {
  size: string;
  diameter_mm: number;
  unit_weight_kg_per_m: number;
  price_kes_per_m: number;
};

export type BlockVariant = {
  id: number;
  name: string;
  dimensions_m: { length: number; height: number; thickness: number };
  unit: string;
  price_kes: number;
};

export type DoorVariant = {
  type: string;
  sizes_m: string[];
  frame_options: string[];
  price_kes: Record<string, number>;
};

export type WindowVariant = {
  glass_type: string;
  sizes_m: string[];
  frame_options: string[];
  price_kes: Record<string, number>;
};

export type MaterialBase = {
  id: string;
  name: string;
  unit?: string;
  price?: number;
  type?: any[];
};

export type UserMaterialOverride = {
  material_id: string;
  user_id: string;
  region: string;
  price?: number;
  type?: any[];
};

export const useDynamicPricing = () => {
  const { user, profile } = useAuth();
  const [materialBasePrices, setMaterialBasePrices] = useState<MaterialBasePrice[]>([]);
  const [userMaterialPrices, setUserMaterialPrices] = useState<UserMaterialPrice[]>([]);
  const [userLaborOverrides, setUserLaborOverrides] = useState<UserLaborOverride[]>([]);
  const [userServiceOverrides, setUserServiceOverrides] = useState<UserServiceOverride[]>([]);
  const [userEquipmentOverrides, setUserEquipmentOverrides] = useState<UserEquipmentOverride[]>([]);
  const [regionalMultipliers, setRegionalMultipliers] = useState<RegionalMultiplier[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const location = useLocation();
  const { toast } = useToast();

  const fetchMaterialBasePrices = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('material_base_prices')
        .select('*')
        .order('name');
      
      if (error) {
        throw new Error(`Failed to fetch material base prices: ${error.message}`);
      }
      
      setMaterialBasePrices(data || []);
      return data;
    } catch (error) {
      console.error('Error fetching material base prices:', error);
      setError('Failed to load material prices');
      
      // Fallback to default materials
      const fallbackMaterials: MaterialBasePrice[] = [
        { id: '1', name: 'Blocks', unit: 'pcs', price: 70, category: 'masonry' },
        { id: '2', name: 'Cement', unit: 'bag', price: 600, category: 'concrete' },
        { id: '3', name: 'Sand', unit: 'm³', price: 2500, category: 'concrete' },
        { id: '4', name: 'Rebar', unit: 'kg', price: 120, category: 'structural' },
        { id: '5', name: 'Formwork', unit: 'm²', price: 800, category: 'formwork' },
        { id: '6', name: 'Plaster', unit: 'm³', price: 3000, category: 'finishing' },
      ];
      
      setMaterialBasePrices(fallbackMaterials);
      return fallbackMaterials;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchRegionalMultipliers = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('regional_multipliers')
        .select('*')
        .order('region');
      
      if (error) {
        throw new Error(`Failed to fetch regional multipliers: ${error.message}`);
      }
      
      setRegionalMultipliers(data || []);
      return data;
    } catch (error) {
      console.error('Error fetching regional multipliers:', error);
      setError('Failed to load regional multipliers');
      
      // Fallback to default multipliers
      const fallbackMultipliers: RegionalMultiplier[] = [
        { id: '1', region: 'Nairobi', multiplier: 1.0 },
        { id: '2', region: 'Mombasa', multiplier: 1.2 },
        { id: '3', region: 'Kisumu', multiplier: 1.1 },
        { id: '4', region: 'Nakuru', multiplier: 1.05 },
        { id: '5', region: 'Eldoret', multiplier: 1.08 },
        { id: '6', region: 'Thika', multiplier: 1.03 },
        { id: '7', region: 'Machakos', multiplier: 1.03 },
      ];
      
      setRegionalMultipliers(fallbackMultipliers);
      return fallbackMultipliers;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchUserOverrides = useCallback(async () => {
    if (!user || !profile?.location) return;

    try {
      setLoading(true);
      const userRegion = profile.location;
      
      // Fetch all user override tables
      const [
        { data: materialData, error: materialError },
        { data: laborData, error: laborError },
        { data: serviceData, error: serviceError },
        { data: equipmentData, error: equipmentError }
      ] = await Promise.all([
        supabase
          .from('user_material_prices')
          .select('*')
          .eq('user_id', user.id)
          .eq('region', userRegion),
        supabase
          .from('user_labor_overrides')
          .select('*')
          .eq('user_id', user.id)
          .eq('region', userRegion),
        supabase
          .from('user_service_overrides')
          .select('*')
          .eq('user_id', user.id)
          .eq('region', userRegion),
        supabase
          .from('user_equipment_overrides')
          .select('*')
          .eq('user_id', user.id)
          .eq('region', userRegion)
      ]);

      if (materialError) console.error('Material overrides error:', materialError);
      if (laborError) console.error('Labor overrides error:', laborError);
      if (serviceError) console.error('Service overrides error:', serviceError);
      if (equipmentError) console.error('Equipment overrides error:', equipmentError);

      setUserMaterialPrices(materialData || []);
      setUserLaborOverrides(laborData || []);
      setUserServiceOverrides(serviceData || []);
      setUserEquipmentOverrides(equipmentData || []);
    } catch (error) {
      console.error('Error fetching user overrides:', error);
      setError('Failed to load user overrides');
    } finally {
      setLoading(false);
    }
  }, [user?.id, profile?.location]);

  const updateMaterialPrice = async (materialId: string, region: string, newData: any, index?: number) => {
    if (!user) {
      toast({
        title: 'Authentication Error',
        description: 'You must be logged in to update prices',
        variant: 'destructive'
      });
      return { error: 'User not authenticated' };
    }

    try {
      // Get the current base material to check if it has a type array
      const { data: baseMaterial } = await supabase
        .from('material_base_prices')
        .select('type')
        .eq('id', materialId)
        .single();

      let updatedType = baseMaterial?.type || [];

      // Update the specific item in the type array if index is provided
      if (Array.isArray(updatedType) && typeof index === 'number' && index >= 0 && index < updatedType.length) {
        const item = updatedType[index];

        if (typeof newData === 'number') {
          // Simple case: update just the price
          updatedType[index] = {
            ...item,
            price_kes: newData
          };
        } else if (typeof newData === 'object' && newData !== null) {
          // Complex case: update multiple properties
          updatedType[index] = {
            ...item,
            ...newData,
            price_kes: {
              ...item.price_kes,
              ...newData.price_kes
            }
          };
        }
      }

      // Update the user material price
      const { error } = await supabase
        .from('user_material_prices')
        .upsert({
          material_id: materialId,
          user_id: user.id,
          region,
          type: updatedType,
          price: 0 // Set price to 0 since we're using type array
        }, {
          onConflict: 'user_id, material_id, region'
        });

      if (error) {
        throw error;
      }

      // Refresh the user overrides
      await fetchUserOverrides();
      
      toast({
        title: 'Success',
        description: 'Material price updated successfully'
      });

      return { error: null };
    } catch (error) {
      console.error('Error updating material price:', error);
      toast({
        title: 'Update Failed',
        description: 'Failed to update material price',
        variant: 'destructive'
      });
      return { error };
    }
  };

  const updateLaborRate = async (laborTypeId: string, customRate: number, region: string) => {
    if (!user) {
      toast({
        title: 'Authentication Error',
        description: 'You must be logged in to update rates',
        variant: 'destructive'
      });
      return { error: 'User not authenticated' };
    }

    try {
      const { error } = await supabase
        .from('user_labor_overrides')
        .upsert({
          user_id: user.id,
          labor_type_id: laborTypeId,
          custom_rate: customRate,
          region
        }, {
          onConflict: 'user_id, labor_type_id, region'
        });

      if (error) {
        throw error;
      }

      await fetchUserOverrides();
      
      toast({
        title: 'Success',
        description: 'Labor rate updated successfully'
      });

      return { error: null };
    } catch (error) {
      console.error('Error updating labor rate:', error);
      toast({
        title: 'Update Failed',
        description: 'Failed to update labor rate',
        variant: 'destructive'
      });
      return { error };
    }
  };

  const updateServicePrice = async (serviceId: string, customPrice: number, region: string) => {
    if (!user) {
      toast({
        title: 'Authentication Error',
        description: 'You must be logged in to update prices',
        variant: 'destructive'
      });
      return { error: 'User not authenticated' };
    }

    try {
      const { error } = await supabase
        .from('user_service_overrides')
        .upsert({
          user_id: user.id,
          service_id: serviceId,
          custom_price: customPrice,
          region
        }, {
          onConflict: 'user_id, service_id, region'
        });

      if (error) {
        throw error;
      }

      await fetchUserOverrides();
      
      toast({
        title: 'Success',
        description: 'Service price updated successfully'
      });

      return { error: null };
    } catch (error) {
      console.error('Error updating service price:', error);
      toast({
        title: 'Update Failed',
        description: 'Failed to update service price',
        variant: 'destructive'
      });
      return { error };
    }
  };

  const updateEquipmentRate = async (equipmentId: string, customRate: number, region: string) => {
    if (!user) {
      toast({
        title: 'Authentication Error',
        description: 'You must be logged in to update rates',
        variant: 'destructive'
      });
      return { error: 'User not authenticated' };
    }

    try {
      const { error } = await supabase
        .from('user_equipment_overrides')
        .upsert({
          user_id: user.id,
          equipment_id: equipmentId,
          custom_rate: customRate,
          region
        }, {
          onConflict: 'user_id, equipment_id, region'
        });

      if (error) {
        throw error;
      }

      await fetchUserOverrides();
      
      toast({
        title: 'Success',
        description: 'Equipment rate updated successfully'
      });

      return { error: null };
    } catch (error) {
      console.error('Error updating equipment rate:', error);
      toast({
        title: 'Update Failed',
        description: 'Failed to update equipment rate',
        variant: 'destructive'
      });
      return { error };
    }
  };

  const updateMaterialPriceSingle = async (materialId: string, customPrice: number, region: string) => {
    if (!user) {
      toast({
        title: 'Authentication Error',
        description: 'You must be logged in to update prices',
        variant: 'destructive'
      });
      return { error: 'User not authenticated' };
    }

    try {
      const { error } = await supabase
        .from('user_material_prices')
        .upsert({
          user_id: user.id,
          material_id: materialId,
          price: customPrice,
          region
        }, {
          onConflict: 'user_id, material_id, region'
        });

      if (error) {
        throw error;
      }

      await fetchUserOverrides();
      
      toast({
        title: 'Success',
        description: 'Material price updated successfully'
      });

      return { error: null };
    } catch (error) {
      console.error('Error updating material price:', error);
      toast({
        title: 'Update Failed',
        description: 'Failed to update material price',
        variant: 'destructive'
      });
      return { error };
    }
  };

  const getEffectiveMaterialPrice = (
    materialId: string,
    region: string,
    userOverride: any,
    materialBasePrices: MaterialBasePrice[],
    regionalMultipliers: RegionalMultiplier[]
  ) => {
    const baseMaterial = materialBasePrices.find(m => m.id === materialId);
    if (!baseMaterial) return null;

    const multiplier = regionalMultipliers.find(r => r.region === region)?.multiplier || 1;

    // If user override exists, use it
    if (userOverride) {
      return userOverride;
    }

    // Clone base material and apply multiplier
    const cloned = JSON.parse(JSON.stringify(baseMaterial));

    if (Array.isArray(cloned.type)) {
      cloned.type = cloned.type.map((item: any) => {
        const updated = { ...item };
        if (typeof updated.price_kes === "number") {
          updated.price_kes = updated.price_kes * multiplier;
        }
        if (typeof updated.price_kes_per_m === "number") {
          updated.price_kes_per_m = updated.price_kes_per_m * multiplier;
        }
        if (updated.price_kes && typeof updated.price_kes === "object") {
          updated.price_kes = Object.fromEntries(
            Object.entries(updated.price_kes).map(([size, price]) => [
              size,
              (price as number) * multiplier,
            ])
          );
        }
        return updated;
      });
    } else if (typeof cloned.price === "number") {
      cloned.price = cloned.price * multiplier;
    }

    return cloned;
  };

  const getEffectiveMaterialPriceSingle = (materialId: string, region: string) => {
    const userOverride = userMaterialPrices.find(
      p => p.material_id === materialId && p.region === region
    );
    
    if (userOverride && userOverride.price) {
      return userOverride.price;
    }

    const basePrice = materialBasePrices.find(m => m.id === materialId)?.price || 0;
    const multiplier = regionalMultipliers.find(r => r.region === region)?.multiplier || 1;
    
    return basePrice * multiplier;
  };

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      
      setLoading(true);
      try {
        await Promise.all([
          fetchMaterialBasePrices(),
          fetchRegionalMultipliers(),
          fetchUserOverrides()
        ]);
      } catch (error) {
        console.error('Error fetching pricing data:', error);
        setError('Failed to load pricing data');
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [user, profile, location.key]);

  return {
    materialBasePrices,
    userMaterialPrices,
    userLaborOverrides,
    userServiceOverrides,
    userEquipmentOverrides,
    regionalMultipliers,
    loading,
    error,
    updateMaterialPrice,
    updateMaterialPriceSingle,
    updateLaborRate,
    updateServicePrice,
    updateEquipmentRate,
    getEffectiveMaterialPrice,
    getEffectiveMaterialPriceSingle
  };
};