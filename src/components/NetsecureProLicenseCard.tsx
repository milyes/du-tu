import React, { useState } from 'react';
import { Award, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { tr } from '../utils/i18n';

export const NetsecureProLicenseCard: React.FC = () => {
  const { appLanguage } = useAudioSync();
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-2xl border border-amber-500/40 bg-slate-900 p-4 text-slate-100">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold tracking-wide text-amber-400">
                LICENSE NETSECUREPRO.CA
              </span>
              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400">
                LOI 25 LOCAL-FIRST
              </span>
            </div>
            <p className="font-mono text-[11px] text-sky-400">
              GEMIN CORE V7 PRO FINAL • ZOUBIROU-IA-2025
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 whitespace-nowrap"
        >
          <span className="inline-flex items-center gap-1">
            {tr(appLanguage, 'Certificat', 'Certificate')}
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </span>
        </button>
      </div>

      {expanded && (
        <div className="mt-3 space-y-1.5 rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-slate-300">
          <div className="flex items-center gap-2 text-amber-300">
            <Award className="h-3.5 w-3.5 shrink-0" />
            <span>CERTIFICAT DE CONFORMITÉ NETSECUREPRO.CA</span>
          </div>
          <div>• Signature : IA_LOGIC_SINGNATURE:ZOUBIROU-IA-2025</div>
          <div>• Opérateur : M.I. ZOUBIROU (Montreal, QC)</div>
          <div>• Gatekeeper : 979V11.ORCHESTRATEUR // GHOST SOUVERAIN</div>
          <div>• Cible Cloud : gdrive:/Z-CORE/Captures/ (OAuth2 + Rclone)</div>
        </div>
      )}
    </div>
  );
};
