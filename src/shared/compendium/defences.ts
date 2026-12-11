import { EMPLACED, ENVIRONMENTAL } from './drones';
import type { Drone, Source } from './types';

// Security defences run from the NET that drones.ts doesn't already have: the Core's Automated Blood
// Swarm (Emplaced) and its Environmental Defenses (pp. 214–216; repeated in the Night Market chapter,
// pp. 374–375, with the Night Market Index's prices, p. 43). drones.ts has the Automated Turret,
// Automated Melee Weapon, Electrical Flooring, Laser Grid and Stun Panels. Same categories as there:
// "Emplaced Defense" and "Environmental Defense". Stats: the printed Data column, then the counter, then
// the Default Trigger ("Trigger: …"), which the Netrunner page's tables read. The Core prices a defence by
// its counter DV (DV9 500eb, DV13 1,000eb, DV17 5,000eb, DV21 10,000eb). Descriptions in our own words.

const s = (book: 'core' | 'nmi', page: string): Source => ({ book, page });

export const DEFENCES: Drone[] = [
    // ─── Emplaced ────────────────────────────────────────────────────────────────────────
    {
        kind: 'drones',
        id: 'automated-blood-swarm',
        name: 'Automated Blood Swarm',
        category: 'Emplaced Defense',
        stats: 'One attack on every target; covers the defended area · Counter DV21 (5 minutes) · Trigger: someone comes in without the right pass or badge',
        cost: 10000,
        price: 'Super Luxury',
        tags: ['Room'],
        text: `A red fog of nanites. Everyone meat in the area: \`DV15 Resist Torture/Drugs\` or **3d6 straight to HP**, armour not ablated. Anything that filters gas ([Anti-Smog Breathing Mask](/compendium/gear/anti-smog-breathing-mask), [Nasal Filters](/compendium/cyberware/nasal-filters)) blocks it. ${EMPLACED} The Single Shot Pack's Vault keeps one inside the vault.`,
        sources: [s('core', '214'), s('core', '374'), s('nmi', '43')],
        aka: ['Blood Swarm'],
    },

    // ─── Environmental ───────────────────────────────────────────────────────────────────
    {
        kind: 'drones',
        id: 'observation-cameras',
        name: 'Observation Cameras',
        category: 'Environmental Defense',
        stats: 'HP 5 · Perception DV17 to spot · sees one whole room or corridor · Counter DV9 (1 minute) · Trigger: someone enters the room',
        cost: 500,
        price: 'Expensive',
        tags: ['Room'],
        text: `See in low light, infrared and UV; report to a Demon or the guards. One covers a room or corridor. ${ENVIRONMENTAL} A Demon enters Initiative at the top when one of its cameras spots an intruder.`,
        sources: [s('core', '215'), s('core', '374'), s('nmi', '43')],
        aka: ['Observation Camera', 'Security Cameras', 'Cameras'],
    },
    {
        kind: 'drones',
        id: 'tanglefoot-flooring',
        name: 'Tanglefoot Flooring',
        category: 'Environmental Defense',
        stats: 'HP 20 · Perception DV17 to spot · ROF 1 · Counter DV13 (1 minute) · Trigger: stepping on the carpet',
        cost: 1000,
        price: 'Very Expensive',
        tags: ['Floor'],
        text: `Nanowire in the carpet wraps the legs: **MOVE −1d6** until the carpet is destroyed or they get off it. ${ENVIRONMENTAL}`,
        sources: [s('core', '215'), s('core', '374'), s('nmi', '43')],
        aka: ['Tanglefoot'],
    },
    {
        kind: 'drones',
        id: 'tip-floor',
        name: 'Tip-floor',
        category: 'Environmental Defense',
        stats: 'Perception DV17 to spot · DV15 Athletics to save yourself · pit 6d6 · Counter DV13 (1 minute) · Trigger: stepping on the tip-floor',
        cost: 1000,
        price: 'Very Expensive',
        tags: ['Floor'],
        text: `Drops them into a pit: \`DV15 Athletics\` to save themselves (no check with a Grapple Hand or Grapple Gun to hand). The pit may hold nanowire or spikes: **6d6** to the body, armour applies. ${ENVIRONMENTAL} No HP printed.`,
        sources: [s('core', '215'), s('core', '375'), s('nmi', '43')],
        aka: ['Tip Floor', 'Pit Trap'],
    },
    {
        kind: 'drones',
        id: 'goop',
        name: 'Goop',
        category: 'Environmental Defense',
        stats: 'HP 10 · Perception DV17 to spot · ROF 1 · Counter DV13 (1 minute) · Trigger: stepping into the spray area',
        cost: 1000,
        price: 'Very Expensive',
        tags: ['Room'],
        text: `Sprayed goo glues feet and legs: **MOVE −2d6** until the goop is destroyed or they leave the area. ${ENVIRONMENTAL} The McAlister ranch in Solo of Fortune's Georgia on My Mind has it in the bathroom and the guest house kitchen.`,
        sources: [s('core', '215'), s('core', '375'), s('nmi', '43')],
    },
    {
        kind: 'drones',
        id: 'ceiling-wall-punchers',
        name: 'Ceiling/Wall Punchers',
        category: 'Environmental Defense',
        stats: 'HP 20 · Perception DV17 to spot · ROF 1 · 6d6 · Counter DV13 (5 minutes) · Trigger: stepping onto the grid',
        cost: 1000,
        price: 'Very Expensive',
        tags: ['Room'],
        text: `Steel rods slam down or out: **6d6** to the body, armour applies. ${ENVIRONMENTAL}`,
        sources: [s('core', '215'), s('core', '375'), s('nmi', '43')],
        aka: ['Ceiling Punchers', 'Wall Punchers'],
    },
    {
        kind: 'drones',
        id: 'slip-floor',
        name: 'Slip-floor',
        category: 'Environmental Defense',
        stats: 'HP 10 · Perception DV17 to spot · DV15 Athletics or Prone · Counter DV13 (1 minute) · Trigger: stepping into the spray area',
        cost: 1000,
        price: 'Very Expensive',
        tags: ['Floor'],
        text: `A slick spray: anyone taking a Move Action there makes \`DV15 Athletics\` or falls Prone. ${ENVIRONMENTAL} Danger Gal Dossier's The Incident rigs a makeshift one from goo sprayers in a tunnel's fire suppression.`,
        sources: [s('core', '216'), s('core', '375'), s('nmi', '43')],
        aka: ['Slip Floor'],
    },
    {
        kind: 'drones',
        id: 'sleep-gas-elevator',
        name: 'Sleep Gas Elevator',
        category: 'Environmental Defense',
        stats: 'HP 60 · Perception DV17 to spot · DV13 Resist Torture/Drugs or Unconscious · Counter DV17 (5 minutes) · Trigger: stepping into the enclosed space',
        cost: 5000,
        price: 'Luxury',
        tags: ['Room'],
        text: `Seals the space; the trap goes to the top of Initiative and on its turn everyone inside makes \`DV13 Resist Torture/Drugs\` or falls Unconscious (until damaged or woken with someone's Action). Beat it by taking it to 0 HP before everyone drops, or disarm it. ${ENVIRONMENTAL} Works in any small enclosed space, not only an elevator.`,
        sources: [s('core', '216'), s('core', '375'), s('nmi', '43')],
        aka: ['Sleep Gas Trap'],
    },
];
