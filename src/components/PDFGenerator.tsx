// src/components/PDFGenerator.tsx
import React from 'react';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
  Font,
  pdf,
  Link,
} from '@react-pdf/renderer';
import { toast } from '@/hooks/use-toast';
import { CalculationResult, QuoteCalculation } from '@/hooks/useQuoteCalculations';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { ParsedPlan } from '@/services/parser';

// Register fonts
Font.register({
  family: 'Poppins',
  src: '/fonts/outfit.ttf',
});

Font.register({
  family: 'Bold',
  src: '/fonts/bold.ttf',
});

// Format currency with KSh
const formatCurrency = (value: number) => {
  if (value >= 1_000_000) return `KSh ${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (value >= 1_000) return `KSh ${(value / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return `KSh ${value?.toLocaleString() || '0'}`;
};

// Format dimension safely
const safeNumber = (value: any, fallback = 0) => {
  const n = typeof value === 'string' ? parseFloat(value) : value;
  return isNaN(n) ? fallback : n;
};

// Format percentage
const formatPercent = (value: number) => `${(value * 100).toFixed(0)}%`;

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: 'Poppins', backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    borderBottom: '2px solid #1e40af',
    paddingBottom: 10,
  },
  logo: { width: 70, height: 70, borderRadius: 8 },
  title: { fontSize: 16, fontFamily: 'Bold', color: '#1e40af' },
  subtitle: { fontSize: 10, color: '#64748b' },
  badge: {
    fontSize: 9,
    fontFamily: 'Bold',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    backgroundColor: '#dbeafe',
    color: '#1e40af',
  },
  section: {
    marginTop: 15,
    padding: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: 'Bold',
    color: '#1e293b',
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
    fontSize: 11,
  },
  name: { flex: 1, color: '#334155' },
  value: { color: '#0f172a', textAlign: 'right', minWidth: 100 },
  table: { marginTop: 10, borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 6, overflow: 'hidden' },
  tableHeader: { flexDirection: 'row', backgroundColor: '#1e40af', color: 'white' },
  th: { padding: 6, fontSize: 9, color: 'white', fontFamily: 'Bold' },
  tr: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  td: { padding: 6, fontSize: 9, color: '#334155' },
  tdRight: { textAlign: 'right' },
  summary: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#eff6ff',
    borderRadius: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#1e40af',
  },
  summaryLabel: { color: '#1e40af', fontFamily: 'Bold', fontSize: 12 },
  summaryValue: { color: '#1e40af', fontFamily: 'Bold', fontSize: 12 },
  footer: {
    marginTop: 25,
    paddingTop: 10,
    borderTop: '1px solid #e2e8f0',
    fontSize: 9,
    color: '#64748b',
    textAlign: 'center',
  },
  image: { width: '100%', maxHeight: 200, objectFit: 'contain', marginVertical: 10 },
  warning: { fontSize: 10, color: '#dc2626', marginBottom: 4, fontStyle: 'italic' },
  link: { color: '#1e40af', textDecoration: 'underline' },
});

interface PDFGeneratorProps {
  quote: QuoteCalculation & CalculationResult;
  extractedPlan?: ParsedPlan | null;
  isClientExport?: boolean;
  planImageUrl?: string;
}

