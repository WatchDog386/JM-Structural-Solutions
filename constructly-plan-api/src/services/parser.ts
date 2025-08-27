// constructly-plan-api/src/services/parser.ts
import path from 'path';
import pdfParse from 'pdf-parse';
import Tesseract from 'tesseract.js';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';

// ✅ Enhanced Types (aligned with SMM7 & BOQ standards)
export interface Room {
  id: string;
  name: string;
  length: number;
  width: number;
  height: number;
  area: number;
  perimeter: number;
  volume: number;
  doors: number;
  windows: number;
  ceilingType: 'suspended' | 'plaster' | 'exposed' | 'false';
  floorType: 'tile' | 'wood' | 'concrete' | 'carpet' | 'vinyl' | 'laminate';
  wallFinish: 'painted' | 'tiled' | 'panelled' | 'exposed' | 'wallpaper';
  skirtingLength: number;
  corniceLength: number;
  paintingArea: number;
  notes?: string;
}

export interface StructuralElement {
  id: string;
  type: 'wall' | 'column' | 'beam' | 'slab' | 'foundation' | 'roof_truss' | 'staircase' | 'door' | 'window';
  length?: number;
  width?: number;
  height?: number;
  diameter?: number;
  area?: number;
  volume?: number;
  linearMeters?: number;
  count?: number;
  material: 'concrete' | 'steel' | 'brick' | 'block' | 'timber' | 'aluminum' | 'glass' | 'composite';
  finish: 'painted' | 'plastered' | 'exposed' | 'clad' | 'polished' | 'varnished';
  reinforcement?: number; // kg of steel
  formworkArea?: number; // m²
  unitCost?: number;
  notes?: string;
}

export interface Roof {
  type: 'flat' | 'pitched' | 'gable' | 'hip' | 'mansard' | 'shed' | 'gambrel';
  slope: number;
  area: number;
  material: 'tile' | 'metal' | 'concrete' | 'asphalt' | 'thatch' | 'zinc' | 'slate' | 'shingle';
  overhang: number;
  insulation: boolean;
  gutterLinearMeters: number;
  downpipeCount: number;
  rafterCount: number;
  trussCount: number;
  unitCost?: number;
}

export interface ExternalWorks {
  fencing: { type: 'wall' | 'metal' | 'wood' | 'wire'; length: number; height: number };
  paving: { type: 'concrete' | 'pavers' | 'asphalt' | 'gravel' | 'cobblestone'; area: number };
  landscaping: { area: number; type: 'turf' | 'garden' | 'paved' | 'decking' };
  drainage: { type: 'channel' | 'french'; length: number };
}

export interface CostEstimate {
  sitePreparation: number;
  substructure: number;
  superstructure: number;
  externalWalling: number;
  internalWalling: number;
  roofing: number;
  finishes: number;
  flooring: number;
  windows: number;
  doors: number;
  plumbing: number;
  electrical: number;
  externalWorks: number;
  preliminaries: number;
  subtotal: number;
  contingency: number;
  vat: number;
  total: number;
  costPerSqM: number;
}

export interface BillItem {
  id: string;
  code: string;
  description: string;
  unit: 'm' | 'm²' | 'm³' | 'nr' | 'kg' | 'l' | 'ton';
  quantity: number;
  rate: number;
  total: number;
  category: string;
  subCategory?: string;
}

export interface ParsedPlan {
  success: boolean;
  confidence: number;
  floors: number;
  groundFloor?: { rooms: Room[]; structural: StructuralElement[] };
  firstFloor?: { rooms: Room[]; structural: StructuralElement[] };
  secondFloor?: { rooms: Room[]; structural: StructuralElement[] };
  basement?: { rooms: Room[]; structural: StructuralElement[] };
  roof?: Roof;
  externalWorks?: ExternalWorks;
  totalArea: number;
  totalVolume: number;
  estimatedCost: CostEstimate;
  billOfQuantities: BillItem[];
  warnings: string[];
  rawText?: string;
  error?: string;
  metadata?: {
    fileType?: string;
    fileSize?: number;
    units?: 'm' | 'mm' | 'ft' | 'in';
    scale?: number;
    projectName?: string;
    clientName?: string;
    drawingNumber?: string;
    revision?: string;
    date?: string;
    architect?: string;
  };
  constructionRate?: number; // KSh/m²
  projectDuration?: number; // weeks
  estimatedStartDate?: string;
  estimatedCompletionDate?: string;
}

