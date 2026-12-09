export const FACULTIES = [
  {
    key: 'filologiya',
    name: 'Filologiya fakulteti',
    shortName: 'Filologiya',
    dean: 'Dekan 1',
    defaultUsername: 'dekan_filologiya',
    aliases: [],
  },
  {
    key: 'aniq_tabiiy',
    name: 'Aniq va tabiiy fanlar fakulteti',
    shortName: 'Aniq va tabiiy fanlar',
    dean: 'Dekan 2',
    defaultUsername: 'dekan_aniq',
    aliases: [],
  },
  {
    key: 'boshlangich',
    name: "Boshlang'ich ta'lim fakulteti",
    shortName: "Boshlang'ich ta'lim",
    dean: 'Dekan 3',
    defaultUsername: 'dekan_boshlangich',
    aliases: ["boşlanğiç ta'lim fakulteti", "boshlangich ta'lim fakulteti"],
  },
  {
    key: 'ijtimoiy',
    name: 'Ijtimoiy va amaliy fanlar fakulteti',
    shortName: 'Ijtimoiy va amaliy fanlar',
    dean: 'Dekan 4',
    defaultUsername: 'dekan_ijtimoiy',
    aliases: [],
  },
  {
    key: 'pedagogika',
    name: 'Pedagogika fakulteti',
    shortName: 'Pedagogika',
    dean: 'Dekan 5',
    defaultUsername: 'dekan_pedagogika',
    aliases: [],
  },
];

export const DEFAULT_DEAN_PASSWORD = process.env.DEFAULT_DEAN_PASSWORD || 'dekan123';

export const findFacultyByText = (text) => {
  const normalized = (text || '').trim().toLowerCase();
  return FACULTIES.find(
    (f) =>
      f.name.toLowerCase() === normalized ||
      f.shortName.toLowerCase() === normalized ||
      (f.aliases && f.aliases.includes(normalized))
  );
};
