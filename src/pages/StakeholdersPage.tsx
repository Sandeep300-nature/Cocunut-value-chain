import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  MapPin,
  Phone,
  FileText,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  StakeholderCategory,
  StakeholderRecord,
  StakeholderValidationStatus,
} from '../types/domain';
import { ALL_STAKEHOLDER_CATEGORIES } from '../data/demoData';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge, DemoBadge, toneForResearchStatus } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { SlideOver } from '../components/ui/SlideOver';

const VALIDATION_OPTIONS: StakeholderValidationStatus[] = [
  'Unverified Demo Profile',
  'Contacted',
  'Interview Scheduled',
  'Field Validated',
];

export const StakeholdersPage: React.FC = () => {
  const { dataset, addStakeholder, updateStakeholder, deleteStakeholder, notify } =
    usePlatform();

  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterNode, setFilterNode] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StakeholderRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StakeholderRecord | null>(null);

  const [form, setForm] = useState<{
    name: string;
    category: StakeholderCategory;
    nodeIds: string[];
    location: string;
    role: string;
    challenges: string;
    contactInfo: string;
    interviewNotes: string;
    validationStatus: StakeholderValidationStatus;
  }>({
    name: '',
    category: 'Coconut farmers',
    nodeIds: [],
    location: '',
    role: '',
    challenges: '',
    contactInfo: '',
    interviewNotes: '',
    validationStatus: 'Unverified Demo Profile',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dataset.stakeholders.filter((s) => {
      if (filterCategory !== 'all' && s.category !== filterCategory) return false;
      if (filterNode !== 'all' && !s.nodeIds.includes(filterNode)) return false;
      if (filterStatus !== 'all' && s.validationStatus !== filterStatus) return false;
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.location.toLowerCase().includes(q) &&
        !s.role.toLowerCase().includes(q) &&
        !s.challenges.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [dataset.stakeholders, search, filterCategory, filterNode, filterStatus]);

  const activeStakeholder =
    dataset.stakeholders.find((s) => s.id === selectedId) || null;

  const nodeNames = (ids: string[]) =>
    ids.map((id) => dataset.nodes.find((n) => n.id === id)?.name || id).join(', ');

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      category: 'Coconut farmers',
      nodeIds: [dataset.nodes[3]?.id || dataset.nodes[0]?.id || 'node-1'],
      location: '',
      role: '',
      challenges: '',
      contactInfo: '',
      interviewNotes: '',
      validationStatus: 'Contacted',
    });
    setModalOpen(true);
  };

  const openEdit = (stk: StakeholderRecord) => {
    setEditing(stk);
    setForm({
      name: stk.name,
      category: stk.category,
      nodeIds: stk.nodeIds,
      location: stk.location,
      role: stk.role,
      challenges: stk.challenges,
      contactInfo: stk.contactInfo,
      interviewNotes: stk.interviewNotes,
      validationStatus: stk.validationStatus,
    });
    setModalOpen(true);
  };

  const toggleNodeId = (id: string) => {
    setForm((prev) => ({
      ...prev,
      nodeIds: prev.nodeIds.includes(id)
        ? prev.nodeIds.filter((n) => n !== id)
        : [...prev.nodeIds, id],
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      notify('Name or organisation required', undefined, 'warning');
      return;
    }
    if (editing) {
      updateStakeholder(editing.id, {
        ...form,
        name: form.name.trim(),
      });
    } else {
      addStakeholder({
        ...form,
        name: form.name.trim(),
        isDemoData: false,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Stakeholders"
        subtitle="Directory of actors, institutions, and field contacts across all 11 coconut value-chain stakeholder categories."
        showDemoTag
        demoLabel="SAMPLE DIRECTORY PROFILES"
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            Add Stakeholder
          </Button>
        }
      />

      {/* Category summary chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFilterCategory('all')}
          className={`px-2.5 py-1 rounded-[5px] text-xs whitespace-nowrap border cursor-pointer ${
            filterCategory === 'all'
              ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
              : 'bg-white text-[#3F4541] border-[#E2DFD7] hover:bg-[#F3F1EB]'
          }`}
        >
          All Categories ({dataset.stakeholders.length})
        </button>
        {ALL_STAKEHOLDER_CATEGORIES.map((cat) => {
          const count = dataset.stakeholders.filter((s) => s.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCategory(cat)}
              className={`px-2.5 py-1 rounded-[5px] text-xs whitespace-nowrap border cursor-pointer ${
                filterCategory === cat
                  ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                  : 'bg-white text-[#3F4541] border-[#E2DFD7] hover:bg-[#F3F1EB]'
              }`}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      {/* Filter bar */}
      <div className="bg-white border border-[#E2DFD7] rounded-md p-3 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-[#7C837E] absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, organisation, location, role..."
            className="w-full h-8 pl-8 pr-2.5 text-xs rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
          />
        </div>

        <select
          value={filterNode}
          onChange={(e) => setFilterNode(e.target.value)}
          className="h-8 px-2.5 text-xs rounded border border-[#E2DFD7] bg-white outline-none"
        >
          <option value="all">All Value-Chain Nodes</option>
          {dataset.nodes.map((n) => (
            <option key={n.id} value={n.id}>
              {n.code} {n.name}
            </option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="h-8 px-2.5 text-xs rounded border border-[#E2DFD7] bg-white outline-none"
        >
          <option value="all">All Validation Statuses</option>
          {VALIDATION_OPTIONS.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </div>

      {/* Directory Table */}
      <div className="bg-white border border-[#E2DFD7] rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF9F6] border-b border-[#E2DFD7] text-[11px] font-semibold uppercase tracking-wider text-[#5B625D]">
                <th className="py-2.5 px-3.5">Name / Organisation</th>
                <th className="py-2.5 px-3.5">Category</th>
                <th className="py-2.5 px-3.5">Value-Chain Node(s)</th>
                <th className="py-2.5 px-3.5">Location</th>
                <th className="py-2.5 px-3.5">Role & Challenges</th>
                <th className="py-2.5 px-3.5">Validation Status</th>
                <th className="py-2.5 px-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EEE8] text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#5B625D]">
                    No stakeholder records match the selected filters.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => setSelectedId(s.id)}
                    className="hover:bg-[#FAF9F6] cursor-pointer align-top"
                  >
                    <td className="py-3 px-3.5 min-w-[190px]">
                      <div className="font-medium text-[#1A1D1B]">{s.name}</div>
                      {s.isDemoData && (
                        <div className="mt-1">
                          <DemoBadge label="SAMPLE" show={dataset.settings.showDemoBadges} />
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <Badge tone="neutral">{s.category}</Badge>
                    </td>
                    <td className="py-3 px-3.5 text-[#3F4541] max-w-[180px]">
                      {nodeNames(s.nodeIds) || '—'}
                    </td>
                    <td className="py-3 px-3.5 text-[#5B625D] whitespace-nowrap">
                      {s.location || '—'}
                    </td>
                    <td className="py-3 px-3.5 text-[#3F4541] max-w-xs">
                      <p className="line-clamp-1 font-medium">{s.role}</p>
                      <p className="line-clamp-1 text-[#5B625D] mt-0.5">{s.challenges}</p>
                    </td>
                    <td className="py-3 px-3.5">
                      <Badge tone={toneForResearchStatus(s.validationStatus)}>
                        {s.validationStatus}
                      </Badge>
                    </td>
                    <td
                      className="py-3 px-3.5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        className="p-1.5 text-[#5B625D] hover:text-[#1A1D1B] hover:bg-[#F3F1EB] rounded cursor-pointer"
                        title="Edit"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(s)}
                        className="p-1.5 text-[#5B625D] hover:text-[#9E2A2B] hover:bg-[#FDF0EF] rounded cursor-pointer ml-1"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stakeholder Profile Drawer */}
      <SlideOver
        open={!!activeStakeholder}
        onClose={() => setSelectedId(null)}
        title={activeStakeholder?.name || ''}
        subtitle={activeStakeholder?.category}
        badge={
          activeStakeholder && (
            <Badge tone={toneForResearchStatus(activeStakeholder.validationStatus)}>
              {activeStakeholder.validationStatus}
            </Badge>
          )
        }
        footer={
          activeStakeholder && (
            <>
              <Button variant="danger" size="sm" onClick={() => setDeleteTarget(activeStakeholder)}>
                Remove Profile
              </Button>
              <Button variant="primary" size="sm" onClick={() => openEdit(activeStakeholder)}>
                Edit Stakeholder
              </Button>
            </>
          )
        }
      >
        {activeStakeholder && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                <div className="flex items-center gap-1.5 text-[#5B625D] mb-1">
                  <MapPin className="w-3.5 h-3.5" /> Location
                </div>
                <div className="font-medium text-[#1A1D1B]">
                  {activeStakeholder.location || 'Not specified'}
                </div>
              </div>
              <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                <div className="flex items-center gap-1.5 text-[#5B625D] mb-1">
                  <Phone className="w-3.5 h-3.5" /> Contact Information
                </div>
                <div className="font-medium text-[#1A1D1B]">
                  {activeStakeholder.contactInfo || 'Not recorded'}
                </div>
              </div>
            </div>

            <div>
              <div className="font-semibold text-[#1A1D1B] mb-1">Associated Value-Chain Nodes</div>
              <div className="flex flex-wrap gap-1.5">
                {activeStakeholder.nodeIds.map((nid) => {
                  const node = dataset.nodes.find((n) => n.id === nid);
                  return (
                    <Badge key={nid} tone="forest">
                      {node ? `${node.code} ${node.name}` : nid}
                    </Badge>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="font-semibold text-[#1A1D1B] mb-1">Value-Chain Role</div>
              <p className="text-[#3F4541] bg-[#FAF9F6] p-3 rounded border border-[#E2DFD7] leading-relaxed">
                {activeStakeholder.role}
              </p>
            </div>

            <div>
              <div className="font-semibold text-[#1A1D1B] mb-1">Key Challenges</div>
              <p className="text-[#3F4541] bg-[#FAF9F6] p-3 rounded border border-[#E2DFD7] leading-relaxed">
                {activeStakeholder.challenges}
              </p>
            </div>

            <div>
              <div className="flex items-center gap-1.5 font-semibold text-[#1A1D1B] mb-1">
                <FileText className="w-3.5 h-3.5 text-[#1B4D3E]" /> Interview Notes
              </div>
              <p className="text-[#3F4541] bg-[#FAF9F6] p-3 rounded border border-[#E2DFD7] leading-relaxed whitespace-pre-wrap">
                {activeStakeholder.interviewNotes || 'No interview notes logged yet.'}
              </p>
            </div>
          </div>
        )}
      </SlideOver>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Stakeholder Profile' : 'Add Stakeholder Profile'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSave}>
              {editing ? 'Save Profile' : 'Create Stakeholder'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">
                Name or Organisation *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">
                Stakeholder Category
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as StakeholderCategory })
                }
                className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
              >
                {ALL_STAKEHOLDER_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1.5">
              Associated Value-Chain Node(s)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {dataset.nodes.map((n) => {
                const selected = form.nodeIds.includes(n.id);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => toggleNodeId(n.id)}
                    className={`px-2 py-1 rounded border text-[11px] cursor-pointer ${
                      selected
                        ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                        : 'bg-[#FAF9F6] text-[#3F4541] border-[#E2DFD7]'
                    }`}
                  >
                    {n.code} {n.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Location</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Contact Info</label>
              <input
                type="text"
                value={form.contactInfo}
                onChange={(e) => setForm({ ...form, contactInfo: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Validation Status</label>
              <select
                value={form.validationStatus}
                onChange={(e) =>
                  setForm({
                    ...form,
                    validationStatus: e.target.value as StakeholderValidationStatus,
                  })
                }
                className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
              >
                {VALIDATION_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1">Role</label>
            <textarea
              rows={2}
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full p-2.5 rounded border border-[#E2DFD7] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1">Challenges</label>
            <textarea
              rows={2}
              value={form.challenges}
              onChange={(e) => setForm({ ...form, challenges: e.target.value })}
              className="w-full p-2.5 rounded border border-[#E2DFD7] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1">Interview Notes</label>
            <textarea
              rows={3}
              value={form.interviewNotes}
              onChange={(e) => setForm({ ...form, interviewNotes: e.target.value })}
              className="w-full p-2.5 rounded border border-[#E2DFD7] outline-none"
            />
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Stakeholder Profile"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (deleteTarget) {
                  deleteStakeholder(deleteTarget.id);
                  if (selectedId === deleteTarget.id) setSelectedId(null);
                  setDeleteTarget(null);
                }
              }}
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-[#3F4541]">
          Remove <strong>{deleteTarget?.name}</strong> from the stakeholder directory?
        </p>
      </Modal>
    </div>
  );
};
