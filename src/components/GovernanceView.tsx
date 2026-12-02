import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Cloud, Copy, Download, Lock } from 'lucide-react';
import type { TemplatesPayload } from '../types';
import { defineText, localizedFile, useLang } from '../i18n';

interface GovernanceViewProps {
  canPersistToCloud: boolean;
  cloudAdrDraft?: string;
  cloudRfcDraft?: string;
  onSaveDraft: (kind: 'adr' | 'rfc', content: string) => Promise<void>;
  onOpenAccess: () => void;
}

const TEXT = defineText({
  pt: {
    heading: 'Governança: ADR & RFC Builders',
    intro: 'Modelos oficiais da Fase 7 (Semana 31) para documentar decisões arquiteturais e exportar ao seu repositório.',
    localMode: 'Modo de visualização local: entre com uma conta aprovada para salvar seus rascunhos de ADR/RFC automaticamente no banco Firestore.',
    accountAccess: 'Conta & Acesso',
    synced: 'Rascunhos sincronizados na sua conta (Firestore)',
    saving: 'Salvando...',
    saved: 'Salvo na nuvem',
    inSync: 'Sincronizado',
    source: 'Fonte:',
    restore: 'Restaurar Modelo',
    copied: 'Copiado',
    copy: 'Copiar Markdown',
    download: 'Baixar .md',
    editor: 'Editor Markdown',
    preview: 'Pré-visualização',
  },
  es: {
    heading: 'Gobernanza: ADR y RFC Builders',
    intro: 'Plantillas oficiales de la Fase 7 (Semana 31) para documentar decisiones de arquitectura y exportarlas a tu repositorio.',
    localMode: 'Modo de visualización local: inicia sesión con una cuenta aprobada para guardar automáticamente tus borradores de ADR/RFC en Firestore.',
    accountAccess: 'Cuenta y acceso',
    synced: 'Borradores sincronizados en tu cuenta (Firestore)',
    saving: 'Guardando...',
    saved: 'Guardado en la nube',
    inSync: 'Sincronizado',
    source: 'Fuente:',
    restore: 'Restaurar plantilla',
    copied: 'Copiado',
    copy: 'Copiar Markdown',
    download: 'Descargar .md',
    editor: 'Editor Markdown',
    preview: 'Vista previa',
  },
});

export default function GovernanceView({
  canPersistToCloud,
  cloudAdrDraft,
  cloudRfcDraft,
  onSaveDraft,
  onOpenAccess,
}: GovernanceViewProps) {
  const lang = useLang();
  const tx = TEXT[lang];
  const [tab, setTab] = useState<'adr' | 'rfc'>('adr');
  const [templates, setTemplates] = useState<TemplatesPayload | null>(null);
  const [adrDraft, setAdrDraft] = useState('');
  const [rfcDraft, setRfcDraft] = useState('');
  const [copied, setCopied] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    fetch(`/api/templates?lang=${lang}`)
      .then((res) => res.json())
      .then((data: TemplatesPayload) => {
        setTemplates(data);
        setAdrDraft((prev) => prev || cloudAdrDraft || data.adrTemplate);
        setRfcDraft((prev) => prev || cloudRfcDraft || data.rfcTemplate);
      })
      .catch(() => {
        // handled via empty draft fallback
      });
  }, [cloudAdrDraft, cloudRfcDraft, lang]);

  useEffect(() => {
    if (canPersistToCloud && cloudAdrDraft !== undefined) {
      setAdrDraft(cloudAdrDraft);
    }
  }, [canPersistToCloud, cloudAdrDraft]);

  useEffect(() => {
    if (canPersistToCloud && cloudRfcDraft !== undefined) {
      setRfcDraft(cloudRfcDraft);
    }
  }, [canPersistToCloud, cloudRfcDraft]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const currentMarkdown = tab === 'adr' ? adrDraft : rfcDraft;

  const scheduleCloudSave = (kind: 'adr' | 'rfc', nextContent: string) => {
    if (!canPersistToCloud) return;
    setSaveState('saving');
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(async () => {
      try {
        await onSaveDraft(kind, nextContent);
        setSaveState('saved');
      } catch {
        setSaveState('idle');
      }
    }, 550);
  };

  const handleDraftChange = (value: string) => {
    if (tab === 'adr') {
      setAdrDraft(value);
      scheduleCloudSave('adr', value);
    } else {
      setRfcDraft(value);
      scheduleCloudSave('rfc', value);
    }
  };

  const handleRestore = () => {
    if (!templates) return;
    const restored = tab === 'adr' ? templates.adrTemplate : templates.rfcTemplate;
    handleDraftChange(restored);
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownload = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-tinta tracking-tight">
            {tx.heading}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {tx.intro}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('adr')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'adr' ? 'bg-white text-tinta shadow-sm' : 'text-slate-600 hover:text-tinta'
            }`}
          >
            ADR Builder
          </button>
          <button
            type="button"
            onClick={() => setTab('rfc')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'rfc' ? 'bg-white text-tinta shadow-sm' : 'text-slate-600 hover:text-tinta'
            }`}
          >
            RFC Builder
          </button>
        </div>
      </div>

      {!canPersistToCloud ? (
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-700">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-slate-500 shrink-0" />
            <span>
              {tx.localMode}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenAccess}
            className="px-3 py-1.5 font-medium bg-tinta text-white rounded-md hover:bg-tinta-2 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            {tx.accountAccess}
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-2.5 flex items-center justify-between text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Cloud className="w-4 h-4 text-sinapse" />
            <span>{tx.synced}</span>
          </div>
          <span className="font-mono text-slate-500">
            {saveState === 'saving'
              ? tx.saving
              : saveState === 'saved'
                ? tx.saved
                : tx.inSync}
          </span>
        </div>
      )}

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-5 py-3.5">
          <span className="text-xs text-slate-600">
            {tx.source}{' '}
            <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">
              {localizedFile(`07-Phase-7-Governance-and-Scale/docs/templates/${tab.toUpperCase()}-template.md`, lang)}
            </code>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRestore}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
            >
              {tx.restore}
            </button>
            <button
              type="button"
              onClick={() => handleCopy(currentMarkdown)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copied ? tx.copied : tx.copy}</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownload(`${tab}-deliverable.md`, currentMarkdown)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-tinta text-white hover:bg-tinta-2 rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{tx.download}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col">
            <div className="text-xs font-semibold text-slate-700 mb-2">{tx.editor}</div>
            <textarea
              value={currentMarkdown}
              onChange={(e) => handleDraftChange(e.target.value)}
              rows={22}
              className="w-full flex-1 font-mono text-xs leading-relaxed p-3 bg-slate-50 border border-slate-200 rounded-lg text-tinta focus:outline-none focus:ring-2 focus:ring-sinapse"
            />
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 overflow-y-auto max-h-[600px]">
            <div className="text-xs font-semibold text-slate-700 mb-3 pb-2 border-b border-slate-200">
              {tx.preview}
            </div>
            <div className="reading-prose text-sm">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{currentMarkdown}</ReactMarkdown>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

