import { combat } from './combat';
import { corgo77 } from './corgo77';
import { crew } from './crew';
import { cyberware } from './cyberware';
import { districts } from './districts';
import { exec } from './exec';
import { fixer } from './fixer';
import { gear } from './gear';
import { general } from './general';
import { gm } from './gm';
import { gmTables } from './gm-tables';
import { houseRules } from './house-rules';
import { lawman } from './lawman';
import { living } from './living';
import { media } from './media';
import { medtech } from './medtech';
import { nightCity } from './night-city';
import { netrunner } from './netrunner';
import { nomad } from './nomad';
import { npcs } from './npcs';
import { rockerboy } from './rockerboy';
import { solo } from './solo';
import { tech } from './tech';
import { vehicles } from './vehicles';
import { weapons } from './weapons';
import { REFERENCE_GROUPS, REFERENCE_LIST, type ReferenceSlug } from './list';
import type { RefContent, RefPage } from './types';

/** Every page's content by slug: one missing from here fails to compile. */
const CONTENT: Record<ReferenceSlug, RefContent> = { general, combat, 'house-rules': houseRules, gm, 'gm-tables': gmTables, rockerboy, solo, netrunner, tech, medtech, media, exec, lawman, fixer, nomad, cyberware, weapons, gear, vehicles, corgo77, 'night-city': nightCity, districts, npcs, living, crew };

/** Every quick reference page, in the list's order: the general one, then the roles in the book's order. */
export const REFERENCE_PAGES: RefPage[] = REFERENCE_LIST.map((l) => ({ ...CONTENT[l.slug], slug: l.slug, title: l.title }));

export { referenceUrl } from './list';

/** The pages by group, for the page links and the contents. */
export const REFERENCE_BY_GROUP = REFERENCE_GROUPS.map((name) => ({ name, pages: REFERENCE_PAGES.filter((_, i) => REFERENCE_LIST[i].group === name) }));