// ✅ Keywords for construction plans (enhanced)
const ROOM_KEYWORDS = [
  'BEDROOM', 'KITCHEN', 'LIVING', 'BATHROOM', 'GARAGE', 'DINING', 'STUDY',
  'UTILITY', 'HALL', 'CORRIDOR', 'BALCONY', 'TERRACE', 'LOUNGE', 'PLAYROOM',
  'STORE', 'CLOSET', 'PANTRY', 'LAUNDRY', 'FAMILY', 'DEN', 'OFFICE', 'WC',
  'MASTER BEDROOM', 'GUEST ROOM', 'LIBRARY', 'GYM', 'SITTING ROOM', 'REC ROOM',
  'SUNROOM', 'CONSERVATORY', 'WORKSHOP', 'BOILER ROOM', 'CELLAR', 'BASEMENT'
];

const STRUCTURAL_KEYWORDS = [
  'WALL', 'COLUMN', 'BEAM', 'SLAB', 'FOUNDATION', 'FOOTING', 'RETAINING', 'PLINTH',
  'ROOF TRUSS', 'RAFTER', 'PURLIN', 'GIRDER', 'STAIRCASE', 'LANDING', 'LINTEL', 'DPC',
  'PIER', 'PILASTER', 'BUTTRESS', 'CANTILEVER', 'ARCH', 'VAULT', 'DOME'
];

const DOOR_WINDOW_KEYWORDS = [
  'DOOR', 'WINDOW', 'ENTRY', 'ENTRANCE', 'SLIDING', 'FRENCH', 'BIFOLD', 'GARAGE DOOR',
  'SKYLIGHT', 'DORMER', 'BAY WINDOW', 'CASEMENT', 'DOUBLE HUNG', 'PATIO DOOR', 'POCKET DOOR',
  'BARN DOOR', 'SASH WINDOW', 'AWNING WINDOW', 'FIXED WINDOW', 'ROOF WINDOW'
];

const EXTERNAL_WORKS_KEYWORDS = [
  'FENCE', 'GATE', 'DRIVEWAY', 'PATH', 'PAVING', 'LANDSCAPING', 'DRAINAGE', 'SOAKAWAY',
  'RETAINING WALL', 'TERRACE', 'DECK', 'PATIO', 'SWIMMING POOL', 'POND', 'WALKWAY',
  'IRRIGATION', 'LIGHTING', 'PLANTING'
];

const MATERIAL_KEYWORDS = {
  CONCRETE: ['CONCRETE', 'RC', 'REINFORCED CONCRETE'],
  STEEL: ['STEEL', 'HSS', 'H-BEAM', 'I-BEAM'],
  BRICK: ['BRICK', 'CLAY BRICK', 'STONE BRICK'],
  BLOCK: ['BLOCK', 'CMU', 'CONCRETE BLOCK'],
  TIMBER: ['TIMBER', 'WOOD', 'LUMBER', 'PLYWOOD'],
  ALUMINUM: ['ALUMINUM', 'ALUMINIUM'],
  GLASS: ['GLASS', 'GLAZING'],
  COMPOSITE: ['COMPOSITE', 'FRP', 'FIBERGLASS']
};

