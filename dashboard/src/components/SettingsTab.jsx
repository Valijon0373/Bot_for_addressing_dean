import React, { useState, useEffect, useCallback } from 'react';
import {
  HiOutlineCog6Tooth,
  HiOutlineCircleStack,
  HiOutlineKey,
  HiOutlineCheckCircle,
  HiOutlineCheck,
  HiOutlineUsers,
  HiOutlineClipboardDocumentList,
  HiOutlinePencilSquare,
  HiOutlineArrowPath,
  HiOutlineMagnifyingGlass,
  HiOutlineXMark,
  HiOutlineExclamationCircle
} from 'react-icons/hi2';
import { TbBrandTelegram } from 'react-icons/tb';
import { api } from '../api';
import { FACULTIES } from '../faculties';

const ACTION_BADGES = {
  LOGIN: {
    label: 'Kirish',
    cls: 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
  },
  STATUS_UPDATE: {
    label: "Holat o'zgarishi",
    cls: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
  },
  REPLY_SENT: {
    label: 'Javob yuborildi',
    cls: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
  },
  PASSWORD_CHANGED: {
    label: 'Parol yangilandi',
    cls: 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800'
  },
  DEAN_UPDATED: {
    label: 'Dekan tahrirlandi',
    cls: 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800'
  }
};

