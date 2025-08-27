// src/contexts/PlanContext.tsx
import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';

// ✅ Import the enhanced ParsedPlan type from parser
import type {
  ParsedPlan,
  Room,
  StructuralElement,
  Roof,
  ExternalWorks,
  CostEstimate,
  BillItem,
} from '@/services/parser';

// ✅ Define the full context type
interface PlanContextType {
  extractedPlan: ParsedPlan | null;
  setExtractedPlan: (plan: ParsedPlan) => void;
  clearExtractedPlan: () => void;
  updateRoom: (
    floor: 'ground' | 'first' | 'second',
    index: number,
    updates: Partial<Room>
  ) => void;
  updateStructural: (
    floor: 'ground' | 'first' | 'second',
    index: number,
    updates: Partial<StructuralElement>
  ) => void;
  addRoom: (floor: 'ground' | 'first' | 'second', room: Room) => void;
  addStructural: (
    floor: 'ground' | 'first' | 'second',
    element: StructuralElement
  ) => void;
  removeRoom: (floor: 'ground' | 'first' | 'second', index: number) => void;
  removeStructural: (floor: 'ground' | 'first' | 'second', index: number) => void;
  updateRoof: (updates: Partial<Roof>) => void;
  updateExternalWorks: (updates: Partial<ExternalWorks>) => void;
  updateCostEstimate: (updates: Partial<CostEstimate>) => void;
  addBillItem: (item: BillItem) => void;
  updateBillItem: (id: string, updates: Partial<BillItem>) => void;
  removeBillItem: (id: string) => void;
}

const PlanContext = createContext<PlanContextType | undefined>(undefined);

interface PlanProviderProps {
  children: ReactNode;
}

