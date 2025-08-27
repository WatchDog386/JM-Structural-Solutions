// src/pages/UploadPage.tsx
import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@/components/ui/tabs';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import {
  UploadCloud,
  FileText,
  CheckCircle,
  X,
  Loader2,
  Ruler,
  AlertTriangle,
  Layers,
  Scan,
  Eye,
  FileCheck,
  HardHat,
  Shield,
  Star,
  Building,
  Wrench,
  ClipboardList,
  ChartBar,
} from 'lucide-react';
import { usePlan } from '@/contexts/PlanContext';
import { usePlanUpload } from '@/hooks/usePlanUpload';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

// ✅ Import enhanced types from parser
import type {
  ParsedPlan,
  Room,
  StructuralElement,
  Roof,
  ExternalWorks,
} from '@/services/parser';

// ✅ Types
interface ProcessingStep {
  id: string;
  label: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  message?: string;
}

// ✅ Error Boundary
class ErrorBoundary extends React.Component<{}, { hasError: boolean }> {
  constructor(props: {}) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('UI Crash in UploadPage:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 text-center">
          <h2 className="text-2xl font-bold text-red-600">Something went wrong</h2>
          <p className="text-gray-500">Please reload the page.</p>
          <button
            className="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            onClick={() => window.location.reload()}
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const UploadPlan = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeFloor, setActiveFloor] = useState<'ground' | 'first' | 'second'>('ground');
  const [editedData, setEditedData] = useState<ParsedPlan | null>(null);
  const [processingSteps, setProcessingSteps] = useState<ProcessingStep[]>([
    { id: 'upload', label: 'Uploading', status: 'pending' },
    { id: 'parse', label: 'Parsing Plan', status: 'pending' },
    { id: 'ai', label: 'AI Analysis', status: 'pending' },
    { id: 'extract', label: 'Extracting Elements', status: 'pending' },
    { id: 'validate', label: 'Validating BIM', status: 'pending' },
  ]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { uploadPlan, uploadAndAnalyzePlan } = usePlanUpload();
  const { setExtractedPlan } = usePlan();
  const { toast } = useToast();

  React.useEffect(() => {
    if (!user) navigate('/auth');
  }, [user, navigate]);

  // Reset state on new upload
  const resetState = () => {
    setPreviewUrl(null);
    setEditedData(null);
    setProcessingSteps((steps) =>
      steps.map((s) => ({ ...s, status: 'pending', message: undefined }))
    );
  };

  // Handle file selection
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const file = e.target.files[0];

    resetState();
    setSelectedFile(file);

    // Preview image
    if (file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
    }

    // Validate file
    const acceptedTypes = [
      'image/jpeg',
      'image/png',
      'application/pdf',
      'application/dwg',
      'application/dxf',
      'model/vnd.autodesk.rvt',
      'application/ifc',
    ];
    if (!acceptedTypes.includes(file.type)) {
      toast({
        title: 'Unsupported Format',
        description: 'Only JPG, PNG, PDF, DWG, DXF, IFC, and RVT are supported.',
        variant: 'destructive',
      });
      setSelectedFile(null);
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      toast({
        title: 'File Too Large',
        description: 'Max 100MB. Compress large plans or CAD files.',
        variant: 'destructive',
      });
      setSelectedFile(null);
      return;
    }

    setIsProcessing(true);

    try {
      // Mark upload as completed
      setProcessingSteps((prev) =>
        prev.map((step) =>
          step.id === 'upload' ? { ...step, status: 'completed' } : step
        )
      );

      // Use backend parser
      const result = await uploadAndAnalyzePlan(file);
      const analysis = result.analysis;

      if (!analysis?.success) {
        throw new Error(analysis?.error || 'Failed to analyze plan');
      }

      setEditedData(analysis);

      // Update processing steps
      setProcessingSteps((prev) =>
        prev.map((step) => ({
          ...step,
          status:
            step.id === 'upload'
              ? 'completed'
              : ['parse', 'ai', 'extract'].includes(step.id)
              ? 'completed'
              : step.id === 'validate'
              ? { ...step, status: 'completed', message: 'BIM model validated' }
              : step.status,
        }))
      );

      toast({
        title: '✅ AI Analysis Complete',
        description: `Detected ${analysis.totalArea.toFixed(1)}m² across ${analysis.floors} floor(s).`,
      });
    } catch (err: any) {
      setProcessingSteps((prev) =>
        prev.map((step) =>
          step.status === 'processing'
            ? { ...step, status: 'failed', message: err.message }
            : step
        )
      );
      toast({
        title: '❌ Analysis Failed',
        description: err.message || 'Unable to extract data. Try a clearer plan.',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Safe extractors
  const getAllRooms = useCallback((data: ParsedPlan): Room[] => {
    const rooms: Room[] = [];
    if (data.groundFloor?.rooms) rooms.push(...data.groundFloor.rooms);
    if (data.firstFloor?.rooms) rooms.push(...data.firstFloor.rooms);
    if (data.secondFloor?.rooms) rooms.push(...data.secondFloor.rooms);
    return rooms;
  }, []);

  const getFloorRooms = useCallback(
    (data: ParsedPlan, floor: 'ground' | 'first' | 'second'): Room[] => {
      return data[`${floor}Floor`]?.rooms || [];
    },
    []
  );

  const getFloorStructural = useCallback(
    (data: ParsedPlan, floor: 'ground' | 'first' | 'second'): StructuralElement[] => {
      return data[`${floor}Floor`]?.structural || [];
    },
    []
  );

  // Edit handlers
  const updateRoom = (
    floor: 'ground' | 'first' | 'second',
    index: number,
    field: keyof Room,
    value: any
  ) => {
    if (!editedData) return;
    const updated = { ...editedData };
    const rooms = [...updated[`${floor}Floor`]!.rooms];
    rooms[index] = { ...rooms[index], [field]: value };
    updated[`${floor}Floor`]!.rooms = rooms;
    setEditedData(updated);
  };

  const updateStructural = (
    floor: 'ground' | 'first' | 'second',
    index: number,
    field: keyof StructuralElement,
    value: any
  ) => {
    if (!editedData) return;
    const updated = { ...editedData };
    const elements = [...updated[`${floor}Floor`]!.structural];
    elements[index] = { ...elements[index], [field]: value };
    updated[`${floor}Floor`]!.structural = elements;
    setEditedData(updated);
  };

  // Finalize and proceed
  const handleDone = async () => {
    if (!selectedFile || !editedData) return;

    setIsProcessing(true);
    try {
      const fileUrl = await uploadPlan(selectedFile);
      const finalData: ParsedPlan = {
        ...editedData,
        file_url: fileUrl,
        uploaded_at: new Date().toISOString(),
        file_name: selectedFile.name,
      };
      setExtractedPlan(finalData);

      toast({
        title: '✅ Ready for Quotation',
        description: 'Proceeding to quote builder...',
      });

      navigate('/quotes/new?step=3');
    } catch (err: any) {
      toast({
        title: '💾 Save Failed',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Free tier
  if (profile?.tier === 'Free') {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle>Upgrade Required</CardTitle>
            <CardDescription>
              AI-powered plan analysis and BIM extraction are only available on paid plans.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/dashboard')} className="w-full">
              View Plans
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentRooms = editedData ? getFloorRooms(editedData, activeFloor) : [];
  const currentStructural = editedData ? getFloorStructural(editedData, activeFloor) : [];

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent flex items-center justify-center gap-3">
              <Scan className="w-8 h-8" />
              AI-Powered Plan Analyzer
            </h1>
            <p className="text-slate-600 dark:text-slate-300 mt-2">
              Upload your architectural plan — AI extracts rooms, walls, doors, and generates a BIM-ready model
            </p>
          </div>

          <Card className="shadow-2xl border-0 overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white">
              <CardTitle className="flex items-center gap-3 text-xl">
                <FileText className="w-5 h-5" />
                Upload & Analyze Floor Plan
              </CardTitle>
              <CardDescription className="text-blue-100">
                Supports PDF, JPG, PNG, DWG, DXF, IFC, RVT (max 100MB)
              </CardDescription>
            </CardHeader>

            <CardContent className="p-0">
              {/* File Upload Section */}
              <div className="p-6 border-b">
                {!selectedFile ? (
                  <div
                    className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <UploadCloud className="w-16 h-16 text-slate-400 mb-4" />
                    <p className="text-lg font-medium">Drag & drop your plan, or click to browse</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                      PDF, JPG, PNG, DWG, DXF, IFC, RVT (max 100MB)
                    </p>
                    <Input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.dwg,.dxf,.rvt,.ifc"
                      onChange={handleFileChange}
                      className="hidden"
                      id="fileUpload"
                      ref={fileInputRef}
                    />
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <FileText className="w-6 h-6 text-blue-500" />
                        <div>
                          <p className="font-medium">{selectedFile.name}</p>
                          <p className="text-sm text-slate-500">
                            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setSelectedFile(null);
                          setPreviewUrl(null);
                          setEditedData(null);
                        }}
                        disabled={isProcessing}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>

                    {/* Processing Steps */}
                    {isProcessing && (
                      <div className="space-y-2 mt-4">
                        {processingSteps.map((step) => (
                          <div key={step.id} className="flex items-center gap-3 text-sm">
                            {step.status === 'completed' && (
                              <CheckCircle className="w-4 h-4 text-green-500" />
                            )}
                            {step.status === 'processing' && (
                              <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                            )}
                            {step.status === 'failed' && (
                              <AlertTriangle className="w-4 h-4 text-red-500" />
                            )}
                            {step.status === 'pending' && (
                              <div className="w-4 h-4 rounded-full border border-slate-300" />
                            )}
                            <span className={cn(step.status === 'failed' && 'text-red-500')}>
                              {step.label}
                            </span>
                            {step.message && (
                              <span className="text-xs text-slate-500">({step.message})</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* AI Extraction Results */}
              {editedData && (
                <div className="p-6 space-y-6">
                  {/* Preview */}
                  {previewUrl && (
                    <div className="flex justify-center">
                      <img
                        src={previewUrl}
                        alt="Plan preview"
                        className="max-h-64 object-contain border rounded shadow"
                      />
                    </div>
                  )}

                  {/* Tabs for Floors */}
                  <Tabs value={activeFloor} onValueChange={(v) => setActiveFloor(v as any)}>
                    <div className="flex flex-wrap items-center gap-4 mb-6 border-b pb-4">
                      <TabsList className="grid w-full grid-cols-3 max-w-xs">
                        <TabsTrigger value="ground" disabled={!editedData.groundFloor}>
                          <Layers className="w-3 h-3 mr-1" />
                          Ground
                        </TabsTrigger>
                        <TabsTrigger value="first" disabled={!editedData.firstFloor}>
                          <Layers className="w-3 h-3 mr-1" />
                          First
                        </TabsTrigger>
                        <TabsTrigger value="second" disabled={!editedData.secondFloor}>
                          <Layers className="w-3 h-3 mr-1" />
                          Second
                        </TabsTrigger>
                      </TabsList>
                    </div>

                    <TabsContent value="ground">
                      <FloorEditor
                        floorName="Ground Floor"
                        rooms={currentRooms}
                        structural={currentStructural}
                        onRoomChange={updateRoom}
                        onStructuralChange={updateStructural}
                      />
                    </TabsContent>

                    <TabsContent value="first">
                      <FloorEditor
                        floorName="First Floor"
                        rooms={currentRooms}
                        structural={currentStructural}
                        onRoomChange={updateRoom}
                        onStructuralChange={updateStructural}
                      />
                    </TabsContent>

                    <TabsContent value="second">
                      <FloorEditor
                        floorName="Second Floor"
                        rooms={currentRooms}
                        structural={currentStructural}
                        onRoomChange={updateRoom}
                        onStructuralChange={updateStructural}
                      />
                    </TabsContent>
                  </Tabs>

                  {/* Summary */}
                  <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg border">
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
                      <div>
                        <div className="font-bold text-lg">{editedData.floors}</div>
                        <div className="text-sm text-slate-500">Floors</div>
                      </div>
                      <div>
                        <div className="font-bold text-lg">{getAllRooms(editedData).length}</div>
                        <div className="text-sm text-slate-500">Rooms</div>
                      </div>
                      <div>
                        <div className="font-bold text-lg">{editedData.totalArea.toFixed(1)}m²</div>
                        <div className="text-sm text-slate-500">Total Area</div>
                      </div>
                      <div>
                        <div className="font-bold text-lg">
                          {editedData.confidence > 0.8
                            ? 'High'
                            : editedData.confidence > 0.6
                            ? 'Medium'
                            : 'Low'}
                        </div>
                        <div className="text-sm text-slate-500">AI Confidence</div>
                      </div>
                      {editedData.roof && (
                        <div>
                          <div className="font-bold text-lg">{editedData.roof.type}</div>
                          <div className="text-sm text-slate-500">Roof Type</div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Warnings */}
                  {editedData.warnings.length > 0 && (
                    <Alert variant="warning">
                      <AlertTriangle className="w-4 h-4" />
                      <AlertTitle>Review Needed</AlertTitle>
                      <AlertDescription>
                        {editedData.warnings.map((w, i) => (
                          <div key={i} className="text-sm">{w}</div>
                        ))}
                      </AlertDescription>
                    </Alert>
                  )}

                  {/* Project Stats */}
                  {editedData.estimatedCost && (
                    <div className="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-lg border border-blue-100 dark:border-blue-800">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center text-sm">
                        <div>
                          <div className="font-semibold text-blue-800 dark:text-blue-300">Rate</div>
                          <div className="text-blue-600 dark:text-blue-400">
                            KSh {editedData.estimatedCost.costPerSqM?.toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="font-semibold text-blue-800 dark:text-blue-300">Duration</div>
                          <div className="text-blue-600 dark:text-blue-400">
                            {editedData.projectDuration} weeks
                          </div>
                        </div>
                        <div>
                          <div className="font-semibold text-blue-800 dark:text-blue-300">Construction</div>
                          <div className="text-blue-600 dark:text-blue-400">
                            KSh {(editedData.estimatedCost.substructure + editedData.estimatedCost.superstructure).toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="font-semibold text-blue-800 dark:text-blue-300">Finishes</div>
                          <div className="text-blue-600 dark:text-blue-400">
                            KSh {(editedData.estimatedCost.finishes + editedData.estimatedCost.flooring).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="p-6 border-t bg-slate-50 dark:bg-slate-800 flex justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={() => navigate('/quotes/new')}
                  disabled={isProcessing}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleDone}
                  disabled={!selectedFile || !editedData || isProcessing}
                  className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  {isProcessing ? 'Processing...' : 'Generate Quotation'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </ErrorBoundary>
  );
};

// ✅ Floor Editor Component
const FloorEditor = ({
  floorName,
  rooms,
  structural,
  onRoomChange,
  onStructuralChange,
}: {
  floorName: string;
  rooms: Room[];
  structural: StructuralElement[];
  onRoomChange: (floor: 'ground' | 'first' | 'second', index: number, field: keyof Room, value: any) => void;
  onStructuralChange: (floor: 'ground' | 'first' | 'second', index: number, field: keyof StructuralElement, value: any) => void;
}) => {
  const floorKey = floorName.toLowerCase().includes('first')
    ? 'first'
    : floorName.toLowerCase().includes('second')
    ? 'second'
    : 'ground';

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold flex items-center gap-2">
        <Ruler className="w-5 h-5 text-green-500" />
        {floorName}
      </h3>

      {/* Rooms */}
      <div>
        <h4 className="font-medium mb-2">Rooms</h4>
        {rooms.length > 0 ? (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {rooms.map((room, i) => (
              <div key={i} className="p-3 border rounded-lg bg-white dark:bg-slate-700">
                <div className="flex justify-between items-center">
                  <Input
                    value={room.name}
                    onChange={(e) => onRoomChange(floorKey, i, 'name', e.target.value)}
                    className="font-medium text-sm flex-1"
                  />
                  <div className="flex gap-2 ml-2">
                    <Input
                      type="number"
                      placeholder="L"
                      value={room.length}
                      onChange={(e) => onRoomChange(floorKey, i, 'length', parseFloat(e.target.value))}
                      className="w-20 text-xs"
                    />
                    <Input
                      type="number"
                      placeholder="W"
                      value={room.width}
                      onChange={(e) => onRoomChange(floorKey, i, 'width', parseFloat(e.target.value))}
                      className="w-20 text-xs"
                    />
                  </div>
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Area: {room.area.toFixed(1)}m² | Doors: {room.doors} | Windows: {room.windows}
                </div>
                <div className="text-xs text-slate-500">
                  Finish: {room.wallFinish}, {room.floorType}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Alert variant="secondary">
            <AlertTriangle className="w-4 h-4" />
            <AlertTitle>No rooms detected</AlertTitle>
            <AlertDescription>
              AI couldn't detect rooms. You may need to adjust the image or edit manually.
            </AlertDescription>
          </Alert>
        )}
      </div>

      {/* Structural Elements */}
      <div>
        <h4 className="font-medium mb-2">Structural Elements</h4>
        {structural.length > 0 ? (
          <div className="space-y-2 max-h-40 overflow-y-auto text-xs">
            {structural.map((el, i) => (
              <div key={i} className="p-2 border rounded bg-gray-50 dark:bg-slate-700">
                <div className="font-medium">{el.type}</div>
                <div>{el.length?.toFixed(2)}m x {el.width?.toFixed(2)}m</div>
                <div>Material: {el.material}</div>
                {el.reinforcement && (
                  <div>Reinforcement: {el.reinforcement.toFixed(1)}kg</div>
                )}
                {el.formworkArea && (
                  <div>Formwork: {el.formworkArea.toFixed(1)}m²</div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">No structural elements detected.</p>
        )}
      </div>
    </div>
  );
};

export default UploadPlan;