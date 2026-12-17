import React, { useState, useRef } from 'react';
import {
  Save,
  RotateCcw,
  Download,
  Upload,
  Cpu,
  ShieldCheck,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { storageService } from '../services/storageService';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

export const SettingsPage: React.FC = () => {
  const {
    dataset,
    updateSettings,
    resetDemoDataset,
    importDatasetJson,
    notify,
  } = usePlatform();

  const [form, setForm] = useState({ ...dataset.settings });
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
  };

  const handleExportJson = () => {
    const json = storageService.exportJson(dataset);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `coconut-value-chain-${dataset.settings.projectCode.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Workspace JSON exported', 'Saved local snapshot to downloads.', 'success');
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    importDatasetJson(text);
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        title="Settings"
        subtitle="Configure ASIP B18 project metadata, future ResearchEngineService endpoint settings, and localStorage workspace controls."
      />

      <form onSubmit={handleSave} className="space-y-5">
        {/* Project & Researcher Metadata */}
        <div className="bg-white border border-[#E2DFD7] rounded-md p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2DFD7] pb-3">
            <div>
              <h2 className="text-[13.5px] font-semibold text-[#1A1D1B]">
                Project & Collaboration Scope
              </h2>
              <p className="text-xs text-[#5B625D]">
                Identifies the active problem statement and institutional partner in navigation and report exports.
              </p>
            </div>
            <Badge tone="forest">Coconut Value Chain</Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Project Code</label>
              <input
                type="text"
                value={form.projectCode}
                onChange={(e) => setForm({ ...form, projectCode: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">
                Partner Organisation
              </label>
              <input
                type="text"
                value={form.partnerOrganization}
                onChange={(e) => setForm({ ...form, partnerOrganization: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Active Crop</label>
              <input
                type="text"
                value={form.activeCrop || ''}
                onChange={(e) => setForm({ ...form, activeCrop: e.target.value })}
                placeholder="e.g., Coconut, Areca Nut, Coffee..."
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Platform Title</label>
              <input
                type="text"
                value={form.projectTitle}
                onChange={(e) => setForm({ ...form, projectTitle: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Researcher Name</label>
              <input
                type="text"
                value={form.researcherName}
                onChange={(e) => setForm({ ...form, researcherName: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Role / Title</label>
              <input
                type="text"
                value={form.researcherRole}
                onChange={(e) => setForm({ ...form, researcherRole: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
          </div>
        </div>

        {/* Future Research Engine Placeholder */}
        <div className="bg-white border border-[#E2DFD7] rounded-md p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2DFD7] pb-3">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#8A5A00]" />
              <div>
                <h2 className="text-[13.5px] font-semibold text-[#1A1D1B]">
                  ResearchEngineService Integration Placeholder
                </h2>
                <p className="text-xs text-[#5B625D]">
                  Endpoint configuration reserved for future backend research engine integration.
                </p>
              </div>
            </div>
            <Badge tone="amber">Integration Pending</Badge>
          </div>

          <div className="text-xs space-y-2">
            <label className="block font-medium text-[#1A1D1B]">
              Future Engine Endpoint URL (inactive in frontend prototype)
            </label>
            <input
              type="url"
              value={form.researchEngineEndpoint}
              onChange={(e) =>
                setForm({ ...form, researchEngineEndpoint: e.target.value })
              }
              placeholder="https://api.example.org/research-engine/v1 (not connected)"
              className="w-full h-9 px-3 rounded border border-[#E2DFD7] font-mono bg-[#FAF9F6] outline-none"
            />
          </div>
        </div>

        {/* UI Preferences */}
        <div className="bg-white border border-[#E2DFD7] rounded-md p-5 space-y-3">
          <h2 className="text-[13.5px] font-semibold text-[#1A1D1B]">Display & Integrity Preferences</h2>
          <label className="flex items-center justify-between gap-4 py-1.5 text-xs cursor-pointer">
            <div>
              <div className="font-medium text-[#1A1D1B]">Show Demonstration Data Badges</div>
              <div className="text-[#5B625D]">
                Clearly distinguish demonstration baseline records from verified research data.
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.showDemoBadges}
              onChange={(e) => setForm({ ...form, showDemoBadges: e.target.checked })}
              className="w-4 h-4 accent-[#1B4D3E]"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <Button variant="primary" type="submit">
            <Save className="w-3.5 h-3.5" />
            Save Settings
          </Button>
        </div>
      </form>

      {/* LocalStorage Data Management */}
      <div className="bg-white border border-[#E2DFD7] rounded-md p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-[#E2DFD7] pb-3">
          <ShieldCheck className="w-4 h-4 text-[#1B4D3E]" />
          <div>
            <h2 className="text-[13.5px] font-semibold text-[#1A1D1B]">
              LocalStorage Persistence & Backup
            </h2>
            <p className="text-xs text-[#5B625D]">
              All edits persist automatically in browser localStorage. Export JSON snapshots or reset to initial ASIP B18 demonstration data.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={handleExportJson}>
            <Download className="w-3.5 h-3.5" />
            Export Workspace JSON
          </Button>

          <input
            ref={importInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => handleImportFile(e.target.files?.[0])}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => importInputRef.current?.click()}
          >
            <Upload className="w-3.5 h-3.5" />
            Import Workspace JSON
          </Button>

          <Button
            variant="danger"
            size="sm"
            onClick={() => setResetConfirmOpen(true)}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to Demonstration Data
          </Button>
        </div>
      </div>

      {/* Reset Confirmation */}
      <Modal
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="Reset Workspace to Demonstration Dataset"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setResetConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                resetDemoDataset();
                setResetConfirmOpen(false);
              }}
            >
              Reset All Local Data
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-[#3F4541]">
          This will overwrite any custom nodes, problems, stakeholders, uploaded document entries, or report edits stored in your browser with the initial ASIP B18 demonstration dataset.
        </p>
      </Modal>
    </div>
  );
};
