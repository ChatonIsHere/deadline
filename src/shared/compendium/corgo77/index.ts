import type { Entry } from '../types';
import { C77_ATTACHMENTS } from './attachments';
import { C77_WEAPONS } from './weapons';
import { C77_GEAR } from './gear';
import { C77_CYBERWARE } from './cyberware';
import { C77_VEHICLES } from './vehicles';
import { C77_ICONICS } from './iconics';
import { C77_DRONES } from './drones';
import { C77_TWEAKS } from './tweaks';

// Corgo's 77 Collection V3 (Corgopolis): a 2070s homebrew the table uses as an add-on. Its entries
// cite the book corgo77 and are hidden until an admin turns it on (books.ts, Settings).

export const CORGO77: Entry[] = [...C77_ATTACHMENTS, ...C77_WEAPONS, ...C77_GEAR, ...C77_CYBERWARE, ...C77_VEHICLES, ...C77_ICONICS, ...C77_DRONES, ...C77_TWEAKS];
