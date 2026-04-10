import { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Download,
  Layers,
  Calculator,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Project, ProjectItem, CalculatedRow } from '../types';
import { calculateRow, calculateGrandTotal, formatCurrency } from '../lib/calculations';
import { generateProjectPDF } from '../lib/pdfGenerator';

interface ProjectEditorProps {
  project: Project | null;
  onBack: () => void;
  onSaved: (project: Project) => void;
}

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

function createEmptyItem(projectId: string, sortOrder: number): ProjectItem {
  return {
    id: crypto.randomUUID(),
    project_id: projectId,
    location: '',
    width: 0,
    height: 0,
    price_per_m2: 0,
    sort_order: sortOrder,
  };
}

export default function ProjectEditor({ project, onBack, onSaved }: ProjectEditorProps) {
  const [projectName, setProjectName] = useState(project?.project_name ?? '');
  const [items, setItems] = useState<ProjectItem[]>([]);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [loading, setLoading] = useState(!!project);
  const [nameError, setNameError] = useState('');

  const isNew = !project;
  const currentProjectId = project?.id ?? crypto.randomUUID();
  const [projectId] = useState(currentProjectId);

  useEffect(() => {
    if (project) {
      fetchItems();
    } else {
      setItems([createEmptyItem(projectId, 0)]);
      setLoading(false);
    }
  }, [project]);

  async function fetchItems() {
    const { data, error } = await supabase
      .from('project_items')
      .select('*')
      .eq('project_id', project!.id)
      .order('sort_order', { ascending: true });

    if (!error && data) {
      setItems(data.length > 0 ? data : [createEmptyItem(project!.id, 0)]);
    } else {
      setItems([createEmptyItem(project!.id, 0)]);
    }
    setLoading(false);
  }

  const calculatedRows: CalculatedRow[] = items.map((item) => calculateRow(item));
  const grandTotal = calculateGrandTotal(calculatedRows);

  function updateItem(index: number, field: keyof ProjectItem, value: string | number) {
    setItems((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  }

  function addRow() {
    setItems((prev) => [
      ...prev,
      createEmptyItem(projectId, prev.length),
    ]);
  }

  function removeRow(index: number) {
    if (items.length === 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  const handleSave = useCallback(async () => {
    if (!projectName.trim()) {
      setNameError('Project name is required');
      return;
    }
    setNameError('');
    setSaveStatus('saving');

    try {
      let savedProject: Project;

      if (isNew) {
        const { data, error } = await supabase
          .from('projects')
          .insert({ id: projectId, project_name: projectName.trim() })
          .select()
          .single();
        if (error) throw error;
        savedProject = data;
      } else {
        const { data, error } = await supabase
          .from('projects')
          .update({ project_name: projectName.trim() })
          .eq('id', project!.id)
          .select()
          .single();
        if (error) throw error;
        savedProject = data;
      }

      await supabase.from('project_items').delete().eq('project_id', savedProject.id);

      const itemsToInsert = items.map((item, index) => ({
        id: item.id,
        project_id: savedProject.id,
        location: item.location,
        width: item.width,
        height: item.height,
        price_per_m2: item.price_per_m2,
        sort_order: index,
      }));

      const { error: insertError } = await supabase.from('project_items').insert(itemsToInsert);
      if (insertError) throw insertError;

      setSaveStatus('saved');
      onSaved(savedProject);
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch {
      setSaveStatus('error');
      setTimeout(() => setSaveStatus('idle'), 3000);
    }
  }, [projectName, items, isNew, project, projectId, onSaved]);

  function handleDownloadPDF() {
    const proj: Project = project ?? {
      id: projectId,
      project_name: projectName || 'Untitled Project',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    generateProjectPDF(proj.project_name, calculatedRows, proj.created_at);
  }

  const numericInput = (
    index: number,
    field: 'width' | 'height' | 'price_per_m2',
    value: number
  ) => (
    <input
      type="number"
      min="0"
      step="0.1"
      value={value === 0 ? '' : value}
      onChange={(e) => updateItem(index, field, parseFloat(e.target.value) || 0)}
      className="w-full bg-transparent text-white text-right outline-none focus:bg-gray-700/50 rounded px-1 py-0.5 transition-colors min-w-0"
      placeholder="0"
    />
  );

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <header className="bg-gray-900 border-b border-gray-800 sticky top-0 z-10">
        <div className="max-w-full px-4 py-4 flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-gray-800 transition-colors flex-shrink-0"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="w-8 h-8 rounded-xl bg-amber-500 flex items-center justify-center">
              <Layers size={15} className="text-gray-900" />
            </div>
            <span className="text-gray-400 text-sm hidden sm:block">THE DESIGN CODE</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={projectName}
                onChange={(e) => {
                  setProjectName(e.target.value);
                  setNameError('');
                }}
                placeholder="Project name..."
                className={`bg-transparent text-white font-semibold text-base outline-none border-b-2 transition-colors pb-0.5 w-full max-w-xs ${
                  nameError ? 'border-red-500' : 'border-transparent focus:border-amber-500'
                }`}
              />
              {nameError && <span className="text-red-400 text-xs">{nameError}</span>}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={handleDownloadPDF}
              className="flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-700 text-gray-300 hover:text-white hover:border-gray-600 transition-colors text-sm"
              title="Download PDF"
            >
              <Download size={15} />
              <span className="hidden sm:inline">PDF</span>
            </button>
            <button
              onClick={handleSave}
              disabled={saveStatus === 'saving'}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm transition-all ${
                saveStatus === 'saved'
                  ? 'bg-green-500 text-white'
                  : saveStatus === 'error'
                  ? 'bg-red-500 text-white'
                  : 'bg-amber-500 hover:bg-amber-400 text-gray-900'
              } disabled:opacity-60`}
            >
              {saveStatus === 'saving' ? (
                <>
                  <div className="w-4 h-4 border-2 border-gray-900 border-t-transparent rounded-full animate-spin" />
                  <span>Saving...</span>
                </>
              ) : saveStatus === 'saved' ? (
                <>
                  <CheckCircle size={15} />
                  <span>Saved!</span>
                </>
              ) : saveStatus === 'error' ? (
                <>
                  <AlertCircle size={15} />
                  <span>Error</span>
                </>
              ) : (
                <>
                  <Save size={15} />
                  <span>{isNew ? 'Create' : 'Save'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-auto">
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse" style={{ minWidth: '1100px' }}>
                <thead>
                  <tr className="bg-gray-900 border-b border-gray-800">
                    <th className="text-left text-gray-400 font-medium px-4 py-3 w-8">#</th>
                    <th className="text-left text-gray-400 font-medium px-4 py-3 min-w-[140px]">
                      Location
                    </th>
                    <th className="text-right text-gray-400 font-medium px-4 py-3 w-24">
                      Width (in)
                    </th>
                    <th className="text-right text-gray-400 font-medium px-4 py-3 w-24">
                      Height (in)
                    </th>
                    <th className="text-right text-gray-400 font-medium px-4 py-3 w-28">
                      Price/m² (₹)
                    </th>
                    <th className="text-right text-amber-500/70 font-medium px-4 py-3 w-28">
                      Striking Cost
                    </th>
                    <th className="text-right text-amber-500/70 font-medium px-4 py-3 w-24">
                      Track Cost
                    </th>
                    <th className="text-right text-amber-500/70 font-medium px-4 py-3 w-24">
                      Cloth Rate
                    </th>
                    <th className="text-right text-amber-500 font-semibold px-4 py-3 w-28">
                      Total
                    </th>
                    <th className="w-10 px-2 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {calculatedRows.map((row, index) => (
                    <tr
                      key={row.id}
                      className="border-b border-gray-800/50 hover:bg-gray-900/50 transition-colors group"
                    >
                      <td className="px-4 py-3 text-gray-500 text-xs">{index + 1}</td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={row.location}
                          onChange={(e) => updateItem(index, 'location', e.target.value)}
                          placeholder="e.g. Living Room"
                          className="w-full bg-transparent text-white outline-none focus:bg-gray-700/50 rounded px-1 py-0.5 transition-colors placeholder-gray-600"
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {numericInput(index, 'width', row.width)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {numericInput(index, 'height', row.height)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {numericInput(index, 'price_per_m2', row.price_per_m2)}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-300">
                        ₹{row.striking_cost.toFixed(0)}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-300">
                        ₹{row.track_cost.toFixed(0)}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-300">
                        ₹{row.cloth_rate.toFixed(0)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-amber-400">
                        ₹{row.row_total.toFixed(0)}
                      </td>
                      <td className="px-2 py-3">
                        <button
                          onClick={() => removeRow(index)}
                          disabled={items.length === 1}
                          className="p-1.5 rounded-lg text-gray-600 hover:text-red-400 hover:bg-red-400/10 transition-colors opacity-0 group-hover:opacity-100 disabled:opacity-0"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-4 border-b border-gray-800">
              <button
                onClick={addRow}
                className="flex items-center gap-2 text-sm text-gray-400 hover:text-amber-400 transition-colors px-3 py-2 rounded-xl hover:bg-amber-500/10 border border-dashed border-gray-700 hover:border-amber-500/40"
              >
                <Plus size={15} />
                Add Row
              </button>
            </div>

            <div className="px-4 py-6">
              <div className="max-w-sm ml-auto space-y-2">
                <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Calculator size={16} className="text-amber-500" />
                    <span className="text-gray-400 text-sm font-medium">Summary</span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-gray-400">
                      <span>Total Items</span>
                      <span className="text-white">{items.length}</span>
                    </div>
                    <div className="flex justify-between text-gray-400">
                      <span>Total Striking Cost</span>
                      <span className="text-gray-200">
                        ₹{calculatedRows.reduce((s, r) => s + r.striking_cost, 0).toFixed(0)}
                      </span>
                    </div>
                    <div className="flex justify-between text-gray-400">
                      <span>Total Track Cost</span>
                      <span className="text-gray-200">
                        ₹{calculatedRows.reduce((s, r) => s + r.track_cost, 0).toFixed(0)}
                      </span>
                    </div>
                    <div className="flex justify-between text-gray-400">
                      <span>Total Cloth Rate</span>
                      <span className="text-gray-200">
                        ₹{calculatedRows.reduce((s, r) => s + r.cloth_rate, 0).toFixed(0)}
                      </span>
                    </div>
                    <div className="border-t border-gray-700 pt-3 mt-3 flex justify-between items-center">
                      <span className="text-white font-semibold text-base">Grand Total</span>
                      <span className="text-amber-400 font-bold text-xl">
                        {formatCurrency(grandTotal)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-4 text-xs text-gray-500 space-y-1">
                  <p className="text-gray-400 font-medium mb-2">Calculation Notes</p>
                  <p>• Curtain Qty = ⌈Width ÷ 20⌉</p>
                  <p>• Striking Cost = Qty × ₹230</p>
                  <p>• Track Cost = Rod Length × ₹230</p>
                  <p>• Area = Qty × (Height + 12) ÷ 39.37</p>
                  <p>• Cloth Rate = Rounded Area × Price/m²</p>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
