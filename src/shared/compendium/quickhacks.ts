import type { Quickhack, Source } from './types';

// Quickhacks: the Edgerunners Mission Kit's (2070s carryover: hacking cyberware through a Neuroport;
// Rule Book pp. 16–17, repeated on the quickhacking reference sheet), and the table's own vehicle
// quickhacks (a house rule, on the Netrunner reference page). Category "Mission Kit" or "Vehicle";
// tags: the Mission Kit's tier (Simple DV6, Standard DV8, Difficult DV10, Advanced DV12).
// Descriptions in our own words.

const mk = (page: string): Source[] => [{ book: 'mk', page }];
const HOUSE: Source[] = [{ book: 'house' }];

export const QUICKHACKS: Quickhack[] = [
    // ─── Mission Kit: Simple (DV6) ───────────────────────────────────────────────────────
    {
        kind: 'quickhacks',
        id: 'impair-movement',
        name: 'Impair Movement',
        category: 'Mission Kit',
        tags: ['Simple'],
        dv: '6',
        duration: '60 s (20 rounds)',
        text: 'MOVE −1; at 0 they can\'t move.',
        sources: mk('16'),
    },
    {
        kind: 'quickhacks',
        id: 'sonic-shock',
        name: 'Sonic Shock',
        category: 'Mission Kit',
        tags: ['Simple'],
        dv: '6',
        duration: '60 s',
        text: 'Damaged Ear Critical Injury effect, no bonus damage: move over 4 m on foot and they lose their next Move Action; −2 to hearing Perception.',
        sources: mk('16'),
    },
    // ─── Mission Kit: Standard (DV8) ─────────────────────────────────────────────────────
    {
        kind: 'quickhacks',
        id: 'overheat',
        name: 'Overheat',
        category: 'Mission Kit',
        tags: ['Standard'],
        dv: '8',
        duration: 'Until extinguished',
        text: 'On fire: 4 damage straight to HP at the end of their turn, ignores armour, no ablation. Putting it out is an Action (ROF 1) on their own turn.',
        sources: mk('16'),
    },
    {
        kind: 'quickhacks',
        id: 'short-circuit',
        name: 'Short Circuit',
        category: 'Mission Kit',
        tags: ['Standard'],
        dv: '8',
        duration: '60 s',
        text: 'GM picks 3 pieces of cyberware (not a Cyberarm, Cyberleg, Cybereye, Cyberaudio Suite, Neuroport or Cyberdeck Port, though options in them like Mantis Blades or Low Light can be picked); they stop working.',
        sources: mk('16'),
    },
    // ─── Mission Kit: Difficult (DV10) ───────────────────────────────────────────────────
    {
        kind: 'quickhacks',
        id: 'cyberware-malfunction',
        name: 'Cyberware Malfunction',
        category: 'Mission Kit',
        tags: ['Difficult'],
        dv: '10',
        duration: '60 s',
        text: 'You pick 1 piece of cyberware (not the Neuroport or Cyberdeck Port) to disable, with its options. Cyberlimbs act as Broken Arm/Leg (the reference sheet says: as dismembered, hanging loose).',
        sources: mk('16'),
    },
    {
        kind: 'quickhacks',
        id: 'lure',
        name: 'Lure',
        category: 'Mission Kit',
        tags: ['Difficult'],
        dv: '10',
        duration: 'Next turn',
        text: "You dictate their Move Action at the start of their next turn. Only on an unaware target, and it doesn't alert them; can't move them into obvious danger.",
        sources: mk('17'),
    },
    {
        kind: 'quickhacks',
        id: 'slow',
        name: 'Slow',
        category: 'Mission Kit',
        tags: ['Difficult'],
        dv: '10',
        duration: '60 s',
        text: "MOVE −1d6; at 0 they can't move.",
        sources: mk('17'),
    },
    {
        kind: 'quickhacks',
        id: 'synapse-burnout',
        name: 'Synapse Burnout',
        category: 'Mission Kit',
        tags: ['Difficult'],
        dv: '10',
        duration: 'Instant',
        text: '3d6 straight to HP, ignores armour, no ablation.',
        sources: mk('17'),
    },
    // ─── Mission Kit: Advanced (DV12) ────────────────────────────────────────────────────
    {
        kind: 'quickhacks',
        id: 'puppet',
        name: 'Puppet',
        category: 'Mission Kit',
        tags: ['Advanced'],
        dv: '12',
        duration: 'Their next turn',
        text: 'You control their Action and Move Action, with their STATs and Skills: shoot their friend, pull their own grenade pin.',
        sources: mk('17'),
    },
    {
        kind: 'quickhacks',
        id: 'shard-ejection',
        name: 'Shard Ejection',
        category: 'Mission Kit',
        tags: ['Advanced'],
        dv: '12',
        duration: 'Instant',
        text: 'Forcibly eject 1 piece of chipware (your pick) into an adjacent square. Not through a shard slot cover, or even tape over the slot.',
        sources: mk('17'),
    },
    {
        kind: 'quickhacks',
        id: 'system-reset',
        name: 'System Reset',
        category: 'Mission Kit',
        tags: ['Advanced'],
        dv: '12',
        duration: '60 s',
        text: 'Unconscious and Prone. Taking damage wakes them.',
        sources: mk('17'),
    },

    // ─── Vehicle quickhacks (house rule) ─────────────────────────────────────────────────
    // Breach the vehicle first (Interface + 1d10 vs DV6, +2 per Drive-ICE; range 50 m); one quickhack per vehicle per turn
    { kind: 'quickhacks', id: 'emergency-brake', name: 'Emergency Brake', category: 'Vehicle', dv: '6', text: 'Forces the vehicle to brake suddenly.', sources: HOUSE },
    { kind: 'quickhacks', id: 'lock-doors', name: 'Lock Doors', category: 'Vehicle', dv: '6', text: 'Locks all vehicle doors.', sources: HOUSE },
    { kind: 'quickhacks', id: 'disable-headlights', name: 'Disable Headlights', category: 'Vehicle', dv: '8', text: 'Turns off headlights.', sources: HOUSE },
    { kind: 'quickhacks', id: 'jam-ignition', name: 'Jam Ignition', category: 'Vehicle', dv: '8', duration: '3 rounds', text: 'Stalls the engine for 3 rounds.', sources: HOUSE },
    { kind: 'quickhacks', id: 'open-doors', name: 'Open Doors', category: 'Vehicle', dv: '8', text: 'Unlocks and opens a door.', sources: HOUSE },
    { kind: 'quickhacks', id: 'engine-kill', name: 'Engine Kill', category: 'Vehicle', dv: '10', text: 'Completely shuts down the engine.', sources: HOUSE },
    { kind: 'quickhacks', id: 'steering-lock', name: 'Steering Lock', category: 'Vehicle', dv: '10', duration: '3 rounds', text: 'Prevents the vehicle from turning for 3 rounds.', sources: HOUSE },
    { kind: 'quickhacks', id: 'reverse-override', name: 'Reverse Override', category: 'Vehicle', dv: '10', text: 'Forces the vehicle into reverse.', sources: HOUSE },
    { kind: 'quickhacks', id: 'throttle-surge', name: 'Throttle Surge', category: 'Vehicle', dv: '12', text: 'Forces maximum acceleration.', sources: HOUSE },
    { kind: 'quickhacks', id: 'system-override', name: 'System Override', category: 'Vehicle', dv: '14', duration: '3 rounds', text: 'Takes complete control of the vehicle for 3 rounds.', sources: HOUSE },
];
