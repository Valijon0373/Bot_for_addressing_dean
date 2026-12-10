import React, { useState, useEffect } from 'react';
import {
  HiOutlineSquares2X2,
  HiOutlineDocumentText,
  HiOutlineCog6Tooth,
  HiOutlineAcademicCap,
  HiOutlineBuildingLibrary,
  HiOutlineXMark,
  HiOutlineArrowTopRightOnSquare,
  HiChevronDown,
  HiOutlineUsers,
  HiOutlineClipboardDocumentList,
  HiOutlineKey
} from 'react-icons/hi2';
import { FACULTIES } from '../faculties';

export default function Sidebar({
  admin,
  faculties = FACULTIES,
  activeTab,
  setActiveTab,
  counts,
  isOpen,
  onClose
}) {
  const isDean = admin?.role === 'dean';
  const [settingsOpen, setSettingsOpen] = useState(activeTab.startsWith('settings'));

  useEffect(() => {
    if (activeTab.startsWith('settings')) {
      setSettingsOpen(true);
    }
  }, [activeTab]);

  const facultyNavItems = isDean
    ? []
    : faculties.map((faculty) => ({
        id: faculty.key,
        label: faculty.shortName,
        icon: HiOutlineBuildingLibrary,
        badge: counts?.byFaculty?.[faculty.key] || 0,
        badgeColor: `${faculty.badgeClass} border`
      }));

  const navItems = [
    {
      id: 'overview',
      label: 'Dashboard',
      icon: HiOutlineSquares2X2,
      badge: null
    },
    {
      id: 'appeals',
      label: isDean ? 'Fakultet Murojaatlari' : 'Barcha Murojaatlar',
      icon: HiOutlineDocumentText,
      badge: counts?.total || 0
    },
    ...facultyNavItems
  ];

  const settingsSubItems = [
    ...(!isDean
      ? [
          {
            id: 'settings_deans',
            label: 'Dekanlar (Login / Parol)',
            icon: HiOutlineUsers
          }
        ]
      : []),
    {
      id: 'settings_logs',
      label: 'Faoliyat Loglari',
      icon: HiOutlineClipboardDocumentList
    },
    {
      id: 'settings_general',
      label: 'Tizim va Parol',
      icon: HiOutlineKey
    }
  ];

  const isSettingsActive = activeTab.startsWith('settings');

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-40 lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar Drawer */}
      <aside className={`
        fixed top-0 left-0 bottom-0 z-50 w-72 bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800/80
        flex flex-col transition-transform duration-300 ease-in-out shadow-xl lg:shadow-none
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>

        {/* Brand Header */}
        <div className="p-5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-600 via-teal-500 to-emerald-400 text-white flex items-center justify-center font-bold text-base shadow-md shadow-teal-500/20 ring-2 ring-teal-500/20 shrink-0">
              <HiOutlineAcademicCap className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-sm text-slate-800 dark:text-white tracking-tight leading-tight truncate">
                  {isDean ? admin?.name || 'Dekan' : 'UrSPI Admin'}
                </h1>
                {counts?.newAppeals > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white shadow-sm shadow-rose-600/40 animate-pulse shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping shrink-0" />
                    {counts.newAppeals}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-teal-600 dark:text-teal-400 font-semibold truncate">
                {isDean ? admin?.faculty_name : 'Dekanga Murojaat Portali'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <HiOutlineXMark className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Navigation Menu */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const isAppealsTab = item.id === 'appeals';
            const hasNewAppeals = isAppealsTab && counts?.newAppeals > 0;

            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (window.innerWidth < 1024) onClose();
                }}
                className={`
                  w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 group
                  ${isActive
                    ? 'urspi-active-pill shadow-md font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                  }
                `}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className={`w-5 h-5 shrink-0 transition-all duration-200 group-hover:scale-110 ${isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400 group-hover:text-teal-500'}`} />
                  <span className="truncate">{item.label}</span>
                </div>

                {hasNewAppeals ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white shadow-sm shadow-rose-600/40 animate-pulse shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0 animate-ping" />
                    Yangi ({counts.newAppeals})
                  </span>
                ) : item.badge !== null && item.badge !== undefined ? (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : (item.badgeColor || 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700')
                  }`}>
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}

          {/* Sozlamalar Dropdown (Superadmin only) */}
          {!isDean && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setSettingsOpen((prev) => !prev)}
                className={`
                  w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 group
                  ${isSettingsActive
                    ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                  }
                `}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <HiOutlineCog6Tooth className={`w-5 h-5 shrink-0 transition-all duration-200 ${isSettingsActive ? 'text-teal-600 dark:text-teal-400' : 'text-slate-500 dark:text-slate-400 group-hover:text-teal-500'}`} />
                  <span>Sozlamalar</span>
                </div>
                <HiChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform duration-200 ${settingsOpen ? 'rotate-180 text-teal-500' : 'text-slate-400'}`}
                />
              </button>

              {settingsOpen && (
                <div className="mt-1 ml-3 pl-3 border-l-2 border-slate-200 dark:border-slate-800 space-y-1">
                  {settingsSubItems.map((sub) => {
                    const SubIcon = sub.icon;
                    const isSubActive = activeTab === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(sub.id);
                          if (window.innerWidth < 1024) onClose();
                        }}
                        className={`
                          w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all
                          ${isSubActive
                            ? 'urspi-active-pill shadow-sm font-bold'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                          }
                        `}
                      >
                        <SubIcon className={`w-4 h-4 shrink-0 ${isSubActive ? 'text-white' : 'text-slate-400'}`} />
                        <span className="truncate">{sub.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer: "Platformaga qaytish" */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800/60">
          <button
            onClick={() => window.open('https://urspi.uz', '_blank')}
            className="w-full py-2.5 px-4 rounded-xl border border-rose-400/50 text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-semibold text-xs transition-all flex items-center justify-center gap-2 active:scale-95 group shadow-sm"
          >
            <span>Platformaga qaytish</span>
            <HiOutlineArrowTopRightOnSquare className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </div>

      </aside>
    </>
  );
}
