import React, { useState } from 'react';
import { Upload, Link2 } from 'lucide-react';
import { getAuthToken } from '../../utils/api';

interface UploadControlProps {
  label?: string;
  value?: string;
  accept?: string;
  placeholder?: string;
  onChange: (url: string) => void;
}

export const UploadControl: React.FC<UploadControlProps> = ({
  label = 'Media Asset (URL or Upload)',
  value = '',
  accept = 'image/*,audio/*,video/*,application/pdf',
  placeholder = 'https://... or upload file',
  onChange,
}) => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const token = getAuthToken();
      const res = await fetch('/api/uploads', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      const json = await res.json();
      if (!res.ok || !json?.url) {
        setError(json?.error || 'Upload failed');
      } else {
        onChange(json.url);
      }
    } catch {
      setError('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-bold text-[#756873]">{label}</label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Link2 className="w-3.5 h-3.5 text-[#756873] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-[#E8DDE4] bg-white text-xs font-medium text-[#21151E]"
          />
        </div>
        <label className="px-3 py-2 rounded-xl border border-[#E8DDE4] bg-[#F5EFF2] hover:bg-[#EFE4EA] text-xs font-bold text-[#3D172D] cursor-pointer inline-flex items-center gap-1.5 shrink-0">
          <Upload className="w-3.5 h-3.5 text-[#FF319F]" />
          <span>{uploading ? 'Uploading...' : 'Upload'}</span>
          <input type="file" accept={accept} onChange={handleFile} className="hidden" />
        </label>
      </div>
      {error && <p className="text-[11px] text-rose-600 font-semibold">{error}</p>}
    </div>
  );
};
