export interface SchematicNodeSpec {
  id: string;
  designator: string;
  name: string;
  net: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  expectedVoltage: string;
  expectedImpedance: string;
  nominalTempC: number;
  faultAlert?: string;
}

export interface BoardThermalHotspotSeed {
  id: string;
  label: string;
  component: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  radiusPct: number;
  peakTempC: number;
  nominalTempC: number;
  status: 'CRITICAL' | 'ELEVATED' | 'NOMINAL';
}

export interface BoardDiagnosticHistoryRecord {
  id: string;
  timestamp: string;
  createdAt: number;
  operatorId: string;
  inspectionType: 'Optical AOI' | 'Thermal Radiometry' | 'QR Digital Twin' | 'Rework QA';
  status: 'VERIFIED' | 'DEFECT_FOUND' | 'WARNING';
  summary: string;
  confidence: string;
  peakTempC?: number;
}

export interface BoardDigitalTwin {
  boardId: string;
  qrCodeValue: string;
  aliases: string[];
  title: string;
  modelCode: string;
  serialNumber: string;
  revision: string;
  ipcClass: string;
  boardType: string;
  nominalVoltage: string;
  maxRatedTempC: number;
  schematicSummary: string;
  schematicNodes: SchematicNodeSpec[];
  thermalHotspots: BoardThermalHotspotSeed[];
  baselineHistory: BoardDiagnosticHistoryRecord[];
  specimenTheme: 'qfp' | 'smd' | 'pwr' | 'inverter';
}

