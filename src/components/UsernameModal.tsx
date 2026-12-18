import React, { useState } from 'react';
import { Dices, Shield, User, X } from 'lucide-react';
import { generateRandomCallsign, sanitizeUsername } from '../game/netProfile';
import { soundEngine } from '../game/sound';

interface UsernameModalProps {
  initialUsername: string;
  required?: boolean;
  onSave: (username: string) => void;
  onClose?: () => void;
}

export const UsernameModal: React.FC<UsernameModalProps> = ({
  initialUsername,
  required = false,
  onSave,
  onClose,
}) => {
  const [value, setValue] = useState(initialUsername);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeUsername(value);
    if (clean.length < 2) {
      setError('Enter a Saint callsign of at least 2 characters.');
      return;
    }
    soundEngine.playMenuConfirm();
    onSave(clean);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-amber-400/60 p-5 sm:p-6 shadow-[0_0_40px_rgba(245,158,11,0.22)]">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold tracking-[0.24em] uppercase text-sky-300">
                Sanctuary Profile
              </p>
              <h2 className="font-sanctuary text-xl font-black text-white leading-tight">
                {required ? 'Choose Your Saint Name' : 'Change Username'}
              </h2>
            </div>
          </div>
          {!required && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="min-w-[38px] min-h-[38px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
          <p className="text-xs text-slate-300 leading-relaxed">
            Your username appears in Wi-Fi / Online lobbies and above your health bar during multiplayer clashes.
          </p>

          <div>
            <label
              htmlFor="saint-username-input"
              className="text-[11px] font-bold uppercase tracking-wider text-amber-200 block mb-1.5"
            >
              Player Username
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="saint-username-input"
                  type="text"
                  maxLength={20}
                  autoFocus
                  value={value}
                  onChange={(e) => {
                    setValue(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="e.g. PegasusSeiya"
                  className="w-full min-h-[44px] pl-9 pr-3 rounded-lg bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none text-sm font-semibold text-white placeholder:text-slate-500"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playMenuMove();
                  setValue(generateRandomCallsign());
                  setError('');
                }}
                title="Random Saint Callsign"
                className="min-h-[44px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Dices className="w-4 h-4" />
                <span className="hidden sm:inline">Random</span>
              </button>
            </div>
            {error && <p className="mt-1.5 text-xs text-rose-400 font-medium">{error}</p>}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            {!required && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="min-h-[42px] px-6 py-2 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-sanctuary font-black text-sm tracking-wider shadow-[0_0_20px_rgba(245,158,11,0.35)]"
            >
              SAVE PROFILE
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
