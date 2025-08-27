// src/pages/QuoteBuilder.tsx
import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { usePlan } from '@/contexts/PlanContext';
import EnhancedQuoteBuilder from '@/components/EnhancedQuoteBuilder';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';

const QuoteBuilder = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { extractedPlan } = usePlan();

  const quote = location.state?.quote;
  const source = quote ? 'edit' : 'upload';
  const quoteData = quote || extractedPlan;

  React.useEffect(() => {
    if (!quoteData) {
      toast({
        title: 'No Plan Data',
        description: 'Please upload a floor plan or select a saved quote.',
        variant: 'destructive',
      });
      navigate('/uploadplan');
    }
  }, [quoteData, navigate, toast]);

  if (!quoteData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-8">
        <Alert variant="destructive">
          <AlertTriangle className="w-5 h-5" />
          <AlertTitle>No Plan Data</AlertTitle>
          <AlertDescription>
            No floor plan data found. Please upload a plan.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!quoteData.success) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-8">
        <Alert variant="destructive">
          <AlertTriangle className="w-5 h-5" />
          <AlertTitle>Parsing Failed</AlertTitle>
          <AlertDescription>
            {quoteData.error || 'The uploaded plan could not be processed.'}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return <EnhancedQuoteBuilder quote={quoteData} source={source} />;
};

export default QuoteBuilder;