export const BOARD_DIGITAL_TWINS: BoardDigitalTwin[] = [
  {
    boardId: 'pcb-qfp-01',
    qrCodeValue: 'CHIXUS:BOARD:pcb-qfp-01:SN-QFP64-2026-084',
    aliases: ['pcb-qfp-01', 'qfp-64', 'sn-qfp64-2026-084', 'flt-brg-4920'],
    title: 'QFP-64 Fine Pitch MCU Controller Array',
    modelCode: 'CHX-MCU-QFP64-R3',
    serialNumber: 'SN-QFP64-2026-084',
    revision: 'Rev 3.4',
    ipcClass: 'IPC-A-610G Class 3',
    boardType: 'SMT IC Package',
    nominalVoltage: '3.30V / 5.00V DC',
    maxRatedTempC: 85,
    schematicSummary:
      'Dual-rail 32-bit telemetry MCU with SPI sensor bus, isolated PWM driver bank, and 0.4mm pitch gull-wing pins.',
    specimenTheme: 'qfp',
    schematicNodes: [
      {
        id: 'node-u1-p23',
        designator: 'U1 (Pins 23–24)',
        name: 'SPI_MOSI / CLK Fine-Pitch Bank',
        net: 'NET_SPI_BUS_A',
        x: 42,
        y: 48,
        expectedVoltage: '3.30 Vpp',
        expectedImpedance: '14.2 kΩ',
        nominalTempC: 44.5,
        faultAlert: 'IPC-A-610G 8.3.5.7: Suspected micro solder bridge across Pins 23–24'
      },
      {
        id: 'node-u1-p28',
        designator: 'U1 (Pin 28)',
        name: 'VDD_CORE Bypass Fillet',
        net: '+3V3_CORE',
        x: 62,
        y: 54,
        expectedVoltage: '3.28 V DC',
        expectedImpedance: '1.8 kΩ',
        nominalTempC: 41.2,
        faultAlert: 'IPC-A-610G 5.2.8: Cold solder wetting granular meniscus'
      },
      {
        id: 'node-u2-reg',
        designator: 'U2',
        name: 'LDO 5V → 3.3V Precision Regulator',
        net: 'PWR_LDO_OUT',
        x: 22,
        y: 28,
        expectedVoltage: '3.31 V DC',
        expectedImpedance: '420 Ω',
        nominalTempC: 53.8
      },
      {
        id: 'node-j1-swd',
        designator: 'J1',
        name: 'SWD Debug & Boundary Scan Header',
        net: 'NET_SWDIO',
        x: 78,
        y: 26,
        expectedVoltage: '3.30 V DC',
        expectedImpedance: '10.0 kΩ',
        nominalTempC: 31.4
      }
    ],
    thermalHotspots: [
      {
        id: 'hs-qfp-1',
        label: 'U1 Pins 23-24 Short',
        component: 'U1 QFP-64',
        x: 43,
        y: 49,
        radiusPct: 16,
        peakTempC: 88.6,
        nominalTempC: 44.5,
        status: 'CRITICAL'
      },
      {
        id: 'hs-qfp-2',
        label: 'U2 LDO Thermal Pad',
        component: 'U2 SOT-223',
        x: 24,
        y: 30,
        radiusPct: 14,
        peakTempC: 66.4,
        nominalTempC: 52.0,
        status: 'ELEVATED'
      },
      {
        id: 'hs-qfp-3',
        label: 'Pin 28 High-Resistance Heel',
        component: 'U1 Pin 28',
        x: 63,
        y: 55,
        radiusPct: 12,
        peakTempC: 59.2,
        nominalTempC: 41.0,
        status: 'ELEVATED'
      }
    ],
    baselineHistory: [
      {
        id: 'hist-qfp-1',
        timestamp: '2026-11-18 14:22 UTC',
        createdAt: Date.now() - 86400000 * 3,
        operatorId: 'CHX-NODE-402',
        inspectionType: 'Optical AOI',
        status: 'DEFECT_FOUND',
        summary: 'Pin 23–24 solder bridge flagged after vapor-phase reflow pass.',
        confidence: '96.4%',
        peakTempC: 87.9
      },
      {
        id: 'hist-qfp-2',
        timestamp: '2026-11-12 09:10 UTC',
        createdAt: Date.now() - 86400000 * 9,
        operatorId: 'CHX-QA-LAB01',
        inspectionType: 'Thermal Radiometry',
        status: 'VERIFIED',
        summary: 'Baseline bare-board burn-in passed thermal delta within ±2.1°C.',
        confidence: '99.1%',
        peakTempC: 48.2
      }
    ]
  },
  {
    boardId: 'pcb-smd-02',
    qrCodeValue: 'CHIXUS:BOARD:pcb-smd-02:SN-SMD0402-2026-119',
    aliases: ['pcb-smd-02', '0402', 'sn-smd0402-2026-119'],
    title: '0402 Passive Resistor & Decoupling Bank',
    modelCode: 'CHX-FILT-0402-R2',
    serialNumber: 'SN-SMD0402-2026-119',
    revision: 'Rev 2.1',
    ipcClass: 'IPC-A-610G Class 3',
    boardType: 'Discrete SMT Passives',
    nominalVoltage: '12.0V Bus / 1.8V Analog',
    maxRatedTempC: 90,
    schematicSummary:
      'High-frequency RF decoupling matrix and precision shunt divider array built on 4-layer FR4 substrate.',
    specimenTheme: 'smd',
    schematicNodes: [
      {
        id: 'node-c14',
        designator: 'C14',
        name: 'RF Bypass Capacitor (0402)',
        net: 'VREF_1V8_FILT',
        x: 52,
        y: 41,
        expectedVoltage: '1.80 V DC',
        expectedImpedance: '> 10 MΩ',
        nominalTempC: 35.0,
        faultAlert: 'IPC-A-610G 8.3.2.9.2: Component tombstoning on Pad 2'
      },
      {
        id: 'node-r11',
        designator: 'R11',
        name: 'Current Sense Precision Shunt',
        net: 'ISENSE_SHUNT+',
        x: 31,
        y: 62,
        expectedVoltage: '0.18 V Drop',
        expectedImpedance: '0.05 Ω',
        nominalTempC: 61.5
      },
      {
        id: 'node-l2',
        designator: 'L2',
        name: 'Ferrite Bead Common-Mode Filter',
        net: 'AVDD_CLEAN',
        x: 74,
        y: 52,
        expectedVoltage: '1.80 V DC',
        expectedImpedance: '0.35 Ω DC',
        nominalTempC: 43.0
      }
    ],
    thermalHotspots: [
      {
        id: 'hs-smd-1',
        label: 'R11 Shunt Load Dissipation',
        component: 'R11 (0402 Shunt)',
        x: 32,
        y: 62,
        radiusPct: 16,
        peakTempC: 76.2,
        nominalTempC: 58.0,
        status: 'ELEVATED'
      },
      {
        id: 'hs-smd-2',
        label: 'C14 Reflow Stress Zone',
        component: 'C14 Pad 1',
        x: 52,
        y: 41,
        radiusPct: 14,
        peakTempC: 68.4,
        nominalTempC: 36.0,
        status: 'ELEVATED'
      }
    ],
    baselineHistory: [
      {
        id: 'hist-smd-1',
        timestamp: '2026-11-19 16:05 UTC',
        createdAt: Date.now() - 86400000 * 2,
        operatorId: 'CHX-NODE-118',
        inspectionType: 'Optical AOI',
        status: 'WARNING',
        summary: 'Uneven meniscus pull detected on C14 decoupling pad during pre-shipment QA.',
        confidence: '97.8%',
        peakTempC: 68.4
      }
    ]
  },
  {
    boardId: 'pcb-pwr-03',
    qrCodeValue: 'CHIXUS:BOARD:pcb-pwr-03:SN-MOS8-2026-512',
    aliases: ['pcb-pwr-03', 'soic-8', 'mosfet', 'sn-mos8-2026-512'],
    title: 'SOIC-8 MOSFET Power Switching Stage',
    modelCode: 'CHX-PWR-HALFBRIDGE-R5',
    serialNumber: 'SN-MOS8-2026-512',
    revision: 'Rev 5.0',
    ipcClass: 'IPC-A-610G Class 3',
    boardType: 'Power Management Circuit',
    nominalVoltage: '48.0V DC Bus',
    maxRatedTempC: 105,
    schematicSummary:
      'Synchronous half-bridge power stage (Q1/Q2 SOIC-8 MOSFETs) with gate-drive bootstrap and copper thermal vias.',
    specimenTheme: 'pwr',
    schematicNodes: [
      {
        id: 'node-q1-drain',
        designator: 'Q1 (Drain 5–8)',
        name: 'High-Side MOSFET Drain Copper Pour',
        net: 'VBUS_48V',
        x: 58,
        y: 62,
        expectedVoltage: '48.0 V DC',
        expectedImpedance: '0.012 Ω',
        nominalTempC: 64.0,
        faultAlert: 'IPC-A-610G 8.3.5.5: Insufficient heel fillet raising Rds(on) thermal stress'
      },
      {
        id: 'node-q2-gate',
        designator: 'Q2 (Pin 4)',
        name: 'Low-Side Gate Drive Trace',
        net: 'PWM_GATE_LO',
        x: 34,
        y: 44,
        expectedVoltage: '10.2 Vpk Square',
        expectedImpedance: '4.7 Ω Series',
        nominalTempC: 48.0
      },
      {
        id: 'node-l1-choke',
        designator: 'L1',
        name: 'Toroidal Output Buck Inductor',
        net: 'SW_NODE_OUT',
        x: 78,
        y: 42,
        expectedVoltage: '24.0 V Avg',
        expectedImpedance: '22 μH / 8 mΩ',
        nominalTempC: 71.5
      }
    ],
    thermalHotspots: [
      {
        id: 'hs-pwr-1',
        label: 'Q1 Drain Pad Starved Fillet',
        component: 'Q1 SOIC-8 Drain',
        x: 58,
        y: 62,
        radiusPct: 18,
        peakTempC: 94.1,
        nominalTempC: 64.0,
        status: 'CRITICAL'
      },
      {
        id: 'hs-pwr-2',
        label: 'L1 Core Eddy Losses',
        component: 'L1 Buck Choke',
        x: 78,
        y: 42,
        radiusPct: 16,
        peakTempC: 74.8,
        nominalTempC: 68.0,
        status: 'ELEVATED'
      }
    ],
    baselineHistory: [
      {
        id: 'hist-pwr-1',
        timestamp: '2026-11-20 08:40 UTC',
        createdAt: Date.now() - 86400000,
        operatorId: 'CHX-FIELD-09',
        inspectionType: 'Thermal Radiometry',
        status: 'DEFECT_FOUND',
        summary: 'Load test at 18A showed +30.1°C localized rise across Q1 Drain 3–4 lead fillets.',
        confidence: '94.2%',
        peakTempC: 94.1
      },
      {
        id: 'hist-pwr-2',
        timestamp: '2026-11-05 11:15 UTC',
        createdAt: Date.now() - 86400000 * 16,
        operatorId: 'CHX-MFG-04',
        inspectionType: 'Rework QA',
        status: 'VERIFIED',
        summary: 'Hi-Pot isolation test 500V DC passed prior to field commissioning.',
        confidence: '99.6%',
        peakTempC: 51.0
      }
    ]
  },
  {
    boardId: 'CHX-INV-4800',
    qrCodeValue: 'CHIXUS:BOARD:CHX-INV-4800:SN-INV48-2026-901',
    aliases: ['chx-inv-4800', 'inv-4800', 'sn-inv48-2026-901'],
    title: 'Solar Hybrid Inverter Control & Gate Stage',
    modelCode: 'CHX-INV-4800W-V4',
    serialNumber: 'SN-INV48-2026-901',
    revision: 'Rev 4.2',
    ipcClass: 'IPC-A-610G Class 3',
    boardType: 'Industrial Power Inverter',
    nominalVoltage: '48V DC / 230V AC',
    maxRatedTempC: 100,
    schematicSummary:
      'Isolated IGBT/MOSFET H-bridge gate driver board with optocoupler feedback and zero-crossing comparator.',
    specimenTheme: 'inverter',
    schematicNodes: [
      {
        id: 'node-opt-u4',
        designator: 'U4 (HCPL-3120)',
        name: 'Isolated Gate Optocoupler',
        net: 'ISO_DRV_HIGH',
        x: 38,
        y: 36,
        expectedVoltage: '15.0 V ISO',
        expectedImpedance: '22 Ω Gate',
        nominalTempC: 52.0
      },
      {
        id: 'node-bus-cap',
        designator: 'C_BUS1',
        name: 'DC Link Ripple Snubber',
        net: 'DC_BUS_HV+',
        x: 68,
        y: 55,
        expectedVoltage: '48.2 V DC',
        expectedImpedance: 'ESR < 18 mΩ',
        nominalTempC: 56.5,
        faultAlert: 'Elevated ESR ripple warming detected on negative lead pad'
      }
    ],
    thermalHotspots: [
      {
        id: 'hs-inv-1',
        label: 'DC Link Snubber ESR Rise',
        component: 'C_BUS1 / R_SNUB',
        x: 68,
        y: 55,
        radiusPct: 17,
        peakTempC: 83.4,
        nominalTempC: 55.0,
        status: 'CRITICAL'
      }
    ],
    baselineHistory: [
      {
        id: 'hist-inv-1',
        timestamp: '2026-11-17 19:50 UTC',
        createdAt: Date.now() - 86400000 * 4,
        operatorId: 'CHX-LAGOS-12',
        inspectionType: 'QR Digital Twin',
        status: 'VERIFIED',
        summary: 'Commissioned on Sector Relay micro-grid node; firmware CRC verified.',
        confidence: '99.4%',
        peakTempC: 54.0
      }
    ]
  }
];