export const PlanProvider: React.FC<PlanProviderProps> = ({ children }) => {
  const [extractedPlan, setExtractedPlan] = useState<ParsedPlan | null>(null);

  const clearExtractedPlan = useCallback(() => {
    setExtractedPlan(null);
  }, []);

  // ✅ Utility to safely get floor data
  const getFloorData = (plan: ParsedPlan, floor: 'ground' | 'first' | 'second') => {
    const floorKey = `${floor}Floor` as keyof ParsedPlan;
    const data = plan[floorKey];
    return {
      data: data || { rooms: [], structural: [] },
      key: floorKey
    };
  };

  // ✅ Update room with immutability
  const updateRoom = useCallback(
    (floor: 'ground' | 'first' | 'second', index: number, updates: Partial<Room>) => {
      if (!extractedPlan) return;

      const updated = { ...extractedPlan };
      const { data: floorData, key: floorKey } = getFloorData(updated, floor);

      if (!Array.isArray(floorData.rooms) || index >= floorData.rooms.length) return;

      const rooms = [...floorData.rooms];
      rooms[index] = { ...rooms[index], ...updates };
      updated[floorKey] = { ...floorData, rooms };

      // Recalculate total area
      updated.totalArea = [
        ...updated.groundFloor?.rooms || [],
        ...updated.firstFloor?.rooms || [],
        ...updated.secondFloor?.rooms || []
      ].reduce((sum, r) => sum + r.area, 0);

      setExtractedPlan(updated);
    },
    [extractedPlan]
  );

  // ✅ Update structural element
  const updateStructural = useCallback(
    (floor: 'ground' | 'first' | 'second', index: number, updates: Partial<StructuralElement>) => {
      if (!extractedPlan) return;

      const updated = { ...extractedPlan };
      const { data: floorData, key: floorKey } = getFloorData(updated, floor);

      if (!Array.isArray(floorData.structural) || index >= floorData.structural.length) return;

      const structural = [...floorData.structural];
      structural[index] = { ...structural[index], ...updates };
      updated[floorKey] = { ...floorData, structural };

      setExtractedPlan(updated);
    },
    [extractedPlan]
  );

  // ✅ Add room
  const addRoom = useCallback(
    (floor: 'ground' | 'first' | 'second', room: Room) => {
      if (!extractedPlan) return;

      const updated = { ...extractedPlan };
      const { data: floorData, key: floorKey } = getFloorData(updated, floor);

      const newRoom = {
        ...room,
        id: crypto.randomUUID?.() || Date.now().toString(),
        area: room.length * room.width,
        volume: room.length * room.width * room.height
      };

      updated[floorKey] = {
        ...floorData,
        rooms: [...floorData.rooms, newRoom]
      };

      // Recalculate total area
      updated.totalArea = [
        ...updated.groundFloor?.rooms || [],
        ...updated.firstFloor?.rooms || [],
        ...updated.secondFloor?.rooms || []
      ].reduce((sum, r) => sum + r.area, 0);

      setExtractedPlan(updated);
    },
    [extractedPlan]
  );

  // ✅ Add structural element
  const addStructural = useCallback(
    (floor: 'ground' | 'first' | 'second', element: StructuralElement) => {
      if (!extractedPlan) return;

      const updated = { ...extractedPlan };
      const { data: floorData, key: floorKey } = getFloorData(updated, floor);

      const newElement = {
        ...element,
        id: crypto.randomUUID?.() || Date.now().toString()
      };

      updated[floorKey] = {
        ...floorData,
        structural: [...floorData.structural, newElement]
      };

      setExtractedPlan(updated);
    },
    [extractedPlan]
  );

  // ✅ Remove room
  const removeRoom = useCallback(
    (floor: 'ground' | 'first' | 'second', index: number) => {
      if (!extractedPlan) return;

      const updated = { ...extractedPlan };
      const { data: floorData, key: floorKey } = getFloorData(updated, floor);

      if (!Array.isArray(floorData.rooms) || index >= floorData.rooms.length) return;

      const rooms = [...floorData.rooms];
      rooms.splice(index, 1);
      updated[floorKey] = { ...floorData, rooms };

      // Recalculate total area
      updated.totalArea = [
        ...updated.groundFloor?.rooms || [],
        ...updated.firstFloor?.rooms || [],
        ...updated.secondFloor?.rooms || []
      ].reduce((sum, r) => sum + r.area, 0);

      setExtractedPlan(updated);
    },
    [extractedPlan]
  );

  // ✅ Remove structural element
  const removeStructural = useCallback(
    (floor: 'ground' | 'first' | 'second', index: number) => {
      if (!extractedPlan) return;

      const updated = { ...extractedPlan };
      const { data: floorData, key: floorKey } = getFloorData(updated, floor);

      if (!Array.isArray(floorData.structural) || index >= floorData.structural.length) return;

      const structural = [...floorData.structural];
      structural.splice(index, 1);
      updated[floorKey] = { ...floorData, structural };

      setExtractedPlan(updated);
    },
    [extractedPlan]
  );

  // ✅ Update roof
  const updateRoof = useCallback(
    (updates: Partial<Roof>) => {
      if (!extractedPlan) return;
      setExtractedPlan({
        ...extractedPlan,
        roof: extractedPlan.roof ? { ...extractedPlan.roof, ...updates } : undefined
      });
    },
    [extractedPlan]
  );

  // ✅ Update external works
  const updateExternalWorks = useCallback(
    (updates: Partial<ExternalWorks>) => {
      if (!extractedPlan) return;
      setExtractedPlan({
        ...extractedPlan,
        externalWorks: extractedPlan.externalWorks
          ? { ...extractedPlan.externalWorks, ...updates }
          : undefined
      });
    },
    [extractedPlan]
  );

  // ✅ Update cost estimate
  const updateCostEstimate = useCallback(
    (updates: Partial<CostEstimate>) => {
      if (!extractedPlan) return;
      setExtractedPlan({
        ...extractedPlan,
        estimatedCost: { ...extractedPlan.estimatedCost, ...updates }
      });
    },
    [extractedPlan]
  );

  // ✅ Bill of Quantities
  const addBillItem = useCallback(
    (item: BillItem) => {
      if (!extractedPlan) return;
      const newItem = {
        ...item,
        id: crypto.randomUUID?.() || Date.now().toString()
      };
      setExtractedPlan({
        ...extractedPlan,
        billOfQuantities: [...extractedPlan.billOfQuantities, newItem]
      });
    },
    [extractedPlan]
  );

  const updateBillItem = useCallback(
    (id: string, updates: Partial<BillItem>) => {
      if (!extractedPlan) return;
      setExtractedPlan({
        ...extractedPlan,
        billOfQuantities: extractedPlan.billOfQuantities.map(item =>
          item.id === id ? { ...item, ...updates } : item
        )
      });
    },
    [extractedPlan]
  );

  const removeBillItem = useCallback(
    (id: string) => {
      if (!extractedPlan) return;
      setExtractedPlan({
        ...extractedPlan,
        billOfQuantities: extractedPlan.billOfQuantities.filter(item => item.id !== id)
      });
    },
    [extractedPlan]
  );

  return (
    <PlanContext.Provider
      value={{
        extractedPlan,
        setExtractedPlan,
        clearExtractedPlan,
        updateRoom,
        updateStructural,
        addRoom,
        addStructural,
        removeRoom,
        removeStructural,
        updateRoof,
        updateExternalWorks,
        updateCostEstimate,
        addBillItem,
        updateBillItem,
        removeBillItem
      }}
    >
      {children}
    </PlanContext.Provider>
  );
};

export const usePlan = () => {
  const context = useContext(PlanContext);
  if (!context) throw new Error('usePlan must be used within a PlanProvider');
  return context;
};