import { normalize } from "../text";

export function resumeContains(resume: string, snippet: string): boolean {
  const haystack = normalize(resume);
  const needle = normalize(snippet).slice(0, 48);
  return needle.length >= 3 && haystack.includes(needle);
}

export function keepGrounded(values: string[], resume: string, profileSkills: string[]): string[] {
  const allowed = new Set(profileSkills.map((skill) => normalize(skill)));
  return values.filter((value) => allowed.has(normalize(value)) || resumeContains(resume, value));
}