export function resolveBoardFromQrPayload(rawPayload: string): {
  board: BoardDigitalTwin;
  matchedFromRegistry: boolean;
  scannedPayload: string;
} {
  const clean = (rawPayload || '').trim();
  const normalized = clean.toLowerCase();

  // Check JSON payload
  let extractedId = normalized;
  if (clean.startsWith('{') && clean.endsWith('}')) {
    try {
      const parsed = JSON.parse(clean);
      extractedId = String(parsed.boardId || parsed.id || parsed.serial || parsed.model || normalized).toLowerCase();
    } catch {}
  }

  // Direct / alias / substring lookup
  for (const candidate of BOARD_DIGITAL_TWINS) {
    if (
      extractedId === candidate.boardId.toLowerCase() ||
      extractedId.includes(candidate.boardId.toLowerCase()) ||
      normalized.includes(candidate.serialNumber.toLowerCase()) ||
      candidate.aliases.some((alias) => normalized.includes(alias.toLowerCase()))
    ) {
      return {
        board: candidate,
        matchedFromRegistry: true,
        scannedPayload: clean
      };
    }
  }

  // Fallback: synthesize a digital twin record directly from the scanned QR code payload
  const sanitizedId = clean.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/^-+|-+$/g, '').slice(0, 32) || `QR-${Date.now().toString().slice(-6)}`;
  const customBoard: BoardDigitalTwin = {
    boardId: sanitizedId,
    qrCodeValue: clean,
    aliases: [sanitizedId],
    title: `Physical Board ${sanitizedId}`,
    modelCode: sanitizedId.toUpperCase(),
    serialNumber: clean.slice(0, 42),
    revision: 'Field Scan',
    ipcClass: 'IPC-A-610G Class 2/3',
    boardType: 'External Hardware Assembly',
    nominalVoltage: 'Field Measured',
    maxRatedTempC: 85,
    schematicSummary: `Digital twin initialized directly from physical QR identifier "${clean}". Link live optical captures and thermal scans below to build revision telemetry.`,
    specimenTheme: 'qfp',
    schematicNodes: [
      {
        id: `${sanitizedId}-vcc`,
        designator: 'TP1 (VCC)',
        name: 'Primary Logic Supply Rail',
        net: '+V_MAIN',
        x: 28,
        y: 35,
        expectedVoltage: '3.3V / 5.0V Ref',
        expectedImpedance: '> 1 kΩ',
        nominalTempC: 42.0
      },
      {
        id: `${sanitizedId}-ic1`,
        designator: 'U1 (CORE)',
        name: 'Primary Controller / Driver Stage',
        net: 'CTRL_CORE',
        x: 54,
        y: 52,
        expectedVoltage: 'Nominal Logic',
        expectedImpedance: 'Balanced',
        nominalTempC: 54.0
      },
      {
        id: `${sanitizedId}-gnd`,
        designator: 'TP2 (GND)',
        name: 'Reference Ground Plane',
        net: 'GND_REF',
        x: 75,
        y: 66,
        expectedVoltage: '0.00 V',
        expectedImpedance: '< 0.2 Ω',
        nominalTempC: 33.0
      }
    ],
    thermalHotspots: [
      {
        id: `${sanitizedId}-hs-1`,
        label: 'Primary IC Core Thermal Zone',
        component: 'U1 Center',
        x: 54,
        y: 52,
        radiusPct: 16,
        peakTempC: 69.5,
        nominalTempC: 46.0,
        status: 'ELEVATED'
      }
    ],
    baselineHistory: [
      {
        id: `hist-${sanitizedId}-init`,
        timestamp: new Date().toLocaleString(),
        createdAt: Date.now(),
        operatorId: 'LOCAL_SCANNER',
        inspectionType: 'QR Digital Twin',
        status: 'VERIFIED',
        summary: `Physical QR tag "${clean}" bound to CHIXUS inspector session.`,
        confidence: '100.0%'
      }
    ]
  };

  return {
    board: customBoard,
    matchedFromRegistry: false,
    scannedPayload: clean
  };
}