export const QuotePDF = ({ quote, extractedPlan, isClientExport = false, planImageUrl }: PDFGeneratorProps) => {
  const showProfit = !isClientExport;

  const renderList = (title: string, list: any[], valueKey: string = 'total_price') => {
    if (!list || !Array.isArray(list) || list.length === 0) return null;
    return (
      <View style={styles.section} wrap>
        <Text style={styles.sectionTitle}>{title}</Text>
        {list.map((item, i) => (
          <View style={styles.row} key={`${title}-${i}`}>
            <Text style={styles.name}>{item.name || item.type || 'Unnamed'}</Text>
            <Text style={styles.value}>{formatCurrency(item[valueKey] || 0)}</Text>
          </View>
        ))}
      </View>
    );
  };

  const renderBoQTable = () => {
    if (!extractedPlan?.billOfQuantities?.length) return null;
    return (
      <View style={styles.section} wrap>
        <Text style={styles.sectionTitle}>Bill of Quantities</Text>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.th, { width: '10%' }]}>Code</Text>
            <Text style={[styles.th, { width: '40%' }]}>Description</Text>
            <Text style={[styles.th, { width: '10%', textAlign: 'center' }]}>Qty</Text>
            <Text style={[styles.th, { width: '10%', textAlign: 'center' }]}>Unit</Text>
            <Text style={[styles.th, { width: '15%', textAlign: 'right' }]}>Rate</Text>
            <Text style={[styles.th, { width: '15%', textAlign: 'right' }]}>Total</Text>
          </View>
          {extractedPlan.billOfQuantities.slice(0, 10).map((item) => (
            <View style={styles.tr} key={item.id}>
              <Text style={[styles.td, { width: '10%' }]}>{item.code}</Text>
              <Text style={[styles.td, { width: '40%' }]}>{item.description}</Text>
              <Text style={[styles.td, { width: '10%', textAlign: 'center' }]}>{item.quantity.toFixed(2)}</Text>
              <Text style={[styles.td, { width: '10%', textAlign: 'center' }]}>{item.unit}</Text>
              <Text style={[styles.td, { width: '15%', textAlign: 'right' }]}>{formatCurrency(item.rate)}</Text>
              <Text style={[styles.td, { width: '15%', textAlign: 'right' }]}>{formatCurrency(item.total)}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Image src="/favicon.png" style={styles.logo} />
          </View>
          <View style={{ gap: 2, alignItems: 'flex-end' }}>
            <Text style={styles.title}>Constructly Kenya</Text>
            <Text style={styles.subtitle}>Quantity Surveying & Cost Management</Text>
            <Text style={styles.subtitle}>{isClientExport ? 'Client Quote' : 'Internal Contractor Quote'}</Text>
            <Text style={styles.badge}>{isClientExport ? 'PROPOSAL' : 'INTERNAL'}</Text>
          </View>
        </View>

        {/* FLOOR PLAN IMAGE */}
        {planImageUrl && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Architectural Plan</Text>
            <Image src={planImageUrl} style={styles.image} />
          </View>
        )}

        {/* PROJECT INFO */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Project Summary</Text>
          {[
            ['Project Title', quote.title],
            ['Client Name', quote.client_name],
            ['Location', quote.location],
            ['House Type', quote.house_type],
            ['Floors', quote.floors],
            ['Total Area', extractedPlan ? `${extractedPlan.totalArea.toFixed(1)}m²` : '—'],
            ['Construction Rate', extractedPlan ? `KSh ${(extractedPlan.estimatedCost.costPerSqM || 0).toLocaleString()}/m²` : '—'],
            ['Duration', extractedPlan ? `${extractedPlan.projectDuration} weeks` : '—'],
            ['AI Confidence', extractedPlan ? (extractedPlan.confidence > 0.8 ? 'High' : extractedPlan.confidence > 0.6 ? 'Medium' : 'Low') : '—'],
            ['Generated On', new Date().toLocaleDateString()],
          ].map(([label, val], i) => (
            <View style={styles.row} key={i}>
              <Text style={styles.name}>{label}:</Text>
              <Text style={styles.value}>{val || 'N/A'}</Text>
            </View>
          ))}
        </View>

        {/* WARNINGS */}
        {extractedPlan?.warnings && extractedPlan.warnings.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Review Notes</Text>
            {extractedPlan.warnings.map((warn, i) => (
              <Text key={i} style={styles.warning}>
                ⚠️ {warn}
              </Text>
            ))}
          </View>
        )}

        {/* BOQ TABLE */}
        {renderBoQTable()}

        {/* COST SUMMARY */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cost Breakdown</Text>
          {[
            ['Materials', quote.materials_cost],
            ['Labor', quote.labor_cost],
            ['Equipment', quote.equipment_costs],
            ['Addons', quote.addons_cost],
            ['Additional Services', quote.additional_services_cost],
            ['Permit', quote.permit_cost],
            ['Overhead', quote.overhead_amount],
            ['Contingency', quote.contingency_amount],
            ...(showProfit ? [['Profit', quote.profit_amount]] : []),
          ].map(([label, val], i) => (
            <View style={styles.row} key={i}>
              <Text style={styles.name}>{label}:</Text>
              <Text style={styles.value}>{formatCurrency(val as number)}</Text>
            </View>
          ))}
          <View style={styles.summary}>
            <Text style={styles.summaryLabel}>TOTAL PROJECT COST:</Text>
            <Text style={styles.summaryValue}>{formatCurrency(quote.total_amount)}</Text>
          </View>
        </View>

        {/* FOOTER */}
        <View style={styles.footer}>
          <Text>Generated by Constructly Kenya • <Link src="https://constructly.co.ke" style={styles.link}>www.constructly.co.ke</Link></Text>
          <Text>For inquiries: <Link src="mailto:hello@constructly.co.ke" style={styles.link}>hello@constructly.co.ke</Link></Text>
          <Text>“Accuracy. Transparency. Trust.”</Text>
        </View>
      </Page>
    </Document>
  );
};

// Utility to generate & download PDF
export const generateQuotePDF = async (
  quote: QuoteCalculation & CalculationResult,
  extractedPlan?: ParsedPlan | null,
  isClientExport = false,
  planImageUrl?: string
) => {
  try {
    if (!quote?.id) throw new Error('Invalid quote data');

    // Fetch floor plan image from Supabase if available
    let imageUrl = planImageUrl;
    if (quote.plan_url && !imageUrl) {
      const { data } = await supabase.storage.from('plans').createSignedUrl(quote.plan_url, 60 * 60); // 1 hour
      imageUrl = data?.signedUrl || undefined;
    }

    const asPdf = pdf();
    asPdf.updateContainer(
      <QuotePDF
        quote={quote}
        extractedPlan={extractedPlan}
        isClientExport={isClientExport}
        planImageUrl={imageUrl}
      />
    );
    const blob = await asPdf.toBlob();

    const fileName = `${
      isClientExport ? 'Client' : 'Contractor'
    }_Quotation_${quote.title?.replace(/\s+/g, '_') || 'Project'}_${new Date().toISOString().split('T')[0]}.pdf`;

    if (Capacitor.getPlatform() === 'web') {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } else {
      const base64Data = await blobToBase64(blob);
      await Filesystem.writeFile({
        path: fileName,
        data: base64Data,
        directory: Directory.Documents,
      });
      toast({ title: '✅ PDF Saved', description: `Quotation saved as ${fileName}` });
    }
  } catch (error) {
    console.error('Error generating PDF:', error);
    toast({
      variant: 'destructive',
      title: '❌ PDF Generation Failed',
      description: 'Please try again.',
    });
  }
};

// Helper: blob → base64
const blobToBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(blob);
  });