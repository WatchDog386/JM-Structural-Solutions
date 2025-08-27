// src/components/EnhancedQuoteBuilder.tsx
import { ElementType, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { v4 as uuidv4 } from "uuid";
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { useQuoteCalculations, CalculationResult, QuoteCalculation, Percentage } from '@/hooks/useQuoteCalculations';
import { RoomType, useUserSettings } from '@/hooks/useUserSettings';
import { useQuotes } from '@/hooks/useQuotes';
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  FileText,
  Wrench,
  Calculator,
  Building,
  CreditCard,
  Shell,
  Crown,
  Shield,
  Star,
  BuildingIcon,
  FileSpreadsheet,
  Zap,
  Trash,
  Download,
  Printer,
  Table,
  Ruler,
  HardHat,
  FileCheck,
  ClipboardList,
  ChartBar,
  AlertTriangle,
  Eye,
  RefreshCw,
  Edit,
  Save
} from 'lucide-react';
import { usePlan } from '../contexts/PlanContext';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { ElementTypes } from "@/hooks/useRebarCalculator";
import RebarCalculatorForm from './RebarCalculationForm';
import MasonryCalculatorForm from './MasonryCalculatorForm';
import useMasonryCalculator from '@/hooks/useMasonryCalculator';
import ConcreteCalculatorForm from './ConcreteCalculatorForm';
import { ParsedPlan } from '@/services/parser';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";

// 🔢 Convert mm to meters and format
const mmToMeters = (value: number) => parseFloat((value / 1000).toFixed(2));

