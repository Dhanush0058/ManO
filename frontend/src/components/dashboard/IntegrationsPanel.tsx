import { useEffect, useState } from 'react';
import { Blocks, RefreshCw, CheckCircle2, Link2, Database } from 'lucide-react';
import {
  fetchIntegrations,
  fetchSapStatus,
  triggerSapSync,
  triggerSeed,
  type IntegrationItem,
  type SapStatus,
  type SapSyncResult,
} from '../../lib/api';

export function IntegrationsPanel() {
  const [items, setItems] = useState<IntegrationItem[]>([]);
  const [sapStatus, setSapStatus] = useState<SapStatus | null>(null);
  const [sapSyncResult, setSapSyncResult] = useState<SapSyncResult | null>(null);
  const [sapTab, setSapTab] = useState<'po' | 'bp' | 'payload'>('payload');
  const [sapSyncing, setSapSyncing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = () => {
    fetchIntegrations().then(setItems).catch(console.error);
    fetchSapStatus().then(setSapStatus).catch(console.error);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    setMessage(null);
    try {
      await triggerSeed();
      setMessage('Successfully synchronized with all operational sources.');
      load();
    } catch {
      setMessage('Synchronization failed. Check backend database logs.');
    } finally {
      setSyncing(false);
    }
  };

  const handleSapSync = async () => {
    setSapSyncing(true);
    setMessage(null);
    try {
      const res = await triggerSapSync();
      setSapSyncResult(res);
      setSapStatus(res.connection);
      setMessage(
        `SAP ERP Sync complete (${res.sap_document_ref}): ${res.counts.journal_entries} JournalEntries, ${res.counts.business_partners} BusinessPartners, ${res.counts.purchase_orders} PurchaseOrders.`
      );
    } catch {
      setMessage('SAP sync failed. Make sure the backend server is running.');
    } finally {
      setSapSyncing(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col p-6 overflow-y-auto space-y-6 bg-transparent z-10">
      <div className="shrink-0 flex items-center justify-between border-b border-[#F3E4D7] pb-4">
        <div>
          <h1 className="text-xl font-bold text-[#1F2937] tracking-wide">Workspace Integrations</h1>
          <p className="text-xs text-[#6B7280] mt-1">Connect your startup&apos;s external operational tools and databases.</p>
        </div>
        <button
          onClick={handleSync}
          disabled={syncing}
          className="flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] bg-[#FFF7ED] border border-[#FDBA74] rounded-lg px-4 py-2 hover:bg-[#FFEDD5] active:scale-[0.96] transition-all duration-150 disabled:opacity-50"
        >
          <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
          Sync All Now
        </button>
      </div>

      {message && (
        <div className="shrink-0 px-4 py-3 bg-[#FFF7ED] border border-[#FDBA74] text-xs font-medium text-[#9A3412] rounded-xl flex items-center justify-between">
          <span>{message}</span>
          <button
            onClick={() => setMessage(null)}
            className="text-[#C2410C] hover:text-[#9A3412] font-bold ml-4"
          >
            ✕
          </button>
        </div>
      )}

      {sapSyncResult && (
        <div className="shrink-0 bg-white rounded-2xl border border-[#FDBA74] shadow-sm overflow-hidden">
          <div className="px-5 py-4 bg-[#FFF7ED] border-b border-[#F3E4D7] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-[#1F2937]">
                  SAP S/4HANA Live ERP Data
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFEDD5] text-[#C2410C] border border-[#FED7AA]">
                  {sapSyncResult.sap_document_ref}
                </span>
              </div>
              <p className="text-[11px] text-[#6B7280] mt-0.5">
                {sapSyncResult.connection.mode} • {sapSyncResult.live_sap?.live_purchase_orders.length ?? 0} Live POs &{' '}
                {sapSyncResult.live_sap?.live_business_partners.length ?? 0} Live Partners fetched from SAP
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'po', label: 'SAP Purchase Orders' },
                  { id: 'bp', label: 'SAP Business Partners' },
                  { id: 'payload', label: 'Journal Entries (Synced)' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSapTab(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                    sapTab === t.id
                      ? 'bg-[#F97316] text-white border-[#F97316]'
                      : 'bg-white text-[#4B5563] border-[#F3E4D7] hover:border-[#FB923C]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4">
            {sapTab === 'po' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-[#1F2937]">
                  <thead>
                    <tr className="border-b border-[#F3E4D7] text-[11px] uppercase tracking-wider text-[#6B7280]">
                      <th className="py-2.5 pr-4 font-semibold">PO Number</th>
                      <th className="py-2.5 pr-4 font-semibold">Order Type</th>
                      <th className="py-2.5 pr-4 font-semibold">Company Code</th>
                      <th className="py-2.5 pr-4 font-semibold">Supplier ID</th>
                      <th className="py-2.5 font-semibold">Currency</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(sapSyncResult.live_sap?.live_purchase_orders || []).map((po) => (
                      <tr key={po.PurchaseOrder} className="border-b border-[#FFF2E6] hover:bg-[#FFF9F4]">
                        <td className="py-2.5 pr-4 font-mono font-bold text-[#C2410C]">{po.PurchaseOrder}</td>
                        <td className="py-2.5 pr-4">{po.PurchaseOrderType}</td>
                        <td className="py-2.5 pr-4">{po.CompanyCode}</td>
                        <td className="py-2.5 pr-4 font-mono">{po.Supplier}</td>
                        <td className="py-2.5 font-semibold">{po.Currency}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {sapTab === 'bp' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-[#1F2937]">
                  <thead>
                    <tr className="border-b border-[#F3E4D7] text-[11px] uppercase tracking-wider text-[#6B7280]">
                      <th className="py-2.5 pr-4 font-semibold">Partner ID</th>
                      <th className="py-2.5 pr-4 font-semibold">Full Name</th>
                      <th className="py-2.5 font-semibold">Category</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(sapSyncResult.live_sap?.live_business_partners || []).map((bp) => (
                      <tr key={bp.BusinessPartner} className="border-b border-[#FFF2E6] hover:bg-[#FFF9F4]">
                        <td className="py-2.5 pr-4 font-mono font-bold text-[#C2410C]">{bp.BusinessPartner}</td>
                        <td className="py-2.5 pr-4 font-medium">{bp.FullName}</td>
                        <td className="py-2.5">{bp.Category}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {sapTab === 'payload' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-[#1F2937]">
                  <thead>
                    <tr className="border-b border-[#F3E4D7] text-[11px] uppercase tracking-wider text-[#6B7280]">
                      <th className="py-2.5 pr-4 font-semibold">Doc ID</th>
                      <th className="py-2.5 pr-4 font-semibold">Posting Date</th>
                      <th className="py-2.5 pr-4 font-semibold">Description</th>
                      <th className="py-2.5 pr-4 font-semibold">Amount</th>
                      <th className="py-2.5 font-semibold">Dr/Cr</th>
                    </tr>
                  </thead>
                  <tbody>
                    {((sapSyncResult.sample_payloads?.JournalEntry || []) as Array<Record<string, string | number>>).map((je, i) => (
                      <tr key={i} className="border-b border-[#FFF2E6] hover:bg-[#FFF9F4]">
                        <td className="py-2.5 pr-4 font-mono font-bold text-[#C2410C]">JE-{je.SourceRecordId}</td>
                        <td className="py-2.5 pr-4">{String(je.PostingDate || '').slice(0, 10)}</td>
                        <td className="py-2.5 pr-4">{String(je.DocumentHeaderText || '')}</td>
                        <td className="py-2.5 pr-4 font-semibold">₹{String(je.AmountInTransactionCurrency || '0')}</td>
                        <td className="py-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${je.DebitCreditCode === 'S' ? 'bg-emerald-50 text-emerald-700' : 'bg-orange-50 text-orange-700'}`}>
                            {je.DebitCreditCode === 'S' ? 'Credit (In)' : 'Debit (Out)'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="shrink-0 grid grid-cols-3 gap-4">
        {/* Live SAP S/4HANA Cloud ERP Card */}
        <div className="glass-panel p-5 rounded-2xl border border-white/5 flex flex-col justify-between h-40">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${sapStatus?.connected ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-amber-500/10 border border-amber-500/20'}`}>
                <Database size={16} className={sapStatus?.connected ? 'text-emerald-400' : 'text-amber-400'} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">SAP S/4HANA ERP</h3>
                <p className="text-[10px] text-gray-500">OData v4 / Business Partner</p>
              </div>
            </div>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${sapStatus?.connected ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-amber-400 bg-amber-500/10 border-amber-500/20'}`}>
              {sapStatus?.connected ? 'Connected' : 'Sandbox / Local'}
            </span>
          </div>

          <div className="pt-4 border-t border-white/5 flex items-center justify-between text-[11px] text-gray-400">
            <span className="truncate max-w-[140px]" title={sapStatus?.mode || 'Checking SAP...'}>
              {sapStatus?.sample_partner?.BusinessPartnerFullName || sapStatus?.mode || 'Checking SAP...'}
            </span>
            <button
              onClick={handleSapSync}
              disabled={sapSyncing}
              className="flex items-center gap-1 text-orange-500 hover:text-orange-400 font-semibold disabled:opacity-50"
            >
              <RefreshCw size={12} className={sapSyncing ? 'animate-spin' : ''} />
              {sapSyncing ? 'Syncing...' : 'Sync with SAP'}
            </button>
          </div>
        </div>

        {items.map((item) => {
          const isConnected = item.status === 'Connected';
          return (
            <div key={item.name} className="glass-panel p-5 rounded-2xl border border-white/5 flex flex-col justify-between h-40">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isConnected ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-gray-800 border border-white/5'}`}>
                    <Blocks size={16} className={isConnected ? 'text-emerald-400' : 'text-gray-400'} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{item.name}</h3>
                    <p className="text-[10px] text-gray-500">Adapter Integration</p>
                  </div>
                </div>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${isConnected ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-gray-400 bg-gray-500/10 border-gray-500/20'}`}>
                  {item.status}
                </span>
              </div>

              <div className="pt-4 border-t border-white/5 flex items-center justify-between text-[11px] text-gray-400">
                <span>Sync: {item.last_sync}</span>
                {item.name === 'AI Calling Agent' ? (
                  <button className="flex items-center gap-1 text-sky-400 hover:text-sky-300 font-semibold">
                    <Link2 size={12} />
                    Connect
                  </button>
                ) : (
                  <div className="flex items-center gap-1 text-emerald-400 font-semibold">
                    <CheckCircle2 size={12} />
                    Active
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
