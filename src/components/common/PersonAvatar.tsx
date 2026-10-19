import React, { useState, useRef } from 'react';
import { Camera, Upload, Link as LinkIcon, Trash2, X, Check, User } from 'lucide-react';

interface PersonAvatarProps {
  photoUrl?: string;
  name: string;
  role?: string;
  gender?: 'Male' | 'Female';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  editable?: boolean;
  onPhotoChange?: (newUrl: string) => void;
}

// Preset high quality portrait styles
const AVATAR_PRESETS = [
  {
    label: 'Clergy Portrait 1',
    gender: 'Male',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
  },
  {
    label: 'Minister Portrait 2',
    gender: 'Male',
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
  },
  {
    label: 'Elder Portrait 3',
    gender: 'Male',
    url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&auto=format&fit=crop&q=80',
  },
  {
    label: 'Deacon Portrait 4',
    gender: 'Male',
    url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&auto=format&fit=crop&q=80',
  },
  {
    label: 'Deaconess Portrait 1',
    gender: 'Female',
    url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80',
  },
  {
    label: 'Patroness Portrait 2',
    gender: 'Female',
    url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&auto=format&fit=crop&q=80',
  },
  {
    label: 'Deaconess Portrait 3',
    gender: 'Female',
    url: 'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?w=300&auto=format&fit=crop&q=80',
  },
  {
    label: 'Member Portrait 4',
    gender: 'Female',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
  },
];

export const PersonAvatar: React.FC<PersonAvatarProps> = ({
  photoUrl,
  name,
  role,
  gender,
  size = 'md',
  className = '',
  editable = false,
  onPhotoChange,
}) => {
  const [imgError, setImgError] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [customUrl, setCustomUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Compute initials
  const cleanName = name.replace(/^(Ps\.|Mrs\.|Eld\.|Dcn\.|Dns\.|Rev\.|Dr\.|Bro\.|Sis\.)\s*/i, '').trim();
  const parts = cleanName.split(' ').filter(Boolean);
  const initials = parts.length > 1 ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase() : (parts[0]?.[0] || 'C').toUpperCase();

  // Size styling maps
  const sizeStyles = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-xs',
    lg: 'w-12 h-12 text-sm',
    xl: 'w-16 h-16 text-base',
    '2xl': 'w-24 h-24 text-xl',
  };

  // Ring styling according to ecclesiastical position
  const getRoleRing = () => {
    if (!role) return 'ring-1 ring-slate-200';
    const r = role.toLowerCase();
    if (r.includes('pastor')) return 'ring-2 ring-amber-400 shadow-amber-500/10';
    if (r.includes('presiding')) return 'ring-2 ring-emerald-500 shadow-emerald-500/10';
    if (r.includes('elder')) return 'ring-2 ring-blue-500 shadow-blue-500/10';
    if (r.includes('deaconess')) return 'ring-2 ring-rose-400 shadow-rose-500/10';
    if (r.includes('deacon')) return 'ring-2 ring-indigo-400 shadow-indigo-500/10';
    return 'ring-1 ring-slate-200';
  };

  // Gradient background for initials when no image or image load fails
  const getInitialsBg = () => {
    if (!role) return 'bg-gradient-to-br from-slate-800 to-slate-900 text-slate-100';
    const r = role.toLowerCase();
    if (r.includes('pastor')) return 'bg-gradient-to-br from-[#0B1536] to-[#1E293B] text-amber-400 font-black';
    if (r.includes('presiding')) return 'bg-gradient-to-br from-emerald-900 to-slate-900 text-emerald-300 font-bold';
    if (r.includes('elder')) return 'bg-gradient-to-br from-blue-900 to-slate-900 text-blue-200 font-bold';
    if (r.includes('deaconess')) return 'bg-gradient-to-br from-rose-900 to-slate-900 text-rose-200 font-bold';
    if (r.includes('deacon')) return 'bg-gradient-to-br from-indigo-900 to-slate-900 text-indigo-200 font-bold';
    return 'bg-gradient-to-br from-slate-800 to-slate-900 text-amber-400';
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      alert('Photo is larger than 3MB. Please choose a smaller photo.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      if (onPhotoChange) {
        onPhotoChange(result);
        setImgError(false);
        setIsModalOpen(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApplyCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) return;
    if (onPhotoChange) {
      onPhotoChange(customUrl.trim());
      setImgError(false);
      setIsModalOpen(false);
      setCustomUrl('');
    }
  };

  const handleSelectPreset = (url: string) => {
    if (onPhotoChange) {
      onPhotoChange(url);
      setImgError(false);
      setIsModalOpen(false);
    }
  };

  const handleRemovePhoto = () => {
    if (onPhotoChange) {
      onPhotoChange('');
      setImgError(true);
      setIsModalOpen(false);
    }
  };

  const showImage = Boolean(photoUrl && !imgError);

  return (
    <>
      <div className={`relative inline-block shrink-0 ${className}`}>
        <div
          className={`${sizeStyles[size]} ${getRoleRing()} rounded-full overflow-hidden flex items-center justify-center shrink-0 shadow-xs transition-transform select-none ${
            showImage ? 'bg-slate-100' : getInitialsBg()
          }`}
        >
          {showImage ? (
            <img
              src={photoUrl}
              alt={name}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover rounded-full"
              loading="lazy"
            />
          ) : (
            <span className="font-bold tracking-tight select-none">
              {initials}
            </span>
          )}
        </div>

        {editable && onPhotoChange && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsModalOpen(true);
            }}
            title="Update Profile Photo"
            className="absolute -bottom-1 -right-1 p-1 bg-slate-900 hover:bg-slate-800 text-amber-400 rounded-full border border-amber-400/30 shadow-md cursor-pointer transition-transform hover:scale-110"
          >
            <Camera className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Edit Photo Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-50 rounded-xl text-amber-700">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Update Profile Photo</h3>
                  <p className="text-xs text-slate-500">{name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Current Preview */}
            <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl border border-slate-200/80">
              <div className="w-16 h-16 rounded-full overflow-hidden bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-lg ring-2 ring-amber-400/40 shrink-0">
                {showImage ? (
                  <img src={photoUrl} alt={name} className="w-full h-full object-cover" />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <div className="text-xs">
                <div className="font-bold text-slate-900">{name}</div>
                <div className="text-slate-500">{role || 'Buoho District Member'}</div>
                {photoUrl && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="mt-1 text-[11px] text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remove current photo
                  </button>
                )}
              </div>
            </div>

            {/* Option A: Upload File */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                1. Upload from Computer / Mobile Device
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs"
              >
                <Upload className="w-4 h-4" />
                Choose Image File
              </button>
            </div>

            {/* Option B: Choose Preset */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                2. Choose Curated Portrait Preset
              </label>
              <div className="grid grid-cols-4 gap-2">
                {AVATAR_PRESETS.filter((p) => !gender || p.gender === gender).slice(0, 4).map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectPreset(preset.url)}
                    className="group relative rounded-xl overflow-hidden aspect-square border-2 border-slate-200 hover:border-amber-500 cursor-pointer transition-all"
                  >
                    <img src={preset.url} alt={preset.label} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    <span className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[10px] font-bold transition-opacity">
                      Select
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Option C: Image URL */}
            <form onSubmit={handleApplyCustomUrl} className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                3. Or Enter Web Image URL
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="https://example.com/photo.jpg"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
                <button
                  type="submit"
                  disabled={!customUrl.trim()}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-bold rounded-xl text-xs cursor-pointer transition-colors"
                >
                  Apply
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