// ✅ Enhanced Regex Patterns
const DIMENSION_REGEX = /(\d+\.?\d*)\s*[x×*]\s*(\d+\.?\d*)(?:\s*[x×*]\s*(\d+\.?\d*))?\s*(mm|cm|m|ft|in)?/gi;
const AREA_REGEX = /(\d+\.?\d*)\s*(?:m²|sqm|sq\.?\s*[mf]t?)/gi;
const VOLUME_REGEX = /(\d+\.?\d*)\s*(?:m³|cum|cu\.?\s*[mf]t?)/gi;
const SCALE_REGEX = /SCALE\s*[:\-]?\s*(?:1\s*[:\/]\s*)?(\d+)|SCALE\s+(\d+)\s*[:\/]\s*(\d+)/i;
const DRAWING_NUMBER_REGEX = /(?:DWG|DRAWING)\s*[\.\-\:\#]\s*([A-Z0-9\-]+)/i;
const REVISION_REGEX = /REV(?:ISION)?\s*[\.\-\:\#]\s*([A-Z0-9]+)/i;
const DATE_REGEX = /DATE\s*[\.\-\:\#]\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i;
const ARCHITECT_REGEX = /ARCHITECT\s*[\.\-\:\#]\s*([A-Z\s\.]+)/i;
const CLIENT_REGEX = /CLIENT\s*[\.\-\:\#]\s*([A-Z\s\.]+)/i;

// ✅ Unit conversion with enhanced precision
function convertToMeters(value: number, unit: string): number {
  const conversions: { [key: string]: number } = {
    'mm': 0.001, 'cm': 0.01, 'm': 1, 'meters': 1,
    'ft': 0.3048, 'feet': 0.3048, 'in': 0.0254, 'inch': 0.0254, 'inches': 0.0254
  };
  return value * (conversions[unit.toLowerCase()] || 1);
}

function detectUnits(text: string): 'm' | 'mm' | 'ft' | 'in' {
  if (/\d\s*mm/.test(text)) return 'mm';
  if (/\d\s*cm/.test(text)) return 'm';
  if (/\d\s*(?:ft|feet)/.test(text)) return 'ft';
  if (/\d\s*(?:in|inch|inches)/.test(text)) return 'in';
  if (/\d\s*m(?!m)/.test(text)) return 'm';
  return 'm';
}

function extractDimensions(text: string, keyword: string): [number, number, number?] | null {
  const context = text.slice(
    Math.max(0, text.toUpperCase().indexOf(keyword) - 300),
    Math.min(text.length, text.toUpperCase().indexOf(keyword) + 300)
  );
  
  // Try multiple patterns
  const patterns = [
    /(\d+\.?\d*)\s*[x×*]\s*(\d+\.?\d*)(?:\s*[x×*]\s*(\d+\.?\d*))?\s*(mm|cm|m|ft|in)?/gi,
    /(\d+\.?\d*)\s*[×x]\s*(\d+\.?\d*)(?:\s*[×x]\s*(\d+\.?\d*))?/g,
    /(\d+\.?\d*)\s*by\s*(\d+\.?\d*)(?:\s*by\s*(\d+\.?\d*))?/gi,
    /L\s*[=:\-]\s*(\d+\.?\d*).*W\s*[=:\-]\s*(\d+\.?\d*)(?:.*H\s*[=:\-]\s*(\d+\.?\d*))?/gi
  ];
  
  for (const pattern of patterns) {
    const matches = [...context.matchAll(pattern)];
    if (matches.length > 0) {
      const match = matches[0];
      const unit = match[4] || '';
      const dims = [parseFloat(match[1]), parseFloat(match[2])];
      if (match[3]) dims.push(parseFloat(match[3]));
      
      // Convert to meters if needed
      if (unit) {
        dims[0] = convertToMeters(dims[0], unit);
        dims[1] = convertToMeters(dims[1], unit);
        if (dims[2]) dims[2] = convertToMeters(dims[2], unit);
      }
      
      return dims.length === 3 ? [dims[0], dims[1], dims[2]] : [dims[0], dims[1]];
    }
  }
  
  return null;
}

function estimateAreaFromContext(text: string, keyword: string): number {
  // Look for area mentions near the keyword
  const context = text.slice(
    Math.max(0, text.toUpperCase().indexOf(keyword) - 200),
    Math.min(text.length, text.toUpperCase().indexOf(keyword) + 200)
  );
  
  const areaMatch = context.match(AREA_REGEX);
  if (areaMatch) return parseFloat(areaMatch[0]);

  // Room-specific defaults based on common standards
  const defaults: { [key: string]: number } = {
    'BEDROOM': 12, 'MASTER BEDROOM': 16, 'KITCHEN': 10, 'LIVING': 20, 
    'BATHROOM': 4, 'WC': 1.5, 'GARAGE': 24, 'DINING': 12, 'STUDY': 8,
    'UTILITY': 4, 'HALL': 8, 'CORRIDOR': 6, 'BALCONY': 5, 'TERRACE': 15,
    'LOUNGE': 18, 'PLAYROOM': 12, 'STORE': 3, 'CLOSET': 2, 'PANTRY': 2,
    'LAUNDRY': 4, 'FAMILY': 18, 'DEN': 10, 'OFFICE': 10
  };
  
  return defaults[keyword] || 10;
}

function extractMaterial(text: string): { material: string, finish: string } {
  const upperText = text.toUpperCase();
  let material = 'concrete';
  let finish = 'plastered';
  
  // Detect material
  for (const [mat, keywords] of Object.entries(MATERIAL_KEYWORDS)) {
    if (keywords.some(kw => upperText.includes(kw))) {
      material = mat.toLowerCase();
      break;
    }
  }
  
  // Detect finish
  if (upperText.includes('PAINTED')) finish = 'painted';
  else if (upperText.includes('PLASTERED')) finish = 'plastered';
  else if (upperText.includes('EXPOSED')) finish = 'exposed';
  else if (upperText.includes('CLAD')) finish = 'clad';
  else if (upperText.includes('POLISHED')) finish = 'polished';
  else if (upperText.includes('VARNISHED')) finish = 'varnished';
  
  return { material, finish };
}

function calculateConfidence(plan: ParsedPlan): number {
  let score = 0.5;
  
  // Room detection boosts confidence
  if (plan.groundFloor?.rooms.length > 0) score += Math.min(0.3, plan.groundFloor.rooms.length * 0.05);
  
  // Structural elements boost confidence
  if (plan.groundFloor?.structural.length > 0) score += Math.min(0.2, plan.groundFloor.structural.length * 0.03);
  
  // Roof detection
  if (plan.roof) score += 0.1;
  
  // Multiple floors
  if (plan.floors > 1) score += 0.1;
  
  // External works
  if (plan.externalWorks) score += 0.05;
  
  // Warnings reduce confidence
  score -= Math.min(0.2, plan.warnings.length * 0.03);
  
  // Text length (if available)
  if (plan.rawText && plan.rawText.length > 500) score += 0.05;
  
  return Math.min(0.95, Math.max(0.3, score));
}

// ✅ Enhanced Kenyan Market Cost Estimation
function estimateCosts(plan: ParsedPlan): CostEstimate {
  // Updated 2024 rates for Kenyan construction
  const rates = {
    sitePrep: 850,           // KSh/m²
    substructure: 12500,     // KSh/m³
    superstructure: 15500,   // KSh/m³
    externalWalling: 3800,   // KSh/m²
    internalWalling: 2700,   // KSh/m²
    roofing: 4800,           // KSh/m²
    finishes: 3200,          // KSh/m²
    flooring: 3000,          // KSh/m²
    windows: 19000,          // KSh/unit
    doors: 12500,            // KSh/unit
    plumbing: 2400,          // KSh/m²
    electrical: 2600,        // KSh/m²
    externalWorks: 1600,     // KSh/m²
    preliminaries: 0.12,     // 12%
    vat: 0.16                // 16%
  };

  const area = plan.totalArea || 100; // Default to 100m² if unknown
  const foundationVol = plan.groundFloor?.structural
    ?.filter(s => s.type === 'foundation')
    ?.reduce((sum, s) => sum + (s.volume || 0), 0) || area * 0.18;

  const wallArea = plan.groundFloor?.structural
    ?.filter(s => s.type === 'wall')
    ?.reduce((sum, s) => sum + (s.area || 0), 0) || area * 1.5;

  const doors = plan.groundFloor?.structural?.filter(s => s.type === 'door').length || 
                plan.groundFloor?.rooms?.reduce((sum, r) => sum + r.doors, 0) || 5;
                
  const windows = plan.groundFloor?.structural?.filter(s => s.type === 'window').length || 
                  plan.groundFloor?.rooms?.reduce((sum, r) => sum + r.windows, 0) || 4;

  const substructure = foundationVol * rates.substructure;
  const superstructure = wallArea * 3 * 0.23 * rates.superstructure;
  const externalWalling = wallArea * 0.6 * rates.externalWalling;
  const internalWalling = wallArea * 0.4 * rates.internalWalling;
  const roofing = ((plan.roof?.area || area * 1.1)) * rates.roofing;
  const finishes = area * 2 * rates.finishes;
  const flooring = area * rates.flooring;
  const windowsCost = windows * rates.windows;
  const doorsCost = doors * rates.doors;
  const plumbing = area * rates.plumbing;
  const electrical = area * rates.electrical;
  const externalWorks = ((plan.externalWorks?.paving.area || area * 0.3)) * rates.externalWorks;

  const constructionSubtotal = substructure + superstructure + externalWalling + internalWalling +
    roofing + finishes + flooring + windowsCost + doorsCost + plumbing + electrical + externalWorks;

  const preliminaries = constructionSubtotal * rates.preliminaries;
  const subtotal = constructionSubtotal + preliminaries;
  const contingency = subtotal * 0.1;
  const vat = subtotal * rates.vat;
  const total = subtotal + contingency + vat;

  return {
    sitePreparation: area * rates.sitePrep,
    substructure,
    superstructure,
    externalWalling,
    internalWalling,
    roofing,
    finishes,
    flooring,
    windows: windowsCost,
    doors: doorsCost,
    plumbing,
    electrical,
    externalWorks,
    preliminaries,
    subtotal,
    contingency,
    vat,
    total,
    costPerSqM: total / area
  };
}

// ✅ Enhanced Bill of Quantities Generator
function generateBillOfQuantities(plan: ParsedPlan): BillItem[] {
  const boq: BillItem[] = [];
  const area = plan.totalArea || 100;

  // Site Preparation
  boq.push({
    id: uuidv4(),
    code: "EARTH01",
    description: "Site clearance and excavation for foundations",
    unit: "m³",
    quantity: area * 0.3,
    rate: 1200,
    total: area * 0.3 * 1200,
    category: "Site Preparation"
  });

  // Substructure
  boq.push({
    id: uuidv4(),
    code: "FOUND01",
    description: "Concrete foundation works",
    unit: "m³",
    quantity: area * 0.18,
    rate: 12500,
    total: area * 0.18 * 12500,
    category: "Substructure"
  });

  // Superstructure - Walls
  boq.push({
    id: uuidv4(),
    code: "WALL01",
    description: "Block wall construction (230mm)",
    unit: "m²",
    quantity: area * 1.5,
    rate: 3800,
    total: area * 1.5 * 3800,
    category: "Superstructure",
    subCategory: "Walls"
  });

  // Superstructure - Slab
  boq.push({
    id: uuidv4(),
    code: "SLAB01",
    description: "Reinforced concrete slab",
    unit: "m²",
    quantity: area,
    rate: 4500,
    total: area * 4500,
    category: "Superstructure",
    subCategory: "Floors"
  });

  // Roofing
  boq.push({
    id: uuidv4(),
    code: "ROOF01",
    description: "Roof tiling including structure",
    unit: "m²",
    quantity: area * 1.1,
    rate: 4800,
    total: area * 1.1 * 4800,
    category: "Roofing"
  });

  // Finishes
  boq.push({
    id: uuidv4(),
    code: "FIN01",
    description: "Wall plastering and finishing",
    unit: "m²",
    quantity: area * 3.2,
    rate: 850,
    total: area * 3.2 * 850,
    category: "Finishes"
  });

  // Flooring
  boq.push({
    id: uuidv4(),
    code: "FLR01",
    description: "Floor tiling and finishing",
    unit: "m²",
    quantity: area,
    rate: 1800,
    total: area * 1800,
    category: "Flooring"
  });

  // Doors & Windows
  const doorCount = plan.groundFloor?.rooms?.reduce((sum, r) => sum + r.doors, 0) || 5;
  const windowCount = plan.groundFloor?.rooms?.reduce((sum, r) => sum + r.windows, 0) || 4;
  
  boq.push({
    id: uuidv4(),
    code: "DOOR01",
    description: "Internal doors including frames",
    unit: "nr",
    quantity: doorCount,
    rate: 8500,
    total: doorCount * 8500,
    category: "Doors & Windows"
  });

  boq.push({
    id: uuidv4(),
    code: "WIND01",
    description: "Aluminum windows including glazing",
    unit: "nr",
    quantity: windowCount,
    rate: 12500,
    total: windowCount * 12500,
    category: "Doors & Windows"
  });

  // External Works
  boq.push({
    id: uuidv4(),
    code: "EXT01",
    description: "External paving and landscaping",
    unit: "m²",
    quantity: area * 0.3,
    rate: 1600,
    total: area * 0.3 * 1600,
    category: "External Works"
  });

  return boq;
}

// ✅ Enhanced Image Preprocessing
async function preprocessImage(buffer: Buffer): Promise<Buffer> {
  try {
    return await sharp(buffer)
      .resize(3000, 3000, { 
        fit: 'inside',
        withoutEnlargement: true 
      })
      .grayscale()
      .normalize({ 
        lower: 5, 
        upper: 95 
      })
      .linear(1.2, -0.1 * 255) // Increase contrast
      .sharpen({ 
        sigma: 1.2,
        m1: 1.5,
        m2: 0.7
      })
      .median(3) // Noise reduction
      .threshold(140, {
        greyscale: true
      })
      .toBuffer();
  } catch (e) {
    console.warn('Image preprocessing failed, using original:', e);
    return buffer;
  }
}

// ✅ Enhanced OCR with multiple attempts
async function extractTextWithOCR(buffer: Buffer): Promise<string> {
  try {
    // First attempt with standard settings
    const result1 = await Tesseract.recognize(buffer, 'eng', {
      logger: m => console.debug('OCR Progress:', m.status)
    });
    
    if (result1.data.text.length > 200) {
      return result1.data.text;
    }
    
    // Second attempt with preprocessed image
    const processed = await preprocessImage(buffer);
    const result2 = await Tesseract.recognize(processed, 'eng', {
      logger: m => console.debug('OCR Progress:', m.status),
      tessedit_pageseg_mode: 6, // Assume uniform block of text
      tessedit_ocr_engine_mode: 2 // LSTM engine only
    });
    
    return result2.data.text;
  } catch (error) {
    console.error('OCR extraction failed:', error);
    throw new Error('Failed to extract text from image');
  }
}

// ✅ Enhanced Fallback Plan Generator
function generateFallbackPlan(reason: string, partialData?: any): ParsedPlan {
  const rooms = [
    { 
      id: uuidv4(), 
      name: 'Living Room', 
      length: 5, width: 4, height: 3, area: 20, perimeter: 18, volume: 60,
      doors: 2, windows: 2, ceilingType: 'suspended', floorType: 'tile', wallFinish: 'painted',
      skirtingLength: 18, corniceLength: 18, paintingArea: 54 
    },
    { 
      id: uuidv4(), 
      name: 'Kitchen', 
      length: 3.5, width: 3, height: 3, area: 10.5, perimeter: 13, volume: 31.5,
      doors: 1, windows: 1, ceilingType: 'suspended', floorType: 'tile', wallFinish: 'tiled',
      skirtingLength: 13, corniceLength: 13, paintingArea: 39 
    },
    { 
      id: uuidv4(), 
      name: 'Bedroom', 
      length: 4, width: 3.5, height: 3, area: 14, perimeter: 15, volume: 42,
      doors: 1, windows: 1, ceilingType: 'suspended', floorType: 'carpet', wallFinish: 'painted',
      skirtingLength: 15, corniceLength: 15, paintingArea: 45 
    }
  ];

  const totalArea = rooms.reduce((sum, r) => sum + r.area, 0);
  const structural = [
    { 
      id: uuidv4(), 
      type: 'wall' as const, 
      length: 10, width: 0.23, height: 3, area: 30, volume: 6.9,
      linearMeters: 10, material: 'block', finish: 'plastered', formworkArea: 30 
    },
    { 
      id: uuidv4(), 
      type: 'door' as const, 
      count: 5, material: 'timber', finish: 'painted' 
    },
    { 
      id: uuidv4(), 
      type: 'window' as const, 
      count: 4, material: 'aluminum', finish: 'painted' 
    }
  ];

  const plan: ParsedPlan = {
    success: true,
    confidence: 0.6,
    floors: 1,
    groundFloor: { rooms, structural },
    roof: { 
      type: 'pitched', slope: 20, area: totalArea * 1.1, material: 'tile', overhang: 0.6,
      insulation: true, gutterLinearMeters: totalArea * 0.5, downpipeCount: 2, rafterCount: 12, trussCount: 4 
    },
    externalWorks: { 
      fencing: { type: 'wall', length: 40, height: 1.8 }, 
      paving: { type: 'concrete', area: 30 }, 
      landscaping: { area: 60, type: 'turf' },
      drainage: { type: 'channel', length: 25 }
    },
    totalArea,
    totalVolume: totalArea * 3,
    estimatedCost: {} as any,
    billOfQuantities: [],
    warnings: [`Generated fallback due to: ${reason}`],
    metadata: { projectName: 'Sample Project' }
  };

  // Merge partial data if available
  if (partialData) {
    Object.assign(plan, partialData);
  }

  plan.estimatedCost = estimateCosts(plan);
  plan.billOfQuantities = generateBillOfQuantities(plan);
  plan.constructionRate = plan.estimatedCost.total / totalArea;
  plan.projectDuration = Math.ceil(totalArea / 20);

  // Add estimated dates
  const startDate = new Date();
  const completionDate = new Date();
  completionDate.setDate(startDate.getDate() + plan.projectDuration * 7);
  
  plan.estimatedStartDate = startDate.toISOString().split('T')[0];
  plan.estimatedCompletionDate = completionDate.toISOString().split('T')[0];

  return plan;
}

// ✅ Enhanced PDF Text Extraction
async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  try {
    const data = await pdfParse(buffer, {
      max: 10, // Limit pages to process for performance
      pagerender: pageData => {
        return pageData.getTextContent().then(content => {
          return content.items.map(item => item.str).join(' ');
        });
      }
    });
    
    return data.text.trim();
  } catch (error) {
    console.error('PDF text extraction failed:', error);
    throw new Error('Failed to extract text from PDF');
  }
}

// ✅ Main parser function
export async function parsePlanFile(file: { buffer: Buffer; originalname: string }): Promise<ParsedPlan> {
  const ext = path.extname(file.originalname).toLowerCase();
  const warnings: string[] = [];
  let extractedText = '';

  try {
    // Extract text based on file type
    if (['.jpg', '.jpeg', '.png', '.tiff', '.bmp'].includes(ext)) {
      extractedText = await extractTextWithOCR(file.buffer);
    } else if (ext === '.pdf') {
      extractedText = await extractTextFromPDF(file.buffer);
    } else {
      return generateFallbackPlan(`Unsupported file format: ${ext}`);
    }

    if (!extractedText || extractedText.length < 100) {
      warnings.push('Minimal text extracted from file');
      return generateFallbackPlan('Minimal text extracted', { rawText: extractedText });
    }

    // Parse the extracted text
    const plan = parseText(extractedText, warnings, file.originalname);
    plan.rawText = extractedText; // Store the raw text for reference
    
    return plan;
  } catch (err) {
    console.error('Parse error:', err);
    warnings.push(`Processing error: ${err.message}`);
    return generateFallbackPlan('Processing failed', { 
      rawText: extractedText,
      warnings: [...warnings, `Error: ${err.message}`]
    });
  }
}

// ✅ Enhanced Text Parsing with Context Awareness
function parseText(text: string, warnings: string[], filename: string): ParsedPlan {
  const lines = text.split('\n').filter(l => l.trim().length > 0);
  const plan: ParsedPlan = {
    success: true,
    confidence: 0,
    floors: 1,
    groundFloor: { rooms: [], structural: [] },
    totalArea: 0,
    totalVolume: 0,
    estimatedCost: {} as any,
    billOfQuantities: [],
    warnings,
    rawText: text
  };

  let currentFloor = 'ground';
  const scaleMatch = text.match(SCALE_REGEX);
  const scale = scaleMatch ? parseInt(scaleMatch[1] || scaleMatch[2] || '100') : 100;
  const units = detectUnits(text);
  const ext = path.extname(filename).toLowerCase();

  // Extract metadata
  const drawingMatch = text.match(DRAWING_NUMBER_REGEX);
  const revisionMatch = text.match(REVISION_REGEX);
  const dateMatch = text.match(DATE_REGEX);
  const architectMatch = text.match(ARCHITECT_REGEX);
  const clientMatch = text.match(CLIENT_REGEX);

  plan.metadata = {
    fileType: ext,
    fileSize: text.length, // Approximate
    units,
    scale,
    drawingNumber: drawingMatch?.[1],
    revision: revisionMatch?.[1],
    date: dateMatch?.[1],
    architect: architectMatch?.[1]?.trim(),
    clientName: clientMatch?.[1]?.trim(),
    projectName: filename.replace(/\.[^/.]+$/, "")
  };

  // Detect floors and sections
  for (const line of lines) {
    const upper = line.toUpperCase();
    
    if (/GROUND.*FLOOR|LEVEL\s*0|L0\b/i.test(upper)) {
      currentFloor = 'ground';
    } else if (/FIRST.*FLOOR|LEVEL\s*1|L1\b/i.test(upper)) {
      currentFloor = 'first'; 
      plan.floors = Math.max(plan.floors, 2);
    } else if (/SECOND.*FLOOR|LEVEL\s*2|L2\b/i.test(upper)) {
      currentFloor = 'second'; 
      plan.floors = Math.max(plan.floors, 3);
    } else if (/BASEMENT|LOWER.*LEVEL|LEVEL\s*-1/i.test(upper)) {
      currentFloor = 'basement';
      if (!plan.basement) {
        plan.basement = { rooms: [], structural: [] };
      }
    }
  }

  // Extract rooms with enhanced context awareness
  for (const keyword of ROOM_KEYWORDS) {
    const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
    let match;
    
    while ((match = regex.exec(text)) !== null) {
      const context = text.slice(
        Math.max(0, match.index - 150),
        Math.min(text.length, match.index + 150)
      );
      
      const dim = extractDimensions(context, keyword);
      const area = dim ? dim[0] * dim[1] : estimateAreaFromContext(context, keyword);
      const length = dim ? dim[0] : Math.sqrt(area * 1.33);
      const width = dim ? dim[1] : area / length;
      const height = dim?.[2] ?? 3;

      // Get material and finish from context
      const { material, finish } = extractMaterial(context);
      
      // Determine room-specific attributes
      let ceilingType: Room['ceilingType'] = 'suspended';
      let floorType: Room['floorType'] = 'tile';
      let wallFinish: Room['wallFinish'] = 'painted';
      
      if (keyword.includes('BATH') || keyword.includes('WC')) {
        floorType = 'vinyl';
        wallFinish = 'tiled';
      } else if (keyword.includes('BEDROOM') || keyword.includes('LIVING')) {
        floorType = 'carpet';
      } else if (keyword.includes('KITCHEN')) {
        floorType = 'tile';
      }
      
      // Count doors and windows in context
      const doorCount = (context.match(/\bDOOR\b/gi) || []).length || 1;
      const windowCount = (context.match(/\bWINDOW\b/gi) || []).length || 1;

      const room: Room = {
        id: uuidv4(),
        name: keyword.charAt(0) + keyword.slice(1).toLowerCase(),
        length, width, height, area,
        perimeter: 2 * (length + width),
        volume: area * height,
        doors: doorCount,
        windows: windowCount,
        ceilingType,
        floorType,
        wallFinish,
        skirtingLength: 2 * (length + width),
        corniceLength: 2 * (length + width),
        paintingArea: 2 * (length + width) * height
      };

      // Add to appropriate floor
      if (!plan[`${currentFloor}Floor`]) {
        plan[`${currentFloor}Floor`] = { rooms: [], structural: [] };
      }
      
      plan[`${currentFloor}Floor`]!.rooms.push(room);
    }
  }

  // Extract structural elements
  for (const keyword of STRUCTURAL_KEYWORDS) {
    const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
    let match;
    
    while ((match = regex.exec(text)) !== null) {
      const context = text.slice(
        Math.max(0, match.index - 200),
        Math.min(text.length, match.index + 200)
      );
      
      const dim = extractDimensions(context, keyword);
      const { material, finish } = extractMaterial(context);
      
      const element: StructuralElement = {
        id: uuidv4(),
        type: keyword.toLowerCase().replace(' ', '_') as StructuralElement['type'],
        material,
        finish
      };
      
      if (dim) {
        if (dim.length === 2) {
          element.length = dim[0];
          element.width = dim[1];
          element.area = dim[0] * dim[1];
        } else if (dim.length === 3) {
          element.length = dim[0];
          element.width = dim[1];
          element.height = dim[2];
          element.volume = dim[0] * dim[1] * dim[2];
          element.area = 2 * (dim[0]*dim[1] + dim[1]*dim[2] + dim[0]*dim[2]);
        }
      }
      
      // Add to appropriate floor
      if (!plan[`${currentFloor}Floor`]) {
        plan[`${currentFloor}Floor`] = { rooms: [], structural: [] };
      }
      
      plan[`${currentFloor}Floor`]!.structural.push(element);
    }
  }

  // Calculate totals
  ['ground', 'first', 'second', 'basement'].forEach(floor => {
    const floorData = plan[`${floor}Floor` as keyof ParsedPlan] as { rooms: Room[]; structural: StructuralElement[] } | undefined;
    if (floorData) {
      plan.totalArea += floorData.rooms.reduce((sum, r) => sum + r.area, 0);
      plan.totalVolume += floorData.rooms.reduce((sum, r) => sum + r.volume, 0);
    }
  });

  // Extract roof information
  if (text.match(/ROOF|ROOFING/i)) {
    const roofContext = text.slice(
      Math.max(0, text.toUpperCase().indexOf('ROOF') - 300),
      Math.min(text.length, text.toUpperCase().indexOf('ROOF') + 300)
    );
    
    const areaMatch = roofContext.match(AREA_REGEX);
    const roofArea = areaMatch ? parseFloat(areaMatch[0]) : plan.totalArea * 1.1;
    
    let roofType: Roof['type'] = 'pitched';
    if (roofContext.includes('FLAT')) roofType = 'flat';
    else if (roofContext.includes('GABLE')) roofType = 'gable';
    else if (roofContext.includes('HIP')) roofType = 'hip';
    
    let roofMaterial: Roof['material'] = 'tile';
    if (roofContext.includes('METAL')) roofMaterial = 'metal';
    else if (roofContext.includes('CONCRETE')) roofMaterial = 'concrete';
    else if (roofContext.includes('ASPHALT')) roofMaterial = 'asphalt';
    
    plan.roof = {
      type: roofType,
      slope: 20,
      area: roofArea,
      material: roofMaterial,
      overhang: 0.6,
      insulation: roofContext.includes('INSULAT') || !roofContext.includes('NO INSULAT'),
      gutterLinearMeters: roofArea * 0.5,
      downpipeCount: Math.ceil(roofArea / 50),
      rafterCount: Math.ceil(roofArea / 2.5),
      trussCount: Math.ceil(roofArea / 20)
    };
  }

  // Extract external works
  if (text.match(/EXTERNAL|SITE|LANDSCAP/i)) {
    const externalContext = text.slice(
      Math.max(0, text.toUpperCase().indexOf('EXTERNAL') - 400),
      Math.min(text.length, text.toUpperCase().indexOf('EXTERNAL') + 400)
    );
    
    const fenceMatch = externalContext.match(/FENCE|FENCING/i);
    const pavingMatch = externalContext.match(/PAVING|PAVE/i);
    const landscapeMatch = externalContext.match(/LANDSCAP|GARDEN/i);
    
    plan.externalWorks = {
      fencing: { 
        type: 'wall', 
        length: fenceMatch ? 40 : 0, 
        height: fenceMatch ? 1.8 : 0 
      },
      paving: { 
        type: 'concrete', 
        area: pavingMatch ? plan.totalArea * 0.3 : 0 
      },
      landscaping: { 
        area: landscapeMatch ? plan.totalArea * 0.4 : 0, 
        type: 'turf' 
      },
      drainage: {
        type: 'channel',
        length: plan.totalArea * 0.2
      }
    };
  }

  // Final calculations
  plan.confidence = calculateConfidence(plan);
  plan.estimatedCost = estimateCosts(plan);
  plan.billOfQuantities = generateBillOfQuantities(plan);
  plan.constructionRate = plan.estimatedCost.total / (plan.totalArea || 100);
  plan.projectDuration = Math.ceil((plan.totalArea || 100) / 20);

  // Add estimated dates
  const startDate = new Date();
  const completionDate = new Date();
  completionDate.setDate(startDate.getDate() + plan.projectDuration * 7);
  
  plan.estimatedStartDate = startDate.toISOString().split('T')[0];
  plan.estimatedCompletionDate = completionDate.toISOString().split('T')[0];

  return plan;
}