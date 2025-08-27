import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calculator as CalculatorIcon, X, RotateCcw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface CalculatorProps {
  isOpen: boolean;
  onClose: () => void;
}

const Calculator = ({ isOpen, onClose }: CalculatorProps) => {
  const [length, setLength] = useState('');
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [result, setResult] = useState<number | null>(null);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const { toast } = useToast();

  const validateInputs = () => {
    const newErrors: { [key: string]: string } = {};
    
    if (!length || parseFloat(length) <= 0) {
      newErrors.length = 'Length must be greater than 0';
    }
    
    if (!width || parseFloat(width) <= 0) {
      newErrors.width = 'Width must be greater than 0';
    }
    
    if (!height || parseFloat(height) <= 0) {
      newErrors.height = 'Height must be greater than 0';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const calculateVolume = () => {
    // Clear previous errors
    setErrors({});
    
    if (!validateInputs()) {
      toast({
        title: 'Validation Error',
        description: 'Please fix the errors in the form',
        variant: 'destructive'
      });
      return;
    }

    try {
      const vol = parseFloat(length) * parseFloat(width) * parseFloat(height);
      setResult(vol);
      
      toast({
        title: 'Calculation Complete',
        description: `Volume: ${vol.toFixed(2)} m³`
      });
    } catch (error) {
      console.error('Calculation error:', error);
      toast({
        title: 'Calculation Error',
        description: 'An error occurred during calculation',
        variant: 'destructive'
      });
    }
  };

  const reset = () => {
    setLength('');
    setWidth('');
    setHeight('');
    setResult(null);
    setErrors({});
  };

  const handleInputChange = (setter: React.Dispatch<React.SetStateAction<string>>, field: string) => 
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      
      // Allow only numbers and decimal point
      if (/^\d*\.?\d*$/.test(value) || value === '') {
        setter(value);
        
        // Clear error for this field when user starts typing
        if (errors[field]) {
          setErrors(prev => ({ ...prev, [field]: '' }));
        }
      }
    };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="animate-scale-in sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center">
              <CalculatorIcon className="w-5 h-5 mr-2" />
              Volume Calculator
            </DialogTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-8 w-8"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>
        
        <div className="space-y-4 py-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="length">Length (m)</Label>
              <Input
                id="length"
                type="number"
                min="0"
                step="0.01"
                value={length}
                onChange={handleInputChange(setLength, 'length')}
                placeholder="0.00"
                className={errors.length ? 'border-red-500' : ''}
              />
              {errors.length && (
                <p className="text-red-500 text-xs mt-1">{errors.length}</p>
              )}
            </div>
            <div>
              <Label htmlFor="width">Width (m)</Label>
              <Input
                id="width"
                type="number"
                min="0"
                step="0.01"
                value={width}
                onChange={handleInputChange(setWidth, 'width')}
                placeholder="0.00"
                className={errors.width ? 'border-red-500' : ''}
              />
              {errors.width && (
                <p className="text-red-500 text-xs mt-1">{errors.width}</p>
              )}
            </div>
            <div>
              <Label htmlFor="height">Height (m)</Label>
              <Input
                id="height"
                type="number"
                min="0"
                step="0.01"
                value={height}
                onChange={handleInputChange(setHeight, 'height')}
                placeholder="0.00"
                className={errors.height ? 'border-red-500' : ''}
              />
              {errors.height && (
                <p className="text-red-500 text-xs mt-1">{errors.height}</p>
              )}
            </div>
          </div>

          {result !== null && (
            <div className="text-center p-4 bg-primary/10 rounded-lg animate-fade-in">
              <h3 className="text-lg font-semibold text-primary">
                Volume: {result.toFixed(2)} m³
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                Length: {length}m × Width: {width}m × Height: {height}m
              </p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
            <Button 
              onClick={calculateVolume} 
              className="flex-1 text-white"
              disabled={!length || !width || !height}
            >
              <CalculatorIcon className="w-4 h-4 mr-2" />
              Calculate
            </Button>
            <Button 
              onClick={reset} 
              variant="outline" 
              className="flex-1"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default Calculator;