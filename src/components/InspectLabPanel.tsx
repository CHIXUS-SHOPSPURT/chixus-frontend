import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Cpu, ImagePlus, Loader2, X, ClipboardList } from 'lucide-react';
import { API_ENDPOINTS, getAuthHeaders, getAuthMultipartHeaders } from '../apiConfig';

type UploadResult = {
  status?: string;
  message?: string;
  recognition_status?: string;
  diagnostic_status?: string;
  case?: {
    id: string;
    equipment_type: string;
    status: string;
    image?: { quality?: Record<string, unknown> | null };
    symptoms?: { description?: string };
    measurements?: Array<{ id: string; measurement_name: string; recorded_value: number; unit: string }>;
  };
};

type AssessmentResult = { assessment?: { message?: string; notice?: string; next_information_to_collect?: string[]; evidence_summary?: { measurement_records: number; reviewed_measurements: number; verified_measurements: number; unverified_measurements: number; missing_information: string[] }; review_routing?: { specialist_review_required: boolean; risk_categories_detected: string[]; reason: string }; candidates?: Array<{ profile_id: string; title: string; section: string; source: string; source_line: number; matched_terms: string[]; retrieval_relevance: number; score_type: string }> } };
type Props = { isOpen: boolean; onClose: () => void };

export default function InspectLabPanel({ isOpen, onClose }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [equipmentType, setEquipmentType] = useState('Unknown equipment');
  const [symptomText, setSymptomText] = useState('');
  const [loading, setLoading] = useState(false);
  const [savingMeasurement, setSavingMeasurement] = useState(false);
  const [error, setError] = useState('');
  const [measurementMessage, setMeasurementMessage] = useState('');
  const [result, setResult] = useState<UploadResult | null>(null);
  const [assessment, setAssessment] = useState<AssessmentResult | null>(null);
  const [assessing, setAssessing] = useState(false);
  const [measurementName, setMeasurementName] = useState('');
  const [measurementValue, setMeasurementValue] = useState('');
  const [measurementUnit, setMeasurementUnit] = useState('');
  const [equipmentIdentity, setEquipmentIdentity] = useState('');
  const [testReference, setTestReference] = useState('');
  const [technicianIdentity, setTechnicianIdentity] = useState('');
  const [evidenceSource, setEvidenceSource] = useState('technician_measured');

  useEffect(() => {
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!isOpen) return null;

  const chooseFile = (next: File | null) => {
    setFile(next);
    setResult(null);
    setMeasurementMessage('');
    setError('');
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!file) { setError('Choose a picture from your gallery first.'); return; }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const body = new FormData();
      body.append('file', file);
      body.append('equipment_type', equipmentType);
      body.append('symptom_text', symptomText);
      const response = await fetch(API_ENDPOINTS.INSPECT_LAB_GALLERY_UPLOAD(), {
        method: 'POST',
        headers: getAuthMultipartHeaders(),
        body
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(typeof payload.detail === 'string' ? payload.detail : 'Unable to create this inspection case. Please try again.');
      }
      setResult(payload as UploadResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const runAssessment = async () => {
    const caseId = result?.case?.id;
    if (!caseId) return;
    setAssessing(true); setError(''); setAssessment(null);
    try {
      const response = await fetch(API_ENDPOINTS.INSPECT_LAB_ASSESS(caseId), { method: 'POST', headers: getAuthHeaders() });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.detail === 'string' ? payload.detail : 'Unable to assess this case.');
      setAssessment(payload as AssessmentResult);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to assess this case.'); }
    finally { setAssessing(false); }
  };
  const submitMeasurement = async (event: React.FormEvent) => {
    event.preventDefault();
    const caseId = result?.case?.id;
    if (!caseId) return;
    setSavingMeasurement(true);
    setError('');
    setMeasurementMessage('');
    try {
      const response = await fetch(API_ENDPOINTS.INSPECT_LAB_MEASUREMENTS(caseId), {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          measurement_name: measurementName,
          recorded_value: measurementValue,
          unit: measurementUnit,
          equipment_identity: equipmentIdentity || equipmentType,
          test_reference: testReference,
          technician_identity: technicianIdentity,
          evidence_source: evidenceSource,
          verification_status: 'unverified'
        })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.detail === 'string' ? payload.detail : 'Unable to save this record.');
      setMeasurementMessage('Measurement record saved to this inspection case.');
      setMeasurementName('');
      setMeasurementValue('');
      setMeasurementUnit('');
      setTestReference('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save this measurement.');
    } finally {
      setSavingMeasurement(false);
    }
  };

  const quality = result?.case?.image?.quality || {};
  return (
    <div role="presentation" onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 10050, background: 'rgba(2, 6, 23, 0.88)', backdropFilter: 'blur(8px)', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '14px' }}>
      <section role="dialog" aria-modal="true" aria-label="CHIXUS Inspect Lab" onClick={(event) => event.stopPropagation()} style={{ width: '100%', maxWidth: '620px', maxHeight: '92vh', overflowY: 'auto', borderRadius: '18px', background: '#0b1220', color: '#e2e8f0', border: '1px solid rgba(139, 92, 246, 0.55)', boxShadow: '0 24px 80px rgba(0,0,0,.55)', padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ width: '38px', height: '38px', display: 'grid', placeItems: 'center', borderRadius: '11px', background: 'rgba(139,92,246,.16)', border: '1px solid rgba(167,139,250,.45)' }}><Cpu size={20} color="#c4b5fd" /></span>
            <div><div style={{ fontSize: '15px', fontWeight: 900, letterSpacing: '.08em' }}>INSPECT LAB</div><div style={{ fontSize: '10px', color: '#a78bfa', marginTop: '3px' }}>INDEPENDENT ENGINE · TESTING</div></div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close Inspect Lab" style={{ border: 0, background: 'transparent', color: '#94a3b8', padding: '6px', cursor: 'pointer' }}><X size={20} /></button>
        </header>
        <div style={{ border: '1px solid rgba(148,163,184,.2)', borderRadius: '12px', padding: '12px', background: 'rgba(30,41,59,.45)', fontSize: '12px', lineHeight: 1.55, color: '#cbd5e1' }}>
          Create an inspection case with an equipment picture and the symptoms being experienced. Add technician records as the investigation progresses.
        </div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => chooseFile(event.target.files?.[0] || null)} />
          <button type="button" onClick={() => inputRef.current?.click()} style={{ minHeight: '54px', borderRadius: '12px', border: '1px dashed #8b5cf6', background: 'rgba(139,92,246,.1)', color: '#ddd6fe', fontWeight: 800, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '9px', cursor: 'pointer' }}><ImagePlus size={19} /> {file ? 'Choose a different picture' : 'Choose picture from gallery'}</button>
          {preview && <div style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid #334155', background: '#020617', maxHeight: '310px', display: 'grid', placeItems: 'center' }}><img src={preview} alt="Selected inspection upload preview" style={{ maxWidth: '100%', maxHeight: '310px', objectFit: 'contain' }} /></div>}
          {file && <div style={{ fontSize: '11px', color: '#94a3b8' }}>{file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB</div>}
          <label style={{ display: 'grid', gap: '6px', fontSize: '11px', color: '#cbd5e1' }}>Equipment type<input value={equipmentType} onChange={(event) => setEquipmentType(event.target.value)} maxLength={120} style={{ width: '100%', boxSizing: 'border-box', borderRadius: '9px', border: '1px solid #334155', background: '#111827', color: '#f8fafc', padding: '11px' }} /></label>
          <label style={{ display: 'grid', gap: '6px', fontSize: '11px', color: '#cbd5e1' }}>Describe what the equipment is experiencing<textarea value={symptomText} onChange={(event) => setSymptomText(event.target.value)} maxLength={1000} rows={4} placeholder="Example: The inverter switches on, but there is no output. Include any error code or unusual behaviour..." style={{ width: '100%', boxSizing: 'border-box', resize: 'vertical', borderRadius: '9px', border: '1px solid #334155', background: '#111827', color: '#f8fafc', padding: '11px' }} /></label>
          <button type="submit" disabled={!file || loading || Boolean(result?.case?.id)} style={{ minHeight: '48px', borderRadius: '10px', border: '1px solid #8b5cf6', background: !file || loading || result?.case?.id ? '#312e46' : '#6d28d9', color: '#fff', fontWeight: 900, cursor: !file || loading || result?.case?.id ? 'not-allowed' : 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>{loading ? <><Loader2 size={17} /> Creating case...</> : result?.case?.id ? 'Inspection case created' : 'Create inspection case'}</button>
        </form>
        {error && <div role="alert" style={{ padding: '11px', borderRadius: '10px', background: 'rgba(127,29,29,.25)', border: '1px solid rgba(248,113,113,.45)', color: '#fecaca', fontSize: '12px' }}><AlertTriangle size={15} style={{ display: 'inline', marginRight: '7px', verticalAlign: 'middle' }} />{error}</div>}
        {result?.case && <div style={{ borderRadius: '12px', padding: '13px', background: 'rgba(15,23,42,.8)', border: '1px solid rgba(52,211,153,.35)', display: 'grid', gap: '10px' }}>
          <div style={{ color: '#6ee7b7', fontWeight: 900, fontSize: '12px', display: 'flex', alignItems: 'center', gap: '7px' }}><CheckCircle2 size={16} /> INSPECTION CASE CREATED</div>
          <div style={{ fontSize: '11px', color: '#cbd5e1' }}>Case ID: <strong>{result.case.id}</strong></div>
          <div style={{ fontSize: '12px', color: '#e2e8f0', lineHeight: 1.5 }}>Your picture and symptom description are saved to this case. Add technician evidence below when available.</div>
          {Object.keys(quality).length > 0 && <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: '10px', color: '#94a3b8', background: '#020617', padding: '10px', borderRadius: '8px' }}>{JSON.stringify(quality, null, 2)}</pre>}
          <button type="button" onClick={runAssessment} disabled={assessing} style={{ minHeight: '44px', borderRadius: '9px', border: '1px solid #8b5cf6', background: '#312e81', color: '#fff', fontWeight: 800 }}>{assessing ? 'Matching knowledge...' : 'Find matching fault profiles'}</button>
          {assessment?.assessment && <div style={{ display: 'grid', gap: '9px', border: '1px solid #475569', borderRadius: '10px', padding: '11px' }}>
            {assessment.assessment.review_routing && <div style={{ padding: '9px', borderRadius: '8px', background: assessment.assessment.review_routing.specialist_review_required ? 'rgba(180,83,9,.18)' : 'rgba(51,65,85,.35)', border: '1px solid #475569' }}>
              <div style={{ color: assessment.assessment.review_routing.specialist_review_required ? '#fbbf24' : '#cbd5e1', fontWeight: 900, fontSize: '11px' }}>{assessment.assessment.review_routing.specialist_review_required ? 'SPECIALIST REVIEW REQUIRED' : 'TECHNICIAN REVIEW'}</div>
              <div style={{ color: '#cbd5e1', fontSize: '10px', marginTop: '4px' }}>{assessment.assessment.review_routing.reason}</div>
            </div>}
            {assessment.assessment.evidence_summary && <div style={{ color: '#cbd5e1', fontSize: '10px', lineHeight: 1.6 }}>
              Evidence records: {assessment.assessment.evidence_summary.measurement_records} · Verified: {assessment.assessment.evidence_summary.verified_measurements} · Unverified: {assessment.assessment.evidence_summary.unverified_measurements}
            </div>}
            {(assessment.assessment.next_information_to_collect || []).length > 0 && <div style={{ color: '#cbd5e1', fontSize: '10px' }}>
              <strong style={{ color: '#ddd6fe' }}>Information still needed</strong>
              <ul style={{ margin: '5px 0 0', paddingLeft: '18px' }}>{assessment.assessment.next_information_to_collect?.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>}
            <div style={{ fontWeight: 900, color: '#ddd6fe', fontSize: '12px' }}>KNOWLEDGE-BASE MATCHES</div>
            <div style={{ color: '#cbd5e1', fontSize: '11px' }}>{assessment.assessment.message}</div>
            {(assessment.assessment.candidates || []).map((candidate) => <div key={candidate.profile_id + candidate.source} style={{ borderTop: '1px solid #334155', paddingTop: '8px' }}>
              <div style={{ color: '#f8fafc', fontSize: '12px', fontWeight: 800 }}>{candidate.profile_id} · {candidate.title}</div>
              <div style={{ color: '#94a3b8', fontSize: '10px' }}>{candidate.source} · line {candidate.source_line}</div>
              <div style={{ color: '#c4b5fd', fontSize: '10px' }}>Text relevance: {(candidate.retrieval_relevance * 100).toFixed(1)}% · {candidate.matched_terms.join(', ')}</div>
            </div>)}
            <div style={{ color: '#fbbf24', fontSize: '10px' }}>Matches are not confirmed faults or fault probabilities.</div>
          </div>}
          <div style={{ fontSize: '10px', color: '#fbbf24', lineHeight: 1.5 }}>Only enter measurements already recorded by a qualified technician. INSPECT LAB does not provide instructions to perform electrical tests.</div>
        <form onSubmit={submitMeasurement} style={{ display: 'grid', gap: '9px', borderTop: '1px solid #334155', paddingTop: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontWeight: 800, fontSize: '13px', color: '#ddd6fe' }}><ClipboardList size={17} /> Technician measurement record</div>
            <div style={{ fontSize: '11px', color: '#94a3b8', lineHeight: 1.5 }}>Add readings already obtained by a qualified technician, together with the relevant service-document reference.</div>
            <label style={{ display: 'grid', gap: '5px', fontSize: '11px' }}>Measurement name<input required value={measurementName} onChange={(e) => setMeasurementName(e.target.value)} placeholder="Name of recorded measurement" style={fieldStyle} /></label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <label style={{ display: 'grid', gap: '5px', fontSize: '11px' }}>Recorded value<input required value={measurementValue} onChange={(e) => setMeasurementValue(e.target.value)} inputMode="decimal" placeholder="Recorded value" style={fieldStyle} /></label>
              <label style={{ display: 'grid', gap: '5px', fontSize: '11px' }}>Unit<input required value={measurementUnit} onChange={(e) => setMeasurementUnit(e.target.value)} placeholder="V, A, Ω..." style={fieldStyle} /></label>
            </div>
            <label style={{ display: 'grid', gap: '5px', fontSize: '11px' }}>Equipment / model identity<input required value={equipmentIdentity} onChange={(e) => setEquipmentIdentity(e.target.value)} placeholder="Equipment make and model" style={fieldStyle} /></label>
            <label style={{ display: 'grid', gap: '5px', fontSize: '11px' }}>Test or service-document reference<input required value={testReference} onChange={(e) => setTestReference(e.target.value)} placeholder="Reference used for the recorded test" style={fieldStyle} /></label>
            <label style={{ display: 'grid', gap: '5px', fontSize: '11px' }}>Technician identity<input required value={technicianIdentity} onChange={(e) => setTechnicianIdentity(e.target.value)} placeholder="Technician name or ID" style={fieldStyle} /></label>
            <label style={{ display: 'grid', gap: '5px', fontSize: '11px' }}>Record source<select value={evidenceSource} onChange={(e) => setEvidenceSource(e.target.value)} style={fieldStyle}><option value="technician_measured">Measured by technician</option><option value="service_report">Existing service report</option><option value="user_reported">Reported by user</option></select></label>
            <button type="submit" disabled={savingMeasurement} style={{ minHeight: '44px', borderRadius: '9px', border: '1px solid #8b5cf6', background: '#4c1d95', color: '#fff', fontWeight: 800, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>{savingMeasurement ? <><Loader2 size={16} /> Saving record...</> : 'Save measurement record'}</button>
            {measurementMessage && <div style={{ color: '#6ee7b7', fontSize: '11px' }}><CheckCircle2 size={14} style={{ display: 'inline', marginRight: '5px', verticalAlign: 'middle' }} />{measurementMessage}</div>}
          </form>
        </div>}
      </section>
    </div>
  );
}

const fieldStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  borderRadius: '9px',
  border: '1px solid #334155',
  background: '#111827',
  color: '#f8fafc',
  padding: '10px',
  minWidth: 0
};
