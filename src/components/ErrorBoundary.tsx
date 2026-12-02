import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

const TEXT = {
  pt: {
    unexpected: 'Ocorreu um erro inesperado na aplicação.',
    permission: (op: string, path: string, err: string) => `Falha de permissão ou rede (${op} em ${path}): ${err}`,
    operation: 'operação',
    database: 'banco',
    heading: 'Erro de Execução ou Acesso ao Banco',
    reload: 'Recarregar Aplicação',
  },
  es: {
    unexpected: 'Ocurrió un error inesperado en la aplicación.',
    permission: (op: string, path: string, err: string) => `Fallo de permisos o de red (${op} en ${path}): ${err}`,
    operation: 'operación',
    database: 'base de datos',
    heading: 'Error de ejecución o de acceso a la base de datos',
    reload: 'Recargar la aplicación',
  },
};

const currentText = () =>
  typeof document !== 'undefined' && document.documentElement.lang.startsWith('es') ? TEXT.es : TEXT.pt;

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    const tx = currentText();
    let readable = error.message || tx.unexpected;
    try {
      const parsed = JSON.parse(readable) as { error?: string; path?: string; operationType?: string };
      if (parsed && typeof parsed === 'object' && parsed.error) {
        readable = tx.permission(parsed.operationType ?? tx.operation, parsed.path ?? tx.database, parsed.error);
      }
    } catch {
      // plain string error message
    }
    return { hasError: true, message: readable };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      const tx = currentText();
      return (
        <div className="min-h-screen bg-papel flex items-center justify-center px-6">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-700">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="text-base font-semibold">{tx.heading}</h1>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-tinta text-white rounded-lg hover:bg-tinta-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{tx.reload}</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
