import { netrunner } from './netrunner';
import type { RefPage } from './types';

/** Every quick reference page, in the order they're listed. The general one comes first. */
export const REFERENCE_PAGES: RefPage[] = [netrunner];

/** What's planned, so the contents can say what isn't written yet. */
export const REFERENCE_PLANNED = ['General', 'Rockerboy', 'Solo', 'Netrunner', 'Tech', 'Medtech', 'Media', 'Exec', 'Lawman', 'Fixer', 'Nomad'];

export const referenceUrl = (page?: RefPage) => (page ? `/reference/${page.slug}` : '/reference');
