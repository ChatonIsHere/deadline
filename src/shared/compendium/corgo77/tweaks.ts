import type { Entry } from '../types';

// Corgo's 77 Collection V3, pp. 3–6: the optional Role Tweaks' Exec Drone Team Members. The rest of
// those pages (keywords, the FAQ, the other Role Tweaks) is on the quick reference's Corgo 77 page.

const s = (page: string) => [{ book: 'corgo77' as const, page }];
const TEAM = 'An Exec Drone Team Member (optional Role Tweak, Teamwork Rank 4+): runs itself as if a Demon were always installed, takes simple spoken orders and needs no Netrunner. Static Combat Number, no STATs, Skills or Loyalty: it follows any order that doesn\'t break employer policy, with an Action and a Move Action. Never subtle, always reporting to the Exec\'s employer, and earns no IP from the Workstation.';

export const C77_TWEAKS: Entry[] = [
    {
        kind: 'drones',
        id: 'stealth-drone-c77',
        name: 'Stealth Drone',
        category: 'Team Member drone',
        stats: 'MOVE 6 · SP 7 · HP 20 · Combat Number 14',
        tags: ['Walking', 'Wheeled'],
        text: `Briefcase-sized; legged (two, four or six) or wheeled. Observation camera, Optical Camo, Bug Detector, Subdermal Pocket, and a silenced Very Heavy Pistol with 10 Armor-Piercing rounds. ${TEAM}`,
        sources: s('6'),
    },
    {
        kind: 'drones',
        id: 'auditor-drone-c77',
        name: 'Auditor Drone',
        category: 'Team Member drone',
        stats: 'MOVE 6 · SP 4 · HP 15 · Combat Number 14',
        tags: ['Walking', 'Flying'],
        text: `Basketball-sized, for enforcers and investigators; legged (four or six) or flying. Observation camera, audio recorder, Chemical Analyzer, Integrated Cyberscanner (Interface RED vol. 4 p. 66), MicroOptics, Voice Stress Analyzer, Bug Detector and a Very Heavy Melee Weapon. ${TEAM}`,
        sources: s('6'),
    },
    {
        kind: 'drones',
        id: 'combat-drone-c77',
        name: 'Combat Drone',
        category: 'Team Member drone',
        stats: 'MOVE 4 · SP 11 · HP 30 · Combat Number 14',
        tags: ['Walking', 'Wheeled', 'Flying'],
        text: `Large dog or bird sized, built to deter serious threats; tracked, wheeled, legged (four or six) or flying. Observation camera, Targeting Scope, Stun Baton, and one of (swap in downtime): a Machine Gun (4d6, Autofire 4) with 40 Basic rounds, or an Excellent Heavy Pistol with a Pistol Autosear and 26 Armor-Piercing rounds. ${TEAM}`,
        sources: s('6'),
    },
    {
        kind: 'drones',
        id: 'support-drone-c77',
        name: 'Support Drone',
        category: 'Team Member drone',
        stats: 'MOVE 8 · HP 20 · Combat Number 14',
        tags: ['Flying'],
        text: `Unarmed hawk-sized flyer for utility, tech and medical help. Observation camera, flashlight, Chipware Compartment, external vidscreen, radio scanner/music player, a Popup Shield or Gas Jet (choose one), Pursuit Security Personal Shredder, PersonalPak KibbleWarmer, Tool Hand, and a Multihypo (Interface RED vol. 5 p. 126; drugs supplied separately). ${TEAM}`,
        sources: s('6'),
    },
];
