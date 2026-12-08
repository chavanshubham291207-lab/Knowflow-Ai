import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Cpu,
  Loader2,
  Palette,
  Plug,
  Shield,
  User,
  X,
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { useTheme } from '../context/ThemeContext';
import {
  fetchSettings,
  saveAIPreferences,
  saveAppearanceSettings,
  saveProfileSettings,
  saveWorkspaceSettings,
  testGeminiIntegration,
} from '../services/settingsApi';
import { GeminiTestResult, WorkspaceSettings } from '../types/settings';

type SettingsTab =
  | 'profile'
  | 'workspace'
  | 'ai'
  | 'integrations'
  | 'security'
  | 'appearance';

const TABS: { id: SettingsTab; label: string; icon: typeof User }[] = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'workspace', label: 'Workspace', icon: Building2 },
  { id: 'ai', label: 'AI Preferences', icon: Cpu },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'appearance', label: 'Appearance', icon: Palette },
];

export function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [settings, setSettings] = useState<WorkspaceSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingGemini, setTestingGemini] = useState(false);
  const [geminiTestResult, setGeminiTestResult] = useState<GeminiTestResult | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [workspaceDescription, setWorkspaceDescription] = useState('');
  const [aiModel, setAiModel] = useState('gemini-3.5-flash-lite');
  const [temperature, setTemperature] = useState(0.7);
  const [responseStyle, setResponseStyle] = useState('balanced');
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    let cancelled = false;
    fetchSettings()
      .then((data) => {
        if (cancelled) return;
        setSettings(data);
        setDisplayName(data.display_name);
        setEmail(data.email);
        setWorkspaceName(data.workspace_name);
        setWorkspaceDescription(data.workspace_description);
        setAiModel(data.ai_model);
        setTemperature(data.temperature);
        setResponseStyle(data.response_style);
        const resolvedTheme = data.theme === 'light' ? 'light' : 'dark';
        setTheme(resolvedTheme);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load settings.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError('Display name is required.');
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await saveProfileSettings({ display_name: displayName, email });
      setSettings(updated);
      setNotice('Profile settings saved.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveWorkspace = async (e: FormEvent) => {
    e.preventDefault();
    if (!workspaceName.trim()) {
      setError('Workspace name is required.');
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await saveWorkspaceSettings({
        workspace_name: workspaceName,
        workspace_description: workspaceDescription,
      });
      setSettings(updated);
      setNotice('Workspace settings saved.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save workspace.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAI = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await saveAIPreferences({
        ai_model: aiModel,
        temperature,
        response_style: responseStyle,
      });
      setSettings(updated);
      setNotice('AI preferences saved.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save AI preferences.');
    } finally {
      setSaving(false);
    }
  };

  const handleThemeChange = async (nextTheme: 'dark' | 'light') => {
    setTheme(nextTheme);
    setError(null);
    setNotice(null);
    try {
      const updated = await saveAppearanceSettings({ theme: nextTheme });
      setSettings(updated);
      setNotice(`Theme updated to ${nextTheme} mode.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save theme preference.');
    }
  };

  const handleTestGemini = async () => {
    setTestingGemini(true);
    setGeminiTestResult(null);
    setError(null);
    try {
      const result = await testGeminiIntegration();
      setGeminiTestResult(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Connection test failed.');
    } finally {
      setTestingGemini(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-on-surface-variant gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-primary" />
        <span>Loading settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-headline text-2xl sm:text-3xl font-semibold text-on-surface">
          Settings
        </h1>
        <p className="text-sm text-on-surface-variant mt-1">
          Manage your profile, workspace, AI preferences, integrations, and appearance.
        </p>
      </div>

      {notice ? (
        <div className="rounded-md border border-success/40 bg-success-container/30 px-4 py-3 flex items-center justify-between gap-2 text-xs text-success">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss notice">
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-md border border-error/40 bg-error-container/30 px-4 py-3 flex items-center justify-between gap-2 text-xs text-error"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)} aria-label="Dismiss error">
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-6">
        {/* Settings Navigation */}
        <nav
          aria-label="Settings sections"
          className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0"
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setNotice(null);
                  setError(null);
                }}
                className={`flex items-center gap-2.5 px-3 py-2 rounded text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-primary-container/60 text-on-primary-container border border-primary/30'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Settings Content Panel */}
        <div className="rounded-lg border border-outline-variant bg-surface-container p-5 sm:p-6">
          {activeTab === 'profile' ? (
            <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-4 max-w-lg">
              <h2 className="font-headline text-lg font-semibold text-on-surface">Profile</h2>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-on-surface-variant">
                  Display Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                  className="w-full rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-on-surface-variant">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded bg-primary-container text-on-primary-container text-sm font-medium hover:opacity-90 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          ) : null}

          {activeTab === 'workspace' ? (
            <form onSubmit={(e) => void handleSaveWorkspace(e)} className="space-y-4 max-w-lg">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-lg font-semibold text-on-surface">Workspace</h2>
                <StatusBadge label={`Role: ${settings?.workspace_role ?? 'owner'}`} tone="neutral" />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-on-surface-variant">
                  Workspace Name
                </label>
                <input
                  type="text"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  required
                  className="w-full rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-on-surface-variant">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={workspaceDescription}
                  onChange={(e) => setWorkspaceDescription(e.target.value)}
                  placeholder="Describe this workspace..."
                  className="w-full rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded bg-primary-container text-on-primary-container text-sm font-medium hover:opacity-90 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Workspace'}
              </button>
            </form>
          ) : null}

          {activeTab === 'ai' ? (
            <form onSubmit={(e) => void handleSaveAI(e)} className="space-y-4 max-w-lg">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                AI Preferences
              </h2>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-on-surface-variant">
                  Default Model
                </label>
                <select
                  value={aiModel}
                  onChange={(e) => setAiModel(e.target.value)}
                  className="w-full rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                >
                  {(settings?.supported_models ?? ['gemini-3.5-flash-lite']).map((model) => (
                    <option key={model} value={model}>
                      {model}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-on-surface-variant">
                  Temperature ({temperature.toFixed(1)})
                </label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.1}
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-on-surface-variant">
                  Response Style
                </label>
                <select
                  value={responseStyle}
                  onChange={(e) => setResponseStyle(e.target.value)}
                  className="w-full rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                >
                  <option value="concise">Concise</option>
                  <option value="balanced">Balanced</option>
                  <option value="detailed">Detailed</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded bg-primary-container text-on-primary-container text-sm font-medium hover:opacity-90 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save AI Preferences'}
              </button>
            </form>
          ) : null}

          {activeTab === 'integrations' ? (
            <div className="space-y-4 max-w-lg">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Integrations
              </h2>
              <div className="rounded-md border border-outline-variant bg-surface-container-low p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-on-surface">Google Gemini</p>
                    <p className="text-xs text-on-surface-variant">
                      Managed via backend environment variables
                    </p>
                  </div>
                  <StatusBadge
                    label={settings?.gemini_integration.configured ? 'Configured' : 'Not Configured'}
                    tone={settings?.gemini_integration.configured ? 'success' : 'error'}
                  />
                </div>
                <div className="text-xs text-on-surface-variant font-mono space-y-1">
                  <p>Chat Model: {settings?.gemini_integration.model}</p>
                  <p>Embedding Model: {settings?.gemini_integration.embedding_model}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleTestGemini()}
                  disabled={testingGemini}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-surface-container border border-outline-variant text-xs font-medium text-on-surface hover:bg-surface-container-high disabled:opacity-50"
                >
                  {testingGemini ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>Test Connection</span>
                </button>
                {geminiTestResult ? (
                  <p
                    className={`text-xs ${
                      geminiTestResult.ok ? 'text-success' : 'text-error'
                    }`}
                  >
                    {geminiTestResult.message}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {activeTab === 'security' ? (
            <div className="space-y-3 max-w-lg">
              <h2 className="font-headline text-lg font-semibold text-on-surface">Security</h2>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                User authentication, password management, and session controls are not yet enabled
                in this milestone. Workspace access is currently scoped to the default workspace.
              </p>
            </div>
          ) : null}

          {activeTab === 'appearance' ? (
            <div className="space-y-4 max-w-lg">
              <h2 className="font-headline text-lg font-semibold text-on-surface">Appearance</h2>
              <p className="text-xs text-on-surface-variant">
                Choose your interface theme. Preference is saved to PostgreSQL.
              </p>
              <div className="flex items-center gap-3">
                {(['dark', 'light'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => void handleThemeChange(mode)}
                    className={`px-4 py-2 rounded border text-sm font-medium capitalize transition-colors ${
                      theme === mode
                        ? 'bg-primary-container text-on-primary-container border-primary/40'
                        : 'bg-surface-container-low text-on-surface-variant border-outline-variant hover:text-on-surface'
                    }`}
                  >
                    {mode} Mode
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
