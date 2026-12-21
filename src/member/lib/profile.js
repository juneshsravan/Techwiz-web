// Shared helpers for member profiles

export function ordinal(n) {
  const suffix = { 1: 'st', 2: 'nd', 3: 'rd' }[n] ?? 'th';
  return `${n}${suffix}`;
}

export function getCompleteness(profile, details) {
  const checks = [
    { done: Boolean(profile?.avatar_url), tip: 'Add a profile photo' },
    { done: Boolean(profile?.full_name?.trim()), tip: 'Add your full name' },
    { done: (profile?.bio ?? '').trim().length >= 20, tip: 'Write a short bio (20+ characters)' },
    { done: Boolean(profile?.course && profile?.college), tip: 'Add your course and college' },
    { done: Boolean(profile?.year_of_study), tip: 'Add your year of study' },
    { done: Boolean(profile?.location), tip: 'Add your location' },
    { done: (details?.domains?.length ?? 0) >= 1, tip: 'Pick your domain' },
    { done: (details?.skills?.length ?? 0) >= 3, tip: 'Add at least 3 skills' },
    { done: Boolean(details?.github_url), tip: 'Link your GitHub' },
    { done: Boolean(details?.linkedin_url), tip: 'Link your LinkedIn' },
  ];

  const doneCount = checks.filter((c) => c.done).length;
  return {
    percent: Math.round((doneCount / checks.length) * 100),
    missing: checks.filter((c) => !c.done).map((c) => c.tip),
  };
}

export const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;

export function isValidGithubUrl(url) {
  return /^https?:\/\/(www\.)?github\.com\/[A-Za-z0-9-]+\/?$/i.test(url);
}

export function isValidLinkedinUrl(url) {
  return /^https?:\/\/([a-z]{2,3}\.)?linkedin\.com\/(in|pub)\/[^\s/]+\/?$/i.test(url);
}

export function githubUsernameFromUrl(url) {
  const match = url?.match(/github\.com\/([A-Za-z0-9-]+)/i);
  return match ? match[1] : null;
}

// Turn "", "  " into null so the database stores empty fields cleanly
export function clean(value) {
  if (typeof value !== 'string') return value ?? null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

// Public avatar URL -> storage path inside the "avatars" bucket
export function avatarPathFromUrl(url) {
  const marker = '/storage/v1/object/public/avatars/';
  const index = url?.indexOf(marker) ?? -1;
  return index === -1 ? null : decodeURIComponent(url.slice(index + marker.length).split('?')[0]);
}

export const SKILL_SUGGESTIONS = [
  'Python', 'Java', 'C', 'C++', 'JavaScript', 'TypeScript', 'React', 'Node.js', 'Express',
  'HTML', 'CSS', 'Tailwind', 'SQL', 'PostgreSQL', 'MongoDB', 'Supabase', 'Firebase',
  'Git', 'Docker', 'AWS', 'Linux', 'Machine Learning', 'Deep Learning', 'NLP',
  'Data Analysis', 'Pandas', 'TensorFlow', 'PyTorch', 'Figma', 'UI/UX',
  'Flutter', 'Kotlin', 'Android', 'Cybersecurity', 'DSA', 'Competitive Programming',
];
