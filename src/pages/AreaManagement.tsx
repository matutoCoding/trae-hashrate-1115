import { useState } from 'react';
import { Plus, Pencil, Trash2, Palette, Armchair, GripVertical } from 'lucide-react';
import Modal from '@/components/common/Modal';
import { useSeatStore } from '@/store/seatStore';
import type { Area } from '@/types';

const presetColors = ['#1d4e3e', '#c9a961', '#785529', '#548468', '#315542', '#b48a3f', '#79a289', '#a7c2b1'];

export default function AreaManagement() {
  const areas = useSeatStore(s => s.areas);
  const seats = useSeatStore(s => s.seats);
  const addArea = useSeatStore(s => s.addArea);
  const updateArea = useSeatStore(s => s.updateArea);
  const removeArea = useSeatStore(s => s.removeArea);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Area | null>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    priority: 0,
    colorTag: presetColors[0],
  });

  function openNew() {
    setEditing(null);
    setForm({
      name: '',
      description: '',
      priority: areas.length + 1,
      colorTag: presetColors[areas.length % presetColors.length],
    });
    setModalOpen(true);
  }

  function openEdit(a: Area) {
    setEditing(a);
    setForm({
      name: a.name,
      description: a.description,
      priority: a.priority,
      colorTag: a.colorTag,
    });
    setModalOpen(true);
  }

  function save() {
    if (!form.name.trim()) return;
    if (editing) {
      updateArea(editing.id, form);
    } else {
      addArea(form);
    }
    setModalOpen(false);
  }

  return (
    <div className="space-y-5 pb-10">
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">区域管理</h3>
            <p className="text-xs text-ink-500 mt-1">
              自习室区域划分，共 {areas.length} 个区域，{seats.length} 个座位
            </p>
          </div>
          <button onClick={openNew} className="btn btn-primary">
            <Plus className="w-4 h-4" strokeWidth={2} />
            新增区域
          </button>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-5 animate-stagger">
            {areas.map(area => {
              const areaSeats = seats.filter(s => s.areaId === area.id);
              const activeSeats = areaSeats.filter(s => s.status === '启用').length;
              const fixedSeats = areaSeats.filter(s => s.isFixed && s.fixedTenantId).length;
              return (
                <div
                  key={area.id}
                  className="group relative rounded-2xl border border-sand-200/80 bg-white p-5 hover:shadow-lift hover:-translate-y-1 transition-all duration-300 overflow-hidden"
                >
                  <div
                    className="absolute top-0 left-0 bottom-0 w-1.5"
                    style={{ backgroundColor: area.colorTag }}
                  />
                  <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => openEdit(area)}
                      className="p-1.5 rounded-lg hover:bg-ink-50 text-ink-400 hover:text-ink-700 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" strokeWidth={1.8} />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`确认删除区域「${area.name}」？该区域所有座位将一并删除！`)) {
                          removeArea(area.id);
                        }
                      }}
                      className="p-1.5 rounded-lg hover:bg-rose-50 text-ink-400 hover:text-rose-600 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                    </button>
                  </div>

                  <div className="flex items-start gap-3 mb-4">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-soft"
                      style={{ backgroundColor: area.colorTag + '22', color: area.colorTag }}
                    >
                      <Armchair className="w-6 h-6" strokeWidth={1.8} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-serif text-lg font-semibold text-ink-800 truncate">
                          {area.name}
                        </h4>
                        <span className="chip bg-sand-100 text-ink-500 tabular">
                          P{area.priority}
                        </span>
                      </div>
                      <p className="text-xs text-ink-500 mt-0.5 line-clamp-2">
                        {area.description || '暂无描述'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 pt-4 border-t border-sand-200/70">
                    <Stat label="总座位" value={areaSeats.length} />
                    <Stat label="启用中" value={activeSeats} accent="emerald" />
                    <Stat label="固定座" value={fixedSeats} accent="amber" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? '编辑区域' : '新增区域'}
        size="sm"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              取消
            </button>
            <button className="btn btn-primary" onClick={save}>
              保存
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">区域名称 *</label>
            <input
              className="input"
              placeholder="如 A区·安静自习区"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label">区域描述</label>
            <textarea
              className="input min-h-[80px] resize-none"
              placeholder="描述该区域的特点和适用场景"
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div>
            <label className="label">显示优先级（数字越小越靠前）</label>
            <input
              type="number"
              min={1}
              className="input"
              value={form.priority}
              onChange={e => setForm({ ...form, priority: parseInt(e.target.value) || 1 })}
            />
          </div>
          <div>
            <label className="label flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5" strokeWidth={1.8} />
              主题色
            </label>
            <div className="flex flex-wrap gap-2 mt-2">
              {presetColors.map(c => (
                <button
                  key={c}
                  onClick={() => setForm({ ...form, colorTag: c })}
                  className={`w-8 h-8 rounded-lg transition-all ${
                    form.colorTag === c
                      ? 'ring-2 ring-offset-2 ring-ink-700 scale-110'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-lg border border-sand-200"
                style={{ backgroundColor: form.colorTag }}
              />
              <input
                type="text"
                className="input font-mono tabular text-xs flex-1"
                value={form.colorTag}
                onChange={e => setForm({ ...form, colorTag: e.target.value })}
              />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function Stat({
  label,
  value,
  accent = 'ink',
}: {
  label: string;
  value: number;
  accent?: 'ink' | 'emerald' | 'amber';
}) {
  const colorMap = {
    ink: 'text-ink-700',
    emerald: 'text-emerald-600',
    amber: 'text-amber-600',
  };
  return (
    <div className="text-center">
      <p className={`stat-value text-xl tabular ${colorMap[accent]}`}>{value}</p>
      <p className="text-[10px] text-ink-500 mt-0.5 tracking-wide">{label}</p>
    </div>
  );
}
