import { exec } from './exec';
import { fixer } from './fixer';
import { general } from './general';
import { lawman } from './lawman';
import { media } from './media';
import { medtech } from './medtech';
import { netrunner } from './netrunner';
import { nomad } from './nomad';
import { rockerboy } from './rockerboy';
import { solo } from './solo';
import { tech } from './tech';
import { crew } from './crew';
import { cyberware } from './cyberware';
import { gear } from './gear';
import { living } from './living';
import { vehicles } from './vehicles';
import { weapons } from './weapons';
import { REFERENCE_GROUPS, REFERENCE_LIST } from './list';
import type { RefPage } from './types';

const PAGES = [general, rockerboy, solo, netrunner, tech, medtech, media, exec, lawman, fixer, nomad, cyberware, weapons, gear, vehicles, living, crew];

/** Every quick reference page, in the list's order: the general one, then the roles in the book's order. */
export const REFERENCE_PAGES: RefPage[] = REFERENCE_LIST.map((l) => PAGES.find((p) => p.slug === l.slug)).filter((p) => p !== undefined);

export { referenceUrl } from './list';

/** The pages by group, for the page links and the contents. */
export const REFERENCE_BY_GROUP = REFERENCE_GROUPS.map((name) => ({ name, pages: REFERENCE_PAGES.filter((p) => REFERENCE_LIST.find((l) => l.slug === p.slug)?.group === name) })).filter((g) => g.pages.length);