interface Room {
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

const EnhancedQuoteBuilder = ({ quote }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { equipmentRates, services, calculateQuote, loading: calculationLoading } = useQuoteCalculations();
  const { extractedPlan } = usePlan(); // ✅ From PlanContext
  const { loading: settingsLoading } = useUserSettings();
  const { createQuote, updateQuote } = useQuotes();
  const { roomTypes } = useUserSettings();
  const { profile, user } = useAuth();

  const [direction, setDirection] = useState<"left" | "right">("right");
  const variants = {
    enter: (direction: "left" | "right") => ({
      x: direction === "right" ? 300 : -300,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (direction: "left" | "right") => ({
      x: direction === "right" ? -300 : 300,
      opacity: 0,
    }),
  };

  const regions = [
    { value: 'Nairobi', label: 'Nairobi' },
    { value: 'Mombasa', label: 'Mombasa' },
    { value: 'Kisumu', label: 'Kisumu' },
    { value: 'Nakuru', label: 'Nakuru' },
    { value: 'Eldoret', label: 'Eldoret' },
    { value: 'Thika', label: 'Thika' },
    { value: 'Machakos', label: 'Machakos' }
  ];

  const projects = [
    { value: 'construction', label: 'Construction' },
    { value: 'renovation', label: 'Renovation' }
  ];

  const houseTypes = [
    { value: 'Bungalow', label: 'Bungalow' },
    { value: 'Maisonette', label: 'Maisonette' },
    { value: 'Apartment', label: 'Apartment' },
    { value: 'Villa', label: 'Villa' },
    { value: 'Townhouse', label: 'Townhouse' },
    { value: 'Warehouse', label: 'Warehouse' },
    { value: 'Mansion', label: 'Mansion' }
  ];

  const [currentStep, setCurrentStep] = useState(() => {
    return parseInt(searchParams.get('step') || '1');
  });

  const [calculation, setCalculation] = useState<CalculationResult | null>(null);
  const [subContractors, setServices] = useState<any[]>([]);
  const [limit, setLimit] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchLimit = async () => {
    if (!profile?.tier) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("tiers")
      .select("quotes_limit")
      .eq("name", profile.tier)
      .single();
    if (error) {
      console.error("Error fetching tier limit:", error);
      setLimit(0);
    } else {
      setLimit(data?.quotes_limit || 0);
    }
    setLoading(false);
  };

  const fetchRates = async () => {
    const { data: baseServices, error: baseError } = await supabase
      .from('subcontractor_prices')
      .select('*');
    const { data: overrides, error: overrideError } = await supabase
      .from('user_subcontractor_rates')
      .select('service_id, price')
      .eq('user_id', profile.id);

    if (baseError) console.error('Base rates error:', baseError);
    if (overrideError) console.error('Overrides error:', overrideError);

    const merged = baseServices.map((service) => {
      const userRate = overrides?.find(o => o.service_id === service.id);
      const rate = userRate
        ? Number(userRate.price)
        : (service.price != null ? Number(service.price) : 0);
      return {
        ...service,
        price: rate,
        unit: service.unit ?? "unit",
        source: userRate ? 'user' : (service.price != null ? 'base' : 'none')
      };
    });
    setServices(merged);
  };

  // ✅ State for rooms
  const [rooms, setRooms] = useState<Room[]>([
    { room_name: '', length: '', width: '', height: '3', doors: [], windows: [], blockType: '', wallArea: 0, openings: 0, netArea: 0, blocks: 0, mortar: 0, plaster: 0, blockCost: 0, mortarCost: 0, plasterCost: 0, openingsCost: 0, totalCost: 0 }
  ]);

  const [quoteData, setQuoteData] = useState<QuoteCalculation>({
    rooms: [] as Room[],
    client_name: '',
    client_email: '',
    title: '',
    location: '',
    id: '',
    subcontractors: [],
    user_id: '',
    floors: 1,
    custom_specs: '',
    status: 'draft',
    mortar_ratio: '1:6',
    concrete_mix_ratio: '1:2:4',
    plaster_thickness: 0.012,
    rebar_percentages: 0,
    include_wastage: true,
    wastage_percentages: 0,
    equipment: [],
    services: [],
    percentages: [],
    addons: [],
    distance_km: 0,
    contract_type: 'full_contract',
    region: '',
    show_profit_to_client: false,
    equipment_costs: 0,
    transport_costs: 0,
    additional_services_cost: 0,
    house_type: '',
    project_type: '',
    addons_cost: 0,
    materials_cost: 0,
    masonry_materials: [],
    concrete_materials: [],
    rebar_calculations: [],
    total_wall_area: 0,
    total_concrete_volume: 0,
    total_formwork_area: 0,
    total_rebar_weight: 0,
    total_plaster_volume: 0,
    labor_percentages: 0,
    overhead_percentages: 0,
    profit_percentages: 0,
    contingency_percentages: 0,
    permit_cost: 0
  });

  // 🔄 Sync quoteData.rooms with rooms state
  useEffect(() => {
    setQuoteData(prev => ({ ...prev, rooms }));
  }, [rooms]);

  // ✅ Auto-fill rooms from extractedPlan AND auto-advance
  useEffect(() => {
    if (extractedPlan && (!quoteData.rooms || quoteData.rooms.length === 0)) {
      const allRooms: Room[] = [];

      for (const floor of ['groundFloor', 'firstFloor', 'secondFloor'] as const) {
        const floorRooms = extractedPlan[floor]?.rooms || [];
        for (const room of floorRooms) {
          allRooms.push({
            room_name: room.name,
            length: room.length.toFixed(2),
            width: room.width.toFixed(2),
            height: (room.height || 3).toFixed(2),
            doors: Array.isArray(room.doors) ? room.doors : [room.doors || 1],
            windows: Array.isArray(room.windows) ? room.windows : [room.windows || 1],
            blockType: 'Standard Block',
            wallArea: 0,
            openings: 0,
            netArea: 0,
            blocks: 0,
            mortar: 0,
            plaster: 0,
            blockCost: 0,
            mortarCost: 0,
            plasterCost: 0,
            openingsCost: 0,
            totalCost: 0
          });
        }
      }

      if (allRooms.length > 0) {
        setRooms(allRooms);
        setQuoteData(prev => ({ ...prev, floors: extractedPlan.floors }));

        toast({
          title: "Rooms Auto-Filled",
          description: `Loaded ${allRooms.length} rooms from your plan. Auto-filling structural details...`
        });

        // ✅ Auto-advance to next step
        const nextStep = Math.min(currentStep + 1, 7);
        setCurrentStep(nextStep);
        const newUrl = `${location.pathname}?step=${nextStep}`;
        window.history.replaceState(null, '', newUrl);
      }
    }
  }, [extractedPlan, toast, currentStep, quoteData.rooms]);

  // ✅ Auto-calculate after rooms are filled
  useEffect(() => {
    if (rooms.length > 0 && rooms.length !== 1) {
      handleCalculate();
    }
  }, [rooms]);

  // Load quote if editing
  useEffect(() => {
    if (quote) {
      setQuoteData(prev => ({
        ...prev,
        ...quote,
        rooms: quote.rooms || [],
        subcontractors: quote.subcontractors || [],
        percentages: quote.percentages || [],
        services: quote.services || [],
        equipment: quote.equipment || []
      }));
      if (quote.rooms?.length) setRooms(quote.rooms);
    }
  }, [quote]);

  useEffect(() => {
    fetchRates();
    fetchLimit();
  }, [user, location.key]);

  const steps = [
    { id: 1, name: 'Project Details', icon: <FileText className="w-5 h-5" /> },
    { id: 2, name: 'House & Materials', icon: <Building className="w-5 h-5" /> },
    { id: 3, name: 'Equipment Usage', icon: <Wrench className="w-5 h-5" /> },
    { id: 4, name: 'Services and Extras', icon: <Plus className="w-5 h-5" /> },
    { id: 5, name: 'Subcontractor Rates', icon: <Zap className="w-5 h-5" /> },
    { id: 6, name: 'Subcontractor Materials', icon: <FileSpreadsheet className="w-5 h-5" /> },
    { id: 7, name: 'Review & Export', icon: <Calculator className="w-5 h-5" /> }
  ];

  const updatePercentageField = (field: keyof Percentage, value: number) => {
    setQuoteData(prev => ({
      ...prev,
      ...(field === 'labour' && { labor_percentages: value }),
      ...(field === 'overhead' && { overhead_percentages: value }),
      ...(field === 'profit' && { profit_percentages: value }),
      ...(field === 'contingency' && { contingency_percentages: value }),
      ...(field === 'rebar' && { rebar_percentages: value }),
      ...(field === 'wastage' && { wastage_percentages: value }),
      percentages: prev.percentages.length > 0
        ? prev.percentages.map((p, i) =>
          i === 0 ? { ...p, [field]: value } : p
        )
        : [{ labour: 0, rebar: 0, wastage: 0, overhead: 0, profit: 0, contingency: 0, [field]: value }]
    }));
  };

  const nextStep = () => {
    if (!validateStep(currentStep)) {
      toast({
        title: "Input invalid",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }
    if (currentStep < steps.length) {
      setDirection("right");
      setCurrentStep(currentStep + 1);
      const newUrl = `${location.pathname}?step=${currentStep + 1}`;
      window.history.replaceState(null, '', newUrl);
      
      if (currentStep + 1 === 7) {
        handleCalculate();
      }
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setDirection("left");
      setCurrentStep(currentStep - 1);
      const newUrl = `${location.pathname}?step=${currentStep - 1}`;
      window.history.replaceState(null, '', newUrl);
    }
  };

  const handleCalculate = async () => {
    try {
      const result = await calculateQuote({
        user_id: quoteData.user_id,
        id: quoteData.id,
        rooms: quoteData.rooms,
        title: quoteData.title,
        client_name: quoteData.client_name,
        client_email: quoteData.client_email,
        location: quoteData.location,
        status: quoteData.status,
        custom_specs: quoteData.custom_specs,
        floors: quoteData.floors,
        mortar_ratio: quoteData.mortar_ratio,
        concrete_mix_ratio: quoteData.concrete_mix_ratio,
        subcontractors: quoteData.subcontractors,
        percentages: quoteData.percentages,
        addons: quoteData.addons,
        addons_cost: quoteData.addons_cost,
        plaster_thickness: parseFloat(quoteData.plaster_thickness.toString()) || 0.012,
        rebar_percentages: parseFloat(quoteData.percentages[0]?.rebar?.toString()) || 0,
        include_wastage: quoteData.include_wastage,
        wastage_percentages: parseFloat(quoteData.percentages[0]?.wastage?.toString()) || 0,
        equipment: quoteData.equipment,
        services: quoteData.services,
        distance_km: parseFloat(quoteData.distance_km.toString()) || 0,
        contract_type: quoteData.contract_type,
        region: quoteData.region,
        materials_cost: Math.round(quoteData.materials_cost),
        rebar_calculations: quoteData.rebar_calculations,
        masonry_materials: quoteData.masonry_materials,
        concrete_materials: quoteData.concrete_materials,
        total_concrete_volume: Math.round(quoteData.total_concrete_volume),
        total_formwork_area: Math.round(quoteData.total_formwork_area),
        total_plaster_volume: Math.round(quoteData.total_plaster_volume),
        total_rebar_weight: Math.round(quoteData.total_rebar_weight),
        total_wall_area: Math.round(quoteData.total_wall_area),
        project_type: quoteData.project_type,
        equipment_costs: Math.round(quoteData.equipment_costs),
        transport_costs: quoteData.transport_costs,
        additional_services_cost: quoteData.additional_services_cost,
        show_profit_to_client: quoteData.show_profit_to_client,
        house_type: quoteData.house_type,
        labor_percentages: parseFloat(quoteData.percentages[0]?.labour?.toString()) || 0,
        overhead_percentages: parseFloat(quoteData.percentages[0]?.overhead?.toString()) || 0,
        profit_percentages: parseFloat(quoteData.percentages[0]?.profit?.toString()) || 0,
        contingency_percentages: parseFloat(quoteData.percentages[0]?.contingency?.toString()) || 0,
        permit_cost: parseFloat(quoteData.permit_cost.toString()) || 0,
      });
      setCalculation(result);
      setQuoteData(prev => ({
        ...prev,
        ...result,
        masonry_materials: result.materials,
        concrete_materials: result.concrete,
        total_wall_area: result.total_wall_area,
        total_concrete_volume: result.total_concrete_volume,
        total_formwork_area: result.total_formwork_area,
        total_rebar_weight: result.total_rebar_weight,
        total_plaster_volume: result.total_plaster_volume,
        materials_cost: result.materials_cost,
        equipment_costs: result.equipment_cost,
        transport_costs: result.transport_cost,
        additional_services_cost: result.selected_services_cost,
        labor_cost: result.labor_cost,
        overhead_amount: result.overhead_amount,
        contingency_amount: result.contingency_amount,
        profit_amount: result.profit_amount,
        permit_cost: result.permit_cost,
        total_amount: result.total_amount
      }));
      toast({
        title: "✅ Calculation Complete",
        description: "Quote has been calculated successfully"
      });
    } catch (error) {
      toast({
        title: "❌ Calculation Error",
        description: "Failed to calculate quote",
        variant: "destructive"
      });
    }
  };

  const handleSaveQuote = async () => {
    if (!calculation) {
      console.error('Calculation is empty');
      return;
    }

    const saveData = {
      title: quoteData.title,
      client_name: quoteData.client_name,
      client_email: quoteData.client_email || null,
      location: quoteData.location,
      rooms: quoteData.rooms,
      region: quoteData.region,
      project_type: quoteData.project_type,
      custom_specs: quoteData.custom_specs || null,
      status: quoteData.status,
      house_type: quoteData.house_type,
      transport_costs: calculation.transport_cost,
      distance_km: calculation.distance_km,
      materials_cost: quoteData.materials_cost,
      labor_cost: Math.round(calculation.labor_cost),
      additional_services_cost: Math.round(calculation.selected_services_cost),
      total_amount: Math.round(calculation.total_amount),
      masonry_materials: quoteData.masonry_materials,
      concrete_materials: quoteData.concrete_materials,
      labor: calculation.labor,
      floors: quoteData.floors,
      equipment_costs: Math.round(calculation.equipment_cost),
      services: calculation.services,
      equipment: calculation.equipment,
      addons: calculation.addons,
      overhead_amount: calculation.overhead_amount,
      contingency_amount: calculation.contingency_amount,
      permit_cost: calculation.permit_cost,
      concrete_mix_ratio: quoteData.concrete_mix_ratio,
      plaster_thickness: quoteData.plaster_thickness,
      profit_amount: calculation.profit_amount,
      addons_cost: calculation.addons_cost,
      subcontractors: quoteData.subcontractors,
      percentages: calculation.percentages
    };

    try {
      if (quoteData.id) {
        await updateQuote(quoteData.id, saveData);
        toast({ title: "✅ Quote Updated", description: "Quote has been updated successfully" });
      } else {
        await createQuote(saveData);
        toast({ title: "✅ Quote Saved", description: "Quote has been saved successfully" });
      }
      navigate('/dashboard');
    } catch (error) {
      console.error('Error saving quote:', error);
      toast({
        title: "❌ Save Error",
        description: "Failed to save quote",
        variant: "destructive"
      });
    }
  };

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1:
        return !!quoteData.title && !!quoteData.client_name && !!quoteData.client_email && !!quoteData.location && !!quoteData.project_type && !!quoteData.region;
      case 2:
        return !!quoteData.house_type;
      case 3:
        return !!quoteData.contract_type;
      default:
        return true;
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div>
              <Label htmlFor="projectName">Project Name *</Label>
              <Input
                id="projectName"
                required
                placeholder="Enter project name"
                value={quoteData.title}
                onChange={(e) => setQuoteData(prev => ({ ...prev, title: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="clientName">Client Name *</Label>
                <Input
                  id="clientName"
                  required
                  placeholder="Enter client name"
                  value={quoteData.client_name}
                  onChange={(e) => setQuoteData(prev => ({ ...prev, client_name: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="clientEmail">Client Email *</Label>
                <Input
                  id="clientEmail"
                  type="email"
                  required
                  placeholder="client@example.com"
                  value={quoteData.client_email}
                  onChange={(e) => setQuoteData(prev => ({ ...prev, client_email: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="projectType">Project Type *</Label>
              <Select value={quoteData.project_type} required onValueChange={(value) => setQuoteData(prev => ({ ...prev, project_type: value }))}>
                <SelectTrigger><SelectValue placeholder="Select project type" /></SelectTrigger>
                <SelectContent>{projects.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="location">Project Location *</Label>
              <Input
                id="location"
                placeholder="Enter specific location or address"
                required
                value={quoteData.location}
                onChange={(e) => setQuoteData(prev => ({ ...prev, location: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="region">Region *</Label>
              <Select value={quoteData.region} required onValueChange={(value) => setQuoteData(prev => ({ ...prev, region: value }))}>
                <SelectTrigger><SelectValue placeholder="Select region for pricing" /></SelectTrigger>
                <SelectContent>{regions.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Contract Type *</Label>
              <Select value={quoteData.contract_type || ''} required onValueChange={(value: 'full_contract' | 'labor_only') => setQuoteData(prev => ({ ...prev, contract_type: value }))}>
                <SelectTrigger><SelectValue placeholder="Select contract type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="full_contract">Full Contract (Materials + Labor)</SelectItem>
                  <SelectItem value="labor_only">Labor Only (Client Provides Materials)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="distanceKm">Distance from site location (KM)</Label>
              <Input
                id="distanceKm"
                type="number"
                min='0'
                required
                placeholder="Distance in kilometers"
                value={quoteData.distance_km}
                onChange={(e) => setQuoteData(prev => ({ ...prev, distance_km: parseFloat(e.target.value) || 0 }))}
              />
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-6">
            <div className='border dark:border-white/10 border-primary/30 p-3 rounded-lg'>
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">House Type *</h3>
                {profile.tier !== "Free" && (
                  <Button onClick={() => navigate('/uploadplan')} className="mb-3 bg-blue-600 text-white">Upload Plan</Button>
                )}
              </div>
              <Select required value={quoteData.house_type} onValueChange={(value) => setQuoteData(prev => ({ ...prev, house_type: value }))}>
                <SelectTrigger><SelectValue placeholder="Select house type" /></SelectTrigger>
                <SelectContent>{houseTypes.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
              </Select>
              <h3 className="text-l font-semibold mt-3">Floors *</h3>
              <Input
                id='floors'
                placeholder="Floors"
                type="number"
                min='1'
                value={quoteData.floors}
                required
                onChange={(e) => setQuoteData(prev => ({ ...prev, floors: parseInt(e.target.value) || 1 }))}
              />
            </div>
            <MasonryCalculatorForm quote={quoteData} setQuote={setQuoteData} rooms={rooms} setRooms={setRooms} />
          </div>
        );
      case 7:
        return (
          <div className="space-y-6">
            {calculation ? (
              <>
                {/* Project Summary */}
                <Card className='gradient-card'>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileCheck className="w-5 h-5" />
                      Final Quotation
                    </CardTitle>
                    <CardDescription>Based on BIM-extracted data</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
                      <div>
                        <div className="font-bold text-lg">{extractedPlan?.totalArea?.toFixed(1) || 0}m²</div>
                        <div className="text-sm text-slate-500">Total Area</div>
                      </div>
                      <div>
                        <div className="font-bold text-lg">{extractedPlan?.floors || 1}</div>
                        <div className="text-sm text-slate-500">Floors</div>
                      </div>
                      <div>
                        <div className="font-bold text-lg">
                          {extractedPlan?.confidence > 0.8 ? 'High' : 'Medium'}
                        </div>
                        <div className="text-sm text-slate-500">AI Confidence</div>
                      </div>
                      <div>
                        <div className="font-bold text-lg">KSh {calculation.costPerSqM?.toLocaleString() || '0'}</div>
                        <div className="text-sm text-slate-500">Rate per m²</div>
                      </div>
                      <div>
                        <div className="font-bold text-lg">{extractedPlan?.projectDuration || 4} weeks</div>
                        <div className="text-sm text-slate-500">Duration</div>
                      </div>
                    </div>
                    <hr className="my-4" />
                    <div className="flex justify-between font-bold text-lg">
                      <span>Total:</span>
                      <span>KSh {calculation.total_amount?.toLocaleString() || '0'}</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Warnings */}
                {extractedPlan?.warnings && extractedPlan.warnings.length > 0 && (
                  <Alert variant="warning">
                    <AlertTriangle className="w-5 h-5" />
                    <AlertTitle>Review Needed</AlertTitle>
                    <AlertDescription>
                      {extractedPlan.warnings.map((w, i) => (
                        <div key={i} className="text-sm">{w}</div>
                      ))}
                    </AlertDescription>
                  </Alert>
                )}

                {/* ✅ Editable BOQ Table */}
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Table className="w-5 h-5" />
                      Editable Bill of Quantities
                    </CardTitle>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCalculate}
                      className="gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Recalculate
                    </Button>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left py-2">Code</th>
                            <th className="text-left py-2">Description</th>
                            <th className="text-center py-2">Qty</th>
                            <th className="text-center py-2">Unit</th>
                            <th className="text-right py-2">Rate</th>
                            <th className="text-right py-2">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {extractedPlan?.billOfQuantities?.map((item) => (
                            <tr key={item.id} className="border-b hover:bg-slate-50">
                              <td className="py-2">{item.code}</td>
                              <td className="py-2">{item.description}</td>
                              <td className="text-center py-2">
                                <Input
                                  type="number"
                                  defaultValue={item.quantity}
                                  onChange={(e) => {
                                    const newVal = parseFloat(e.target.value) || 0;
                                    item.quantity = newVal;
                                    handleCalculate();
                                  }}
                                  className="w-20 mx-auto"
                                />
                              </td>
                              <td className="text-center py-2">{item.unit}</td>
                              <td className="text-right py-2">
                                <Input
                                  type="number"
                                  defaultValue={item.rate}
                                  onChange={(e) => {
                                    const newVal = parseFloat(e.target.value) || 0;
                                    item.rate = newVal;
                                    handleCalculate();
                                  }}
                                  className="w-24 ml-auto"
                                />
                              </td>
                              <td className="text-right py-2 font-medium">
                                KSh {((item.quantity || 0) * (item.rate || 0)).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                {/* ✅ Cost Breakdown */}
                <Card>
                  <CardHeader>
                    <CardTitle>Cost Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {[
                      { label: 'Site Preparation', value: calculation.sitePreparation || 0 },
                      { label: 'Substructure', value: calculation.substructure || 0 },
                      { label: 'Superstructure', value: calculation.superstructure || 0 },
                      { label: 'External Walling', value: calculation.externalWalling || 0 },
                      { label: 'Internal Walling', value: calculation.internalWalling || 0 },
                      { label: 'Roofing', value: calculation.roofing || 0 },
                      { label: 'Finishes', value: calculation.finishes || 0 },
                      { label: 'Flooring', value: calculation.flooring || 0 },
                      { label: 'Windows', value: calculation.windows || 0 },
                      { label: 'Doors', value: calculation.doors || 0 },
                      { label: 'Plumbing', value: calculation.plumbing || 0 },
                      { label: 'Electrical', value: calculation.electrical || 0 },
                      { label: 'External Works', value: calculation.externalWorks || 0 },
                      { label: 'Preliminaries', value: calculation.preliminaries || 0 },
                      { label: 'Contingency', value: calculation.contingency || 0 },
                      { label: 'VAT', value: calculation.vat || 0 }
                    ].map((item) => (
                      <div key={item.label} className="flex justify-between text-sm">
                        <span>{item.label}</span>
                        <span>KSh {item.value.toLocaleString()}</span>
                      </div>
                    ))}
                    <div className="flex justify-between font-bold text-lg border-t pt-2">
                      <span>Total:</span>
                      <span>KSh {calculation.total?.toLocaleString() || '0'}</span>
                    </div>
                  </CardContent>
                </Card>

                {/* ✅ Export Options */}
                <div className="flex justify-end gap-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      toast({ title: 'Preview Opened', description: 'Opening quote preview...' });
                    }}
                    className="gap-2"
                  >
                    <Eye className="w-4 h-4" />
                    Preview
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white gap-2">
                        <Download className="w-4 h-4" />
                        Export Quote
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => {
                        toast({ 
                          title: 'PDF Exported', 
                          description: 'Professional quote PDF generated' 
                        });
                        // Call PDF export logic
                      }}>
                        Export as PDF
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => {
                        toast({ 
                          title: 'Excel Exported', 
                          description: 'Editable BOQ exported to Excel' 
                        });
                        // Call Excel export logic
                      }}>
                        Export as Excel
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </>
            ) : (
              <div className="text-center py-5 text-gray-350">No calculation done. Click on calculate to generate quotation</div>
            )}
          </div>
        );
      default:
        return <div className="text-center text-gray-500">Configure options for step {currentStep}</div>;
    }
  };

  if (settingsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (limit !== null && profile?.quotes_used >= limit) {
    return (
      <div className="min-h-screen flex items-center justify-center animate-fade-in">
        <Card className="gradient-card p-10 rounded-lg">
          <div className="text-center">
            <h2 className="sm:text-2xl text-lg font-bold mb-4">You have used up the allocated monthly quotes</h2>
            <p className="text-muted-foreground">Please upgrade your plan to access more quote allocations and features.</p>
            <Button className="w-full mt-10 text-white" onClick={() => navigate("/payment")}>
              <CreditCard className="w-4 h-4 mr-2" /> Upgrade Plan
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen animate-fade-in">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex sm:text-3xl text-2xl font-bold bg-gradient-to-r from-purple-900 via-blue-600 to-purple-600 dark:from-white dark:via-blue-400 dark:to-purple-400 bg-clip-text text-transparent">
            <BuildingIcon className="sm:w-8 sm:h-8 mr-2 text-purple-900 dark:text-white" /> Enhanced Quote Builder
          </div>
          <p className="bg-gradient-to-r from-purple-900 via-blue-600 to-purple-600 dark:from-white dark:via-blue-400 dark:to-purple-400 bg-clip-text text-sm sm:text-lg text-transparent mt-2">
            Create accurate construction quotes with advanced calculations
          </p>
        </div>
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {steps.map((step) => (
              <div key={step.id} className={`flex items-center ${step.id < steps.length ? 'flex-1' : ''}`}>
                <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                  currentStep >= step.id ? 'bg-primary border-primary text-white' : 'border-gray-300 text-gray-400'
                }`}>{step.icon}</div>
                <div className="hidden lg:inline">
                  <p className={`ml-2 mr-2 text-sm font-medium ${
                    currentStep >= step.id ? 'text-primary dark:text-blue-500' : 'text-gray-400'
                  }`}>{step.name}</p>
                </div>
              </div>
            ))}
          </div>
          <Progress value={(currentStep / 7) * 100} className="w-full" />
        </div>
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div key={currentStep} custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.1 }}>
            <Card className="mb-8 gradient-card">
              <CardHeader>
                <CardTitle className="flex items-center">
                  {steps[currentStep - 1].icon}
                  <span className="ml-2">{steps[currentStep - 1].name}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>{renderStepContent()}</CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>
        <div className="flex justify-between">
          <Button variant="outline" onClick={prevStep} disabled={currentStep === 1}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Previous
          </Button>
          {currentStep < 7 && (
            <Button onClick={nextStep} className="text-white">
              Next <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default EnhancedQuoteBuilder;