export default function SettingsTab({ admin, faculties = FACULTIES, section = 'general', onToast, onFacultiesUpdated }) {
  const isDean = admin?.role === 'dean';

  // Password change state
  const [passForm, setPassForm] = useState({ oldPass: '', newPass: '', confirmPass: '' });
  const [passLoading, setPassLoading] = useState(false);
  const [msg, setMsg] = useState(null);

  // Deans management state
  const [deans, setDeans] = useState([]);
  const [deansLoading, setDeansLoading] = useState(false);
  const [editingDean, setEditingDean] = useState(null);
  const [deanForm, setDeanForm] = useState({ faculty_name: '', username: '', name: '', password: '' });
  const [deanSaving, setDeanSaving] = useState(false);

  // Activity logs state
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logSearch, setLogSearch] = useState('');
  const [logFacultyFilter, setLogFacultyFilter] = useState('ALL');
  const [logActionFilter, setLogActionFilter] = useState('ALL');

  const fetchDeans = useCallback(async () => {
    if (isDean) return;
    setDeansLoading(true);
    try {
      const data = await api.getDeans();
      setDeans(data || []);
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.error || "Dekanlarni yuklashda xatolik" });
    } finally {
      setDeansLoading(false);
    }
  }, [isDean]);

  const fetchLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const data = await api.getLogs({
        faculty_key: logFacultyFilter,
        action: logActionFilter,
        search: logSearch
      });
      setLogs(data || []);
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.error || "Loglarni yuklashda xatolik" });
    } finally {
      setLogsLoading(false);
    }
  }, [logFacultyFilter, logActionFilter, logSearch]);

  useEffect(() => {
    setMsg(null);
    if (section === 'deans' && !isDean) {
      fetchDeans();
    } else if (section === 'logs') {
      fetchLogs();
    }
  }, [section, isDean, fetchDeans, fetchLogs]);

  const handlePassChange = async (e) => {
    e.preventDefault();
    setMsg(null);
    if (passForm.newPass !== passForm.confirmPass) {
      setMsg({ type: 'error', text: 'Yangi parollar mos kelmadi' });
      return;
    }
    setPassLoading(true);
    try {
      const res = await api.changePassword(passForm.oldPass, passForm.newPass);
      setMsg({ type: 'success', text: res.message || "Parol muvaffaqiyatli o'zgartirildi" });
      setPassForm({ oldPass: '', newPass: '', confirmPass: '' });
      if (onToast) onToast("Parol muvaffaqiyatli o'zgartirildi");
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setPassLoading(false);
    }
  };

  const openEditDean = (dean) => {
    setEditingDean(dean);
    setDeanForm({
      faculty_name: dean.faculty_name || '',
      username: dean.username || '',
      name: dean.name || '',
      password: ''
    });
  };

  const handleSaveDean = async (e) => {
    e.preventDefault();
    if (!editingDean) return;
    setDeanSaving(true);
    setMsg(null);
    try {
      const res = await api.updateDean(editingDean.id, {
        faculty_name: deanForm.faculty_name,
        username: deanForm.username,
        name: deanForm.name,
        ...(deanForm.password.trim() ? { password: deanForm.password.trim() } : {})
      });
      setEditingDean(null);
      setMsg({ type: 'success', text: res.message || "Fakultet va dekan ma'lumotlari saqlandi" });
      if (onToast) onToast("Fakultet va dekan ma'lumotlari yangilandi");
      fetchDeans();
      if (onFacultiesUpdated) onFacultiesUpdated();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setDeanSaving(false);
    }
  };

  const formatLogDate = (iso) => {
    if (!iso) return '-';
    const d = new Date(iso.endsWith('Z') || iso.includes('+') ? iso : `${iso.replace(' ', 'T')}Z`);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleString('uz-UZ');
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-fadeIn">

      {/* Notification Alert */}
      {msg && (
        <div className={`p-4 rounded-xl text-xs font-bold flex items-center justify-between gap-2 ${
          msg.type === 'success'
            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
            : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
        }`}>
          <div className="flex items-center gap-2">
            {msg.type === 'success' ? <HiOutlineCheckCircle className="w-4 h-4 shrink-0" /> : <HiOutlineExclamationCircle className="w-4 h-4 shrink-0" />}
            <span>{msg.text}</span>
          </div>
          <button onClick={() => setMsg(null)} className="p-1 hover:opacity-70">
            <HiOutlineXMark className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* SECTION 1: DEANS & CREDENTIALS (Superadmin only) */}
      {section === 'deans' && !isDean && (
        <>
          <div className="urspi-card p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 text-xs font-bold mb-2">
                <HiOutlineUsers className="w-4 h-4" /> Dekanlar Boshqaruvi
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Fakultet Dekanlari (Login va Parollar)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Har bir dekan faqat o'z login/paroli orqali kirib, o'z fakultetiga kelgan murojaatlarni ko'radi. Standart boshlang'ich parol: <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono font-bold text-teal-600 dark:text-teal-400">dekan123</code>
              </p>
            </div>
            <button
              type="button"
              onClick={fetchDeans}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors"
            >
              <HiOutlineArrowPath className={`w-4 h-4 ${deansLoading ? 'animate-spin' : ''}`} />
              <span>Yangilash</span>
            </button>
          </div>

          <div className="urspi-card rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300 border-collapse">
                <thead className="bg-slate-100/90 dark:bg-slate-950 text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-5 py-3.5 border-r border-slate-200 dark:border-slate-800">Fakultet</th>
                    <th className="px-5 py-3.5 border-r border-slate-200 dark:border-slate-800">Dekan (F.I.Sh)</th>
                    <th className="px-5 py-3.5 border-r border-slate-200 dark:border-slate-800">Login (Username)</th>
                    <th className="px-5 py-3.5 text-right">Amal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {deansLoading ? (
                    <tr>
                      <td colSpan="4" className="px-5 py-10 text-center text-xs text-slate-400">
                        Dekanlar yuklanmoqda...
                      </td>
                    </tr>
                  ) : deans.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="px-5 py-10 text-center text-xs text-slate-400">
                        Dekan hisoblari topilmadi
                      </td>
                    </tr>
                  ) : (
                    deans.map((dean) => (
                      <tr key={dean.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-4 font-bold text-slate-900 dark:text-white border-r border-slate-200 dark:border-slate-800">
                          {dean.faculty_name}
                        </td>
                        <td className="px-5 py-4 font-semibold border-r border-slate-200 dark:border-slate-800">
                          👨‍💼 {dean.name}
                        </td>
                        <td className="px-5 py-4 border-r border-slate-200 dark:border-slate-800">
                          <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                            {dean.username}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => openEditDean(dean)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-600 text-teal-700 dark:text-teal-300 hover:text-white border border-teal-200 dark:border-teal-800 text-xs font-bold transition-all"
                          >
                            <HiOutlinePencilSquare className="w-4 h-4" />
                            <span>Tahrirlash</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Edit Dean Modal */}
          {editingDean && (
            <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
              <form
                onSubmit={handleSaveDean}
                className="w-full max-w-md urspi-card bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Fakultet va Dekan Hisobini Tahrirlash
                    </h3>
                    <p className="text-xs text-teal-600 dark:text-teal-400 font-semibold">
                      {editingDean.faculty_name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingDean(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <HiOutlineXMark className="w-5 h-5" />
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Fakultet nomi (Dashboard va Botda ko'rinadi)
                  </label>
                  <input
                    type="text"
                    required
                    value={deanForm.faculty_name}
                    onChange={(e) => setDeanForm({ ...deanForm, faculty_name: e.target.value })}
                    placeholder="Masalan: Filologiya fakulteti"
                    className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl p-2.5 focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Dekan Ismi / F.I.Sh (Botda ham ko'rinadi)
                  </label>
                  <input
                    type="text"
                    required
                    value={deanForm.name}
                    onChange={(e) => setDeanForm({ ...deanForm, name: e.target.value })}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl p-2.5 focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Login (Username)
                  </label>
                  <input
                    type="text"
                    required
                    value={deanForm.username}
                    onChange={(e) => setDeanForm({ ...deanForm, username: e.target.value })}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs font-mono rounded-xl p-2.5 focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Yangi Parol (o'zgartirmaslik uchun bo'sh qoldiring)
                  </label>
                  <input
                    type="password"
                    value={deanForm.password}
                    onChange={(e) => setDeanForm({ ...deanForm, password: e.target.value })}
                    placeholder="Kamida 4 ta belgi..."
                    className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl p-2.5 focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingDean(null)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    Bekor qilish
                  </button>
                  <button
                    type="submit"
                    disabled={deanSaving}
                    className="px-4 py-2 rounded-xl urspi-active-pill text-xs font-bold shadow-md disabled:opacity-50"
                  >
                    {deanSaving ? 'Saqlanmoqda...' : 'Saqlash'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </>
      )}

      {/* SECTION 2: ACTIVITY LOGS */}
      {section === 'logs' && (
        <>
          <div className="urspi-card p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 text-xs font-bold mb-2">
                <HiOutlineClipboardDocumentList className="w-4 h-4" /> Faoliyat Loglari
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {isDean ? `${admin?.faculty_name} — Dekan Loglari` : 'Dekanlar va Tizim Loglari'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Tizimga kirishlar, murojaat holatini o'zgartirish va javob yuborish tarixi
              </p>
            </div>

            <button
              type="button"
              onClick={fetchLogs}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors"
            >
              <HiOutlineArrowPath className={`w-4 h-4 ${logsLoading ? 'animate-spin' : ''}`} />
              <span>Yangilash</span>
            </button>
          </div>

          <div className="urspi-card rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
            {/* Filters */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-900/40">
              <div className="relative w-full sm:w-64">
                <HiOutlineMagnifyingGlass className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Loglardan qidirish..."
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs rounded-xl pl-9 pr-3 py-1.5 focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!isDean && (
                  <select
                    value={logFacultyFilter}
                    onChange={(e) => setLogFacultyFilter(e.target.value)}
                    className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl px-3 py-1.5 focus:outline-none focus:border-teal-500"
                  >
                    <option value="ALL">Barcha Fakultetlar</option>
                    {faculties.map((f) => (
                      <option key={f.key} value={f.key}>
                        {f.shortName}
                      </option>
                    ))}
                  </select>
                )}

                <select
                  value={logActionFilter}
                  onChange={(e) => setLogActionFilter(e.target.value)}
                  className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl px-3 py-1.5 focus:outline-none focus:border-teal-500"
                >
                  <option value="ALL">Barcha Amallar</option>
                  <option value="LOGIN">Kirish</option>
                  <option value="STATUS_UPDATE">Holat o'zgarishi</option>
                  <option value="REPLY_SENT">Javob yuborildi</option>
                  <option value="PASSWORD_CHANGED">Parol yangilandi</option>
                  {!isDean && <option value="DEAN_UPDATED">Dekan tahrirlandi</option>}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300 border-collapse">
                <thead className="bg-slate-100/90 dark:bg-slate-950 font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3 border-r border-slate-200 dark:border-slate-800">Sana / Vaqt</th>
                    <th className="px-4 py-3 border-r border-slate-200 dark:border-slate-800">Foydalanuvchi</th>
                    <th className="px-4 py-3 border-r border-slate-200 dark:border-slate-800">Fakultet</th>
                    <th className="px-4 py-3 border-r border-slate-200 dark:border-slate-800">Amal</th>
                    <th className="px-4 py-3">Tafsilotlar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {logsLoading ? (
                    <tr>
                      <td colSpan="5" className="px-4 py-10 text-center text-slate-400">
                        Loglar yuklanmoqda...
                      </td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-4 py-10 text-center text-slate-400">
                        Hozircha log yozuvlari mavjud emas
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => {
                      const badge = ACTION_BADGES[log.action] || {
                        label: log.action,
                        cls: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      };
                      return (
                        <tr key={log.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                          <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-slate-800">
                            {formatLogDate(log.created_at)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap border-r border-slate-200 dark:border-slate-800">
                            <div className="font-bold text-slate-900 dark:text-white">{log.admin_name || log.admin_username}</div>
                            <div className="font-mono text-[11px] text-slate-400">@{log.admin_username}</div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap border-r border-slate-200 dark:border-slate-800">
                            {log.faculty_name || (
                              <span className="text-slate-400 italic">Super Admin</span>
                            )}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap border-r border-slate-200 dark:border-slate-800">
                            <span className={`inline-flex px-2.5 py-1 rounded-lg font-bold border ${badge.cls}`}>
                              {badge.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-medium">
                            {log.details}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* SECTION 3: GENERAL SYSTEM & OWN PASSWORD */}
      {section === 'general' && (
        <>
          <div className="urspi-card p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between shadow-sm">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 text-xs font-bold mb-2">
                <HiOutlineCog6Tooth className="w-4 h-4" /> Tizim Sozlamalari
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Tizim va Xavfsizlik Sozlamalari
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Parolni o'zgartirish, Telegram bot va ma'lumotlar bazasi holati
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Telegram Bot Info */}
            <div className="urspi-card p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-4 shadow-sm">
              <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <TbBrandTelegram className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                Telegram Bot va Server Holati
              </h3>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">Bot Integratsiyasi:</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span> Faol
                  </span>
                </div>

                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">Joriy Hisob:</span>
                  <span className="text-slate-800 dark:text-slate-200 font-bold">
                    {admin?.name} (@{admin?.username})
                  </span>
                </div>

                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">Faol Fakultetlar:</span>
                  <span className="text-slate-800 dark:text-slate-200 font-bold">5 ta fakultet</span>
                </div>

                <div className="flex justify-between py-2">
                  <span className="text-slate-500 dark:text-slate-400">Baza Turi:</span>
                  <span className="text-slate-800 dark:text-slate-200 font-bold flex items-center gap-1.5">
                    <HiOutlineCircleStack className="w-4 h-4 text-teal-500" /> SQLite (Local File)
                  </span>
                </div>
              </div>
            </div>

            {/* Change Own Password */}
            <form onSubmit={handlePassChange} className="urspi-card p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-4 shadow-sm">
              <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <HiOutlineKey className="w-5 h-5 text-amber-500" />
                Parolni O'zgartirish
              </h3>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Eski Parol</label>
                <input
                  type="password"
                  required
                  value={passForm.oldPass}
                  onChange={(e) => setPassForm({ ...passForm, oldPass: e.target.value })}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl p-2.5 focus:outline-none focus:border-teal-500 shadow-inner"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Yangi Parol</label>
                <input
                  type="password"
                  required
                  value={passForm.newPass}
                  onChange={(e) => setPassForm({ ...passForm, newPass: e.target.value })}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl p-2.5 focus:outline-none focus:border-teal-500 shadow-inner"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Yangi Parolni Tasdiqlang</label>
                <input
                  type="password"
                  required
                  value={passForm.confirmPass}
                  onChange={(e) => setPassForm({ ...passForm, confirmPass: e.target.value })}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs rounded-xl p-2.5 focus:outline-none focus:border-teal-500 shadow-inner"
                />
              </div>

              <button
                type="submit"
                disabled={passLoading}
                className="w-full py-2.5 rounded-xl urspi-active-pill font-bold text-xs transition-all flex items-center justify-center gap-2 active:scale-95 shadow-md disabled:opacity-50"
              >
                <HiOutlineCheck className="w-4 h-4" />
                <span>{passLoading ? 'Saqlanmoqda...' : 'Parolni Saqlash'}</span>
              </button>
            </form>
          </div>
        </>
      )}

    </div>
  );
}
