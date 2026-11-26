import React, { useMemo, useState } from 'react';
import {
  QrCode,
  GitBranch,
  History,
  Unlink,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Image as ImageIcon,
  Thermometer
} from 'lucide-react';
import type { BoardDigitalTwin, SchematicNodeSpec } from '../data/boardRegistry';

export interface LinkedScanLogSummary {
  id: string;
  boardId?: string;
  timestamp: string;
  createdAt: number;
  status: string;
  accuracy: string;
  label?: string;
  details?: string;
  image?: string;
}

interface LinkedBoardDossierProps {
  board: BoardDigitalTwin;
  scannedQrPayload: string;
  darkMode: boolean;
  liveScanLogs: LinkedScanLogSummary[];
  onLoadBoardSpecimen: (board: BoardDigitalTwin) => void;
  onLoadHistoricalImage: (imageUrl: string) => void;
  onRescanQr: () => void;
  onUnlinkBoard: () => void;
}

export const LinkedBoardDossier: React.FC<LinkedBoardDossierProps> = ({
  board,
  scannedQrPayload,
  darkMode,
  liveScanLogs,
  onLoadBoardSpecimen,
  onLoadHistoricalImage,
  onRescanQr,
  onUnlinkBoard
}) => {
  const [activeView, setActiveView] = useState<'history' | 'schematics'>('schematics');
  const [selectedNode, setSelectedNode] = useState<SchematicNodeSpec | null>(
    board.schematicNodes[0] || null
  );

  // Combine real app scanLogs associated with this board + baseline factory/field history
  const combinedHistory = useMemo(() => {
    const matchedLive = liveScanLogs
      .filter(
        (log) =>
          log.boardId === board.boardId ||
          (log.label && log.label.toLowerCase().includes(board.boardId.toLowerCase())) ||
          (log.details && log.details.toLowerCase().includes(board.serialNumber.toLowerCase()))
      )
      .map((log) => ({
        id: log.id,
        timestamp: log.timestamp,
        createdAt: log.createdAt,
        operatorId: 'ACTIVE NODE',
        inspectionType: 'Live Inspector Session' as string,
        status: log.status,
        summary: log.label || log.details || 'Optical inspection recorded',
        confidence: log.accuracy,
        peakTempC: undefined as number | undefined,
        image: log.image,
        isLiveRecord: true
      }));

    const baseline = board.baselineHistory.map((h) => ({
      ...h,
      inspectionType: h.inspectionType as string,
      image: undefined as string | undefined,
      isLiveRecord: false
    }));

    return [...matchedLive, ...baseline].sort((a, b) => b.createdAt - a.createdAt);
  }, [board, liveScanLogs]);

  return (
    <div
      id="linked-board-digital-twin-dossier"
      className={`rounded-xl border p-4 space-y-3.5 ${
        darkMode
          ? 'border-cyan-500/45 bg-[#0a101b] text-slate-100'
          : 'border-cyan-500/50 bg-slate-50 text-slate-900'
      }`}
    >
      {/* Top Board Identity Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <QrCode className="h-4 w-4 text-cyan-400 shrink-0" />
            <h4 className="text-xs sm:text-sm font-bold font-mono truncate">
              Linked Physical Board · {board.title}
            </h4>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-slate-400 tabular-nums">
            <span>{board.modelCode}</span>
            <span aria-hidden="true">·</span>
            <span>S/N: {board.serialNumber}</span>
            <span aria-hidden="true">·</span>
            <span>{board.revision}</span>
            <span aria-hidden="true">·</span>
            <span>{board.nominalVoltage}</span>
          </div>
          <div className="text-[10.5px] font-mono text-slate-500 truncate">
            QR Payload: {scannedQrPayload}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onLoadBoardSpecimen(board)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/60 bg-cyan-500/15 px-3 py-1.5 font-mono text-[11px] font-bold text-cyan-300 hover:bg-cyan-500/25 whitespace-nowrap cursor-pointer"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>Load to Viewport</span>
          </button>
          <button
            type="button"
            onClick={onRescanQr}
            className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] whitespace-nowrap cursor-pointer ${
              darkMode
                ? 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                : 'border-slate-300 bg-white text-slate-700'
            }`}
          >
            Scan Another
          </button>
          <button
            type="button"
            onClick={onUnlinkBoard}
            title="Unlink board"
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] whitespace-nowrap cursor-pointer ${
              darkMode
                ? 'border-slate-700 bg-slate-900 text-slate-400 hover:text-red-300 hover:border-red-500/50'
                : 'border-slate-300 bg-white text-slate-600 hover:text-red-600'
            }`}
          >
            <Unlink className="h-3 w-3" />
            <span>Unlink</span>
          </button>
        </div>
      </div>

      {/* Segmented View Switch */}
      <div
        className={`flex items-center gap-1 rounded-lg p-1 border font-mono text-[11px] ${
          darkMode ? 'bg-[#070a11] border-slate-800' : 'bg-white border-slate-200'
        }`}
      >
        <button
          type="button"
          onClick={() => setActiveView('schematics')}
          className={`flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 px-3 font-semibold whitespace-nowrap cursor-pointer transition-colors ${
            activeView === 'schematics'
              ? darkMode
                ? 'bg-slate-800 text-cyan-300 border border-cyan-500/40'
                : 'bg-cyan-50 text-cyan-800 border border-cyan-300'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <GitBranch className="h-3.5 w-3.5" />
          <span>Interactive Schematics ({board.schematicNodes.length} Nodes)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveView('history')}
          className={`flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 px-3 font-semibold whitespace-nowrap cursor-pointer transition-colors ${
            activeView === 'history'
              ? darkMode
                ? 'bg-slate-800 text-cyan-300 border border-cyan-500/40'
                : 'bg-cyan-50 text-cyan-800 border border-cyan-300'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <History className="h-3.5 w-3.5" />
          <span>Diagnostic History ({combinedHistory.length})</span>
        </button>
      </div>

      {/* VIEW A: Interactive Vector Schematics */}
      {activeView === 'schematics' && (
        <div className="space-y-3">
          <p className="text-[11px] font-mono text-slate-400 leading-relaxed">
            {board.schematicSummary}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
            {/* Vector Schematic Canvas */}
            <div
              className="md:col-span-7 relative rounded-lg border border-slate-800 bg-[#060a12] overflow-hidden min-h-[210px]"
              aria-label="PCB Schematic Diagram"
            >
              <svg viewBox="0 0 400 220" className="w-full h-full block">
                {/* Grid lines */}
                <defs>
                  <pattern id="schem-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="0.7" />
                  </pattern>
                </defs>
                <rect width="400" height="220" fill="url(#schem-grid)" />

                {/* Power & Ground Bus Rails */}
                <line x1="20" y1="26" x2="380" y2="26" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4 2" />
                <text x="24" y="20" fill="#f59e0b" fontSize="8" fontFamily="monospace">
                  VCC / BUS RAIL ({board.nominalVoltage})
                </text>

                <line x1="20" y1="198" x2="380" y2="198" stroke="#64748b" strokeWidth="1.5" />
                <text x="24" y="210" fill="#94a3b8" fontSize="8" fontFamily="monospace">
                  GND_REF PLANE · {board.ipcClass}
                </text>

                {/* Central IC Package Schematic Symbol */}
                <rect
                  x="138"
                  y="66"
                  width="124"
                  height="88"
                  rx="4"
                  fill="#0f172a"
                  stroke="#38bdf8"
                  strokeWidth="1.4"
                />
                <text x="200" y="106" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontFamily="monospace" fontWeight="bold">
                  {board.modelCode}
                </text>
                <text x="200" y="120" textAnchor="middle" fill="#38bdf8" fontSize="8" fontFamily="monospace">
                  PRIMARY IC / STAGE
                </text>

                {/* Trace Interconnects to Nodes */}
                {board.schematicNodes.map((node) => {
                  const nx = (node.x / 100) * 360 + 20;
                  const ny = (node.y / 100) * 160 + 30;
                  return (
                    <g key={`trace-${node.id}`}>
                      <polyline
                        points={`200,110 ${nx},110 ${nx},${ny}`}
                        fill="none"
                        stroke={node.faultAlert ? '#f59e0b' : '#22d3ee'}
                        strokeWidth={selectedNode?.id === node.id ? '2' : '1.2'}
                        strokeOpacity={selectedNode?.id === node.id ? 0.95 : 0.45}
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Clickable Interactive Node Pins */}
              {board.schematicNodes.map((node) => {
                const isSelected = selectedNode?.id === node.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedNode(node)}
                    style={{ left: `${node.x}%`, top: `${node.y}%` }}
                    className={`-translate-x-1/2 -translate-y-1/2 absolute rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold transition-transform cursor-pointer ${
                      isSelected
                        ? 'scale-105 border-white bg-cyan-600 text-white shadow-lg z-20'
                        : node.faultAlert
                        ? 'border-amber-400 bg-amber-950/90 text-amber-200 z-10'
                        : 'border-cyan-500/60 bg-slate-900/95 text-cyan-300 z-10'
                    }`}
                  >
                    {node.designator.split(' ')[0]}
                  </button>
                );
              })}
            </div>

            {/* Selected Schematic Node Electrical Spec Card */}
            <div
              className={`md:col-span-5 rounded-lg border p-3 font-mono text-xs flex flex-col justify-between gap-2 ${
                darkMode ? 'border-slate-800 bg-[#070b13]' : 'border-slate-200 bg-white'
              }`}
            >
              {selectedNode ? (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-cyan-400">
                        {selectedNode.designator}
                      </span>
                      <span className="text-[10.5px] text-slate-400 tabular-nums">
                        Net: {selectedNode.net}
                      </span>
                    </div>
                    <div className="text-xs font-semibold">{selectedNode.name}</div>

                    <div className="grid grid-cols-2 gap-2 pt-1.5 text-[11px] tabular-nums">
                      <div className="rounded border border-slate-800/80 bg-slate-950/60 p-2">
                        <div className="text-[9.5px] text-slate-400">Expected Rail</div>
                        <div className="font-bold text-slate-100">{selectedNode.expectedVoltage}</div>
                      </div>
                      <div className="rounded border border-slate-800/80 bg-slate-950/60 p-2">
                        <div className="text-[9.5px] text-slate-400">Ref Impedance</div>
                        <div className="font-bold text-slate-100">{selectedNode.expectedImpedance}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] text-slate-300 pt-1 tabular-nums">
                      <Thermometer className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                      <span>Nominal Temp: {selectedNode.nominalTempC.toFixed(1)} °C</span>
                    </div>
                  </div>

                  {selectedNode.faultAlert ? (
                    <div className="rounded-md border border-amber-500/50 bg-amber-500/10 p-2 text-[10.5px] text-amber-200 leading-snug flex items-start gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400 mt-0.5" />
                      <span>{selectedNode.faultAlert}</span>
                    </div>
                  ) : (
                    <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 p-2 text-[10.5px] text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Schematic tolerance nominal</span>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex items-center justify-center h-full text-slate-400 text-[11px]">
                  <Cpu className="h-4 w-4 mr-1.5" /> Select a node on schematic
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW B: Digital Diagnostic History */}
      {activeView === 'history' && (
        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {combinedHistory.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-700 p-4 text-center font-mono text-xs text-slate-400">
              No diagnostic events logged for this serial yet. Capture or run a scan to append a record.
            </div>
          ) : (
            combinedHistory.map((item) => {
              const isDefect =
                item.status.includes('DEFECT') || item.status.includes('WARNING');
              return (
                <div
                  key={item.id}
                  className={`rounded-lg border p-2.5 font-mono text-[11px] flex flex-wrap items-center justify-between gap-2 ${
                    darkMode
                      ? 'border-slate-800 bg-[#070b13]'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-[10.5px] tabular-nums">
                      <span
                        className={`font-bold ${
                          isDefect ? 'text-amber-400' : 'text-emerald-400'
                        }`}
                      >
                        {isDefect ? '▲ ' : '● '}
                        {item.status}
                      </span>
                      <span aria-hidden="true" className="text-slate-500">
                        ·
                      </span>
                      <span className="text-slate-300">{item.inspectionType}</span>
                      <span aria-hidden="true" className="text-slate-500">
                        ·
                      </span>
                      <span className="text-slate-400">{item.timestamp}</span>
                    </div>
                    <p className="text-slate-200 leading-snug">{item.summary}</p>
                    <div className="flex flex-wrap items-center gap-x-2 text-[10px] text-slate-400 tabular-nums">
                      <span>Operator: {item.operatorId}</span>
                      <span aria-hidden="true">·</span>
                      <span>Confidence: {item.confidence}</span>
                      {typeof item.peakTempC === 'number' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-300">Peak: {item.peakTempC.toFixed(1)} °C</span>
                        </>
                      )}
                    </div>
                  </div>

                  {item.image && (
                    <button
                      type="button"
                      onClick={() => onLoadHistoricalImage(item.image!)}
                      className="rounded-md border border-cyan-500/50 bg-cyan-500/10 px-2.5 py-1 text-[10.5px] font-bold text-cyan-300 hover:bg-cyan-500/20 whitespace-nowrap cursor-pointer"
                    >
                      Open Capture
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default LinkedBoardDossier;