/**
 * Generates a crisp, CORS-clean canvas PCB specimen image as a PNG data URL
 * so optical inspection and thermal pixel processing always run reliably offline.
 */
export function generateBoardSpecimenDataUrl(board: BoardDigitalTwin): string {
  const width = 960;
  const height = 560;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Base FR4 solder mask
  const maskGradient = ctx.createLinearGradient(0, 0, width, height);
  if (board.specimenTheme === 'pwr' || board.specimenTheme === 'inverter') {
    maskGradient.addColorStop(0, '#0c1f1a');
    maskGradient.addColorStop(1, '#071410');
  } else if (board.specimenTheme === 'smd') {
    maskGradient.addColorStop(0, '#0b192b');
    maskGradient.addColorStop(1, '#06101c');
  } else {
    maskGradient.addColorStop(0, '#0a291b');
    maskGradient.addColorStop(1, '#061a11');
  }
  ctx.fillStyle = maskGradient;
  ctx.fillRect(0, 0, width, height);

  // Subtle FR4 fiberglass grid texture
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < width; gx += 24) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  for (let gy = 0; gy < height; gy += 24) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
    ctx.stroke();
  }

  // Copper trace buses
  ctx.strokeStyle = board.specimenTheme === 'smd' ? '#1f6f8b' : '#1b7a4b';
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    const y = 70 + i * 26;
    ctx.beginPath();
    ctx.moveTo(60, y);
    ctx.lineTo(290, y);
    ctx.lineTo(350, y + (i % 2 === 0 ? 18 : -18));
    ctx.lineTo(680, y + (i % 2 === 0 ? 18 : -18));
    ctx.lineTo(890, y);
    ctx.stroke();
  }

  // Thermal / conductive copper ground pours around hotspots (gives rich signal for both optical + thermal)
  for (const hs of board.thermalHotspots) {
    const cx = (hs.x / 100) * width;
    const cy = (hs.y / 100) * height;
    const rad = (hs.radiusPct / 100) * width;
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    if (hs.status === 'CRITICAL') {
      glow.addColorStop(0, 'rgba(245, 130, 50, 0.55)');
      glow.addColorStop(0.5, 'rgba(180, 90, 45, 0.28)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      glow.addColorStop(0, 'rgba(212, 165, 65, 0.35)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
    }
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Primary IC package silhouette
  const icX = width * 0.38;
  const icY = height * 0.34;
  const icW = 190;
  const icH = 190;
  ctx.fillStyle = '#181b22';
  ctx.strokeStyle = '#3b4252';
  ctx.lineWidth = 2;
  ctx.fillRect(icX, icY, icW, icH);
  ctx.strokeRect(icX, icY, icW, icH);

  // QFP gull-wing gold/solder pins on all 4 sides
  for (let p = 0; p < 14; p++) {
    const offset = 14 + p * 12;
    // Top & bottom pins
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(icX + offset, icY - 14, 6, 14);
    ctx.fillRect(icX + offset, icY + icH, 6, 14);
    // Left & right pins
    ctx.fillRect(icX - 14, icY + offset, 14, 6);
    ctx.fillRect(icX + icW, icY + offset, 14, 6);
  }

  // Simulated solder bridge artifact on Pin 23-24 region for realistic defect contrast
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(icX + 36, icY + icH - 2, 22, 16);

  // Discrete SMD passive components & gold mounting pads
  const passives = [
    { x: 180, y: 140, w: 46, h: 24, label: 'U2' },
    { x: 260, y: 330, w: 34, h: 18, label: 'R11' },
    { x: 485, y: 205, w: 30, h: 16, label: 'C14' },
    { x: 695, y: 215, w: 64, h: 48, label: 'L1' },
    { x: 710, y: 340, w: 44, h: 28, label: 'J2' }
  ];
  ctx.font = 'bold 12px monospace';
  for (const part of passives) {
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(part.x - 6, part.y, 8, part.h);
    ctx.fillRect(part.x + part.w - 2, part.y, 8, part.h);
    ctx.fillStyle = '#2b241d';
    ctx.fillRect(part.x + 2, part.y + 2, part.w - 4, part.h - 4);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(part.label, part.x, part.y - 6);
  }

  // Silkscreen board label & fiducials
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(`${board.modelCode}  |  ${board.serialNumber}  |  ${board.revision}`, 24, 34);
  ctx.font = '11px monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`CHIXUS DIGITAL TWIN SPECIMEN  //  ${board.ipcClass}`, 24, height - 20);

  // Corner brass mounting fiducials
  const corners = [
    [32, 54],
    [width - 32, 54],
    [32, height - 42],
    [width - 32, height - 42]
  ];
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#d4af37';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#070b12';
    ctx.fill();
  }

  return canvas.toDataURL('image/png');
}
