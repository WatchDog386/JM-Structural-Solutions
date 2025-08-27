import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { RegionalMultiplier } from '@/hooks/useDynamicPricing';
import { useUserSettings } from '@/hooks/useUserSettings';
import { useLocation } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';

// ✅ Define types
export interface Room {
  room_name: string;
  length: string;
  width: string;
  height: string;
  doors: any[];
  windows: any[];
  blockType: string;
  wallArea: number;
  openings: number;
  netArea: number;
  blocks: number;
  mortar: number;
  plaster: number;
  blockCost: number;
  mortarCost: number;
  plasterCost: number;
  openingsCost: number;
  totalCost: number;
}

export interface StructuralElement {
  type: 'wall' | 'column' | 'beam' | 'slab' | 'roof';
  length?: number;
  width?: number;
  height?: number;
  diameter?: number;
  area?: number;
  volume?: number;
  material?: string;
}

export interface Roof {
  type: 'flat' | 'pitched' | 'gable' | 'hip';
  slope: number;
  area: number;
  material: string;
  overhang?: number;
}

export interface Subcontractors {
  id: string;
  name: string;
  subcontractor_payment_plan: string;
  price: number;
  days: number;
  total: number;
}

export interface Addons {
  name: string;
  price: number;
}

export interface Percentage {
  labour: number;
  rebar: number;
  wastage: number;
  overhead: number;
  profit: number;
  contingency: number;
}

export interface QuoteCalculation {
  rooms: Room[];
  floors: number;
  house_type: string;
  location: string;
  region: string;
  contract_type: 'full_contract' | 'labor_only';
  distance_km: number;
  subcontractors: Subcontractors[];
  services: any[];
  equipment: any[];
  addons: Addons[];
  plaster_thickness: number;
  rebar_percentages: number;
  wastage_percentages: number;
  include_wastage: boolean;
  labor_percentages: number;
  overhead_percentages: number;
  profit_percentages: number;
  contingency_percentages: number;
  permit_cost: number;
  // ✅ Add structural data
  structural: StructuralElement[];
  roof?: Roof;
}

export interface CalculationResult {
  // ✅ Material Quantities
  total_wall_area: number;
  total_concrete_volume: number;
  total_formwork_area: number;
  total_rebar_weight: number;
  total_plaster_volume: number;

  // ✅ Costs
  labor_cost: number;
  equipment_cost: number;
  transport_cost: number;
  selected_services_cost: number;
  distance_km: number;
  permit_cost: number;
  contingency_amount: number;
  subtotal: number;
  overhead_amount: number;
  profit_amount: number;
  total_amount: number;

  // ✅ Breakdowns
  subcontractors: Subcontractors[];
  percentages: Percentage[];
  labor: Array<{ type: string; percentage: number; cost: number }>;
  equipment: Array<{ name: string; total_cost: number }>;
  services: Array<{ name: string; price: number }>;
  materials: Array<{
    name: string;
    quantity: number;
    unit: string;
    unit_price: number;
    total_price: number;
    profit_margin: number;
  }>;
  concrete: Array<{
    name: string;
    quantity: number;
    unit: string;
    unit_price: number;
    total_price: number;
    profit_margin: number;
  }>;
  formwork: Array<{
    name: string;
    quantity: number;
    unit: string;
    unit_price: number;
    total_price: number;
    profit_margin: number;
  }>;
  rebar: Array<{
    name: string;
    quantity: number;
    unit: string;
    unit_price: number;
    total_price: number;
    profit_margin: number;
  }>;
  plaster: Array<{
    name: string;
    quantity: number;
    unit: string;
    unit_price: number;
    total_price: number;
    profit_margin: number;
  }>;
}

