// src/hooks/usePlanUpload.ts
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { v4 as uuidv4 } from 'uuid';

// 🔢 Convert mm to meters safely
const mmToMeters = (value: number): number => parseFloat((value / 1000).toFixed(3));

// ✅ Import types from parser (must match backend)
import type {
  ParsedPlan,
  Room,
  StructuralElement,
  Roof,
  ExternalWorks,
} from '@/services/parser';

// Type guard to validate ParsedPlan
const isParsedPlan = (obj: any): obj is ParsedPlan => {
  return (
    obj &&
    typeof obj === 'object' &&
    typeof obj.success === 'boolean' &&
    typeof obj.floors === 'number' &&
    typeof obj.totalArea === 'number'
  );
};

// ✅ Convert dimensions from mm to meters for all floor elements
const convertFloorDimensions = (floor: { rooms: Room[]; structural: StructuralElement[] } | undefined) => {
  if (!floor) return;

  // Convert rooms
  if (Array.isArray(floor.rooms)) {
    floor.rooms.forEach((room) => {
      if (typeof room.length === 'number') room.length = mmToMeters(room.length);
      if (typeof room.width === 'number') room.width = mmToMeters(room.width);
      if (typeof room.height === 'number') room.height = mmToMeters(room.height);
      if (typeof room.perimeter === 'number') room.perimeter = mmToMeters(room.perimeter);
      if (typeof room.volume === 'number') room.volume = room.volume / 1e9; // mm³ → m³
    });
  } else {
    floor.rooms = [];
  }

  // Convert structural elements
  if (Array.isArray(floor.structural)) {
    floor.structural.forEach((element) => {
      if (typeof element.length === 'number') element.length = mmToMeters(element.length);
      if (typeof element.width === 'number') element.width = mmToMeters(element.width);
      if (typeof element.height === 'number') element.height = mmToMeters(element.height);
      if (typeof element.diameter === 'number') element.diameter = mmToMeters(element.diameter);
      if (typeof element.area === 'number') element.area = element.area / 1e6; // mm² → m²
      if (typeof element.volume === 'number') element.volume = element.volume / 1e9; // mm³ → m³
      if (typeof element.linearMeters === 'number') element.linearMeters = mmToMeters(element.linearMeters);
      if (typeof element.reinforcement === 'number') element.reinforcement = element.reinforcement / 1000; // g → kg
    });
  } else {
    floor.structural = [];
  }
};

export const usePlanUpload = () => {
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const { toast } = useToast();

  // ✅ Upload plan to Supabase storage
  const uploadPlan = async (file: File): Promise<string | null> => {
    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop()?.toLowerCase();
      const allowedTypes = ['pdf', 'jpg', 'jpeg', 'png', 'dwg', 'dxf', 'rvt', 'ifc', 'pln'];

      if (!fileExt || !allowedTypes.includes(fileExt)) {
        toast({
          title: 'Unsupported File Type',
          description: 'Please upload a valid plan file (PDF, JPG, PNG, DWG, etc.)',
          variant: 'destructive',
        });
        return null;
      }

      if (file.size > 100 * 1024 * 1024) {
        toast({
          title: 'File Too Large',
          description: 'Max 100MB. Compress large plans or CAD files.',
          variant: 'destructive',
        });
        return null;
      }

      const uniqueName = `${uuidv4()}.${fileExt}`;
      const bucketName = 'plans';

      // Ensure bucket exists
      const { data: buckets } = await supabase.storage.listBuckets();
      const bucketExists = buckets?.some((b) => b.name === bucketName);

      if (!bucketExists) {
        const { error: createError } = await supabase.storage.createBucket(bucketName, {
          public: true,
          fileSizeLimit: 100 * 1024 * 1024, // 100MB
        });

        if (createError && createError.message !== 'Bucket already exists') {
          console.warn('Could not create bucket:', createError.message);
        }
      }

      // Upload file
      const { data, error } = await supabase.storage.from(bucketName).upload(uniqueName, file, {
        cacheControl: '3600',
        upsert: false,
      });

      if (error) throw error;

      const { data: publicUrlData } = supabase.storage.from(bucketName).getPublicUrl(uniqueName);
      const publicUrl = publicUrlData.publicUrl;

      toast({
        title: '✅ Plan Uploaded',
        description: 'Your floor plan has been securely stored.',
      });

      return publicUrl;
    } catch (error: any) {
      console.error('Upload error:', error);
      toast({
        title: '❌ Upload Failed',
        description: error.message || 'Failed to upload plan file.',
        variant: 'destructive',
      });
      return null;
    } finally {
      setUploading(false);
    }
  };

  // 🧠 Analyze plan using backend parser
  const analyzePlan = async (file: File): Promise<ParsedPlan | null> => {
    setAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/plan/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API error:', response.status, errorText);
        throw new Error(errorText || `Server error: ${response.status}`);
      }

      const result: unknown = await response.json();
      console.log('Backend analysis result:', result);

      // Validate response
      if (!isParsedPlan(result)) {
        console.error('Invalid response structure:', result);
        throw new Error('Invalid response from analysis service');
      }

      if (!result.success) {
        throw new Error(result.error || 'Failed to parse plan');
      }

      // Ensure floors default to empty objects if missing
      result.groundFloor = result.groundFloor || { rooms: [], structural: [] };
      result.firstFloor = result.firstFloor || { rooms: [], structural: [] };
      result.secondFloor = result.secondFloor || { rooms: [], structural: [] };

      // Convert dimensions from mm to meters
      convertFloorDimensions(result.groundFloor);
      convertFloorDimensions(result.firstFloor);
      convertFloorDimensions(result.secondFloor);

      // Recalculate totals after conversion
      result.totalArea =
        (result.groundFloor?.rooms?.reduce((sum, r) => sum + r.area, 0) || 0) +
        (result.firstFloor?.rooms?.reduce((sum, r) => sum + r.area, 0) || 0) +
        (result.secondFloor?.rooms?.reduce((sum, r) => sum + r.area, 0) || 0);

      result.totalVolume =
        (result.groundFloor?.rooms?.reduce((sum, r) => sum + r.volume, 0) || 0) +
        (result.firstFloor?.rooms?.reduce((sum, r) => sum + r.volume, 0) || 0) +
        (result.secondFloor?.rooms?.reduce((sum, r) => sum + r.volume, 0) || 0);

      // Show warnings in toast
      if (result.warnings && result.warnings.length > 0) {
        result.warnings.forEach((warn) =>
          toast({
            title: '⚠️ Review Needed',
            description: warn,
            variant: 'warning',
          })
        );
      }

      return result;
    } catch (error: any) {
      console.error('Analysis error:', error);
      toast({
        title: '❌ Analysis Failed',
        description: error.message || 'Could not analyze the plan. Try a clearer image.',
        variant: 'destructive',
      });
      return null;
    } finally {
      setAnalyzing(false);
    }
  };

  // ✅ Combined: Upload + Analyze
  const uploadAndAnalyzePlan = async (file: File): Promise<{
    analysis: ParsedPlan | null;
    fileUrl: string | null;
  }> => {
    try {
      const analysis = await analyzePlan(file);
      const fileUrl = analysis ? await uploadPlan(file) : null;
      return { analysis, fileUrl };
    } catch (error: any) {
      console.error('Error in uploadAndAnalyzePlan:', error);
      return { analysis: null, fileUrl: null };
    }
  };

  return {
    uploadPlan,
    analyzePlan,
    uploadAndAnalyzePlan,
    uploading,
    analyzing,
  };
};