import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Database,
  Download,
  FileCode,
  Layers,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Table as TableIcon,
  Terminal,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import {
  fetchSqliteDetails,
  fetchSqliteTables,
  getSqliteDownloadUrl,
  runSqliteQuery,
  runSqliteVacuum,
} from '../services/sqliteClient';
import type {
  SqliteDetailedStatus,
  SqliteQueryResult,
  SqliteTableInfo,
} from '../types';
import { tr } from '../utils/i18n';

const PRESET_QUERIES = [
  {
    label: 'Derniers enregistrements',
    labelEn: 'Latest Recordings',
    sql: 'SELECT id, title, file_name, duration_seconds, file_size_mb, sync_status FROM recordings ORDER BY id DESC LIMIT 10;',
  },
  {
    label: 'Statut de sync audio',
    labelEn: 'Audio Sync Status Stats',
    sql: 'SELECT sync_status, COUNT(*) AS count, ROUND(SUM(file_size_mb), 2) AS total_mb FROM recordings GROUP BY sync_status;',
  },
  {
    label: 'Répertoire contacts',
    labelEn: 'Contacts Directory',
    sql: 'SELECT id, first_name, last_name, phone_number, email, is_starred FROM contacts ORDER BY id ASC LIMIT 15;',
  },
  {
    label: 'Macros par catégorie',
    labelEn: 'Macros by Category',
    sql: 'SELECT category, COUNT(*) AS total_macros FROM macros GROUP BY category ORDER BY total_macros DESC;',
  },
  {
    label: 'Journaux sync récents',
    labelEn: 'Recent Sync Logs',
    sql: "SELECT id, command_executed, status, bytes_transferred, datetime(timestamp/1000, 'unixepoch') AS log_date FROM sync_logs ORDER BY timestamp DESC LIMIT 15;",
  },
  {
    label: 'Paramètres application',
    labelEn: 'App Settings Table',
    sql: "SELECT key, value_json, datetime(updated_at/1000, 'unixepoch') AS updated_at FROM app_settings ORDER BY key ASC;",
  },
  {
    label: 'Structure table recordings',
    labelEn: 'PRAGMA table_info(recordings)',
    sql: "PRAGMA table_info('recordings');",
  },
  {
    label: 'Infos moteur SQLite',
    labelEn: 'PRAGMA compile_options',
    sql: 'PRAGMA compile_options;',
  },
];