export const useQuoteCalculations = () => {
  const { user, profile } = useAuth();
  const [materials, setMaterials] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [subContractors, setSubcontractors] = useState<Subcontractors[]>([]);
  const [equipmentRates, setEquipmentRates] = useState<any[]>([]);
  const [transportRates, setTransportRates] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const location = useLocation();
  const { toast } = useToast();

  // ✅ Fetch materials with regional pricing
  const fetchMaterials = useCallback(async () => {
    if (!profile?.id) return;
    
    try {
      const { data: baseMaterials, error: baseError } = await supabase
        .from('material_base_prices')
        .select('*');

      if (baseError) throw new Error(`Base materials error: ${baseError.message}`);

      const { data: overrides, error: overrideError } = await supabase
        .from('user_material_prices')
        .select('material_id, region, price')
        .eq('user_id', profile.id);

      if (overrideError) console.error('Overrides error:', overrideError);

      const merged = baseMaterials.map((material) => {
        const userRate = overrides?.find(
          o => o.material_id === material.id && o.region === profile.location
        );
        const price = userRate ? userRate.price : material.price ?? 0;
        return { ...material, price, source: userRate ? 'user' : 'base' };
      });

      setMaterials(merged);
    } catch (err) {
      console.error('Error fetching materials:', err);
      setError('Failed to load material prices');
      
      // Fallback to default materials
      setMaterials([
        { id: '1', name: 'Blocks', price: 70, unit: 'pcs', category: 'masonry' },
        { id: '2', name: 'Cement', price: 600, unit: 'bag', category: 'concrete' },
        { id: '3', name: 'Sand', price: 2500, unit: 'm³', category: 'concrete' },
        { id: '4', name: 'Rebar', price: 120, unit: 'kg', category: 'structural' },
        { id: '5', name: 'Formwork', price: 800, unit: 'm²', category: 'formwork' },
        { id: '6', name: 'Plaster', price: 3000, unit: 'm³', category: 'finishing' },
      ]);
    }
  }, [profile?.id, profile?.location]);

  // ✅ Fetch services
  const fetchServices = useCallback(async () => {
    if (!profile?.id) return;
    
    try {
      const { data: baseServices, error: baseError } = await supabase
        .from('additional_services')
        .select('*');

      if (baseError) throw new Error(`Base services error: ${baseError.message}`);

      const { data: overrides, error: overrideError } = await supabase
        .from('user_service_rates')
        .select('service_id, price')
        .eq('user_id', profile.id);

      if (overrideError) console.error('Overrides error:', overrideError);

      const merged = baseServices.map((service) => {
        const userRate = overrides?.find(o => o.service_id === service.id);
        const price = userRate ? userRate.price : service.price ?? 0;
        return { ...service, price, source: userRate ? 'user' : 'base' };
      });

      setServices(merged);
    } catch (err) {
      console.error('Error fetching services:', err);
      setError('Failed to load service rates');
      
      // Fallback to default services
      setServices([
        { id: '1', name: 'Excavation', price: 5000, unit: 'site', category: 'sitework' },
        { id: '2', name: 'Plumbing', price: 15000, unit: 'project', category: 'utilities' },
        { id: '3', name: 'Electrical', price: 12000, unit: 'project', category: 'utilities' },
      ]);
    }
  }, [profile?.id]);

  // ✅ Fetch subcontractor rates
  const fetchRates = useCallback(async () => {
    if (!profile?.id) return;
    
    try {
      const { data: baseServices, error: baseError } = await supabase
        .from('subcontractor_prices')
        .select('*');

      if (baseError) throw new Error(`Base rates error: ${baseError.message}`);

      const { data: overrides, error: overrideError } = await supabase
        .from('user_subcontractor_rates')
        .select('service_id, price')
        .eq('user_id', profile.id);

      if (overrideError) console.error('Overrides error:', overrideError);

      const merged = baseServices.map((service) => {
        const userRate = overrides?.find(o => o.service_id === service.id);
        const rate = userRate ? Number(userRate.price) : Number(service.price || 0);
        return { ...service, price: rate, source: userRate ? 'user' : 'base' };
      });

      setSubcontractors(merged);
    } catch (err) {
      console.error('Error fetching subcontractor rates:', err);
      setError('Failed to load subcontractor rates');
      
      // Fallback to default subcontractors
      setSubcontractors([
        { id: '1', name: 'Masonry', subcontractor_payment_plan: 'daily', price: 1500, days: 0, total: 0 },
        { id: '2', name: 'Carpentry', subcontractor_payment_plan: 'daily', price: 2000, days: 0, total: 0 },
        { id: '3', name: 'Plumbing', subcontractor_payment_plan: 'fixed', price: 0, days: 0, total: 15000 },
      ]);
    }
  }, [profile?.id]);

  // ✅ Fetch equipment rates
  const fetchEquipment = useCallback(async () => {
    if (!profile?.id) return;
    
    try {
      const { data: baseEquipment, error: baseError } = await supabase
        .from('equipment_types')
        .select('*');

      if (baseError) throw new Error(`Base equipment error: ${baseError.message}`);

      const { data: overrides, error: overrideError } = await supabase
        .from('user_equipment_rates')
        .select('equipment_type_id, total_cost')
        .eq('user_id', profile.id);

      if (overrideError) console.error('Overrides error:', overrideError);

      const merged = baseEquipment.map((equipment) => {
        const userRate = overrides?.find(o => o.equipment_type_id === equipment.id);
        const total_cost = userRate ? userRate.total_cost : equipment.total_cost || 0;
        return { ...equipment, total_cost, source: userRate ? 'user' : 'base' };
      });

      setEquipmentRates(merged);
    } catch (err) {
      console.error('Error fetching equipment rates:', err);
      setError('Failed to load equipment rates');
      
      // Fallback to default equipment
      setEquipmentRates([
        { id: '1', name: 'Excavator', total_cost: 8000, unit: 'day', category: 'heavy' },
        { id: '2', name: 'Concrete Mixer', total_cost: 2000, unit: 'day', category: 'concrete' },
        { id: '3', name: 'Scaffolding', total_cost: 3000, unit: 'project', category: 'safety' },
      ]);
    }
  }, [profile?.id]);

  // ✅ Fetch transport rates
  const fetchTransportRates = useCallback(async () => {
    if (!profile?.id) return;
    
    try {
      const { data: baseRates, error: baseError } = await supabase
        .from('transport_rates')
        .select('*');

      if (baseError) throw new Error(`Base transport rates error: ${baseError.message}`);

      const { data: overrides, error: overrideError } = await supabase
        .from('user_transport_rates')
        .select('region, cost_per_km, base_cost')
        .eq('user_id', profile.id);

      if (overrideError) console.error('Overrides error:', overrideError);

      const allRegions = ['Nairobi', 'Mombasa', 'Kisumu', 'Nakuru', 'Eldoret', 'Thika', 'Machakos'];

      const merged = allRegions.map(region => {
        const base = baseRates?.find(r => r.region === region);
        const userRate = overrides?.find(o => o.region === region);
        return {
          region,
          cost_per_km: userRate?.cost_per_km ?? base?.cost_per_km ?? 50,
          base_cost: userRate?.base_cost ?? base?.base_cost ?? 500
        };
      });

      setTransportRates(merged);
    } catch (err) {
      console.error('Error fetching transport rates:', err);
      setError('Failed to load transport rates');
      
      // Fallback to default transport rates
      setTransportRates([
        { region: 'Nairobi', cost_per_km: 50, base_cost: 500 },
        { region: 'Mombasa', cost_per_km: 60, base_cost: 600 },
        { region: 'Kisumu', cost_per_km: 55, base_cost: 550 },
        { region: 'Nakuru', cost_per_km: 45, base_cost: 450 },
        { region: 'Eldoret', cost_per_km: 50, base_cost: 500 },
        { region: 'Thika', cost_per_km: 40, base_cost: 400 },
        { region: 'Machakos', cost_per_km: 40, base_cost: 400 },
      ]);
    }
  }, [profile?.id]);

  useEffect(() => {
    if (user && profile) {
      fetchMaterials();
      fetchServices();
      fetchRates();
      fetchEquipment();
      fetchTransportRates();
    }
  }, [user, profile, location.key]);

  // ✅ Calculate quote with structural quantities
  const calculateQuote = async (params: QuoteCalculation): Promise<CalculationResult> => {
    if (!user || !profile) throw new Error('User not authenticated');
    setLoading(true);
    setError(null);

    try {
      const {
        rooms,
        structural = [],
        roof,
        floors,
        house_type,
        region,
        contract_type,
        distance_km,
        subcontractors,
        services: selectedServices,
        equipment: selectedEquipment,
        addons,
        plaster_thickness = 0.012, // Default to 12mm if not provided
        rebar_percentages = 2, // Default to 2% if not provided
        wastage_percentages = 5, // Default to 5% if not provided
        include_wastage = true,
        labor_percentages = 15, // Default to 15% if not provided
        overhead_percentages = 10, // Default to 10% if not provided
        profit_percentages = 20, // Default to 20% if not provided
        contingency_percentages = 5, // Default to 5% if not provided
        permit_cost = 0
      } = params;

      // ✅ 1. Calculate Wall Area & Masonry
      let totalWallArea = 0;
      let totalBlocks = 0;
      let totalMortar = 0;
      let totalPlasterVolume = 0;

      rooms.forEach(room => {
        const length = parseFloat(room.length) || 0;
        const width = parseFloat(room.width) || 0;
        const height = parseFloat(room.height) || 3;
        const perimeter = 2 * (length + width);
        const wallArea = perimeter * height;
        totalWallArea += wallArea;

        // Blocks: 12.5 blocks per m²
        totalBlocks += wallArea * 12.5;

        // Mortar: 3% of wall volume
        const wallVolume = wallArea * 0.2; // 200mm thick
        totalMortar += wallVolume * 0.03;

        // Plaster: both sides, thickness 12mm
        totalPlasterVolume += wallArea * 2 * plaster_thickness;
      });

      // ✅ 2. Calculate Concrete Volume
      let totalConcreteVolume = 0;
      let totalFormworkArea = 0;
      let totalRebarWeight = 0;

      structural.forEach(elem => {
        if (elem.type === 'wall') {
          const volume = (elem.length || 0) * (elem.width || 0.23) * (elem.height || 3);
          totalConcreteVolume += volume;
          totalFormworkArea += (elem.length || 0) * (elem.height || 3) * 2; // both sides
          totalRebarWeight += volume * rebar_percentages * 7850 / 100; // 7850 kg/m³
        } else if (elem.type === 'column') {
          const volume = Math.PI * ((elem.diameter || 0.23) / 2) ** 2 * (elem.height || 3);
          totalConcreteVolume += volume;
          totalFormworkArea += 2 * Math.PI * (elem.diameter || 0.23) * (elem.height || 3);
          totalRebarWeight += volume * rebar_percentages * 7850 / 100;
        } else if (elem.type === 'beam') {
          const volume = (elem.length || 0) * (elem.width || 0.23) * (elem.height || 0.3);
          totalConcreteVolume += volume;
          totalFormworkArea += (elem.length || 0) * ((elem.width || 0.23) + 2 * (elem.height || 0.3));
          totalRebarWeight += volume * rebar_percentages * 7850 / 100;
        } else if (elem.type === 'slab') {
          const volume = (elem.area || 0) * 0.15; // 150mm thick
          totalConcreteVolume += volume;
          totalFormworkArea += elem.area || 0;
          totalRebarWeight += volume * rebar_percentages * 7850 / 100;
        }
      });

      // ✅ 3. Apply wastage
      const wastageFactor = include_wastage ? 1 + wastage_percentages / 100 : 1;
      const adjustedBlocks = totalBlocks * wastageFactor;
      const adjustedMortar = totalMortar * wastageFactor;
      const adjustedConcrete = totalConcreteVolume * wastageFactor;
      const adjustedRebar = totalRebarWeight * wastageFactor;
      const adjustedPlaster = totalPlasterVolume * wastageFactor;

      // ✅ 4. Get material prices
      const blockPrice = materials.find(m => m.name === 'Blocks')?.price || 70;
      const cementPrice = materials.find(m => m.name === 'Cement')?.price || 600;
      const sandPrice = materials.find(m => m.name === 'Sand')?.price || 2500;
      const rebarPrice = materials.find(m => m.name === 'Rebar')?.price || 120;
      const formworkPrice = materials.find(m => m.name === 'Formwork')?.price || 800;
      const plasterPrice = materials.find(m => m.name === 'Plaster')?.price || 3000;

      // ✅ 5. Calculate material costs
      const blockCost = adjustedBlocks * blockPrice;
      const mortarCost = adjustedMortar * sandPrice;
      const concreteCost = adjustedConcrete * (cementPrice + sandPrice);
      const rebarCost = adjustedRebar * rebarPrice;
      const formworkCost = totalFormworkArea * formworkPrice;
      const plasterCost = adjustedPlaster * plasterPrice;

      // ✅ 6. Calculate labor cost
      const laborCost = (labor_percentages / 100) * (blockCost + concreteCost + rebarCost + formworkCost + plasterCost);

      // ✅ 7. Calculate equipment cost
      const equipmentCost = selectedEquipment.reduce((sum, item) => sum + (item.total_cost || 0), 0);

      // ✅ 8. Calculate transport cost
      const transportRate = transportRates.find(r => r.region === region) || transportRates[0];
      const transportCost = (distance_km * (transportRate?.cost_per_km || 50)) + (transportRate?.base_cost || 500);

      // ✅ 9. Calculate subcontractor costs
      const subcontractorCost = subcontractors.reduce((sum, sub) => {
        if (sub.subcontractor_payment_plan === 'daily') {
          return sum + (sub.price * (sub.days || 0));
        } else {
          return sum + (sub.total || 0);
        }
      }, 0);

      // ✅ 10. Calculate services cost
      const servicesCost = selectedServices.reduce((sum, s) => sum + (s.price || 0), 0);

      // ✅ 11. Calculate addon cost
      const addonsCost = addons.reduce((sum, a) => sum + (a.price || 0), 0);

      // ✅ 12. Calculate subtotal
      const subtotal = blockCost + concreteCost + rebarCost + formworkCost + plasterCost + laborCost + equipmentCost + transportCost + subcontractorCost + servicesCost + addonsCost + permit_cost;

      // ✅ 13. Calculate overhead, contingency, profit
      const overheadAmount = subtotal * (overhead_percentages / 100);
      const contingencyAmount = subtotal * (contingency_percentages / 100);
      const profitAmount = subtotal * (profit_percentages / 100);
      const totalAmount = subtotal + overheadAmount + contingencyAmount + profitAmount;

      return {
        total_wall_area: totalWallArea,
        total_concrete_volume: totalConcreteVolume,
        total_formwork_area: totalFormworkArea,
        total_rebar_weight: totalRebarWeight,
        total_plaster_volume: totalPlasterVolume,

        labor_cost: laborCost,
        equipment_cost: equipmentCost,
        transport_cost: transportCost,
        selected_services_cost: servicesCost,
        distance_km: distance_km,
        permit_cost: permit_cost,
        contingency_amount: contingencyAmount,
        subtotal: subtotal,
        overhead_amount: overheadAmount,
        profit_amount: profitAmount,
        total_amount: totalAmount,

        subcontractors: subcontractors,
        percentages: [{
          labour: labor_percentages,
          rebar: rebar_percentages,
          wastage: wastage_percentages,
          overhead: overhead_percentages,
          profit: profit_percentages,
          contingency: contingency_percentages,
        }],

        labor: [{ type: 'labor', percentage: labor_percentages, cost: laborCost }],
        equipment: selectedEquipment.map(item => ({ name: item.name, total_cost: item.total_cost })),
        services: selectedServices.map(s => ({ name: s.name, price: s.price })),
        materials: [
          { name: 'Blocks', quantity: adjustedBlocks, unit: 'pcs', unit_price: blockPrice, total_price: blockCost, profit_margin: 10 },
          { name: 'Mortar', quantity: adjustedMortar, unit: 'm³', unit_price: sandPrice, total_price: mortarCost, profit_margin: 10 },
        ],
        concrete: [
          { name: 'Concrete', quantity: adjustedConcrete, unit: 'm³', unit_price: cementPrice + sandPrice, total_price: concreteCost, profit_margin: 10 },
        ],
        formwork: [
          { name: 'Formwork', quantity: totalFormworkArea, unit: 'm²', unit_price: formworkPrice, total_price: formworkCost, profit_margin: 10 },
        ],
        rebar: [
          { name: 'Rebar', quantity: adjustedRebar, unit: 'kg', unit_price: rebarPrice, total_price: rebarCost, profit_margin: 10 },
        ],
        plaster: [
          { name: 'Plaster', quantity: adjustedPlaster, unit: 'm³', unit_price: plasterPrice, total_price: plasterCost, profit_margin: 10 },
        ]
      };
    } catch (err) {
      console.error('Error calculating quote:', err);
      setError('Failed to calculate quote');
      toast({
        title: 'Calculation Error',
        description: 'An error occurred while calculating the quote. Please try again.',
        variant: 'destructive'
      });
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    materials,
    equipmentRates,
    transportRates,
    services,
    subContractors,
    loading,
    error,
    calculateQuote
  };
};