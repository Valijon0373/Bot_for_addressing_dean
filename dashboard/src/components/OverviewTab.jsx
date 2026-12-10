import React from 'react';
import {
  HiOutlineInboxStack,
  HiOutlineCheckCircle,
  HiOutlineClock,
  HiOutlineChartPie,
  HiOutlineCheckBadge,
  HiOutlineBuildingLibrary,
  HiOutlineChartBar
} from 'react-icons/hi2';
import { PiBellRingingLight } from 'react-icons/pi';
import { FACULTIES } from '../faculties';

export default function OverviewTab({ admin, faculties = FACULTIES, stats, setActiveTab }) {
  const isDean = admin?.role === 'dean';
  const total = stats?.total || 0;

  const newCount = stats?.byStatus?.find((s) => s.status === 'Yangi')?.count || 0;
  const progressCount = stats?.byStatus?.find((s) => s.status === 'Jarayonda')?.count || 0;
  const doneCount = stats?.byStatus?.find((s) => s.status === 'Bajarildi')?.count || 0;

  const getFacultyCount = (key) =>
    stats?.byCategory?.find((c) => c.category_key === key)?.count || 0;

  const statCards = [
    {
      id: 'total',
      title: 'Jami Murojaatlar',
      count: total,
      icon: HiOutlineInboxStack,
      bgColor: 'bg-blue-50 dark:bg-blue-950/40',
      iconColor: 'text-blue-500 dark:text-blue-400',
      borderColor: 'border-blue-100 dark:border-blue-900/40',
      onClick: () => setActiveTab('appeals')
    },
    {
      id: 'yangi',
      title: 'Yangi Murojaatlar',
      count: newCount,
      icon: PiBellRingingLight,
      bgColor: 'bg-emerald-50 dark:bg-emerald-950/40',
      iconColor: 'text-emerald-500 dark:text-emerald-400',
      borderColor: 'border-emerald-100 dark:border-emerald-900/40',
      onClick: () => setActiveTab('appeals')
    },
    {
      id: 'jarayonda',
      title: "Ko'rib chiqilmoqda",
      count: progressCount,
      icon: HiOutlineClock,
      bgColor: 'bg-purple-50 dark:bg-purple-950/40',
      iconColor: 'text-purple-500 dark:text-purple-400',
      borderColor: 'border-purple-100 dark:border-purple-900/40',
      onClick: () => setActiveTab('appeals')
    },
    {
      id: 'bajarildi',
      title: 'Hal Etilgan (Bajarildi)',
      count: doneCount,
      icon: HiOutlineCheckCircle,
      bgColor: 'bg-teal-50 dark:bg-teal-950/40',
      iconColor: 'text-teal-500 dark:text-teal-400',
      borderColor: 'border-teal-100 dark:border-teal-900/40',
      onClick: () => setActiveTab('appeals')
    }
  ];

  return (
    <div className="space-y-8 animate-fadeIn">

      {/* Heading */}
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          {isDean ? admin?.faculty_name : 'Dekanga Murojaat — Umumiy Statistika'}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {isDean
            ? `👨‍💼 ${admin?.name || 'Dekan'} — fakultetingizga kelib tushgan murojaatlar statistikasi`
            : 'Fakultet dekanlariga Telegram bot orqali kelib tushgan murojaatlar statistikasi'}
        </p>
      </div>

      {/* Status Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              onClick={card.onClick}
              className={`
                urspi-card p-5 rounded-2xl flex items-center gap-4 cursor-pointer
                hover:shadow-md transition-all duration-200 border ${card.borderColor}
              `}
            >
              <div className={`w-13 h-13 p-3 rounded-2xl ${card.bgColor} flex items-center justify-center shrink-0 shadow-inner`}>
                <Icon className={`w-7 h-7 ${card.iconColor}`} />
              </div>

              <div>
                <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {card.count}
                </div>
                <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">
                  {card.title}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Faculty Quick Cards (Superadmin only) */}
      {!isDean && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <HiOutlineBuildingLibrary className="w-5 h-5 text-teal-500" />
            <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
              Fakultetlar bo'yicha murojaatlar
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {faculties.map((faculty) => {
              const count = getFacultyCount(faculty.key);
              return (
                <button
                  key={faculty.key}
                  type="button"
                  onClick={() => setActiveTab(faculty.key)}
                  className="urspi-card p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-left hover:shadow-md hover:border-teal-400/60 transition-all group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                        {faculty.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
                        👨‍💼 {faculty.dean}
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-xl text-xs font-black border shrink-0 ${faculty.badgeClass}`}>
                      {count} ta
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Analytics & Reports */}
      <div className="space-y-6">
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <HiOutlineChartBar className="w-5 h-5 text-indigo-500" />
          <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Tahliliy Hisobotlar & Statistika</h3>
        </div>

        <div className={`grid grid-cols-1 ${isDean ? '' : 'md:grid-cols-2'} gap-6`}>
          {/* Faculty Share Chart Box (Superadmin only) */}
          {!isDean && (
            <div className="urspi-card p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-4 flex items-center gap-2">
                <HiOutlineChartPie className="w-5 h-5 text-teal-500" />
                Fakultetlar Kesimida Taqsimot
              </h3>

              <div className="space-y-4">
                {faculties.map((faculty) => {
                  const count = getFacultyCount(faculty.key);
                  const pct = total ? Math.round((count / total) * 100) : 0;
                  return (
                    <div key={faculty.key}>
                      <div className="flex justify-between items-center text-xs font-bold mb-1.5">
                        <span className="text-slate-700 dark:text-slate-300 truncate pr-2">
                          {faculty.shortName}
                        </span>
                        <span className="text-slate-800 dark:text-white font-black shrink-0">
                          {count} ta ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-950 overflow-hidden border border-slate-200 dark:border-slate-800">
                        <div
                          className={`h-full bg-gradient-to-r ${faculty.barClass} rounded-full transition-all duration-700`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Resolution Ratios Box */}
          <div className="urspi-card p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-4 flex items-center gap-2">
                <HiOutlineCheckBadge className="w-5 h-5 text-emerald-500" />
                Ijro Samaradorligi
              </h3>

              <div className="grid grid-cols-2 gap-4 text-center">
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
                  <div className="text-xs text-slate-600 dark:text-slate-400 font-bold mb-1">Muvaffaqiyatli Hal Etilgan</div>
                  <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{doneCount}</div>
                  <div className="text-[10px] text-slate-500 font-semibold mt-1">{total ? Math.round((doneCount / total) * 100) : 0}% umumiy bazadan</div>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60">
                  <div className="text-xs text-slate-600 dark:text-slate-400 font-bold mb-1">Jarayonda / Kutilayotgan</div>
                  <div className="text-2xl font-black text-amber-600 dark:text-amber-400">{progressCount + newCount}</div>
                  <div className="text-[10px] text-slate-500 font-semibold mt-1">Ijro kutilmoqda</div>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Jami murojaatlar soni</span>
              <span className="font-black text-slate-800 dark:text-white text-sm">{total} ta</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