export const SqliteDatabaseScreen: React.FC = () => {
  const { appLanguage, showToast, refreshSqliteStatus } = useAudioSync();

  const [details, setDetails] = useState<SqliteDetailedStatus | null>(null);
  const [tables, setTables] = useState<SqliteTableInfo[]>([]);
  const [selectedTable, setSelectedTable] = useState<string>('recordings');
  const [loading, setLoading] = useState(false);
  const [vacuuming, setVacuuming] = useState(false);

  // SQL Query Console State
  const [queryInput, setQueryInput] = useState<string>(
    'SELECT id, title, duration_seconds, file_size_mb, sync_status FROM recordings ORDER BY id DESC LIMIT 10;'
  );
  const [queryResult, setQueryResult] = useState<SqliteQueryResult | null>(null);
  const [runningQuery, setRunningQuery] = useState(false);
  const [resultViewMode, setResultViewMode] = useState<'table' | 'json'>('table');
  const [tableSearchFilter, setTableSearchFilter] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [detailRes, tableRes] = await Promise.all([
        fetchSqliteDetails(),
        fetchSqliteTables(),
      ]);
      if (detailRes) setDetails(detailRes);
      if (tableRes) setTables(tableRes);
      await refreshSqliteStatus();
    } catch {
      showToast(
        tr(
          appLanguage,
          'Erreur lors du chargement des métadonnées SQLite3.',
          'Error loading SQLite3 metadata.'
        ),
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [appLanguage, refreshSqliteStatus, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExecuteQuery = async (sqlToRun?: string) => {
    const sql = (sqlToRun ?? queryInput).trim();
    if (!sql) return;
    setRunningQuery(true);
    try {
      const res = await runSqliteQuery(sql);
      if (res) {
        setQueryResult(res);
        if (res.error) {
          showToast(res.error, 'error');
        } else {
          showToast(
            tr(
              appLanguage,
              `Requête exécutée en ${res.executionTimeMs} ms (${res.rowCount} lignes).`,
              `Query executed in ${res.executionTimeMs} ms (${res.rowCount} rows).`
            ),
            'success'
          );
        }
      }
    } catch {
      showToast(
        tr(
          appLanguage,
          "Erreur d'exécution de la requête SQL.",
          'SQL query execution failed.'
        ),
        'error'
      );
    } finally {
      setRunningQuery(false);
    }
  };

  const handleVacuum = async () => {
    setVacuuming(true);
    try {
      const updated = await runSqliteVacuum();
      if (updated) {
        setDetails(updated);
        showToast(
          tr(
            appLanguage,
            `VACUUM exécuté avec succès. Taille actuelle : ${updated.fileSizeFormatted}.`,
            `VACUUM completed successfully. Current size: ${updated.fileSizeFormatted}.`
          ),
          'success'
        );
        loadData();
      }
    } catch {
      showToast(
        tr(appLanguage, 'Échec du VACUUM SQLite3.', 'SQLite3 VACUUM failed.'),
        'error'
      );
    } finally {
      setVacuuming(false);
    }
  };

  const handleCopyResultsJson = () => {
    if (!queryResult) return;
    navigator.clipboard.writeText(JSON.stringify(queryResult.rows, null, 2));
    showToast(
      tr(
        appLanguage,
        'Résultats copiés dans le presse-papiers (JSON).',
        'Results copied to clipboard (JSON).'
      ),
      'info'
    );
  };

  const handleCopyResultsCsv = () => {
    if (!queryResult || queryResult.rows.length === 0) return;
    const cols = queryResult.columns;
    const header = cols.join(',');
    const rows = queryResult.rows.map((r) =>
      cols
        .map((c) => {
          const val = r[c];
          if (val === null || val === undefined) return '';
          const s = String(val).replace(/"/g, '""');
          return s.includes(',') || s.includes('\n') ? `"${s}"` : s;
        })
        .join(',')
    );
    const csv = [header, ...rows].join('\n');
    navigator.clipboard.writeText(csv);
    showToast(
      tr(
        appLanguage,
        'Résultats copiés au format CSV.',
        'Results copied as CSV format.'
      ),
      'info'
    );
  };

  const activeTableInfo = tables.find((t) => t.name === selectedTable);
  const totalRowsCount = tables.reduce((sum, t) => sum + t.rowCount, 0);

  const filteredColumns = (activeTableInfo?.columns || []).filter(
    (c) =>
      c.name.toLowerCase().includes(tableSearchFilter.toLowerCase()) ||
      c.type.toLowerCase().includes(tableSearchFilter.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Banner & Title Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shadow-inner">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                  {tr(
                    appLanguage,
                    'Studio Base de Données SQLite3',
                    'SQLite3 Database Studio'
                  )}
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                  WAL ACTIVE
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                  {details?.version ? `v${details.version}` : 'v3.x'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {tr(
                  appLanguage,
                  'Moteur relationnel persistant better-sqlite3 avec WAL mode, synchronisation native des enregistrements, contacts et macros.',
                  'Persistent better-sqlite3 relational engine with WAL mode, native sync for recordings, contacts, and macros.'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{tr(appLanguage, 'Actualiser', 'Refresh')}</span>
            </button>

            <button
              type="button"
              onClick={handleVacuum}
              disabled={vacuuming}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-500/35 bg-amber-500/10 text-xs font-bold text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 transition"
              title="Exécute VACUUM et checkpoint du journal WAL pour compacter la base"
            >
              <Wrench className={`w-3.5 h-3.5 ${vacuuming ? 'animate-spin' : ''}`} />
              <span>{tr(appLanguage, 'Exécuter VACUUM', 'Run VACUUM')}</span>
            </button>

            <a
              href={getSqliteDownloadUrl()}
              download="audio_sync_hub.sqlite3"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-md shadow-amber-500/20 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{tr(appLanguage, 'Télécharger .sqlite3', 'Download .sqlite3')}</span>
            </a>
          </div>
        </div>

        {/* Detailed Metrics Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
            <span className="text-[10px] font-mono uppercase text-slate-400 block font-semibold">
              {tr(appLanguage, 'Moteur & Lib', 'Engine & Lib')}
            </span>
            <span className="font-mono font-bold text-slate-800 dark:text-slate-200 mt-0.5 block truncate">
              better-sqlite3
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
            <span className="text-[10px] font-mono uppercase text-slate-400 block font-semibold">
              {tr(appLanguage, 'Taille Fichier', 'File Size')}
            </span>
            <span className="font-mono font-bold text-amber-600 dark:text-amber-400 mt-0.5 block">
              {details?.fileSizeFormatted || 'Calcul...'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
            <span className="text-[10px] font-mono uppercase text-slate-400 block font-semibold">
              {tr(appLanguage, 'Mode Journal', 'Journal Mode')}
            </span>
            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
              {details?.journalMode || 'WAL'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
            <span className="text-[10px] font-mono uppercase text-slate-400 block font-semibold">
              {tr(appLanguage, 'Taille Page', 'Page Size')}
            </span>
            <span className="font-mono font-bold text-slate-800 dark:text-slate-200 mt-0.5 block">
              {details?.pageSize ? `${details.pageSize} B (${details.pageCount} p)` : '4096 B'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
            <span className="text-[10px] font-mono uppercase text-slate-400 block font-semibold">
              {tr(appLanguage, 'Total Tables', 'Total Tables')}
            </span>
            <span className="font-mono font-bold text-slate-800 dark:text-slate-200 mt-0.5 block">
              {tables.length} tables
            </span>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
            <span className="text-[10px] font-mono uppercase text-slate-400 block font-semibold">
              {tr(appLanguage, 'Total Lignes', 'Total Rows')}
            </span>
            <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400 mt-0.5 block">
              {totalRowsCount} records
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid: Tables Explorer & Schema */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Table Navigation */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <TableIcon className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {tr(appLanguage, 'Tables SQLite3', 'SQLite3 Tables')}
                </h3>
              </div>
              <span className="text-[11px] font-mono font-bold text-slate-500">
                {tables.length}
              </span>
            </div>

            <div className="space-y-1.5 mt-3">
              {tables.map((table) => {
                const isSelected = table.name === selectedTable;
                return (
                  <button
                    key={table.name}
                    type="button"
                    onClick={() => {
                      setSelectedTable(table.name);
                      const sampleQuery = `SELECT * FROM ${table.name} LIMIT 15;`;
                      setQueryInput(sampleQuery);
                      handleExecuteQuery(sampleQuery);
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-xl text-left transition-all ${
                      isSelected
                        ? 'bg-amber-500/10 border border-amber-500/40 text-amber-600 dark:text-amber-400 font-bold'
                        : 'border border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Layers className="w-4 h-4 shrink-0 text-slate-400" />
                      <span className="truncate font-mono text-xs">{table.name}</span>
                    </div>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                        isSelected
                          ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300 font-bold'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      }`}
                    >
                      {table.rowCount} {tr(appLanguage, 'lignes', 'rows')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Query Templates */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Terminal className="w-4 h-4 text-cyan-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {tr(appLanguage, 'Requêtes Prédéfinies', 'Preset Queries')}
              </h3>
            </div>

            <div className="space-y-1.5 mt-3">
              {PRESET_QUERIES.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setQueryInput(preset.sql);
                    handleExecuteQuery(preset.sql);
                  }}
                  className="w-full text-left p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-cyan-500/40 hover:bg-cyan-500/5 text-xs text-slate-700 dark:text-slate-300 transition-colors"
                >
                  <div className="font-semibold text-slate-900 dark:text-slate-200">
                    {tr(appLanguage, preset.label, preset.labelEn)}
                  </div>
                  <div className="font-mono text-[10px] text-slate-500 truncate mt-0.5">
                    {preset.sql}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Table Schema & SQL Query Runner */}
        <div className="lg:col-span-8 space-y-6">
          {/* Active Table Schema Card */}
          {activeTableInfo && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 font-mono">
                    {activeTableInfo.name}
                  </h3>
                  <span className="text-xs font-mono text-slate-500">
                    ({activeTableInfo.columns.length} {tr(appLanguage, 'colonnes', 'columns')} • {activeTableInfo.rowCount} {tr(appLanguage, 'enregistrements', 'records')})
                  </span>
                </div>

                <div className="relative w-48">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={tableSearchFilter}
                    onChange={(e) => setTableSearchFilter(e.target.value)}
                    placeholder={tr(appLanguage, 'Filtrer colonnes...', 'Filter columns...')}
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Schema Table */}
              <div className="overflow-x-auto mt-3">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-400 uppercase">
                      <th className="py-2 px-3">#</th>
                      <th className="py-2 px-3">{tr(appLanguage, 'Colonne', 'Column')}</th>
                      <th className="py-2 px-3">{tr(appLanguage, 'Type', 'Type')}</th>
                      <th className="py-2 px-3">{tr(appLanguage, 'Clé', 'Key')}</th>
                      <th className="py-2 px-3">Nullable</th>
                      <th className="py-2 px-3">{tr(appLanguage, 'Défaut', 'Default')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {filteredColumns.map((col) => (
                      <tr key={col.cid} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                        <td className="py-2 px-3 text-slate-400">{col.cid}</td>
                        <td className="py-2 px-3 font-bold text-slate-900 dark:text-slate-100">
                          {col.name}
                        </td>
                        <td className="py-2 px-3">
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-[10px]">
                            {col.type || 'ANY'}
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          {col.pk > 0 ? (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-bold">
                              PRIMARY KEY #{col.pk}
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="py-2 px-3">
                          {col.notnull === 1 ? (
                            <span className="text-rose-500 font-semibold">NOT NULL</span>
                          ) : (
                            <span className="text-slate-400">NULL</span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-slate-500">
                          {col.dflt_value ?? 'NULL'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Interactive SQL Console */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Code2 className="w-5 h-5 text-amber-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {tr(appLanguage, 'Console SQL Interactive', 'Interactive SQL Console')}
                </h3>
              </div>
              <span className="text-[11px] font-mono text-slate-500">
                {tr(
                  appLanguage,
                  'Requêtes SELECT, PRAGMA et EXPLAIN autorisées (lecture sécurisée)',
                  'SELECT, PRAGMA, and EXPLAIN queries supported (safe read)'
                )}
              </span>
            </div>

            {/* SQL Input Area */}
            <div className="relative">
              <textarea
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleExecuteQuery();
                  }
                }}
                rows={4}
                placeholder="SELECT * FROM recordings LIMIT 10;"
                className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-950 text-emerald-400 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-inner"
              />
            </div>

            {/* Run Button & Shortcuts Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] font-mono text-slate-400">
                {tr(appLanguage, 'Raccourci : Ctrl + Entrée pour exécuter', 'Shortcut: Ctrl + Enter to run')}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQueryInput('')}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  {tr(appLanguage, 'Effacer', 'Clear')}
                </button>

                <button
                  type="button"
                  onClick={() => handleExecuteQuery()}
                  disabled={runningQuery}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-md shadow-amber-500/20 transition"
                >
                  <Play className={`w-3.5 h-3.5 ${runningQuery ? 'animate-spin' : ''}`} />
                  <span>
                    {runningQuery
                      ? tr(appLanguage, 'Exécution...', 'Executing...')
                      : tr(appLanguage, 'Exécuter SQL', 'Run SQL')}
                  </span>
                </button>
              </div>
            </div>

            {/* Query Results Panel */}
            {queryResult && (
              <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {tr(appLanguage, 'Résultats :', 'Results:')}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                      {queryResult.rowCount} {tr(appLanguage, 'lignes', 'rows')}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                      {queryResult.executionTimeMs} ms
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-800 p-0.5 text-xs bg-slate-50 dark:bg-slate-950">
                      <button
                        type="button"
                        onClick={() => setResultViewMode('table')}
                        className={`px-2.5 py-1 rounded font-semibold ${
                          resultViewMode === 'table'
                            ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        {tr(appLanguage, 'Tableau', 'Table')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setResultViewMode('json')}
                        className={`px-2.5 py-1 rounded font-semibold ${
                          resultViewMode === 'json'
                            ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        JSON
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyResultsCsv}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Copier au format CSV"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>CSV</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyResultsJson}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Copier au format JSON"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>JSON</span>
                    </button>
                  </div>
                </div>

                {queryResult.error ? (
                  <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-mono flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block font-bold">
                        {tr(appLanguage, 'Erreur SQL SQLite3 :', 'SQLite3 SQL Error:')}
                      </strong>
                      <span>{queryResult.error}</span>
                    </div>
                  </div>
                ) : resultViewMode === 'table' ? (
                  <div className="overflow-x-auto max-h-96 border border-slate-200 dark:border-slate-800 rounded-xl">
                    {queryResult.rows.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400 font-mono">
                        {tr(
                          appLanguage,
                          'Aucune ligne renvoyée par la requête.',
                          'Query returned 0 rows.'
                        )}
                      </div>
                    ) : (
                      <table className="w-full text-left text-xs font-mono">
                        <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 z-10">
                          <tr className="border-b border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400">
                            <th className="py-2.5 px-3">#</th>
                            {queryResult.columns.map((col) => (
                              <th key={col} className="py-2.5 px-3 font-bold whitespace-nowrap">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {queryResult.rows.map((row, rIdx) => (
                            <tr
                              key={rIdx}
                              className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                            >
                              <td className="py-2 px-3 text-slate-400 select-none">
                                {rIdx + 1}
                              </td>
                              {queryResult.columns.map((col) => {
                                const val = row[col];
                                const isNull = val === null || val === undefined;
                                return (
                                  <td
                                    key={col}
                                    className="py-2 px-3 whitespace-nowrap text-slate-800 dark:text-slate-200"
                                  >
                                    {isNull ? (
                                      <span className="text-slate-400 italic">NULL</span>
                                    ) : typeof val === 'object' ? (
                                      JSON.stringify(val)
                                    ) : (
                                      String(val)
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                ) : (
                  <pre className="p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-950 text-emerald-400 font-mono text-xs overflow-x-auto max-h-96">
                    {JSON.stringify(queryResult.rows, null, 2)}
                  </pre>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
