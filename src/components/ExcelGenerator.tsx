// src/components/ExcelGenerator.tsx
import * as XLSX from 'xlsx';
import { ParsedPlan } from '@/services/parser';

// Format currency with KSh
const formatCurrency = (value: number) => {
  return `KSh ${value?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

// Format number with 2 decimals
const fmtNum = (value: number) => value.toFixed(2);

// Format currency for Excel (number with KSh format)
const fmtCurrency = (value: number) => ({
  v: value,
  t: 'n',
  z: '"KSh" #,##0.00'
});

// Format header style
const headerStyle = {
  font: { bold: true, color: { rgb: 'FFFFFF' } },
  fill: { fgColor: { rgb: '1E40AF' } },
  alignment: { horizontal: 'center' }
};

// Format number style
const numStyle = { numFmt: '#,##0.00' };

export const generateQuoteExcel = async ({
  quote,
  extractedPlan,
  isClientExport = false
}: {
  quote: any;
  extractedPlan?: ParsedPlan | null;
  isClientExport?: boolean;
}) => {
  const wb: XLSX.WorkBook = XLSX.utils.book_new();

  // ✅ 1. Summary Sheet
  const summaryData = [
    ['Project Title', quote.title],
    ['Client Name', quote.client_name],
    ['Location', quote.location],
    ['House Type', quote.house_type],
    ['Floors', quote.floors],
    ['Total Area', extractedPlan ? `${extractedPlan.totalArea.toFixed(1)} m²` : '—'],
    ['Construction Rate', extractedPlan ? `KSh ${(extractedPlan.estimatedCost.costPerSqM || 0).toLocaleString()}/m²` : '—'],
    ['Duration', extractedPlan ? `${extractedPlan.projectDuration} weeks` : '—'],
    ['Date Generated', new Date().toLocaleDateString()],
    ['AI Confidence', extractedPlan ? (extractedPlan.confidence > 0.8 ? 'High' : 'Medium') : '—'],
    ['Total Amount', ''],
    ['', fmtCurrency(quote.total_amount)]
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
  wsSummary['K11'] = fmtCurrency(quote.total_amount);
  wsSummary['A11'].t = 's';
  wsSummary['A11'].v = 'Total Amount';

  // Style header row
  ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10', 'A11'].forEach(cell => {
    if (wsSummary[cell]) wsSummary[cell].s = headerStyle;
  });

  // Column widths
  wsSummary['!cols'] = [{ wch: 20 }, { wch: 30 }];

  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

  // ✅ 2. Bill of Quantities (BOQ) - Like CostX
  if (extractedPlan?.billOfQuantities?.length) {
    const boqData = [
      ['Code', 'Description', 'Qty', 'Unit', 'Rate', 'Total']
    ];

    extractedPlan.billOfQuantities.forEach(item => {
      boqData.push([
        item.code,
        item.description,
        parseFloat(item.quantity.toFixed(2)),
        item.unit,
        item.rate,
        item.total
      ]);
    });

    const wsBoQ = XLSX.utils.aoa_to_sheet(boqData, { header: 1 });
    wsBoQ['!cols'] = [
      { wch: 10 }, // Code
      { wch: 40 }, // Description
      { wch: 10 }, // Qty
      { wch: 8 },  // Unit
      { wch: 12 }, // Rate
      { wch: 12 }  // Total
    ];

    // Style header
    for (let C = 0; C < 6; C++) {
      const cell = XLSX.utils.encode_cell({ r: 0, c: C });
      if (wsBoQ[cell]) wsBoQ[cell].s = headerStyle;
    }

    // Style numbers
    const range = XLSX.utils.decode_range(wsBoQ['!ref']!);
    for (let R = 1; R <= range.e.r; R++) {
      ['C', 'E', 'F'].forEach(col => {
        const cell = `${col}${R + 1}`;
        if (wsBoQ[cell]) {
          wsBoQ[cell].s = numStyle;
          if (col === 'E' || col === 'F') {
            wsBoQ[cell].z = '"KSh" #,##0.00';
          }
        }
      });
    }

    XLSX.utils.book_append_sheet(wb, wsBoQ, 'BOQ');
  }

  // ✅ 3. Rooms & Takeoffs
  if (extractedPlan && (extractedPlan.groundFloor?.rooms || extractedPlan.firstFloor?.rooms || extractedPlan.secondFloor?.rooms)) {
    const roomsData = [
      ['Floor', 'Room', 'Length (m)', 'Width (m)', 'Height (m)', 'Area (m²)', 'Volume (m³)', 'Doors', 'Windows']
    ];

    const addRooms = (floorName: string, rooms: any[] = []) => {
      rooms.forEach(room => {
        roomsData.push([
          floorName,
          room.name,
          room.length,
          room.width,
          room.height,
          room.area,
          room.volume,
          room.doors,
          room.windows
        ]);
      });
    };

    addRooms('Ground', extractedPlan.groundFloor?.rooms);
    addRooms('First', extractedPlan.firstFloor?.rooms);
    addRooms('Second', extractedPlan.secondFloor?.rooms);

    const wsRooms = XLSX.utils.aoa_to_sheet(roomsData, { header: 1 });
    wsRooms['!cols'] = [
      { wch: 10 }, { wch: 15 }, { wch: 10 }, { wch: 10 },
      { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 8 }, { wch: 8 }
    ];

    // Style header
    for (let C = 0; C < 9; C++) {
      const cell = XLSX.utils.encode_cell({ r: 0, c: C });
      if (wsRooms[cell]) wsRooms[cell].s = headerStyle;
    }

    XLSX.utils.book_append_sheet(wb, wsRooms, 'Rooms');
  }

  // ✅ 4. Structural Elements
  if (extractedPlan && (extractedPlan.groundFloor?.structural || extractedPlan.firstFloor?.structural)) {
    const structData = [
      ['Floor', 'Type', 'Length', 'Width', 'Height', 'Diameter', 'Area', 'Volume', 'Material', 'Reinforcement (kg)', 'Formwork (m²)']
    ];

    const addStructural = (floorName: string, elements: any[] = []) => {
      elements.forEach(el => {
        structData.push([
          floorName,
          el.type,
          el.length,
          el.width,
          el.height,
          el.diameter,
          el.area,
          el.volume,
          el.material,
          el.reinforcement,
          el.formworkArea
        ]);
      });
    };

    addStructural('Ground', extractedPlan.groundFloor?.structural);
    addStructural('First', extractedPlan.firstFloor?.structural);
    addStructural('Second', extractedPlan.secondFloor?.structural);

    const wsStruct = XLSX.utils.aoa_to_sheet(structData, { header: 1 });
    wsStruct['!cols'] = Array(11).fill({ wch: 12 });
    for (let C = 0; C < 11; C++) {
      const cell = XLSX.utils.encode_cell({ r: 0, c: C });
      if (wsStruct[cell]) wsStruct[cell].s = headerStyle;
    }

    XLSX.utils.book_append_sheet(wb, wsStruct, 'Structural');
  }

  // ✅ 5. Roof
  if (extractedPlan?.roof) {
    const roofData = [
      ['Attribute', 'Value'],
      ['Type', extractedPlan.roof.type],
      ['Slope', `${extractedPlan.roof.slope}°`],
      ['Area', `${extractedPlan.roof.area.toFixed(1)} m²`],
      ['Material', extractedPlan.roof.material],
      ['Overhang', `${extractedPlan.roof.overhang} m`],
      ['Insulation', extractedPlan.roof.insulation ? 'Yes' : 'No'],
      ['Gutters', `${extractedPlan.roof.gutterLinearMeters} m`],
      ['Downpipes', `${extractedPlan.roof.downpipeCount} units`],
      ['Rafters', `${extractedPlan.roof.rafterCount} units`],
      ['Trusses', `${extractedPlan.roof.trussCount} units`]
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(roofData), 'Roof');
  }

  // ✅ 6. External Works
  if (extractedPlan?.externalWorks) {
    const extData = [
      ['Category', 'Type', 'Length', 'Height', 'Area'],
      ['Fencing', extractedPlan.externalWorks.fencing.type, extractedPlan.externalWorks.fencing.length, extractedPlan.externalWorks.fencing.height, ''],
      ['Paving', extractedPlan.externalWorks.paving.type, '', '', extractedPlan.externalWorks.paving.area],
      ['Landscaping', extractedPlan.externalWorks.landscaping.type, '', '', extractedPlan.externalWorks.landscaping.area]
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(extData), 'External Works');
  }

  // ✅ 7. Cost Breakdown (Internal Only)
  if (!isClientExport) {
    const costData = [
      ['Category', 'Amount'],
      ['Materials', quote.materials_cost],
      ['Labor', quote.labor_cost],
      ['Equipment', quote.equipment_costs],
      ['Addons', quote.addons_cost],
      ['Additional Services', quote.additional_services_cost],
      ['Transport', quote.transport_costs],
      ['Permit', quote.permit_cost],
      ['Overhead', quote.overhead_amount],
      ['Contingency', quote.contingency_amount],
      ['Profit', quote.profit_amount],
      ['Subtotal', quote.subtotal],
      ['VAT', quote.vat],
      ['Total', quote.total_amount]
    ];

    const wsCost = XLSX.utils.aoa_to_sheet(costData, { header: 1 });
    wsCost['!cols'] = [{ wch: 25 }, { wch: 15 }];

    // Style header
    wsCost['A1'].s = headerStyle;
    wsCost['B1'].s = headerStyle;

    // Style numbers
    for (let R = 2; R <= costData.length; R++) {
      wsCost[`B${R}`] = fmtCurrency(wsCost[`B${R}`]?.v as number);
    }

    XLSX.utils.book_append_sheet(wb, wsCost, 'Cost Breakdown');
  }

  // ✅ Generate filename
  const fileName = `${isClientExport ? 'Client' : 'Contractor'}_Quotation_${quote.title?.replace(/\s+/g, '_') || 'Project'}_${new Date().toISOString().split('T')[0]}.xlsx`;

  // ✅ Save file
  XLSX.writeFile(wb, fileName);
};