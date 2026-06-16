import { useState, useMemo } from 'react';
import {
  Plus,
  Filter,
  Calendar as CalendarIcon,
  Clock,
  User,
  Download,
  Pencil,
  Trash2,
  Lock,
  Unlock,
  LayoutGrid,
  List,
} from 'lucide-react';
import SeatGrid from '@/components/seats/SeatGrid';
import Modal from '@/components/common/Modal';
import { useSeatStore } from '@/store/seatStore';
import { useBookingStore } from '@/store/bookingStore';
import { todayStr, addDays } from '@/utils/time';
import type { Seat, SeatType, SeatStatus } from '@/types';

export default function SeatSchedule() {
  const areas = useSeatStore(s => s.areas);
  const seats = useSeatStore(s => s.seats);
  const bookings = useBookingStore(s => s.bookings);
  const addSeat = useSeatStore(s => s.addSeat);
  const updateSeat = useSeatStore(s => s.updateSeat);
  const removeSeat = useSeatStore(s => s.removeSeat);
  const setSeatFixedTenant = useSeatStore(s => s.setSeatFixedTenant);
  const clearFixedTenant = useSeatStore(s => s.clearFixedTenant);

  const [date, setDate] = useState(todayStr());
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedArea, setSelectedArea] = useState<string>('all');
  const [seatTypeFilter, setSeatTypeFilter] = useState<string>('all');

  const [seatModalOpen, setSeatModalOpen] = useState(false);
  const [editingSeat, setEditingSeat] = useState<Seat | null>(null);
  const [fixedModalOpen, setFixedModalOpen] = useState(false);
  const [fixedSeat, setFixedSeat] = useState<Seat | null>(null);

  const [form, setForm] = useState({
    seatNumber: '',
    areaId: '',
    type: '普通' as SeatType,
    status: '启用' as SeatStatus,
    row: 0,
    col: 0,
    isFixed: false,
  });
  const [fixedForm, setFixedForm] = useState({
    tenantName: '',
    expireAt: addDays(todayStr(), 30),
  });

  const filteredAreas = useMemo(
    () => (selectedArea === 'all' ? areas : areas.filter(a => a.id === selectedArea)),
    [selectedArea, areas],
  );

  const filteredSeats = useMemo(
    () => (seatTypeFilter === 'all' ? seats : seats.filter(s => s.type === seatTypeFilter)),
    [seats, seatTypeFilter],
  );

  function openNewSeat() {
    setEditingSeat(null);
    setForm({
      seatNumber: '',
      areaId: areas[0]?.id ?? '',
      type: '普通',
      status: '启用',
      row: 0,
      col: 0,
      isFixed: false,
    });
    setSeatModalOpen(true);
  }

  function openEditSeat(s: Seat) {
    setEditingSeat(s);
    setForm({
      seatNumber: s.seatNumber,
      areaId: s.areaId,
      type: s.type,
      status: s.status,
      row: s.row,
      col: s.col,
      isFixed: s.isFixed,
    });
    setSeatModalOpen(true);
  }

  function saveSeat() {
    if (editingSeat) {
      updateSeat(editingSeat.id, form);
    } else {
      addSeat(form);
    }
    setSeatModalOpen(false);
  }

  function openFixedModal(s: Seat) {
    setFixedSeat(s);
    setFixedForm({
      tenantName: s.fixedTenantName ?? '',
      expireAt: s.fixedExpireAt ?? addDays(todayStr(), 30),
    });
    setFixedModalOpen(true);
  }

  function saveFixed() {
    if (!fixedSeat) return;
    setSeatFixedTenant(fixedSeat.id, fixedForm.tenantName, fixedForm.expireAt);
    setFixedModalOpen(false);
  }

  const seatList = useMemo(() => {
    return filteredSeats.map(s => {
      const area = areas.find(a => a.id === s.areaId);
      const dayBk = bookings.filter(
        b =>
          b.useDate === date &&
          b.seatIds.includes(s.id) &&
          b.status !== '已取消',
      );
      return { seat: s, area, dayBk };
    });
  }, [filteredSeats, areas, bookings, date]);

  return (
    <div className="space-y-5 pb-10">
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="label">查询日期</label>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" strokeWidth={1.8} />
                  <input
                    type="date"
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    className="input pl-9 w-44"
                  />
                </div>
                {[-1, 0, 1, 3, 7].map(d => (
                  <button
                    key={d}
                    onClick={() => setDate(addDays(todayStr(), d))}
                    className={`px-2.5 py-2 rounded-lg text-xs font-medium transition-all ${
                      date === addDays(todayStr(), d)
                        ? 'bg-ink-800 text-amber-100'
                        : 'bg-sand-100 text-ink-600 hover:bg-sand-200'
                    }`}
                  >
                    {d === 0 ? '今天' : d === -1 ? '昨天' : d === 1 ? '明天' : `+${d}天`}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">时段范围</label>
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={startTime}
                  onChange={e => setStartTime(e.target.value)}
                  className="input w-28"
                />
                <span className="text-ink-400">—</span>
                <input
                  type="time"
                  value={endTime}
                  onChange={e => setEndTime(e.target.value)}
                  className="input w-28"
                />
              </div>
            </div>
          </div>

          <div className="flex items-end gap-3">
            <div>
              <label className="label">所属区域</label>
              <select
                value={selectedArea}
                onChange={e => setSelectedArea(e.target.value)}
                className="select w-36"
              >
                <option value="all">全部区域</option>
                {areas.map(a => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">座位类型</label>
              <select
                value={seatTypeFilter}
                onChange={e => setSeatTypeFilter(e.target.value)}
                className="select w-32"
              >
                <option value="all">全部类型</option>
                {['普通', '靠窗', '静音', 'VIP'].map(t => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex rounded-lg border border-sand-300 overflow-hidden">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 py-2 text-sm flex items-center gap-1.5 transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-ink-800 text-amber-100'
                    : 'bg-white text-ink-600 hover:bg-sand-50'
                }`}
              >
                <LayoutGrid className="w-4 h-4" strokeWidth={1.8} />
                总览
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-2 text-sm flex items-center gap-1.5 transition-colors ${
                  viewMode === 'list'
                    ? 'bg-ink-800 text-amber-100'
                    : 'bg-white text-ink-600 hover:bg-sand-50'
                }`}
              >
                <List className="w-4 h-4" strokeWidth={1.8} />
                列表
              </button>
            </div>
            <button onClick={openNewSeat} className="btn btn-primary">
              <Plus className="w-4 h-4" strokeWidth={2} />
              新增座位
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 2xl:grid-cols-2 gap-5 animate-stagger">
          {filteredAreas.map(area => (
            <SeatGrid
              key={area.id}
              area={area}
              seats={filteredSeats}
              bookings={bookings}
              date={date}
              startTime={startTime}
              endTime={endTime}
              onSeatClick={openEditSeat}
            />
          ))}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="card-header">
            <h3 className="card-title">座位列表（{seatList.length}）</h3>
            <button className="btn btn-outline btn-sm">
              <Download className="w-3.5 h-3.5" strokeWidth={1.8} />
              导出
            </button>
          </div>
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand-50/80 text-ink-600 sticky top-0 z-10 backdrop-blur-sm">
                <tr>
                  <th className="text-left px-6 py-3 font-medium text-xs tracking-wider">座位</th>
                  <th className="text-left px-4 py-3 font-medium text-xs tracking-wider">所属区域</th>
                  <th className="text-left px-4 py-3 font-medium text-xs tracking-wider">类型</th>
                  <th className="text-left px-4 py-3 font-medium text-xs tracking-wider">坐标</th>
                  <th className="text-left px-4 py-3 font-medium text-xs tracking-wider">状态</th>
                  <th className="text-left px-4 py-3 font-medium text-xs tracking-wider">固定租户</th>
                  <th className="text-left px-4 py-3 font-medium text-xs tracking-wider">今日占用</th>
                  <th className="text-left px-4 py-3 font-medium text-xs tracking-wider">累计使用</th>
                  <th className="text-right px-6 py-3 font-medium text-xs tracking-wider">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-200/70">
                {seatList.map(({ seat, area, dayBk }, i) => (
                  <tr
                    key={seat.id}
                    className="hover:bg-ink-50/40 transition-colors"
                  >
                    <td className="px-6 py-3.5">
                      <span className="font-mono font-semibold text-ink-800 tabular">
                        {seat.seatNumber}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: area?.colorTag }}
                        />
                        <span className="text-ink-700 text-xs">{area?.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`chip ${
                          seat.type === 'VIP'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : seat.type === '靠窗'
                            ? 'bg-sky-50 text-sky-700 border border-sky-200'
                            : seat.type === '静音'
                            ? 'bg-violet-50 text-violet-700 border border-violet-200'
                            : 'bg-ink-50 text-ink-700 border border-ink-200'
                        }`}
                      >
                        {seat.type}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-ink-600 text-xs tabular">
                      R{seat.row + 1} · C{seat.col + 1}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`chip ${
                          seat.status === '启用'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : seat.status === '维护'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-sand-100 text-ink-600 border border-sand-300'
                        }`}
                      >
                        {seat.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {seat.isFixed && seat.fixedTenantId ? (
                        <div className="flex items-center gap-1.5">
                          <Lock className="w-3 h-3 text-amber-600" strokeWidth={1.8} />
                          <div>
                            <p className="text-xs text-ink-700 font-medium">{seat.fixedTenantName}</p>
                            <p className="text-[10px] text-amber-600 tabular">到期 {seat.fixedExpireAt}</p>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => openFixedModal(seat)}
                          className="chip bg-sand-100 text-ink-500 hover:bg-amber-50 hover:text-amber-700 transition-colors"
                        >
                          <Unlock className="w-3 h-3" strokeWidth={1.8} />
                          设为固定座
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {dayBk.length > 0 ? (
                        <div className="space-y-0.5">
                          {dayBk.map(b => (
                            <div
                              key={b.id}
                              className="flex items-center gap-1.5 text-[11px] text-ink-600"
                            >
                              <Clock className="w-3 h-3 text-amber-600" strokeWidth={1.8} />
                              <span className="tabular">{b.startTime}-{b.endTime}</span>
                              <User className="w-3 h-3 text-ink-400" strokeWidth={1.8} />
                              <span>{b.studentName}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[11px] text-ink-400">无预订</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-mono tabular text-ink-700">{seat.usageCount}</span>
                      <span className="text-[10px] text-ink-400 ml-1">次</span>
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEditSeat(seat)}
                          className="p-1.5 rounded-lg hover:bg-ink-50 text-ink-500 hover:text-ink-700 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.8} />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`确认删除座位 ${seat.seatNumber}？`)) removeSeat(seat.id);
                          }}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-ink-400 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={seatModalOpen}
        onClose={() => setSeatModalOpen(false)}
        title={editingSeat ? '编辑座位' : '新增座位'}
        size="sm"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setSeatModalOpen(false)}>
              取消
            </button>
            <button className="btn btn-primary" onClick={saveSeat}>
              保存
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">座位编号 *</label>
              <input
                className="input"
                placeholder="如 A001"
                value={form.seatNumber}
                onChange={e => setForm({ ...form, seatNumber: e.target.value })}
              />
            </div>
            <div>
              <label className="label">所属区域 *</label>
              <select
                className="select"
                value={form.areaId}
                onChange={e => setForm({ ...form, areaId: e.target.value })}
              >
                {areas.map(a => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">座位类型</label>
              <select
                className="select"
                value={form.type}
                onChange={e => setForm({ ...form, type: e.target.value as SeatType })}
              >
                {(['普通', '靠窗', '静音', 'VIP'] as const).map(t => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">状态</label>
              <select
                className="select"
                value={form.status}
                onChange={e => setForm({ ...form, status: e.target.value as SeatStatus })}
              >
                {(['启用', '停用', '维护'] as const).map(t => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">行号 (Row)</label>
              <input
                type="number"
                min={0}
                className="input"
                value={form.row}
                onChange={e => setForm({ ...form, row: parseInt(e.target.value) || 0 })}
              />
            </div>
            <div>
              <label className="label">列号 (Col)</label>
              <input
                type="number"
                min={0}
                className="input"
                value={form.col}
                onChange={e => setForm({ ...form, col: parseInt(e.target.value) || 0 })}
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-ink-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.isFixed}
              onChange={e => setForm({ ...form, isFixed: e.target.checked })}
              className="w-4 h-4 rounded border-sand-300 text-ink-800 focus:ring-amber-400"
            />
            标记为可设置为固定座的座位
          </label>
        </div>
      </Modal>

      <Modal
        open={fixedModalOpen}
        onClose={() => setFixedModalOpen(false)}
        title="设置固定座租户"
        size="sm"
        footer={
          <>
            {fixedSeat?.isFixed && (
              <button
                className="btn btn-danger mr-auto"
                onClick={() => {
                  if (!fixedSeat) return;
                  clearFixedTenant(fixedSeat.id);
                  setFixedModalOpen(false);
                }}
              >
                解除固定
              </button>
            )}
            <button className="btn btn-secondary" onClick={() => setFixedModalOpen(false)}>
              取消
            </button>
            <button className="btn btn-primary" onClick={saveFixed}>
              确认
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-sand-50 border border-sand-200/70">
            <p className="text-xs text-ink-500">目标座位</p>
            <p className="font-serif text-lg font-semibold text-ink-800 mt-1">
              {fixedSeat?.seatNumber} · {areas.find(a => a.id === fixedSeat?.areaId)?.name}
            </p>
          </div>
          <div>
            <label className="label">租户姓名 *</label>
            <input
              className="input"
              placeholder="输入租户姓名"
              value={fixedForm.tenantName}
              onChange={e => setFixedForm({ ...fixedForm, tenantName: e.target.value })}
            />
          </div>
          <div>
            <label className="label">到期日期</label>
            <input
              type="date"
              className="input"
              value={fixedForm.expireAt}
              onChange={e => setFixedForm({ ...fixedForm, expireAt: e.target.value })}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
