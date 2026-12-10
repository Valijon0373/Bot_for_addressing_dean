export const FACULTIES = [
  {
    key: 'filologiya',
    name: 'Filologiya fakulteti',
    shortName: 'Filologiya',
    dean: 'Dekan 1',
    badgeClass: 'text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800',
    barClass: 'from-indigo-500 to-blue-500'
  },
  {
    key: 'aniq_tabiiy',
    name: 'Aniq va tabiiy fanlar fakulteti',
    shortName: 'Aniq va tabiiy fanlar',
    dean: 'Dekan 2',
    badgeClass: 'text-cyan-700 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/60 border-cyan-200 dark:border-cyan-800',
    barClass: 'from-cyan-500 to-teal-500'
  },
  {
    key: 'boshlangich',
    name: "Boshlang'ich ta'lim fakulteti",
    shortName: "Boshlang'ich ta'lim",
    dean: 'Dekan 3',
    badgeClass: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800',
    barClass: 'from-amber-500 to-orange-500'
  },
  {
    key: 'ijtimoiy',
    name: 'Ijtimoiy va amaliy fanlar fakulteti',
    shortName: 'Ijtimoiy va amaliy fanlar',
    dean: 'Dekan 4',
    badgeClass: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800',
    barClass: 'from-emerald-500 to-teal-500'
  },
  {
    key: 'pedagogika',
    name: 'Pedagogika fakulteti',
    shortName: 'Pedagogika',
    dean: 'Dekan 5',
    badgeClass: 'text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/60 border-violet-200 dark:border-violet-800',
    barClass: 'from-violet-500 to-purple-500'
  }
];

export const DEFAULT_FACULTY_STYLE = {
  badgeClass: 'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800',
  barClass: 'from-teal-500 to-cyan-500'
};

export const deriveShortName = (name = '') => {
  const cleaned = String(name).trim();
  if (!cleaned) return '';
  const stripped = cleaned.replace(/\s+fakulteti$/i, '').trim();
  return stripped || cleaned;
};

export const mergeFaculties = (apiFaculties) => {
  if (!Array.isArray(apiFaculties) || apiFaculties.length === 0) {
    return FACULTIES;
  }
  return apiFaculties.map((item) => {
    const base = FACULTIES.find((f) => f.key === item.key);
    const name = (item.name || base?.name || '').trim();
    return {
      key: item.key,
      name,
      shortName: item.shortName || deriveShortName(name) || base?.shortName || name,
      dean: (item.dean || base?.dean || '').trim(),
      badgeClass: base?.badgeClass || DEFAULT_FACULTY_STYLE.badgeClass,
      barClass: base?.barClass || DEFAULT_FACULTY_STYLE.barClass
    };
  });
};

export const getFacultyByKey = (key, list = FACULTIES) => list.find((f) => f.key === key) || null;
