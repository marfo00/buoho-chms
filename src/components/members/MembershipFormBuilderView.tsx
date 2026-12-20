import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  FileDown,
  Plus,
  RotateCcw,
  Save,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { generateBlankMembershipFormPdf } from '../../services/pdfGenerator';
import {
  MembershipFormConfig,
  MembershipFormField,
  MembershipFormFieldType,
  MembershipFormSection,
} from '../../types/chms';
import { Modal } from '../common/Modal';
import { useToast } from '../common/ToastProvider';

const FIELD_TYPE_LABELS: Record<MembershipFormFieldType, string> = {
  short_text: 'Short Text',
  long_text: 'Long Text',
  number: 'Number',
  date: 'Date (DD/MM/YYYY)',
  email: 'Email',
  phone: 'Phone Number',
  dropdown: 'Dropdown List',
  multiple_choice: 'Multiple Choice',
  yes_no: 'Yes / No',
  checkbox: 'Checkbox',
  gps: 'GPS Location Capture',
};

const OPTION_TYPES = new Set<MembershipFormFieldType>(['dropdown', 'multiple_choice']);

const slugifyKey = (label: string) =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || `field_${Date.now().toString(36)}`;

export const MembershipFormBuilderView: React.FC = () => {
  const { currentUser, hasPermission } = useAuth();
  const { notify, confirm } = useToast();

  const canConfigure = hasPermission('membership_form.configure');

  const [publishedVersion, setPublishedVersion] = useState<number>(
    () => storageService.getMembershipFormConfig().version
  );
  const [config, setConfig] = useState<MembershipFormConfig>(() =>
    storageService.getMembershipFormDraftConfig()
  );
  const [dirty, setDirty] = useState(false);
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [publishing, setPublishing] = useState(false);

  // Add / Edit Section modal state
  const [sectionModalOpen, setSectionModalOpen] = useState(false);
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [sectionDraft, setSectionDraft] = useState({ title: '', subtitle: '', instructions: '' });

  // Add / Edit Field modal state
  const [fieldModalOpen, setFieldModalOpen] = useState(false);
  const [fieldSectionId, setFieldSectionId] = useState<string>('');
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [fieldDraft, setFieldDraft] = useState<{
    label: string;
    key: string;
    isCore: boolean;
    type: MembershipFormFieldType;
    required: boolean;
    enabled: boolean;
    hidden: boolean;
    helpText: string;
    placeholder: string;
    options: string[];
    newOption: string;
    allowOther: boolean;
    otherLabel: string;
    width: 'full' | 'half';
    dependsFieldKey: string;
    dependsOperator: 'equals' | 'not_equals';
    dependsValue: string;
    targetSectionId: string;
  }>({
    label: '',
    key: '',
    isCore: false,
    type: 'short_text',
    required: false,
    enabled: true,
    hidden: false,
    helpText: '',
    placeholder: '',
    options: [],
    newOption: '',
    allowOther: false,
    otherLabel: 'Please specify',
    width: 'half',
    dependsFieldKey: '',
    dependsOperator: 'equals',
    dependsValue: 'Yes',
    targetSectionId: '',
  });

  // Preview dummy state (not saved)
  const [previewValues, setPreviewValues] = useState<Record<string, string>>({});

  const allFields = useMemo(
    () => config.sections.flatMap((s) => s.fields),
    [config.sections]
  );

  if (!canConfigure) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-rose-200 text-center max-w-lg mx-auto mt-10">
        <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto mb-3" />
        <h3 className="text-base font-bold text-slate-900">Form Configuration Restricted</h3>
        <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
          Only Superadmin accounts or District Clerks explicitly authorized in User Accounts can modify the Church Membership Registration Form structure.
        </p>
      </div>
    );
  }

  const updateConfig = (next: MembershipFormConfig) => {
    setConfig(next);
    setDirty(true);
  };

  const handleSaveDraft = () => {
    storageService.saveMembershipFormDraftConfig(config, currentUser);
    notify('Form configuration draft saved. Click Publish Changes when ready.', 'success');
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const result = await storageService.publishMembershipFormConfig(config, currentUser);
      setConfig(result.config);
      setPublishedVersion(result.config.version);
      setDirty(false);
      if (result.ok) {
        notify(
          result.mode === 'firestore'
            ? `Published Form v${result.config.version} and saved to Firestore.`
            : `Published Form v${result.config.version} (active locally).`,
          'success'
        );
      } else {
        notify(
          `Published v${result.config.version} locally, but Firestore sync reported: ${result.error}`,
          'info'
        );
      }
    } finally {
      setPublishing(false);
    }
  };

  const handleResetDefault = async () => {
    const ok = await confirm({
      title: 'Reset Membership Form to Default?',
      message:
        'This restores the default 6-section Church of Pentecost Membership Registration Form. Existing saved member records and custom field data will NOT be deleted.',
      confirmLabel: 'Reset Form',
      destructive: true,
    });
    if (!ok) return;
    const def = storageService.resetMembershipFormConfig(currentUser);
    setConfig(def);
    setPublishedVersion(def.version);
    setDirty(false);
    notify('Restored default 6-section Church Membership Registration Form.', 'success');
  };

  // Section operations
  const openNewSectionModal = () => {
    setEditingSectionId(null);
    setSectionDraft({ title: '', subtitle: '', instructions: '' });
    setSectionModalOpen(true);
  };

  const openEditSectionModal = (sec: MembershipFormSection) => {
    setEditingSectionId(sec.id);
    setSectionDraft({
      title: sec.title,
      subtitle: sec.subtitle || '',
      instructions: sec.instructions || '',
    });
    setSectionModalOpen(true);
  };

  const saveSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sectionDraft.title.trim()) return;
    if (editingSectionId) {
      updateConfig({
        ...config,
        sections: config.sections.map((s) =>
          s.id === editingSectionId
            ? {
                ...s,
                title: sectionDraft.title.trim(),
                subtitle: sectionDraft.subtitle.trim() || undefined,
                instructions: sectionDraft.instructions.trim() || undefined,
              }
            : s
        ),
      });
    } else {
      const nextOrder = config.sections.length + 1;
      const newSec: MembershipFormSection = {
        id: `sec-${Date.now().toString(36)}`,
        key: slugifyKey(sectionDraft.title),
        title: sectionDraft.title.trim(),
        subtitle: sectionDraft.subtitle.trim() || undefined,
        instructions: sectionDraft.instructions.trim() || undefined,
        order: nextOrder,
        hidden: false,
        fields: [],
      };
      updateConfig({ ...config, sections: [...config.sections, newSec] });
    }
    setSectionModalOpen(false);
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const sorted = [...config.sections].sort((a, b) => a.order - b.order);
    const target = index + delta;
    if (target < 0 || target >= sorted.length) return;
    const [moved] = sorted.splice(index, 1);
    sorted.splice(target, 0, moved);
    updateConfig({
      ...config,
      sections: sorted.map((s, idx) => ({ ...s, order: idx + 1 })),
    });
  };

  const toggleSectionHidden = (sectionId: string) => {
    updateConfig({
      ...config,
      sections: config.sections.map((s) =>
        s.id === sectionId ? { ...s, hidden: !s.hidden } : s
      ),
    });
  };

  // Field operations
  const openAddField = (sectionId: string) => {
    setFieldSectionId(sectionId);
    setEditingFieldId(null);
    setFieldDraft({
      label: '',
      key: '',
      isCore: false,
      type: 'short_text',
      required: false,
      enabled: true,
      hidden: false,
      helpText: '',
      placeholder: '',
      options: ['Option 1', 'Option 2'],
      newOption: '',
      allowOther: false,
      otherLabel: 'Please specify',
      width: 'half',
      dependsFieldKey: '',
      dependsOperator: 'equals',
      dependsValue: 'Yes',
      targetSectionId: sectionId,
    });
    setFieldModalOpen(true);
  };

  const openEditField = (sectionId: string, field: MembershipFormField) => {
    setFieldSectionId(sectionId);
    setEditingFieldId(field.id);
    setFieldDraft({
      label: field.label,
      key: field.key,
      isCore: Boolean(field.isCore),
      type: field.type,
      required: field.required,
      enabled: field.enabled,
      hidden: field.hidden,
      helpText: field.helpText || '',
      placeholder: field.placeholder || '',
      options: field.options ? [...field.options] : [],
      newOption: '',
      allowOther: Boolean(field.allowOther),
      otherLabel: field.otherLabel || 'Please specify',
      width: field.width || 'half',
      dependsFieldKey: field.dependsOn?.fieldKey || '',
      dependsOperator: field.dependsOn?.operator || 'equals',
      dependsValue: field.dependsOn?.value || 'Yes',
      targetSectionId: sectionId,
    });
    setFieldModalOpen(true);
  };

  const addDraftOption = () => {
    const val = fieldDraft.newOption.trim();
    if (!val) return;
    if (fieldDraft.options.some((o) => o.toLowerCase() === val.toLowerCase())) return;
    setFieldDraft((p) => ({ ...p, options: [...p.options, val], newOption: '' }));
  };

  const saveField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fieldDraft.label.trim()) return;

    const cleanKey = fieldDraft.isCore
      ? fieldDraft.key
      : editingFieldId
      ? fieldDraft.key
      : `custom_${slugifyKey(fieldDraft.label)}_${Date.now().toString(36).slice(-3)}`;

    const builtField: MembershipFormField = {
      id: editingFieldId || `f-${Date.now().toString(36)}`,
      key: cleanKey,
      isCore: fieldDraft.isCore,
      label: fieldDraft.label.trim(),
      type: fieldDraft.type,
      required: fieldDraft.required,
      enabled: fieldDraft.enabled,
      hidden: fieldDraft.hidden,
      order: 1,
      helpText: fieldDraft.helpText.trim() || undefined,
      placeholder: fieldDraft.placeholder.trim() || undefined,
      options: OPTION_TYPES.has(fieldDraft.type)
        ? fieldDraft.options.filter((o) => o.trim().length > 0)
        : undefined,
      allowOther: OPTION_TYPES.has(fieldDraft.type) ? fieldDraft.allowOther : undefined,
      otherFieldKey:
        OPTION_TYPES.has(fieldDraft.type) && fieldDraft.allowOther
          ? fieldDraft.key === 'educationLevel'
            ? 'educationOther'
            : `${cleanKey}_other`
          : undefined,
      otherLabel:
        OPTION_TYPES.has(fieldDraft.type) && fieldDraft.allowOther
          ? fieldDraft.otherLabel.trim() || 'Please specify'
          : undefined,
      width: fieldDraft.width,
      dependsOn: fieldDraft.dependsFieldKey
        ? {
            fieldKey: fieldDraft.dependsFieldKey,
            operator: fieldDraft.dependsOperator,
            value: fieldDraft.dependsValue.trim() || 'Yes',
          }
        : undefined,
    };

    const destSectionId = fieldDraft.targetSectionId || fieldSectionId;

    const nextSections = config.sections.map((s) => {
      if (editingFieldId && s.id === fieldSectionId && destSectionId !== fieldSectionId) {
        return {
          ...s,
          fields: s.fields
            .filter((f) => f.id !== editingFieldId)
            .map((f, idx) => ({ ...f, order: idx + 1 })),
        };
      }
      if (s.id === destSectionId) {
        const exists = s.fields.findIndex((f) => f.id === builtField.id);
        const list = [...s.fields];
        if (exists >= 0) {
          builtField.order = list[exists].order;
          list[exists] = builtField;
        } else {
          builtField.order = list.length + 1;
          list.push(builtField);
        }
        return { ...s, fields: list.map((f, idx) => ({ ...f, order: idx + 1 })) };
      }
      return s;
    });

    updateConfig({ ...config, sections: nextSections });
    setFieldModalOpen(false);
  };

  const moveField = (sectionId: string, fieldIdx: number, delta: -1 | 1) => {
    updateConfig({
      ...config,
      sections: config.sections.map((s) => {
        if (s.id !== sectionId) return s;
        const sorted = [...s.fields].sort((a, b) => a.order - b.order);
        const target = fieldIdx + delta;
        if (target < 0 || target >= sorted.length) return s;
        const [moved] = sorted.splice(fieldIdx, 1);
        sorted.splice(target, 0, moved);
        return { ...s, fields: sorted.map((f, i) => ({ ...f, order: i + 1 })) };
      }),
    });
  };

  const toggleFieldProp = (
    sectionId: string,
    fieldId: string,
    prop: 'required' | 'hidden' | 'enabled'
  ) => {
    updateConfig({
      ...config,
      sections: config.sections.map((s) =>
        s.id !== sectionId
          ? s
          : {
              ...s,
              fields: s.fields.map((f) =>
                f.id === fieldId ? { ...f, [prop]: !f[prop] } : f
              ),
            }
      ),
    });
  };

  const removeCustomField = (sectionId: string, field: MembershipFormField) => {
    updateConfig({
      ...config,
      sections: config.sections.map((s) =>
        s.id !== sectionId
          ? s
          : {
              ...s,
              fields: s.fields
                .filter((f) => f.id !== field.id)
                .map((f, idx) => ({ ...f, order: idx + 1 })),
            }
      ),
    });
    notify(`Removed "${field.label}". Previously saved values remain preserved in member records.`, 'info');
  };

  const sortedSections = [...config.sections].sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-4">
      {/* Header Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-[#0B1B4F] flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#12307D]" />
              Membership Form Configuration
            </h2>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
              Published v{publishedVersion}
            </span>
            {dirty && (
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                Unpublished Draft Changes
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Customize sections, fields, dropdown options, required rules, and conditional logic without code changes. Hiding fields never deletes historical member data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-slate-50">
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                mode === 'edit' ? 'bg-white text-[#0B1B4F] shadow-sm' : 'text-slate-600'
              }`}
            >
              Builder
            </button>
            <button
              type="button"
              onClick={() => setMode('preview')}
              className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                mode === 'preview' ? 'bg-white text-[#0B1B4F] shadow-sm' : 'text-slate-600'
              }`}
            >
              Preview
            </button>
          </div>
          <button
            type="button"
            onClick={() => generateBlankMembershipFormPdf(config)}
            className="h-9 px-3 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" /> Printable PDF
          </button>
          <button
            type="button"
            onClick={() => void handleResetDefault()}
            className="h-9 px-3 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={handleSaveDraft}
            className="h-9 px-3.5 border border-[#12307D]/30 text-[#12307D] hover:bg-blue-50 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> Save Draft
          </button>
          <button
            type="button"
            disabled={publishing}
            onClick={() => void handlePublish()}
            className="h-9 px-4 bg-[#0B1B4F] hover:bg-[#12307D] text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5 text-[#F8C300]" />
            {publishing ? 'Publishing...' : 'Publish Changes'}
          </button>
        </div>
      </div>

      {mode === 'edit' ? (
        <>
          {/* Form Header Settings */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Form Header & Instructions
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Organization Title
                </label>
                <input
                  value={config.organizationTitle}
                  onChange={(e) => updateConfig({ ...config, organizationTitle: e.target.value })}
                  className="w-full h-10 px-3 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Form Title
                </label>
                <input
                  value={config.formTitle}
                  onChange={(e) => updateConfig({ ...config, formTitle: e.target.value })}
                  className="w-full h-10 px-3 border border-slate-200 rounded-xl text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Introductory Instruction Text
              </label>
              <textarea
                rows={2}
                value={config.introText}
                onChange={(e) => updateConfig({ ...config, introText: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>
          </div>

          {/* Sections & Fields */}
          <div className="space-y-4">
            {sortedSections.map((sec, secIdx) => {
              const sortedFields = [...sec.fields].sort((a, b) => a.order - b.order);
              return (
                <div
                  key={sec.id}
                  className={`bg-white border rounded-2xl overflow-hidden ${
                    sec.hidden ? 'border-slate-200 opacity-75' : 'border-slate-200'
                  }`}
                >
                  <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#0B1B4F]">{sec.title}</span>
                        {sec.hidden && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-600">
                            Hidden
                          </span>
                        )}
                      </div>
                      {sec.subtitle && <p className="text-xs text-slate-500 mt-0.5">{sec.subtitle}</p>}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveSection(secIdx, -1)}
                        disabled={secIdx === 0}
                        className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 disabled:opacity-40 cursor-pointer"
                        title="Move section up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(secIdx, 1)}
                        disabled={secIdx === sortedSections.length - 1}
                        className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 disabled:opacity-40 cursor-pointer"
                        title="Move section down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSectionHidden(sec.id)}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        {sec.hidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        {sec.hidden ? 'Show' : 'Hide'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditSectionModal(sec)}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 cursor-pointer"
                      >
                        Rename
                      </button>
                      <button
                        type="button"
                        onClick={() => openAddField(sec.id)}
                        className="h-8 px-2.5 rounded-lg bg-[#12307D] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3 text-[#F8C300]" /> Add Field
                      </button>
                    </div>
                  </div>

                  {sortedFields.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      No fields in this section yet. Click “Add Field” to create one.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {sortedFields.map((field, fIdx) => (
                        <div
                          key={field.id}
                          className={`px-4 sm:px-5 py-3 flex flex-col md:flex-row md:items-center justify-between gap-2.5 ${
                            !field.enabled || field.hidden ? 'bg-slate-50/70' : ''
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-slate-900">
                                {field.label}
                                {field.required && <span className="text-rose-600 ml-0.5">*</span>}
                              </span>
                              <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-blue-50 text-[#12307D]">
                                {FIELD_TYPE_LABELS[field.type]}
                              </span>
                              {!field.isCore && (
                                <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                                  Custom
                                </span>
                              )}
                              {(!field.enabled || field.hidden) && (
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-600">
                                  {!field.enabled ? 'Disabled' : 'Hidden'}
                                </span>
                              )}
                              {field.dependsOn && (
                                <span className="text-[10px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                                  If {field.dependsOn.fieldKey} {field.dependsOn.operator === 'equals' ? '=' : '≠'} {field.dependsOn.value}
                                </span>
                              )}
                            </div>
                            {field.helpText && (
                              <p className="text-[11px] text-slate-500 mt-0.5">{field.helpText}</p>
                            )}
                            {OPTION_TYPES.has(field.type) && field.options && field.options.length > 0 && (
                              <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                                Options: {field.options.join(', ')}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => moveField(sec.id, fIdx, -1)}
                              disabled={fIdx === 0}
                              className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 disabled:opacity-35 cursor-pointer"
                              title="Move field up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveField(sec.id, fIdx, 1)}
                              disabled={fIdx === sortedFields.length - 1}
                              className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 disabled:opacity-35 cursor-pointer"
                              title="Move field down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleFieldProp(sec.id, field.id, 'required')}
                              className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                                field.required
                                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                                  : 'bg-white border-slate-200 text-slate-600'
                              }`}
                            >
                              {field.required ? 'Required' : 'Optional'}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleFieldProp(sec.id, field.id, 'hidden')}
                              className="h-8 px-2.5 rounded-lg text-[11px] font-semibold border border-slate-200 bg-white text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                              title="Hide or show without deleting historical data"
                            >
                              {field.hidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                              {field.hidden ? 'Show' : 'Hide'}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditField(sec.id, field)}
                              className="h-8 px-2.5 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
                            >
                              Edit
                            </button>
                            {!field.isCore && (
                              <button
                                type="button"
                                onClick={() => removeCustomField(sec.id, field)}
                                className="h-8 w-8 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                                title="Remove custom field"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={openNewSectionModal}
            className="w-full h-11 border-2 border-dashed border-slate-300 hover:border-[#12307D] rounded-2xl text-xs font-semibold text-slate-600 hover:text-[#12307D] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add New Section
          </button>
        </>
      ) : (
        /* LIVE PREVIEW */
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden max-w-3xl mx-auto shadow-sm">
          <div className="bg-[#0B1B4F] border-b-4 border-[#F8C300] px-5 py-5 text-white flex items-center gap-3.5">
            <img
              src="/assets/aistudio/buoho_central_logo_3768320d.jpg"
              alt="The Church of Pentecost logo"
              className="w-14 h-14 rounded-full object-cover bg-white p-0.5 shrink-0"
            />
            <div>
              <div className="text-[11px] font-bold tracking-widest text-[#F8C300]">
                {config.organizationTitle}
              </div>
              <div className="text-base sm:text-lg font-extrabold">{config.formTitle}</div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                Live Preview — Changes take effect on registration after clicking Publish Changes
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-6">
            <p className="text-xs italic text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
              {config.introText}
            </p>

            {sortedSections
              .filter((s) => !s.hidden)
              .map((sec) => {
                const visibleFields = [...sec.fields]
                  .filter((f) => f.enabled && !f.hidden)
                  .sort((a, b) => a.order - b.order);
                return (
                  <div key={sec.id} className="space-y-3">
                    <div className="border-b border-slate-200 pb-1.5">
                      <h4 className="text-sm font-bold text-[#0B1B4F]">{sec.title}</h4>
                      {sec.subtitle && <p className="text-[11px] text-slate-500">{sec.subtitle}</p>}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {visibleFields.map((field) => {
                        if (field.dependsOn) {
                          const depVal = (previewValues[field.dependsOn.fieldKey] || '').toLowerCase();
                          const targetVal = field.dependsOn.value.toLowerCase();
                          const show =
                            field.dependsOn.operator === 'equals'
                              ? depVal === targetVal
                              : depVal !== targetVal;
                          if (!show) return null;
                        }
                        return (
                          <div
                            key={field.id}
                            className={field.width === 'full' ? 'sm:col-span-2' : ''}
                          >
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              {field.label}
                              {field.required && <span className="text-rose-600 ml-0.5">*</span>}
                            </label>
                            {field.type === 'long_text' ? (
                              <textarea
                                rows={2}
                                placeholder={field.placeholder}
                                value={previewValues[field.key] || ''}
                                onChange={(e) => setPreviewValues((p) => ({ ...p, [field.key]: e.target.value }))}
                                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                              />
                            ) : field.type === 'dropdown' ? (
                              <select
                                value={previewValues[field.key] || ''}
                                onChange={(e) => setPreviewValues((p) => ({ ...p, [field.key]: e.target.value }))}
                                className="w-full h-10 px-3 border border-slate-200 rounded-xl text-sm bg-white"
                              >
                                <option value="">Select {field.label}</option>
                                {(field.options || []).map((opt) => (
                                  <option key={opt} value={opt}>{opt}</option>
                                ))}
                              </select>
                            ) : field.type === 'yes_no' ? (
                              <div className="flex gap-2">
                                {['Yes', 'No'].map((opt) => (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() => setPreviewValues((p) => ({ ...p, [field.key]: opt }))}
                                    className={`flex-1 h-10 rounded-xl border text-xs font-semibold cursor-pointer ${
                                      previewValues[field.key] === opt
                                        ? 'bg-[#0B1B4F] border-[#0B1B4F] text-white'
                                        : 'bg-white border-slate-200 text-slate-700'
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                ))}
                              </div>
                            ) : field.type === 'multiple_choice' ? (
                              <div className="flex flex-wrap gap-2">
                                {(field.options || []).map((opt) => (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() => setPreviewValues((p) => ({ ...p, [field.key]: opt }))}
                                    className={`h-9 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                                      previewValues[field.key] === opt
                                        ? 'bg-[#0B1B4F] border-[#0B1B4F] text-white'
                                        : 'bg-white border-slate-200 text-slate-700'
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                ))}
                              </div>
                            ) : (
                              <input
                                type={field.type === 'number' ? 'number' : 'text'}
                                placeholder={
                                  field.type === 'date'
                                    ? 'DD/MM/YYYY'
                                    : field.type === 'gps'
                                    ? 'Device GPS capture button appears here'
                                    : field.placeholder
                                }
                                value={previewValues[field.key] || ''}
                                onChange={(e) => setPreviewValues((p) => ({ ...p, [field.key]: e.target.value }))}
                                className="w-full h-10 px-3 border border-slate-200 rounded-xl text-sm"
                              />
                            )}
                            {field.helpText && (
                              <p className="text-[11px] text-slate-400 mt-1">{field.helpText}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Section Modal */}
      <Modal
        open={sectionModalOpen}
        onClose={() => setSectionModalOpen(false)}
        title={editingSectionId ? 'Edit Section' : 'Add Form Section'}
        maxWidth="md"
      >
        <form onSubmit={saveSection} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Section Title *</label>
            <input
              required
              value={sectionDraft.title}
              onChange={(e) => setSectionDraft((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Section Seven — Emergency Contact"
              className="w-full h-10 px-3 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subtitle</label>
            <input
              value={sectionDraft.subtitle}
              onChange={(e) => setSectionDraft((p) => ({ ...p, subtitle: e.target.value }))}
              className="w-full h-10 px-3 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Section Instructions</label>
            <textarea
              rows={2}
              value={sectionDraft.instructions}
              onChange={(e) => setSectionDraft((p) => ({ ...p, instructions: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setSectionModalOpen(false)} className="h-10 px-4 text-xs font-semibold text-slate-600 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="h-10 px-5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer">
              Save Section
            </button>
          </div>
        </form>
      </Modal>

      {/* Field Editor Modal */}
      <Modal
        open={fieldModalOpen}
        onClose={() => setFieldModalOpen(false)}
        title={editingFieldId ? 'Edit Form Field' : 'Add Form Field'}
        maxWidth="lg"
      >
        <form onSubmit={saveField} className="space-y-3.5 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Field Label *</label>
              <input
                required
                value={fieldDraft.label}
                onChange={(e) => setFieldDraft((p) => ({ ...p, label: e.target.value }))}
                className="w-full h-10 px-3 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Field Type</label>
              <select
                value={fieldDraft.type}
                onChange={(e) => setFieldDraft((p) => ({ ...p, type: e.target.value as MembershipFormFieldType }))}
                className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white"
              >
                {(Object.keys(FIELD_TYPE_LABELS) as MembershipFormFieldType[]).map((t) => (
                  <option key={t} value={t}>{FIELD_TYPE_LABELS[t]}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Section</label>
              <select
                value={fieldDraft.targetSectionId}
                onChange={(e) => setFieldDraft((p) => ({ ...p, targetSectionId: e.target.value }))}
                className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white"
              >
                {sortedSections.map((s) => (
                  <option key={s.id} value={s.id}>{s.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Layout Width</label>
              <select
                value={fieldDraft.width}
                onChange={(e) => setFieldDraft((p) => ({ ...p, width: e.target.value as 'full' | 'half' }))}
                className="w-full h-10 px-3 border border-slate-200 rounded-xl bg-white"
              >
                <option value="half">Half Width (2 columns on desktop)</option>
                <option value="full">Full Width</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Help Text / Hint</label>
              <input
                value={fieldDraft.helpText}
                onChange={(e) => setFieldDraft((p) => ({ ...p, helpText: e.target.value }))}
                placeholder="Shown beneath input"
                className="w-full h-10 px-3 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Placeholder</label>
              <input
                value={fieldDraft.placeholder}
                onChange={(e) => setFieldDraft((p) => ({ ...p, placeholder: e.target.value }))}
                className="w-full h-10 px-3 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={fieldDraft.required}
                onChange={(e) => setFieldDraft((p) => ({ ...p, required: e.target.checked }))}
              />
              Required Field
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={fieldDraft.enabled}
                onChange={(e) => setFieldDraft((p) => ({ ...p, enabled: e.target.checked }))}
              />
              Enabled
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={fieldDraft.hidden}
                onChange={(e) => setFieldDraft((p) => ({ ...p, hidden: e.target.checked }))}
              />
              Hidden (preserves old records)
            </label>
          </div>

          {OPTION_TYPES.has(fieldDraft.type) && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="text-xs font-bold text-slate-800">Configurable Options</div>
              <div className="flex flex-wrap gap-1.5">
                {fieldDraft.options.map((opt, idx) => (
                  <span
                    key={`${opt}-${idx}`}
                    className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs"
                  >
                    {opt}
                    <button
                      type="button"
                      onClick={() =>
                        setFieldDraft((p) => ({
                          ...p,
                          options: p.options.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={fieldDraft.newOption}
                  onChange={(e) => setFieldDraft((p) => ({ ...p, newOption: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addDraftOption();
                    }
                  }}
                  placeholder="Add new option..."
                  className="flex-1 h-9 px-3 border border-slate-200 rounded-xl bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={addDraftOption}
                  className="h-9 px-3 bg-[#12307D] text-white rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Add
                </button>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fieldDraft.allowOther}
                  onChange={(e) => setFieldDraft((p) => ({ ...p, allowOther: e.target.checked }))}
                />
                If &ldquo;Other&rdquo; is selected, show text input to specify
              </label>
            </div>
          )}

          {/* Conditional Visibility */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="text-xs font-bold text-slate-800">Conditional Display (Optional)</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={fieldDraft.dependsFieldKey}
                onChange={(e) => setFieldDraft((p) => ({ ...p, dependsFieldKey: e.target.value }))}
                className="h-9 px-2.5 border border-slate-200 rounded-xl bg-white text-xs"
              >
                <option value="">Always visible</option>
                {allFields
                  .filter((f) => f.id !== editingFieldId)
                  .map((f) => (
                    <option key={f.id} value={f.key}>{f.label}</option>
                  ))}
              </select>
              {fieldDraft.dependsFieldKey && (
                <>
                  <select
                    value={fieldDraft.dependsOperator}
                    onChange={(e) =>
                      setFieldDraft((p) => ({
                        ...p,
                        dependsOperator: e.target.value as 'equals' | 'not_equals',
                      }))
                    }
                    className="h-9 px-2.5 border border-slate-200 rounded-xl bg-white text-xs"
                  >
                    <option value="equals">equals</option>
                    <option value="not_equals">does not equal</option>
                  </select>
                  <input
                    value={fieldDraft.dependsValue}
                    onChange={(e) => setFieldDraft((p) => ({ ...p, dependsValue: e.target.value }))}
                    placeholder="e.g. Yes"
                    className="h-9 px-2.5 border border-slate-200 rounded-xl bg-white text-xs"
                  />
                </>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFieldModalOpen(false)} className="h-10 px-4 text-xs font-semibold text-slate-600 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="h-10 px-5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer">
              {editingFieldId ? 'Update Field' : 'Add Field'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
