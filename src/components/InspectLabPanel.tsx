import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Cpu, ImagePlus, Loader2, X } from 'lucide-react';
import { API_ENDPOINTS, getAuthMultipartHeaders } from '../apiConfig';

type UploadResult = {
  status?: string;
  engine?: string;
  mode?: string;
  equipment_type?: string;
  symptom_text?: string;
  image_quality?: Record<string, unknown>;
  recognition_status?: string;
  diagnostic_status?: string;
  message?: string;
};

type Props = { isOpen: boolean; onClose: () => void };

export default function InspectLabPanel({ isOpen, onClose }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [equipmentType, setEquipmentType] = useState('Unknown equipment');
  const [symptomText, setSymptomText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<UploadResult | null>(null);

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
        throw new Error(typeof payload.detail === 'string' ? payload.detail : 'Unable to upload this image. Please try again.');
      }
      setResult(payload as UploadResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const quality = result?.image_quality || {};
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
          Upload an equipment picture and describe the problem. INSPECT LAB uses the image and your observations to build the inspection case.
        </div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => chooseFile(event.target.files?.[0] || null)} />
          <button type="button" onClick={() => inputRef.current?.click()} style={{ minHeight: '54px', borderRadius: '12px', border: '1px dashed #8b5cf6', background: 'rgba(139,92,246,.1)', color: '#ddd6fe', fontWeight: 800, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '9px', cursor: 'pointer' }}><ImagePlus size={19} /> {file ? 'Choose a different picture' : 'Choose picture from gallery'}</button>
          {preview && <div style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid #334155', background: '#020617', maxHeight: '310px', display: 'grid', placeItems: 'center' }}><img src={preview} alt="Selected inspection upload preview" style={{ maxWidth: '100%', maxHeight: '310px', objectFit: 'contain' }} /></div>}
          {file && <div style={{ fontSize: '11px', color: '#94a3b8' }}>{file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB</div>}
          <label style={{ display: 'grid', gap: '6px', fontSize: '11px', color: '#cbd5e1' }}>Equipment type<input value={equipmentType} onChange={(event) => setEquipmentType(event.target.value)} maxLength={120} style={{ width: '100%', boxSizing: 'border-box', borderRadius: '9px', border: '1px solid #334155', background: '#111827', color: '#f8fafc', padding: '11px' }} /></label>
          <label style={{ display: 'grid', gap: '6px', fontSize: '11px', color: '#cbd5e1' }}>Describe what the equipment is experiencing<textarea value={symptomText} onChange={(event) => setSymptomText(event.target.value)} maxLength={1000} rows={4} placeholder="Example: The inverter switches on, but there is no output. Include any error code or unusual behaviour..." style={{ width: '100%', boxSizing: 'border-box', resize: 'vertical', borderRadius: '9px', border: '1px solid #334155', background: '#111827', color: '#f8fafc', padding: '11px' }} /></label>
          <button type="submit" disabled={!file || loading} style={{ minHeight: '48px', borderRadius: '10px', border: '1px solid #8b5cf6', background: !file || loading ? '#312e46' : '#6d28d9', color: '#fff', fontWeight: 900, cursor: !file || loading ? 'not-allowed' : 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>{loading ? <><Loader2 size={17} /> Uploading image...</> : 'Upload to Inspect Lab'}</button>
        </form>
        {error && <div role="alert" style={{ padding: '11px', borderRadius: '10px', background: 'rgba(127,29,29,.25)', border: '1px solid rgba(248,113,113,.45)', color: '#fecaca', fontSize: '12px' }}><AlertTriangle size={15} style={{ display: 'inline', marginRight: '7px', verticalAlign: 'middle' }} />{error}</div>}
        {result && <div style={{ borderRadius: '12px', padding: '13px', background: 'rgba(15,23,42,.8)', border: '1px solid rgba(52,211,153,.35)', display: 'grid', gap: '9px' }}>
          <div style={{ color: '#6ee7b7', fontWeight: 900, fontSize: '12px', display: 'flex', alignItems: 'center', gap: '7px' }}><CheckCircle2 size={16} /> IMAGE RECEIVED</div>
          <div style={{ fontSize: '12px', color: '#e2e8f0', lineHeight: 1.5 }}>{result.message}</div>
          <div style={{ fontSize: '11px', color: '#cbd5e1' }}>Recognition: <strong>{result.recognition_status || 'Unknown'}</strong> · Diagnosis: <strong>{result.diagnostic_status || 'Unknown'}</strong></div>
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: '10px', color: '#94a3b8', background: '#020617', padding: '10px', borderRadius: '8px' }}>{JSON.stringify(quality, null, 2)}</pre>
        </div>}
      </section>
    </div>
  );
}
