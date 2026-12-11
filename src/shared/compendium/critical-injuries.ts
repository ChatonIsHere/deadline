import type { CriticalInjury, Source } from './types';

// Critical Injuries to the body and the head. Descriptions in our own words.
//
// Two or more 6s on a melee or ranged attack's damage dice: roll `2d6` on the Body table (Head for an Aimed Shot
// at the head), rerolling any the target already has. Each also deals 5 bonus damage straight to HP. Printed in
// Friday Night Firefight (Core pp. 187–188) and again in Trauma Team (pp. 221–222); the Mission Kit's box set
// reprints six per table on `1d6` (Rule Book p. 13), not in play.

const N_A = 'N/A';

function injury(category: 'Body' | 'Head', roll: number, id: string, name: string, text: string, quickFix: string, treatment: string, sources: Source[]): CriticalInjury {
    return { kind: 'critical-injuries', id, name, category, roll: String(roll), text, quickFix, treatment, sources };
}

const body = (roll: number, id: string, name: string, text: string, quickFix: string, treatment: string, boxSet = false) =>
    injury('Body', roll, id, name, text, quickFix, treatment, [{ book: 'core', page: '187' }, { book: 'core', page: '221' }, ...(boxSet ? [{ book: 'mk' as const, page: '13' }] : [])]);

const head = (roll: number, id: string, name: string, text: string, quickFix: string, treatment: string, boxSet = false) =>
    injury('Head', roll, id, name, text, quickFix, treatment, [{ book: 'core', page: '188' }, { book: 'core', page: roll <= 6 ? '221' : '222' }, ...(boxSet ? [{ book: 'mk' as const, page: '13' }] : [])]);

const RIBS = 'Each Turn you move more than 4 m on foot, take the 5 bonus damage again.';
const SURGERY_ONLY = (dv: number) => `Surgery DV${dv}`;
const PERMANENT = 'The Quick Fix is permanent';

export const CRITICAL_INJURIES: CriticalInjury[] = [
    // ── Body ──
    body(2, 'dismembered-arm', 'Dismembered Arm', 'Arm gone; drop what it held. Base Death Save penalty +1.', N_A, SURGERY_ONLY(17)),
    body(3, 'dismembered-hand', 'Dismembered Hand', 'Hand gone; drop what it held. Base Death Save penalty +1.', N_A, SURGERY_ONLY(17)),
    body(4, 'collapsed-lung', 'Collapsed Lung', '−2 MOVE (min 1). Base Death Save penalty +1.', 'Paramedic DV15', SURGERY_ONLY(15)),
    body(5, 'broken-ribs', 'Broken Ribs', RIBS, 'Paramedic DV13', 'Paramedic DV15 or Surgery DV13', true),
    body(6, 'broken-arm', 'Broken Arm', 'Arm unusable; drop what it held.', 'Paramedic DV13', 'Paramedic DV15 or Surgery DV13', true),
    body(7, 'foreign-object-body', 'Foreign Object', RIBS, 'First Aid or Paramedic DV13', PERMANENT, true),
    body(8, 'broken-leg', 'Broken Leg', '−4 MOVE (min 1).', 'Paramedic DV13', 'Paramedic DV15 or Surgery DV13', true),
    body(9, 'torn-muscle', 'Torn Muscle', '−2 to melee attacks.', 'First Aid or Paramedic DV13', PERMANENT, true),
    body(10, 'spinal-injury', 'Spinal Injury', 'No Action next Turn (Move Action still allowed). Base Death Save penalty +1.', 'Paramedic DV15', SURGERY_ONLY(15)),
    body(11, 'crushed-fingers', 'Crushed Fingers', '−4 to all Actions with that hand.', 'Paramedic DV13', SURGERY_ONLY(15), true),
    body(12, 'dismembered-leg', 'Dismembered Leg', 'Leg gone. −6 MOVE (min 1), can\'t dodge. Base Death Save penalty +1.', N_A, SURGERY_ONLY(17)),

    // ── Head ──
    head(2, 'lost-eye', 'Lost Eye', 'Eye gone. −4 to ranged attacks and sight-based Perception. Base Death Save penalty +1.', N_A, SURGERY_ONLY(17)),
    head(3, 'brain-injury', 'Brain Injury', '−2 to all Actions. Base Death Save penalty +1.', N_A, SURGERY_ONLY(17), true),
    head(4, 'damaged-eye', 'Damaged Eye', '−2 to ranged attacks and sight-based Perception.', 'Paramedic DV15', SURGERY_ONLY(13), true),
    head(5, 'concussion', 'Concussion', '−2 to all Actions.', 'First Aid or Paramedic DV13', PERMANENT, true),
    head(6, 'broken-jaw', 'Broken Jaw', '−4 to all Actions involving speech.', 'Paramedic DV13', 'Paramedic or Surgery DV13'),
    head(7, 'foreign-object-head', 'Foreign Object', RIBS, 'First Aid or Paramedic DV13', PERMANENT),
    head(8, 'whiplash', 'Whiplash', 'Base Death Save penalty +1.', 'Paramedic DV13', 'Paramedic or Surgery DV13'),
    head(9, 'cracked-skull', 'Cracked Skull', 'Aimed Shots at your head triple the damage through SP instead of doubling it. Base Death Save penalty +1.', 'Paramedic DV15', 'Paramedic or Surgery DV15', true),
    head(10, 'damaged-ear', 'Damaged Ear', 'Move more than 4 m on foot in a Turn: no Move Action next Turn. −2 to hearing Perception.', 'Paramedic DV13', SURGERY_ONLY(13), true),
    head(11, 'crushed-windpipe', 'Crushed Windpipe', 'You can\'t speak. Base Death Save penalty +1.', N_A, SURGERY_ONLY(15), true),
    head(12, 'lost-ear', 'Lost Ear', 'Ear gone. Move more than 4 m on foot in a Turn: no Move Action next Turn. −4 to hearing Perception. Base Death Save penalty +1.', N_A, SURGERY_ONLY(17)),
];
