'use client';

import React, { useEffect, useState } from 'react';
import { Play, Plus, Trash2, Workflow } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { apiClient } from '@/lib/api';

interface EndpointRow {
  id: string;
  name: string;
  targetUrl: string;
  events: string[];
  isActive: boolean;
}

interface DeliveryRow {
  id: string;
  event: string;
  status: string;
  httpStatus?: number | null;
  errorMessage?: string | null;
  createdAt: string;
  endpoint: { name: string; targetUrl: string };
}

const AVAILABLE_EVENTS = [
  'order.created',
  'order.paid',
  'order.shipped',
  'order.cancelled',
  'order.refunded',
  'inventory.low_stock',
  'customer.registered',
  'contact.submitted',
];

export default function AdminAutomationsPage() {
  const [endpoints, setEndpoints] = useState<EndpointRow[]>([]);
  const [deliveries, setDeliveries] = useState<DeliveryRow[]>([]);
  const [name, setName] = useState('');
  const [targetUrl, setTargetUrl] = useState('http://localhost:5678/webhook/unruled-events');
  const [selectedEvents, setSelectedEvents] = useState<string[]>([
    'order.created',
    'order.paid',
    'inventory.low_stock',
  ]);
  const [msg, setMsg] = useState<string | null>(null);

  const loadAll = async () => {
    const [eps, dels] = await Promise.all([
      apiClient.get<EndpointRow[]>('/admin/n8n/endpoints', 'admin'),
      apiClient.get<DeliveryRow[]>('/admin/n8n/deliveries', 'admin'),
    ]);
    setEndpoints(eps || []);
    setDeliveries(dels || []);
  };

  useEffect(() => {
    loadAll().catch(() => undefined);
  }, []);

  const addEndpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post(
        '/admin/n8n/endpoints',
        { name, targetUrl, events: selectedEvents, isActive: true },
        'admin',
      );
      setName('');
      setMsg('n8n webhook endpoint connected');
      await loadAll();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Failed to save endpoint');
    }
  };

  const toggleEvent = (ev: string) => {
    setSelectedEvents((prev) =>
      prev.includes(ev) ? prev.filter((x) => x !== ev) : [...prev, ev],
    );
  };

  const triggerTest = async () => {
    await apiClient.post('/admin/n8n/test', { event: 'order.created' }, 'admin');
    setMsg('Test webhook payload dispatched to active n8n endpoints');
    await loadAll();
  };

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#151515]">n8n Workflow Automation Hub</h1>
          <p className="text-xs text-[#777777]">
            Signed HMAC-SHA256 outbound events + authenticated inbound courier/inventory callbacks.
          </p>
        </div>
        <button
          type="button"
          onClick={triggerTest}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#FF6B1A] text-white text-xs font-bold"
        >
          <Play className="w-3.5 h-3.5" /> Test n8n Webhook
        </button>
      </div>

      {msg && (
        <div className="p-3 rounded-2xl bg-[#FFF7F2] border border-[#FF6B1A]/30 text-xs font-semibold">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-3xl border border-[#EEEEEE] card-shadow p-6 space-y-4">
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <Workflow className="w-4 h-4 text-[#FF6B1A]" /> Connect n8n Webhook
          </h2>

          <form onSubmit={addEndpoint} className="space-y-3 text-xs">
            <input
              required
              placeholder="Workflow Name (e.g. WhatsApp Order Alerts)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F7F7]"
            />
            <input
              required
              placeholder="n8n Webhook URL (https://n8n.yourdomain.com/webhook/...)"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F7F7]"
            />
            <div>
              <p className="font-bold text-[#777777] mb-1.5">Subscribed Store Events</p>
              <div className="flex flex-wrap gap-1.5">
                {AVAILABLE_EVENTS.map((ev) => (
                  <button
                    key={ev}
                    type="button"
                    onClick={() => toggleEvent(ev)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      selectedEvents.includes(ev)
                        ? 'bg-[#151515] text-white'
                        : 'bg-[#F7F7F7] text-[#777777]'
                    }`}
                  >
                    {ev}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#FF6B1A] text-white font-bold flex items-center justify-center gap-1"
            >
              <Plus className="w-4 h-4" /> Save n8n Endpoint
            </button>
          </form>

          <div className="space-y-2 pt-2">
            {endpoints.map((ep) => (
              <div
                key={ep.id}
                className="p-3 rounded-2xl bg-[#F7F7F7] flex items-center justify-between text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold">{ep.name}</p>
                  <p className="text-[11px] text-[#777777] truncate">{ep.targetUrl}</p>
                  <p className="text-[10px] text-[#FF6B1A] mt-0.5">{ep.events.join(', ')}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiClient.delete(`/admin/n8n/endpoints/${ep.id}`, 'admin');
                    await loadAll();
                  }}
                  className="text-[#777777] hover:text-red-600 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-3xl border border-[#EEEEEE] card-shadow p-6 space-y-4">
          <h2 className="text-base font-extrabold">Webhook Delivery Logs</h2>
          <div className="p-3.5 rounded-2xl bg-[#F7F7F7] text-xs space-y-1">
            <p className="font-bold">Inbound n8n Callback Endpoint</p>
            <code className="block text-[11px] text-[#FF6B1A]">
              POST /api/n8n/inbound/order-tracking
            </code>
            <p className="text-[11px] text-[#777777]">
              Authenticate with header <code>X-N8N-API-KEY</code> or HMAC{' '}
              <code>X-N8N-SIGNATURE</code>. Importable templates are in{' '}
              <code>n8n/workflows/</code>.
            </p>
          </div>

          <div className="space-y-2 max-h-96 overflow-y-auto">
            {deliveries.length === 0 ? (
              <p className="text-xs text-[#777777]">No webhook deliveries logged yet.</p>
            ) : (
              deliveries.map((d) => (
                <div key={d.id} className="p-3 rounded-2xl border border-[#EEEEEE] text-xs">
                  <div className="flex justify-between font-bold">
                    <span>{d.event}</span>
                    <span
                      className={
                        d.status === 'DELIVERED' ? 'text-emerald-700' : 'text-red-600'
                      }
                    >
                      {d.status} {d.httpStatus ? `(${d.httpStatus})` : ''}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#777777] truncate">
                    {d.endpoint?.targetUrl}
                    {d.errorMessage ? ` — ${d.errorMessage}` : ''}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
