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
import { REFERENCE_LIST } from './list';
import type { RefPage } from './types';

const PAGES = [general, rockerboy, solo, netrunner, tech, medtech, media, exec, lawman, fixer, nomad];

/** Every quick reference page, in the list's order: the general one, then the roles in the book's order. */
export const REFERENCE_PAGES: RefPage[] = REFERENCE_LIST.map((l) => PAGES.find((p) => p.slug === l.slug)).filter((p) => p !== undefined);

export { referenceUrl } from './list';
