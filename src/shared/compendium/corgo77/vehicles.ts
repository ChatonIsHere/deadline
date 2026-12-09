import type { Cyberware, Entry, Hardware, PriceCategory, Program, Source, Vehicle, VehicleUpgrade, Weapon } from '../types';

// Corgo's 77 Collection V3, pp. 84–120: netrunning, vehicles, vehicle upgrades and vehicle weapons. Book id corgo77; ids end in -c77.
//
// Vehicle upgrades: the collection's Nomad upgrades (tagged with the Moto Rank it prints; market price by Core p. 163,
// 1,000eb at Moto 1 and 5,000eb above), its Vehicle Attachments (no slots, one of each per vehicle), its Vehicle
// Enhancements (one per vehicle or upgrade, fitted by a Tech in a day with no Check, not a Maker Upgrade), its
// Invented Tech Upgrades and two Trailers. Vehicles: unless a vehicle says otherwise, each comes with a NewDash
// (the book's rule, on the reference page). "Moto N" is the Nomad Access rank printed with it.

const s = (page: string): Source[] => [{ book: 'corgo77', page }];
const VU = '/compendium/vehicle-upgrades/';
const g = (name: string, id: string) => `[${name}](/compendium/gear/${id})`;

/** Names in an upgrade list that have an entry, and where it is */
const LINKS: Record<string, string> = {
    // Core, Vehiclemas, Invented Tech Upgrades
    'Aerozep Selfsealing Gasbag': `${VU}aerozep-selfsealing-gasbag`,
    'Armored Chassis': `${VU}armored-chassis`,
    'Bulletproof Glass': `${VU}bulletproof-glass`,
    'Combat Plow': `${VU}combat-plow`,
    'Communications Center': `${VU}communications-center`,
    'Complex Room Upgrade': `${VU}complex-vehicle-room`,
    'Luxury Room Upgrade': `${VU}luxury-vehicle-room`,
    'Enhanced Interface Plug Integration': `${VU}enhanced-interface-plug-integration`,
    'Flashbulb Beacon': `${VU}flashbulb-beacon`,
    Hangar: `${VU}hangar`,
    'Heavy Chassis': `${VU}heavy-chassis`,
    'Housing Capacity': `${VU}housing-capacity`,
    'Hover Upgrade': `${VU}hover-upgrade`,
    'MetalGear Coating': `${VU}metalgear-coating`,
    NOS: `${VU}nos`,
    'Onboard Machine Gun': `${VU}onboard-machine-gun`,
    'Onboard Rocket Pod': `${VU}onboard-rocket-pod`,
    'Reinforced Tires': `${VU}reinforced-hull-tires`,
    'Reinforced Hull': `${VU}reinforced-hull-tires`,
    'Sealed Environment': `${VU}sealed-environment`,
    'Seating Upgrade': `${VU}seating-upgrade`,
    'Self-Driving Vehicle': `${VU}self-driving-vehicle`,
    'Smuggling Upgrade': `${VU}smuggling-upgrade`,
    'Submersible Upgrade': `${VU}submersible-upgrade`,
    'Titanic Hull': `${VU}titanic-hull`,
    'Vehicle Heavy Weapon Mount': `${VU}vehicle-heavy-weapon-mount`,
    // This book
    'Ambulance Conversion': `${VU}ambulance-conversion-c77`,
    Autoloader: `${VU}autoloader-c77`,
    'Autopilot Terminal': `${VU}autopilot-terminal-c77`,
    'Bulwark Armor': `${VU}bulwark-armor-c77`,
    'Campervan Conversion': `${VU}campervan-conversion-c77`,
    'Climate Control': `${VU}climate-control-c77`,
    'Console Cyberdeck Port': `${VU}console-cyberdeck-port-c77`,
    'Crash Control System': `${VU}crash-control-system-c77`,
    CrystalCoat: `${VU}crystalcoat-c77`,
    CrystalDome: `${VU}crystaldome-c77`,
    'Drone Bay': `${VU}drone-bay-c77`,
    'Dual Weapon Mount': `${VU}dual-weapon-mount-c77`,
    'Executive Protection': `${VU}executive-protection-c77`,
    'Improved Engine': `${VU}improved-engine-c77`,
    Turbocharged: `${VU}turbocharged-c77`,
    'Neon Lights': `${VU}neon-lights-c77`,
    'Netrunning Suite': `${VU}netrunning-suite-c77`,
    'Racing Tires': `${VU}racing-offroad-tires-c77`,
    'Offroad Tires': `${VU}racing-offroad-tires-c77`,
    'Rapid Thrusters': `${VU}rapid-thrusters-c77`,
    'Improved Tires/Thrusters': `${VU}improved-tires-thrusters-c77`,
    'Radar/Sonar System': `${VU}radar-sonar-system-c77`,
    'Reinforced Blades/Intakes': `${VU}reinforced-blades-intakes-c77`,
    'Remote Weapon System': `${VU}remote-weapon-system-c77`,
    'Security Upgrade (Simple)': `${VU}security-upgrade-revised-c77`,
    'Security Upgrade (Complex)': `${VU}security-upgrade-revised-c77`,
    'Security Upgrade (Advanced)': `${VU}security-upgrade-revised-c77`,
    'Hardwired Locks': `${VU}hardwired-locks-c77`,
    'Stalwart Shell': `${VU}stalwart-shell-c77`,
    'Stealth Plating': `${VU}stealth-plating-c77`,
    'Trailer Hitch': `${VU}trailer-hitch-c77`,
    'Mini-Swarm Launcher': '/compendium/weapons/mini-swarm-launcher-c77',
    'Mil-40L 20mm Recoilless Autocannon': '/compendium/weapons/mil-40l-20mm-recoilless-autocannon-c77',
    'Militech VMAT Multi-Launcher': '/compendium/weapons/militech-vmat-multi-launcher-c77',
    'Twin-Linked Autocannons': '/compendium/weapons/twin-linked-autocannons-c77',
};
const LINK_RE = new RegExp(
    Object.keys(LINKS)
        .sort((a, b) => b.length - a.length)
        .map((k) => k.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'))
        .join('|'),
    'g',
);
/** Links every upgrade, enhancement and weapon in a list that has an entry */
const lk = (list: string) => list.replace(LINK_RE, (name) => `[${name}](${LINKS[name]})`);

// ─── Netrunning ──────────────────────────────────────────────────────────────────────────

const NET: Entry[] = [
    {
        kind: 'hardware',
        id: 'biolock-c77',
        name: 'Biolock',
        category: 'Hardware',
        cost: 500,
        price: 'Expensive',
        text: 'Cyberdeck Hardware: a biometric lock (usually a thumbprint scanner). Nobody unauthorised can use the deck or anything in it. Bypassing it: `DV17 Electronics/Security Tech` and 1 minute.',
        sources: s('84'),
    } satisfies Hardware,
    {
        kind: 'hardware',
        id: 'microtech-hydra-c77',
        name: 'Microtech Hydra',
        category: 'Cyberdeck',
        slots: 5,
        cost: 500,
        price: 'Expensive',
        text: "5 slots for Programs or Hardware. While you're directly Jacked In with it (not Quickhacking), a Critical Failure on an Interface Check doesn't roll the implosion d10; the Critical Failure's other effects still happen.",
        sources: s('84'),
    } satisfies Hardware,
    {
        kind: 'hardware',
        id: 'biomon-support-c77',
        name: 'Biomon Support',
        category: 'Hardware',
        cost: 1000,
        price: 'Very Expensive',
        text: "Cyberdeck Hardware that goes only in a Netrunning Chair (N. Jolly's *A Piece of the RED: Deep Diving*). Adds a reservoir for one dose of a Street Drug or Pharmaceutical (bought separately). When you enter the Seriously or Mortally Wounded state while connected to the chair, it injects you automatically. Refilling it with a new vial is an Action. Several can be installed, a reservoir each; you choose which one fires.",
        sources: s('84'),
    } satisfies Hardware,
    {
        kind: 'programs',
        id: 'hyperfocus-c77',
        name: 'Hyperfocus',
        category: 'Booster',
        atk: 0,
        def: 0,
        rez: 7,
        cost: 100,
        price: 'Premium',
        text: '+2 to Inscribe Checks while Rezzed, and to non-Interface Checks made during a Netrun to understand or decipher data or systems in the NET (Cryptography, Electronics/Security Tech and the like).',
        sources: s('84'),
    } satisfies Program,
    {
        kind: 'cyberware',
        id: 'satellite-uplink-c77',
        name: 'Satellite Uplink',
        category: 'Cyberware Enhancement',
        install: 'Tech, 1 hour',
        hl: '—',
        needs: 'C-Link Socket',
        cost: 10000,
        price: 'Super Luxury',
        text: "Cyberware Enhancement for a C-Link Socket, for Deep Diving on the move. A Cyberdeck in your [Neuroport Cyberdeck Port](/compendium/cyberware/neuroport-cyberdeck-port) counts as having a built-in Professional Long Distance Link (N. Jolly's *Deep Diving*), and while Netrunning at Range 5 you take **3 less** HP damage from Netrunning sources. Extremely rare.",
        sources: s('84'),
    } satisfies Cyberware,
];

// ─── Vehicle upgrades ────────────────────────────────────────────────────────────────────

type U = Omit<VehicleUpgrade, 'kind' | 'sources' | 'category'> & { page: string };
/** A Nomad upgrade: market price by Core p. 163 from its Moto Rank */
const nomad = (moto: number, e: U, stacks = false): VehicleUpgrade => {
    const { page, ...rest } = e;
    return {
        kind: 'vehicle-upgrades',
        category: 'Nomad upgrade',
        cost: moto === 1 ? 1000 : 5000,
        price: moto === 1 ? 'Very Expensive' : 'Luxury',
        tags: [`Moto ${moto}`, ...(stacks ? ['Stacks'] : [])],
        ...rest,
        sources: s(page),
    };
};
const ATTACH = 'Fitting it takes `DV17 Basic Tech` and 12 hours.';
const ENH = 'Vehicle Enhancement: one per vehicle or upgrade; a Tech fits or removes it in 1 day with no Check, and it isn\'t a Maker Upgrade.';
const kit = (category: string, e: U): VehicleUpgrade => {
    const { page, ...rest } = e;
    return { kind: 'vehicle-upgrades', category, ...rest, sources: s(page) };
};
const tech = (dv: number, extra: number, e: U): VehicleUpgrade => {
    const { page, text, ...rest } = e;
    return {
        kind: 'vehicle-upgrades',
        category: 'Invented Tech upgrade',
        cost: extra,
        price: extra === 500 ? 'Expensive' : 'Very Expensive',
        unit: 'plus the cost of the upgrade it goes in',
        ...rest,
        text: `${text} Invented Tech Upgrade DV${dv}.`,
        sources: s(page),
    };
};

const UPGRADES: VehicleUpgrade[] = [
    // Nomad upgrades
    nomad(5, {
        id: 'ambulance-conversion-c77',
        name: 'Ambulance Conversion',
        fits: 'Not bikes, jetskis or gyrocopters; needs Heavy Chassis',
        text: 'Built-in medical bay: beds for **4 patients** and seats for 2 medical crew, with storage for medical kit (Cryopumps, Medscanners, Medtech Bags...). A Nomad fitting it gets none of that kit.',
        page: '87',
    }),
    nomad(5, {
        id: 'autopilot-terminal-c77',
        name: 'Autopilot Terminal',
        fits: 'Any vehicle',
        text: "A dumb AI in the NewDash drives the vehicle through its Control Node at Skill Base **10**: basic instructions only, no Maneuvers, no Onboard Weapons. Only approved users can order it (fooling it: `DV19 Electronics/Security Tech`); they can order it remotely by Radio Communicator or similar. With a [Communications Center](/compendium/vehicle-upgrades/communications-center) Tech Upgraded with [Self-Driving Vehicle](/compendium/vehicle-upgrades/self-driving-vehicle), Skill Base **14**.",
        page: '87',
    }),
    nomad(
        5,
        {
            id: 'bulwark-armor-c77',
            name: 'Bulwark Armor',
            fits: 'Not bikes, gyrocopters or jetskis; needs Armored Chassis or Light Armored Chassis',
            text: "**+2** to the vehicle's total SP. Can be fitted more than once, but each after the first also costs **−5 MOVE** (minimum 8) and −25 mph/40 kph (minimum 12 mph/19 kph). Upgrade Expertise can raise it to +3 SP, as if it had its own SP (Core p. 148).",
            page: '87',
        },
        true,
    ),
    nomad(1, {
        id: 'campervan-conversion-c77',
        name: 'Campervan Conversion',
        fits: 'Groundcars; needs Housing Capacity',
        text: "The [Housing Capacity](/compendium/vehicle-upgrades/housing-capacity) space gets a living area and one more bed, and counts as one Room for Furniture, Home Accessories and Complex/Luxury Vehicle Room upgrades. Narrative Speed **−25 mph/40 kph** (minimum 12 mph/19 kph); Combat Speed unchanged.",
        page: '87',
    }),
    nomad(1, {
        id: 'console-cyberdeck-port-c77',
        name: 'Console Cyberdeck Port',
        fits: 'Any vehicle; needs Communications Center',
        text: "A Cyberdeck Port for one deck you supply (in or out: an Action). Connected to the vehicle by Interface Plug/Personal Link, you're fully connected to the deck (its Programs and Hardware work) and Jacked In to the vehicle's NewDash NET Architecture. The deck's range becomes **20 m/yds**; it can't Quickhack.",
        page: '87',
    }),
    nomad(1, {
        id: 'combat-sidecar-c77',
        name: 'Combat Sidecar',
        fits: 'Bikes; needs Seating Upgrade',
        text: "**−1 seat** (minimum 2). The bike gets a sidecar (if it hasn't one) with a non-removable [Vehicle Heavy Weapon Mount](/compendium/vehicle-upgrades/vehicle-heavy-weapon-mount), empty, that can't take weapons needing BODY 10+.",
        page: '87',
    }),
    nomad(1, {
        id: 'copilot-seat-c77',
        name: 'Copilot Seat',
        fits: 'Vehicles with 2 or more seats',
        text: "One seat becomes a Copilot Seat: whoever sits in it can work the vehicle's systems as a driver would without driving, but can't take an Action the driver already took that Round (no firing the same Onboard Weapon twice).",
        page: '88',
    }),
    nomad(1, {
        id: 'crash-control-system-c77',
        name: 'Crash Control System',
        fits: 'Vehicles with an enclosed interior, not gyrocopters, aerozeps or yachts',
        text: 'Better airbags, restraints and roll cages: occupants who would get the **Whiplash** Critical Injury from a Ram or Crash take neither its effect nor its Bonus Damage.',
        page: '88',
    }),
    nomad(1, {
        id: 'crystalcoat-c77',
        name: 'CrystalCoat',
        fits: 'Any vehicle',
        text: "Change the colours of the headlights and body as an Action. Anyone who already knows the vehicle (NCPD, corp security, anyone scanning plates) still recognises it.",
        page: '88',
    }),
    nomad(5, {
        id: 'crystaldome-c77',
        name: 'CrystalDome',
        fits: 'Any vehicle',
        text: "With doors and windows closed, nobody outside can see in; occupants see out through cameras projected on the inside. Nobody can fire a handheld weapon out while it's closed, but Vehicle Heavy Weapon Mounts and Onboard Weapons still work. With [Bulletproof Glass](/compendium/vehicle-upgrades/bulletproof-glass), the windows count as Steel cover against Brawling and Martial Arts.",
        page: '88',
    }),
    nomad(1, {
        id: 'drone-bay-c77',
        name: 'Drone Bay',
        fits: 'Not bikes, jetskis or gyrocopters',
        text: 'A hidden compartment (`DV17 Conceal/Reveal Object` to find) for one drone no bigger than 2×2 m/yds (1 square). The driver deploys it, or docks an adjacent one, without an Action. Passengers can repair the drone while it\'s docked.',
        page: '88',
    }),
    nomad(1, {
        id: 'dual-weapon-mount-c77',
        name: 'Dual Weapon Mount',
        fits: 'Air vehicles, not gyrocopters; needs Vehicle Heavy Weapon Mount',
        text: 'Adds a second [Vehicle Heavy Weapon Mount](/compendium/vehicle-upgrades/vehicle-heavy-weapon-mount). Once per vehicle.',
        page: '88',
    }),
    nomad(1, {
        id: 'improved-engine-c77',
        name: 'Improved Engine',
        fits: 'Any vehicle',
        text: "Speed up by the vehicle's maximum SDP: **1–50 SDP** +10 MOVE and +50 mph/80 kph; **51–100** +5 MOVE and +25 mph/40 kph; **101+** +2 MOVE and +10 mph/16 kph. Damage doesn't change it. No effect on a vehicle with the AV-4 Engine Upgrade. Doesn't stack.",
        page: '88',
    }),
    nomad(1, {
        id: 'light-armored-chassis-c77',
        name: 'Light Armored Chassis',
        fits: 'Any vehicle',
        text: "The vehicle gets **SP10**; its glass is unaffected. Doesn't stack with [Armored Chassis](/compendium/vehicle-upgrades/armored-chassis): the higher SP applies.",
        page: '88',
    }),
    nomad(5, {
        id: 'netrunning-suite-c77',
        name: 'Netrunning Suite',
        fits: 'Not bikes, gyrocopters or jetskis; needs Communications Center',
        text: "The NewDash's NET Architecture can be expanded like any other (Core p. 217); the vehicle's own Control Node stays at the bottom. No Emplaced or Environmental Defenses, but Active Defenses can be linked: a 10×10 m/yds (5×5 squares) area centred on the vehicle is its perimeter for Default Triggers.",
        page: '89',
    }),
    nomad(5, {
        id: 'onboard-harpoon-launcher-c77',
        name: 'Onboard Harpoon Launcher',
        fits: 'Not bikes, gyrocopters or jetskis; needs Heavy Chassis',
        text: "Front-mounted, one titanium-tipped harpoon. The driver fires it as an Action: **Heavy Weapons** on the Shortbow range table, only at vehicles up to 25 m/yds away. A hit does **4d6** (melee weapon damage) and embeds, trailing a cable (20 HP) that keeps both vehicles within 25 m/yds of each other. Freed by `DV17` Control Skill from the victim's driver, or `DV15 Brawling` by someone in or on the vehicle who can reach the harpoon. While linked, the firing vehicle can reel in when it rams the victim: **+1** to the Ram Check and **+2d6** damage if it hits. An air vehicle that can lift the weight can haul a ground vehicle up with it.",
        page: '89',
    }),
    nomad(
        5,
        {
            id: 'optical-camo-chassis-c77',
            name: 'Optical Camo Chassis',
            fits: 'Vehicles with an enclosed interior, not gyrocopters, helicopters or aerozeps; needs CrystalDome',
            text: "With every window intact and after standing still **1 minute** (20 Rounds), the driver cloaks the vehicle without an Action: it and everyone in it are hidden from all sight, Low Light, Infrared and UV included, unless the viewer makes `DV17 Perception`. It drops if the vehicle moves more than 10 m/yds (5 squares) in a Round or fires an Onboard Weapon or Vehicle Heavy Weapon Mount. An open door or window leaves the cloak up but shows that occupant and the interior. A second copy cuts the wait to 30 seconds (10 Rounds), a third to 9 seconds (3 Rounds); more do nothing.",
            page: '89',
        },
        true,
    ),
    nomad(1, {
        id: 'radar-sonar-system-c77',
        name: 'Radar/Sonar System',
        fits: 'Any vehicle',
        text: "Scans all visible terrain within **800 m/yds**, underwater too, for moving vehicles or vehicle-sized things (not people on foot; not through cover). Beeps on a contact and shows its direction and rough position on a screen inside.",
        page: '89',
    }),
    nomad(
        1,
        {
            id: 'reactive-armor-c77',
            name: 'Reactive Armor',
            fits: 'Land and sea vehicles, not bikes or jetskis; needs Heavy Chassis',
            text: "When the vehicle or anyone in it would be hit by an Explosive, one Reactive Armor is destroyed instead. If the vehicle is in the exact square the Explosive hit, the vehicle still takes the damage but its occupants don't; otherwise nobody does. Must be repaired before it works again. Up to 2.",
            page: '89',
        },
        true,
    ),
    nomad(1, {
        id: 'reinforced-blades-intakes-c77',
        name: 'Reinforced Blades/Intakes',
        fits: 'Air vehicles; needs Heavy Chassis',
        text: "The vehicle's weak points can't be targeted by an Aimed Shot. The air vehicles' counterpart of [Reinforced Hull/Tires](/compendium/vehicle-upgrades/reinforced-hull-tires).",
        page: '89',
        aka: ['Reinforced Thrusters'],
    }),
    {
        kind: 'vehicle-upgrades',
        id: 'security-upgrade-revised-c77',
        name: 'Security Upgrade (Revised)',
        category: 'Nomad upgrade',
        fits: 'Any vehicle',
        text: "The 77 Collection's version of Core's [Security Upgrade](/compendium/vehicle-upgrades/security-upgrade), in three grades. Biometric locks (thumbprint, iris, blood or any other): open with a valid key or an Electronics/Security Tech Check. **Simple** (Moto 1): `DV15` to bypass; a wrong key or failed Check seals the locks for 60 seconds (20 Rounds, no retry) and sets off an alarm or signals a remote device (owner's choice). **Complex** (Moto 5): `DV17`; as Simple, and the culprit takes **4d6** electrical damage that bypasses SP without ablating it. **Advanced** (Moto 7): `DV21`; as Complex, and everyone within 10 m/yds is hit as by a [Shrieker](/compendium/weapons/shrieker) (Core p. 349). Market price by grade: Simple 1,000eb, Complex and Advanced 5,000eb (Core p. 163).",
        sources: s('90'),
        aka: ['Security Upgrade (Simple)', 'Security Upgrade (Complex)', 'Security Upgrade (Advanced)'],
    },
    nomad(5, {
        id: 'stealth-plating-c77',
        name: 'Stealth Plating',
        fits: 'Any vehicle',
        text: "The vehicle and its emissions can't be picked up by Radio Scanners, Radar Detectors, Radar/Sonar or similar sensors, and spotting it at a distance in the dark is **−2** to Perception. It's still plainly visible otherwise.",
        page: '90',
    }),
    nomad(1, {
        id: 'surveillance-suite-c77',
        name: 'Surveillance Suite',
        fits: 'Any vehicle',
        text: "A dash console for the driver or one passenger, wired to a roof sensor array that passes for a radio receiver (`DV21 Vehicle Tech` to tell). Using it, you have Binoculars, a Laser Microphone, a Parabolic Microphone, a Radio Scanner/Music Player, a Scrambler/Descrambler and a Video Camera with Low Light/Infrared/UV. Its user can't also work a Vehicle Heavy Weapon Mount, unless through a [Remote Weapon System](/compendium/vehicle-upgrades/remote-weapon-system-c77).",
        page: '90',
    }),

    // Vehicle Attachments
    kit('Vehicle attachment', {
        id: 'climate-control-c77',
        name: 'Climate Control',
        fits: 'Vehicles with an interior',
        cost: 1000,
        price: 'Very Expensive',
        text: `Everyone inside is immune to extreme temperature and weather (Exposure, Heat Waves, Acid Rain), and the vehicle's SP (if any) isn't ablated by Acid Rain. ${ATTACH}`,
        page: '87',
    }),
    kit('Vehicle attachment', {
        id: 'diagnostic-monitor-c77',
        name: 'Diagnostic Monitor',
        fits: 'Any vehicle',
        cost: 100,
        price: 'Premium',
        text: "An extra display with detailed diagnostics: the driver or pilot and anyone in a [Copilot Seat](/compendium/vehicle-upgrades/copilot-seat-c77) know the vehicle's current SDP and SP.",
        page: '88',
    }),
    kit('Vehicle attachment', {
        id: 'neon-lights-c77',
        name: 'Neon Lights',
        fits: 'Any vehicle',
        cost: 250,
        price: 'Premium',
        text: `Battery-powered neon light bars wherever you like. Counts as one [Light Tattoo](/compendium/cyberware/light-tattoo) (+2 Wardrobe & Style) while you ride, sit on or stand near the vehicle. The driver switches them on or off as an Action; while on, **−2** to Stealth to hide the vehicle in the dark. Only one set at a time. ${ATTACH}`,
        page: '88',
        aka: ['Glow Lights'],
    }),
    kit('Vehicle attachment', {
        id: 'trailer-hitch-c77',
        name: 'Trailer Hitch',
        fits: 'Land vehicles, not bikes; needs Heavy Chassis',
        cost: 1000,
        price: 'Very Expensive',
        text: `Tows one Trailer, hitched or unhitched as an Action by the driver or anyone next to the trailer. **−2** to Drive Land Vehicle while towing. A trailer takes Vehicle Upgrades as if it were a vehicle with Heavy Chassis; an AV-4 Engine or Hover Upgrade only works if both the vehicle and trailer have it. The trailer gets none of the vehicle's security, glass, armour or similar upgrades. ${ATTACH}`,
        page: '90',
    }),

    // Trailers
    kit('Trailer', {
        id: 'utility-trailer-c77',
        name: 'Utility Trailer',
        fits: 'Land vehicles with a Trailer Hitch',
        cost: 1500,
        price: 'Very Expensive',
        text: 'Flat open trailer about 6×2 m/yds, carrying up to **5 tons** (a Gyrocopter, a Speedboat or similar). People can ride on it, but anyone not holding the side rails or tied-down cargo with both hands makes `DV13 Athletics` every Turn the vehicle goes at full speed or falls off.',
        page: '90',
    }),
    kit('Trailer', {
        id: 'camper-trailer-c77',
        name: 'Camper Trailer',
        fits: 'Land vehicles with a Trailer Hitch',
        cost: 2500,
        price: 'Very Expensive',
        text: "Comes with a [Housing Capacity](/compendium/vehicle-upgrades/housing-capacity) upgrade that, unlike most land vehicles', takes House Accessories and Luxury/Complex Vehicle Room upgrades.",
        page: '90',
    }),

    // Vehicle Enhancements
    kit('Vehicle enhancement', {
        id: 'autoloader-c77',
        name: 'Autoloader',
        fits: 'Onboard weapons (any)',
        cost: 1000,
        price: 'Very Expensive',
        text: `The Onboard Weapon's capacity is **doubled**, and the driver or a passenger can reload it while the vehicle moves; reloading takes one more Reload Action (usually 2). ${ENH}`,
        page: '87',
    }),
    kit('Vehicle enhancement', {
        id: 'barbed-wire-trim-c77',
        name: 'Barbed Wire Trim',
        fits: 'A Combat Plow upgrade',
        cost: 1000,
        price: 'Very Expensive',
        text: `When the vehicle rams a pedestrian, 5s on the ramming damage count as 6s for Critical Injuries. ${ENH}`,
        page: '87',
    }),
    kit('Vehicle enhancement', {
        id: 'concealed-housing-c77',
        name: 'Concealed Housing',
        fits: 'Onboard weapons (any)',
        cost: 500,
        price: 'Expensive',
        text: `The Onboard Weapon hides behind panels, false bumpers or dummy headlights: \`DV17 Conceal/Reveal Object\` to spot. It deploys as part of the Action that fires it; hiding any number of them again is an Action. ${ENH}`,
        page: '87',
    }),
    kit('Vehicle enhancement', {
        id: 'racing-offroad-tires-c77',
        name: 'Racing/Offroad Tires',
        fits: 'Land vehicles (any)',
        cost: 1000,
        price: 'Very Expensive',
        text: `Choose Racing or Offroad when bought. **+1** to Maneuver Checks (Core p. 192) on the right surface: Racing on paved roads (asphalt, concrete), Offroad off-road (gravel, dirt). Not while the vehicle runs on an AV-4 Engine or Hover Upgrade. ${ENH}`,
        page: '89',
        aka: ['Racing Tires', 'Offroad Tires'],
    }),
    kit('Vehicle enhancement', {
        id: 'rapid-thrusters-c77',
        name: 'Rapid Thrusters',
        fits: 'Aerodynes (any)',
        cost: 3000,
        price: 'Luxury',
        text: `**+1** to the pilot's Maneuver Checks (Core p. 192) while flying. Not on land vehicles with an AV-4 Engine Upgrade. ${ENH}`,
        page: '89',
    }),
    kit('Vehicle enhancement', {
        id: 'remote-weapon-system-c77',
        name: 'Remote Weapon System',
        fits: 'A Vehicle Heavy Weapon Mount',
        cost: 1000,
        price: 'Very Expensive',
        text: `Anyone connected to the vehicle by Interface Plug/Personal Link can fire the mount from their seat (no gunner's bubble or pintle). The driver can fire it while driving; the GM may give a penalty for that. ${ENH}`,
        page: '89',
    }),
    kit('Vehicle enhancement', {
        id: 'stalwart-shell-c77',
        name: 'Stalwart Shell',
        fits: 'An Armored Chassis or Light Armored Chassis upgrade',
        cost: 10000,
        price: 'Super Luxury',
        text: `All ablation to the vehicle's total SP (from any source) is **1 less**, minimum 0. Can't be Tech Upgraded to reduce it further. ${ENH}`,
        page: '90',
    }),

    // Invented Tech Upgrades
    tech(24, 1000, {
        id: 'executive-protection-c77',
        name: 'Executive Protection',
        fits: 'A Housing Capacity upgrade',
        text: "The Housing Capacity room is sealed off by a security airlock (Thick Steel; `DV21 Electronics/Security Tech` to bypass) and loses its windows: nobody outside it can target anyone inside, or the other way round. With the airlock shut the room counts as having [Sealed Environment](/compendium/vehicle-upgrades/sealed-environment), even if every other window is gone.",
        page: '88',
    }),
    tech(24, 1000, {
        id: 'turbocharged-c77',
        name: 'Turbocharged',
        fits: 'An Improved Engine upgrade',
        text: "Doubles the [Improved Engine](/compendium/vehicle-upgrades/improved-engine-c77)'s speed bonus (+20 MOVE and +100 mph/160 kph at 1–50 SDP), but basic driving (Core p. 192) now needs a Skill Base (REF + control Skill) of **14+**.",
        page: '88',
    }),
    tech(24, 1000, {
        id: 'improved-tires-thrusters-c77',
        name: 'Improved Tires/Thrusters',
        fits: 'A Racing/Offroad Tires or Rapid Thrusters enhancement',
        text: "The enhancement's bonus goes up by 1 (**+2**), under the same conditions.",
        page: '89',
    }),
    tech(21, 500, {
        id: 'hardwired-locks-c77',
        name: 'Hardwired Locks',
        fits: 'A Security Upgrade (any)',
        text: 'The DV to bypass the biometric lock goes up by **2**.',
        page: '90',
    }),
];

// ─── Vehicle weapons ─────────────────────────────────────────────────────────────────────

const WEAPONS: Weapon[] = [
    {
        kind: 'weapons',
        id: 'mini-swarm-launcher-c77',
        name: 'Mini-Swarm Launcher',
        category: 'Rocket Launcher',
        type: 'Rocket Launcher',
        skill: 'Heavy Weapons',
        dmg: '9d6',
        rof: 1,
        mag: 8,
        hands: 2,
        concealable: false,
        slots: 1,
        ammo: 'Rocket',
        cost: 5000,
        price: 'Luxury',
        text: "Fires a guided swarm: each shot spends **2 rounds** as a burst. Range table: Rocket Launcher. Reloading takes 3 Actions. BODY 17+ unless mounted. One slot, for a Smart Rebuild only; no mods. A Nomad can take it as the free weapon with their first [Vehicle Heavy Weapon Mount](/compendium/vehicle-upgrades/vehicle-heavy-weapon-mount).",
        sources: s('91'),
        aka: ['Multi-Swarm Launcher'],
    },
    {
        kind: 'weapons',
        id: 'mil-40l-20mm-recoilless-autocannon-c77',
        name: 'MIL-40L 20mm Recoilless Autocannon',
        category: 'Grenade Launcher',
        type: 'Grenade Launcher',
        skill: 'Heavy Weapons',
        dmg: '7d6',
        rof: 2,
        mag: 40,
        hands: 2,
        concealable: false,
        quality: 'Excellent',
        slots: 0,
        ammo: 'Grenade',
        cost: 20000,
        price: 'Super Luxury',
        tags: ['Exotic', 'Excellent'],
        text: "Vehicle-only: works only in a [Vehicle Heavy Weapon Mount](/compendium/vehicle-upgrades/vehicle-heavy-weapon-mount). Range table: Rocket Launcher. Built-in Power Rebuild (no Ricochet Attacks) and Smartgun Link; no open slots, no mods. Exotic, but loads non-Basic ammunition: the magazine holds up to **five grenade types** and you pick one each shot. Reloading takes 4 Actions. Comes loaded with 20 Armor-Piercing, 4 EMP, 4 Incendiary, 8 Smoke and 4 Teargas grenades.",
        sources: s('91'),
    },
    {
        kind: 'weapons',
        id: 'militech-vmat-multi-launcher-c77',
        name: 'Militech VMAT Multi-Launcher',
        category: 'Rocket Launcher',
        type: 'Rocket Launcher',
        skill: 'Heavy Weapons',
        dmg: '8d6',
        rof: 2,
        mag: 24,
        hands: 2,
        concealable: false,
        quality: 'Excellent',
        slots: 0,
        ammo: 'Improved Smart Rocket',
        cost: 25000,
        price: 'Super Luxury',
        tags: ['Exotic', 'Excellent'],
        text: "Vehicle-only: works only in a [Vehicle Heavy Weapon Mount](/compendium/vehicle-upgrades/vehicle-heavy-weapon-mount). Range table: Missile Launcher. Built-in Smart Rebuild; no mods. Loads only [Improved Smart Rockets](/compendium/ammo/improved-smart-rocket), and comes with a full magazine of 24. Reloading takes at least two people 10 minutes.",
        sources: s('91'),
        aka: ['VMAT'],
    },
    {
        kind: 'weapons',
        id: 'twin-linked-autocannons-c77',
        name: 'Twin-Linked Autocannons',
        category: 'Machine Gun',
        type: 'Machine Gun',
        skill: 'Autofire',
        dmg: '—',
        rof: 2,
        mag: 250,
        hands: 2,
        concealable: false,
        quality: 'Excellent',
        slots: 0,
        cost: 25000,
        price: 'Super Luxury',
        tags: ['Excellent'],
        text: "Vehicle-only: works only in a [Vehicle Heavy Weapon Mount](/compendium/vehicle-upgrades/vehicle-heavy-weapon-mount). **Autofire (Machine Gun 6) and Suppressive Fire only**, at ROF 2: each half can be either. Its rounds act like an Explosive against cover (damage carries through to targets). Built-in Auto-Compensator, Heavy Barrel and Smart Rebuild; no open slots. Heavy Barrel: on an Autofire Attack you can take −2 and spend twice the ammunition to roll a d10 in place of one damage d6 (it doesn't explode or implode and doesn't count toward Critical Injuries). Reloading takes 3 Reload Actions.",
        sources: s('91'),
        aka: ['Twin-Linked Autocannon', 'Twin Autocannon'],
    },
];

// ─── Vehicle catalog ─────────────────────────────────────────────────────────────────────

interface V {
    id: string;
    name: string;
    /** The type it's printed as (the category) */
    type: string;
    medium: Vehicle['medium'];
    page: string;
    sdp: number;
    sp?: number;
    seats: number;
    move: number;
    mph: number;
    kph: number;
    cost?: number;
    /** When printed as something other than Super Luxury */
    price?: PriceCategory;
    /** Nomad Access rank; left out for N/A */
    moto?: number;
    /** What's printed with the Nomad Access: "usually NCPD only" */
    access?: string;
    att?: string;
    enh?: string;
    ups?: string;
    rooms?: string;
    /** Its special features, in our words */
    notes?: string;
    aka?: string[];
}
/** One item of a list, split at its top-level commas */
function items(list: string): string[] {
    const out: string[] = [];
    let depth = 0;
    let cur = '';
    for (const ch of list) {
        if (ch === '(') depth++;
        if (ch === ')') depth--;
        if (ch === ',' && depth === 0) {
            out.push(cur.trim());
            cur = '';
        } else cur += ch;
    }
    return [...out, cur.trim()].filter(Boolean);
}

/** What it comes with, for a vehicle's upgrades: a short note kept ("Security Upgrade (Complex)"), a long one left to the entry */
const fittedOf = (e: V) =>
    [e.att, e.enh, e.ups]
        .filter((l): l is string => !!l)
        .flatMap(items)
        .map((item) => {
            const m = /^(.*?) \((.*)\)(.*)$/.exec(item);
            return m && (m[2].length > 24 || m[2].includes(':')) ? `${m[1]}${m[3]}`.trim() : item;
        });

const v = (e: V): Vehicle => ({
    kind: 'vehicles',
    id: e.id,
    name: e.name,
    category: e.type,
    medium: e.medium,
    sdp: e.sdp,
    ...(e.sp ? { sp: e.sp } : {}),
    seats: e.seats,
    combatSpeed: e.move,
    topSpeed: `${e.mph} mph (${e.kph} kph)`,
    ...(e.cost != null ? { cost: e.cost, price: e.price ?? 'Super Luxury' } : {}),
    ...(e.moto ? { tags: [`Moto ${e.moto}`] } : {}),
    text: [
        e.notes,
        `**Upgrades:** ${e.ups ? lk(e.ups) : 'none'}.`,
        e.att && `**Attachment:** ${lk(e.att)}.`,
        e.enh && `**Enhancement:** ${lk(e.enh)}.`,
        e.rooms && `**Rooms:** ${e.rooms}.`,
        e.moto ? e.access && `Nomad Access ${e.moto}, ${e.access}.` : `No Nomad Access${e.access ? ` (${e.access})` : ''}.`,
    ]
        .filter(Boolean)
        .join(' '),
    sources: s(e.page),
    ...(e.aka ? { aka: e.aka } : {}),
    ...(e.ups || e.att || e.enh ? { fitted: fittedOf(e) } : {}),
});

const AV4 = 'AV-4';
const HP = 'High Performance Groundcar';
const CG = 'Compact Groundcar';
const MAKER5 = 'A Tech with Maker Rank 5+ using Upgrade Expertise on it or its upgrades works at Expensive DV and time (DV21, 1 week) in place of Very Expensive (DV24, 2 weeks); materials and Fabrication Expertise are unchanged.';
const NO_DASH = 'No NewDash: no NET Architecture and no driving by Interface Plug/Personal Link; **−2** to all Drive Land Vehicle Checks with it.';
const BIG_HOVER = 'Fills a 6×6 m/yds (3×3 squares) area; hovers 1 m/yds up while on, so terrain and small obstacles don\'t slow it.';
const TWO_CREW = "Every human connected by Interface Plug/Personal Link counts as a driver and a passenger for working it and its upgrades, mounts included (two crew give it two Actions and two Move Actions).";

const VEHICLES: Vehicle[] = [
    // Air
    v({
        id: 'barghest-combat-zep-c77', name: 'Barghest Combat-Zep', type: 'Aerozep', medium: 'Air', page: '92',
        sdp: 280, sp: 18, seats: 36, move: 15, mph: 100, kph: 161,
        notes: 'Not for sale. The only known one flies over Dogtown.',
        ups: 'Aerozep Selfsealing Gasbag, Armored Chassis (Tech Upgrade: MetalGear Coating, +3 SP, −5 MOVE), Bulletproof Glass ×2, Bulwark Armor (+2 SP), Communications Center, Complex Room Upgrade ×6, Hangar ×2, Heavy Chassis, Sealed Environment, Titanic Hull, Vehicle Heavy Weapon Mount (with Militech VMAT Multi-Launcher) ×12',
        rooms: 'Bridge, 2 Cargo Bays, Captain\'s Quarters, 2 Crew Bunk Rooms (all Complex). Hangars: two [Militech Manticores](/compendium/vehicles/militech-manticore-c77), each with a second Bulletproof Glass and an Onboard Rocket Pod',
    }),
    v({
        id: 'dayton-hc-48-thunderbird-c77', name: 'Dayton HC-48 Thunderbird', type: AV4, medium: 'Air', page: '92',
        sdp: 120, seats: 10, move: 30, mph: 150, kph: 241, cost: 53000, moto: 7,
        notes: `Heavy-lift cargo AV-4 (2062). Its Heavy Chassis lifts up to **20 tons**. Can't take NOS. ${MAKER5}`,
        ups: 'Communications Center, Heavy Chassis, Housing Capacity, Seating Upgrade ×2, Smuggling Upgrade',
    }),
    v({
        id: 'garbage-aerozep-c77', name: 'Garbage Aerozep', type: 'Aerozep', medium: 'Air', page: '92',
        sdp: 300, seats: 8, move: 20, mph: 100, kph: 161, cost: 153000, moto: 10,
        notes: 'Junk hauler. Its Heavy Chassis lifts up to **60 tons**, mostly in the cargo bay, which the driver can dump down a front chute as an Action. Can\'t take NOS.',
        ups: 'Aerozep Selfsealing Gasbag, Communications Center, Complex Room Upgrade ×4, Heavy Chassis, Sealed Environment, Titanic Hull',
        rooms: 'Bridge, Oversized Cargo Bay, Captain\'s Quarters, Crew Bunk Rooms (all Complex)',
    }),
    v({
        id: 'militech-manticore-c77', name: 'Militech Manticore', type: AV4, medium: 'Air', page: '93',
        sdp: 120, sp: 15, seats: 10, move: 40, mph: 200, kph: 322, cost: 80000, moto: 10,
        notes: 'Armoured police and military AV.',
        ups: 'Armored Chassis, Bulletproof Glass ×2, Bulwark Armor, Communications Center, CrystalDome, Heavy Chassis, Onboard Machine Gun (with Autoloader; Tech Upgrade: Autofire (Machine Gun 5)), Reinforced Blades/Intakes, Seating Upgrade ×2',
    }),
    v({
        id: 'rayfield-excalibur-c77', name: 'Rayfield Excalibur', type: AV4, medium: 'Air', page: '93',
        sdp: 60, seats: 4, move: 60, mph: 300, kph: 483, cost: 122000, moto: 9,
        notes: 'Luxury flying limo. Arriving in it gives **+4** to Wardrobe & Style Checks to get into luxury places.',
        ups: 'Autopilot Terminal, Bulletproof Glass, CrystalDome, Seating Upgrade, Security Upgrade (Complex)',
    }),
    v({
        id: 'rayfield-honoree-c77', name: 'Rayfield Honoree', type: AV4, medium: 'Air', page: '93',
        sdp: 100, seats: 6, move: 50, mph: 250, kph: 402, cost: 60000, moto: 8,
        notes: "Rayfield's \"economy\" AV. Can't take Heavy Chassis or Seating Upgrade.",
        ups: 'Autopilot Terminal, Bulletproof Glass, Improved Engine (Tech Upgrade: Turbocharged), Sealed Environment, Security Upgrade (Complex)',
    }),
    v({
        id: 'rayfield-prydwen-c77', name: 'Rayfield Prydwen', type: 'AV-9', medium: 'Air', page: '93',
        sdp: 60, sp: 15, seats: 4, move: 70, mph: 350, kph: 563, cost: 140000, moto: 10,
        notes: 'Armoured, fast sister of the Excalibur. Its autopilot drives at Skill Base 14.',
        enh: 'Rapid Thrusters (Tech Upgrade: Improved Tires/Thrusters, +2 total)',
        ups: 'Autopilot Terminal, Armored Chassis, Bulletproof Glass ×2, Bulwark Armor, Communications Center (Tech Upgrade: Self-Driving Vehicle), Improved Engine (Tech Upgrade: Turbocharged), Sealed Environment, Seating Upgrade, Security Upgrade (Advanced), Stealth Plating',
    }),
    v({
        id: 'zetatech-aero-enforcer-c77', name: 'Zetatech Aero-Enforcer', type: AV4, medium: 'Air', page: '94',
        sdp: 70, sp: 13, seats: 5, move: 45, mph: 250, kph: 402, cost: 72000, moto: 8, access: 'usually NCPD only',
        notes: 'Successor to the AV-3 Aerocop: fast pursuit AV with no mounted gun.',
        enh: 'Rapid Thrusters',
        ups: 'Armored Chassis, Bulletproof Glass ×2, Communications Center, Improved Engine, Security Upgrade (Simple)',
    }),
    v({
        id: 'zetatech-atlus-c77', name: 'Zetatech Atlus', type: AV4, medium: 'Air', page: '94',
        sdp: 100, seats: 8, move: 40, mph: 200, kph: 322, cost: 52000, moto: 7,
        notes: 'The most common AV in Night City.',
        ups: 'Bulletproof Glass, Seating Upgrade',
    }),
    v({
        id: 'trauma-team-atlus-c77', name: 'Trauma Team Atlus', type: AV4, medium: 'Air', page: '94',
        sdp: 100, sp: 13, seats: 8, move: 40, mph: 200, kph: 322, cost: 72600, moto: 9,
        notes: 'Trauma Team\'s standard AV. The ambulance bay carries 2 Cryopumps, a Medscanner, a Medtech Bag, a Tech Bag and a Techscanner.',
        ups: 'Ambulance Conversion, Armored Chassis, Bulletproof Glass, Communications Center, Onboard Machine Gun ×2, Sealed Environment, Seating Upgrade',
    }),
    v({
        id: 'zetatech-surveyor-c77', name: 'Zetatech Surveyor', type: AV4, medium: 'Air', page: '94',
        sdp: 120, seats: 20, move: 40, mph: 200, kph: 322, cost: 68750, moto: 8,
        notes: 'The flying bus: troop or civilian transport.',
        ups: 'Heavy Chassis, Seating Upgrade ×7, Sealed Environment, Vehicle Heavy Weapon Mount (with Remote Weapon System and a Militech Basilisk-Stinger Launcher with Belt Box)',
    }),
    v({
        id: 'max-tac-surveyor-c77', name: 'MAX-TAC Surveyor', type: AV4, medium: 'Air', page: '94',
        sdp: 120, sp: 13, seats: 20, move: 40, mph: 200, kph: 322, cost: 90350,
        notes: 'Combat Surveyor built to order for MAX-TAC.',
        ups: 'Armored Chassis, Bulletproof Glass ×2, CrystalDome, Communications Center, Dual Weapon Mount, Heavy Chassis, NOS, Reinforced Blades/Intakes, Seating Upgrade ×4, Sealed Environment, Vehicle Heavy Weapon Mount (with a Militech M-179E Achilles with Extended Magazine and Infrared Nightvision Scope), Vehicle Heavy Weapon Mount (with Remote Weapon System and a Militech Basilisk-Stinger Launcher with Belt Box)',
    }),
    v({
        id: 'zetatech-valgus-c77', name: 'Zetatech Valgus', type: 'Helicopter', medium: 'Air', page: '95',
        sdp: 80, seats: 8, move: 40, mph: 200, kph: 322, cost: 57000, moto: 6,
        notes: "Zetatech's old combat drone-copter, still patrolling the California border. Its autopilot flies at Skill Base 14.",
        ups: 'Autopilot Terminal, Communications Center (Tech Upgrade: Self-Driving Vehicle), Heavy Chassis, Onboard Rocket Pod (with Autoloader), Seating Upgrade ×2',
    }),
    v({
        id: 'militech-mayhem-c77', name: 'Militech Mayhem', type: 'Helicopter', medium: 'Air', page: '95',
        sdp: 80, sp: 13, seats: 12, move: 50, mph: 250, kph: 402, cost: 100000,
        notes: 'Black stealth troop helicopter on the Valgus chassis, without AI systems. Its Stealth Plating also hides it from thermal and UV cameras.',
        att: 'Climate Control',
        ups: 'Armored Chassis, Bulletproof Glass ×2, Heavy Chassis, Improved Engine (Tech Upgrade: Turbocharged), NOS ×2, Onboard Rocket Pod (with Autoloader), Reinforced Hull, Seating Upgrade ×4, Security Upgrade (Advanced), Stealth Plating (Tech Upgrade: invisible to thermal/UV imaging), Vehicle Heavy Weapon Mount (with a Militech Mk.31 HMG with Upsized Power: 6d6 single shot, Autofire (Machine Gun 6))',
    }),

    // Land: bikes
    v({
        id: 'arch-nazare-c77', name: 'ARCH Nazaré', type: 'Roadbike', medium: 'Land', page: '95',
        sdp: 35, seats: 2, move: 40, mph: 200, kph: 322, cost: 40000, moto: 6,
        ups: 'CrystalCoat, Enhanced Interface Plug Integration, Improved Engine (Tech Upgrade: Turbocharged), NOS, Security Upgrade (Complex)',
    }),
    v({
        id: 'arch-nazare-itsumade-c77', name: 'ARCH Nazaré "Itsumade"', type: 'Roadbike', medium: 'Land', page: '95',
        sdp: 35, seats: 1, move: 40, mph: 200, kph: 322, cost: 35000, moto: 7, access: 'usually Tyger Claws only',
        notes: 'Tyger Claw chase bike.',
        enh: 'Racing Tires',
        ups: 'CrystalCoat, Enhanced Interface Plug Integration, Improved Engine (Tech Upgrade: Turbocharged), NOS ×4, Reinforced Tires, Security Upgrade (Complex)',
    }),
    v({
        id: 'arch-nazare-racer-c77', name: 'ARCH Nazaré "Racer"', type: 'Roadbike', medium: 'Land', page: '96',
        sdp: 40, sp: 13, seats: 2, move: 40, mph: 200, kph: 322, cost: 52000, moto: 7,
        notes: 'Armoured, with a cyberdeck console; heavy: **−2** to all Drive Land Vehicle Checks with it.',
        ups: 'Armored Chassis, Communications Center, Console Cyberdeck Port, Enhanced Interface Plug Integration, Improved Engine (Tech Upgrade: Turbocharged), Security Upgrade (Complex)',
    }),
    v({
        id: 'arch-substance-171-c77', name: 'ARCH Substance 171', type: 'Superbike', medium: 'Land', page: '96',
        sdp: 35, seats: 1, move: 70, mph: 350, kph: 563, cost: 98000, moto: 8,
        notes: 'Prototype hyperbike. **−4** to all Drive Land Vehicle Checks with it unless the driver has REF 8+ or active Speedware and is connected by Interface Plug/Personal Link. Losing Control above 300 mph: `DV21 Athletics` or be thrown off, taking **8d6** straight to HP (armour ignored, not ablated) on landing.',
        ups: 'Enhanced Interface Plug Integration, Improved Engine, Reinforced Tires, Security Upgrade (Simple)',
    }),
    v({
        id: 'brennan-apollo-c77', name: 'Brennan Apollo', type: 'Roadbike', medium: 'Land', page: '98',
        sdp: 35, seats: 1, move: 20, mph: 100, kph: 161, cost: 22000, price: 'Luxury', moto: 2,
        notes: 'Long-range desert bike.',
        ups: 'Smuggling Upgrade ×2',
    }),
    v({
        id: 'brennan-apollo-barghest-c77', name: 'Brennan Apollo Barghest', type: 'Roadbike', medium: 'Land', page: '98',
        sdp: 35, seats: 1, move: 20, mph: 100, kph: 161, cost: 28500, moto: 6, access: 'usually Barghest only',
        notes: 'Dogtown hunter bike.',
        ups: 'Armored Chassis, Bulletproof Glass, Communications Center, NOS ×2, Reinforced Tires, Smuggling Upgrade',
    }),
    v({
        id: 'brennan-apollo-650-s-c77', name: 'Brennan Apollo 650-S', type: 'Roadbike', medium: 'Land', page: '98',
        sdp: 35, seats: 1, move: 30, mph: 150, kph: 241, cost: 24000, price: 'Luxury', moto: 4,
        notes: 'Street-tuned Apollo, one of the most stolen vehicles in Night City.',
        ups: 'Improved Engine, NOS ×3',
    }),
    v({
        id: 'brennan-apollo-650-s-scout-c77', name: 'Brennan Apollo 650-S Scout', type: 'Roadbike', medium: 'Land', page: '98–99',
        sdp: 35, sp: 13, seats: 1, move: 30, mph: 150, kph: 241, cost: 31000, moto: 6, access: 'usually NCPD only',
        notes: 'NCPD bike.',
        ups: 'Armored Chassis, Bulletproof Glass, Communications Center, Improved Engine, NOS ×3',
    }),
    v({
        id: 'yaiba-asm-r250-muramasa-c77', name: 'Yaiba ASM-R250 Muramasa', type: 'Superbike', medium: 'Land', page: '117',
        sdp: 35, seats: 1, move: 60, mph: 300, kph: 483, cost: 124000, moto: 9,
        notes: "Connected by Interface Plug/Personal Link, Maneuvers take only the driver's Action, not their Move Action too. Bought from Yaiba, choose its styling (Generic Chic, Leisurewear, Asia Pop, Urban Flash or Businesswear): wearing 2+ pieces of matching Fashion while on or next to it gives **+2** Wardrobe & Style. From anyone else, the GM picks the styling.",
        ups: 'Armored Chassis, Enhanced Interface Plug Integration, NOS ×2, Security Upgrade (Advanced), Smuggling Upgrade',
    }),
    v({
        id: 'yaiba-kusanagi-ct-3x-c77', name: 'Yaiba Kusanagi CT-3X', type: 'Superbike', medium: 'Land', page: '117',
        sdp: 35, seats: 1, move: 60, mph: 300, kph: 483, cost: 95000, moto: 8,
        notes: '**−2** to all Drive Land Vehicle Checks with it unless the driver has REF 6+ or active Speedware and is connected by Interface Plug/Personal Link.',
        ups: 'Enhanced Interface Plug Integration',
    }),
    v({
        id: 'yaiba-kusanagi-akashita-c77', name: 'Yaiba Kusanagi "Akashita"', type: 'Superbike', medium: 'Land', page: '117–118',
        sdp: 35, seats: 1, move: 60, mph: 300, kph: 483, cost: 97000, moto: 9, access: 'usually Tyger Claws only',
        notes: `Tyger Claw hunter bike. ${NO_DASH}`,
        ups: 'Communications Center, NOS, Stealth Plating',
    }),
    v({
        id: 'yaiba-kusanagi-misfit-c77', name: 'Yaiba Kusanagi "Misfit"', type: 'Superbike', medium: 'Land', page: '118',
        sdp: 55, sp: 13, seats: 1, move: 50, mph: 250, kph: 402, cost: 86000, moto: 8, access: 'usually Animals only',
        notes: `Reinforced for heavy riders. ${NO_DASH} Its Heavy Chassis tows nothing and allows a single Onboard Rocket Pod; with a Seating Upgrade set up as a sidecar, the sidecar can take one Vehicle Heavy Weapon Mount.`,
        ups: 'Armored Chassis, Heavy Chassis',
    }),
    v({
        id: 'yaiba-kusanagi-mizuchi-c77', name: 'Yaiba Kusanagi "Mizuchi"', type: 'Superbike', medium: 'Land', page: '118',
        sdp: 35, sp: 14, seats: 1, move: 70, mph: 350, kph: 563, cost: 121000,
        notes: `Rare Tyger Claw blade-dancer rebuild. ${NO_DASH}`,
        ups: 'Armored Chassis (Tech Upgrade: +1 SP), Communications Center, Improved Engine, NOS, Reinforced Tires, Security Upgrade (Advanced), Smuggling Upgrade (Tech Upgrade: Oversized Weapon; a Kendachi M-55 Powersword in its Hidden Holster), Stealth Plating',
    }),
    v({
        id: 'yaiba-kusanagi-peacekeeper-c77', name: 'Yaiba Kusanagi "Peacekeeper"', type: 'Superbike', medium: 'Land', page: '118',
        sdp: 35, sp: 14, seats: 1, move: 60, mph: 300, kph: 483, cost: 110000, moto: 10,
        notes: `Lighter, faster, tougher CT-3X. ${NO_DASH}`,
        ups: 'Armored Chassis (Tech Upgrade: +1 SP; with Stalwart Shell), NOS ×2, Reinforced Tires, Smuggling Upgrade',
    }),

    // Land: groundcars
    v({
        id: 'archer-hella-ec-d-i360-c77', name: 'Archer Hella EC-D i360 (2023)', type: CG, medium: 'Land', page: '96',
        sdp: 40, seats: 4, move: 20, mph: 100, kph: 161, cost: 29000, price: 'Luxury', moto: 2,
        notes: `Fifty-year-old, everywhere, easy to fix. ${MAKER5}`,
        aka: ['Archer Hella'],
    }),
    v({
        id: 'archer-hella-ec-v-i660-voyage-c77', name: 'Archer Hella EC-V i660 Voyage', type: CG, medium: 'Land', page: '96',
        sdp: 50, seats: 4, move: 20, mph: 100, kph: 161, cost: 30000, price: 'Luxury', moto: 2,
        notes: 'The generic modern Hella.',
    }),
    v({
        id: 'archer-hella-ec-h-i860-ncpd-enforcer-c77', name: 'Archer Hella EC-H i860 NCPD Enforcer', type: CG, medium: 'Land', page: '97',
        sdp: 50, sp: 13, seats: 4, move: 20, mph: 100, kph: 161, cost: 38000, price: 'Luxury', moto: 5, access: 'usually NCPD only',
        ups: 'Armored Chassis, Bulletproof Glass, Combat Plow, Communications Center',
    }),
    v({
        id: 'archer-quartz-ec-l-r275-c77', name: 'Archer Quartz EC-L R275', type: CG, medium: 'Land', page: '97',
        sdp: 35, seats: 2, move: 20, mph: 100, kph: 161, cost: 18000, price: 'Luxury', moto: 1,
        notes: "Cheap, tough two-seater, a Nomad staple. Can't take Seating Upgrade.",
        aka: ['Archer Quartz'],
    }),
    v({
        id: 'archer-quartz-specter-c77', name: 'Archer Quartz "Specter"', type: CG, medium: 'Land', page: '97',
        sdp: 55, sp: 13, seats: 2, move: 25, mph: 125, kph: 201, cost: 37000, moto: 8,
        notes: "Nomad-tuned desert Quartz. Can't take Seating Upgrade.",
        att: 'Climate Control',
        enh: 'Offroad Tires',
        ups: 'Armored Chassis, Bulletproof Glass, Communications Center, CrystalDome, Heavy Chassis, Improved Engine, Onboard Machine Gun (with Autoloader), Reinforced Tires, Smuggling Upgrade',
    }),
    v({
        id: 'archer-quartz-sidewinder-c77', name: 'Archer Quartz "Sidewinder"', type: CG, medium: 'Land', page: '97',
        sdp: 55, sp: 13, seats: 2, move: 25, mph: 125, kph: 201, cost: 46000, moto: 9,
        notes: "The Nomads' armed Quartz. Can't take Seating Upgrade.",
        att: 'Climate Control',
        enh: 'Offroad Tires',
        ups: 'Armored Chassis, Bulletproof Glass, Communications Center, CrystalDome, Heavy Chassis, Improved Engine, Onboard Machine Gun (with Autoloader), Vehicle Heavy Weapon Mount (with Remote Weapon System and Mini-Swarm Launcher)',
    }),
    v({
        id: 'archer-quartz-ec-t2-r660-c77', name: 'Archer Quartz EC-T2 R660', type: CG, medium: 'Land', page: '98',
        sdp: 40, seats: 2, move: 25, mph: 125, kph: 201, cost: 30000, moto: 3,
        notes: "Home-built GT Quartz. Can't take Seating Upgrade.",
        ups: 'Communications Center, NOS ×2',
    }),
    v({
        id: 'archer-quartz-bandit-c77', name: 'Archer Quartz "Bandit"', type: CG, medium: 'Land', page: '98',
        sdp: 40, seats: 2, move: 45, mph: 225, kph: 362, cost: 35000, moto: 5,
        notes: "Drag racer's Quartz. Can't take Seating Upgrade.",
        enh: 'Racing Tires',
        ups: 'Communications Center, CrystalCoat, Improved Engine (Tech Upgrade: Turbocharged), NOS ×2',
    }),
    v({
        id: 'chevalier-sbz-midas-c77', name: 'Chevalier SBZ "Midas"', type: 'Super Groundcar', medium: 'Land', page: '99',
        sdp: 50, sp: 18, seats: 2, move: 70, mph: 350, kph: 563, cost: 141500, moto: 10,
        notes: `Executive hypercar (2075). Can't take Housing Capacity or Seating Upgrade. Comes with an ${g('Everest VentureWare AirWell 50', 'everest-ventureware-airwell-50')}, ${g('Jeeves Executive Garment Bag', 'jeeves-executive-garment-bag')}, ${g('Drink Master 3000', 'the-drink-master-3000')}, ${g('Mr. Biscuit Multi-Food Processor', 'mr-biscuit-multi-food-processor')}, ${g('SecSystems Streetcase', 'streetcase')}, ${g('WorldSat Aerial Sphere', 'worldsat-aerial-sphere')} (in the trunk) and ${g('Zetatech Porta-Printer', 'zetatech-porta-printer')}. **Housing Mode**: standing still, 30 minutes turns the interior into a flat suite that counts as Housing Capacity (no toilet or shower, not a Kombi) for up to 3; it can't move meanwhile, and more than 3 sleeping in it is Being Crammed (Core p. 377). With the Mission Kit's revised Humanity rules, a month mostly sleeping in it counts as a Corporate Conapt.`,
        ups: 'Armored Chassis (Tech Upgrade: MetalGear Coating, +3 SP, −5 MOVE), Autopilot Terminal, Bulletproof Glass ×2, Bulwark Armor (+2 SP), Communications Center, CrystalCoat, CrystalDome, Improved Engine, Reinforced Tires, Sealed Environment, Security Upgrade (Advanced) (Tech Upgrade: Hardwired Locks)',
        aka: ['Chevalier Midas', "Chevalier's Midas Touch"],
    }),
    v({
        id: 'chevillon-centurion-1000-dual-axle-c77', name: 'Chevillon Centurion 1000 (Dual-Axle)', type: CG, medium: 'Land', page: '99',
        sdp: 85, seats: 4, move: 20, mph: 100, kph: 161, cost: 38000, moto: 5,
        notes: 'Six-wheel limo-truck. Without Housing Capacity or Seating Upgrade, its rear flatbed carries up to **10 tons** (GM\'s call).',
        ups: 'Combat Plow, Heavy Chassis, Smuggling Upgrade',
    }),
    v({
        id: 'chevillon-centurion-1000-single-axle-c77', name: 'Chevillon Centurion 1000 (Single-Axle)', type: CG, medium: 'Land', page: '99',
        sdp: 70, seats: 4, move: 25, mph: 125, kph: 201, cost: 36500, moto: 5,
        notes: 'Without Housing Capacity or Seating Upgrade, its rear flatbed carries up to **5 tons** (GM\'s call).',
        ups: 'Combat Plow, Heavy Chassis, Improved Engine',
    }),
    v({
        id: 'chevillon-emperor-620-ragnar-c77', name: 'Chevillon Emperor 620 Ragnar', type: CG, medium: 'Land', page: '100',
        sdp: 70, seats: 5, move: 20, mph: 100, kph: 161, cost: 34500, moto: 3,
        notes: 'Sturdy, endlessly customisable SUV.',
        ups: 'Heavy Chassis, Smuggling Upgrade',
    }),
    v({
        id: 'chevillon-emperor-720-ncpd-ironclad-c77', name: 'Chevillon Emperor 720 NCPD Ironclad', type: CG, medium: 'Land', page: '100',
        sdp: 70, sp: 13, seats: 5, move: 20, mph: 100, kph: 161, cost: 45000, moto: 7, access: 'usually NCPD only',
        ups: 'Armored Chassis, Bulletproof Glass ×2, Combat Plow, Communications Center, Heavy Chassis, Reinforced Tires',
    }),
    v({
        id: 'chevillon-emperor-620-ragnar-militech-c77', name: 'Chevillon Emperor 620 Ragnar (Militech)', type: CG, medium: 'Land', page: '100',
        sdp: 70, sp: 13, seats: 5, move: 20, mph: 100, kph: 161, cost: 66500, moto: 10,
        notes: 'Corporate security Ragnar.',
        ups: 'Armored Chassis, Bulletproof Glass, Combat Plow, Communications Center, Drone Bay (with a Militech Wyvern), Heavy Chassis (Tech Upgrade: Flashbulb Beacon), Netrunning Suite (4 floors: DV8 Password, [Hellhound](/compendium/programs/hellhound) Black ICE, DV8 Control Node for the Wyvern, DV8 Control Node for the vehicle; plus an [Imp](/compendium/programs/imp) Demon), Reinforced Tires, Security Upgrade (Simple), Smuggling Upgrade',
    }),
    v({
        id: 'chevillon-thrax-388-jefferson-c77', name: 'Chevillon Thrax 388 Jefferson', type: CG, medium: 'Land', page: '100',
        sdp: 70, seats: 5, move: 20, mph: 100, kph: 161, cost: 39500, moto: 5,
        notes: "Middle manager's armoured saloon.",
        ups: 'Armored Chassis, Bulletproof Glass, Heavy Chassis',
    }),
    v({
        id: 'herrera-longtail-c77', name: 'Herrera Longtail', type: 'Super Groundcar', medium: 'Land', page: '100',
        sdp: 50, seats: 2, move: 60, mph: 300, kph: 483, cost: 101000, moto: 9,
        notes: 'Lighter, more powerful supercar on the Outlaw GTS chassis.',
        ups: 'CrystalCoat',
    }),
    v({
        id: 'herrera-outlaw-gts-c77', name: 'Herrera Outlaw GTS', type: HP, medium: 'Land', page: '100–101',
        sdp: 50, seats: 4, move: 40, mph: 200, kph: 322, cost: 61750, moto: 7,
        notes: 'Handcrafted luxury car. Arriving in it gives **+1** to Wardrobe & Style Checks to get into luxury places.',
        att: 'Neon Lights',
        ups: 'Bulletproof Glass, CrystalCoat, NOS, Security Upgrade (Complex), Smuggling Upgrade',
    }),
    v({
        id: 'herrera-outlaw-weiler-c77', name: 'Herrera Outlaw Weiler', type: HP, medium: 'Land', page: '101',
        sdp: 50, sp: 13, seats: 4, move: 40, mph: 200, kph: 322, cost: 79250, moto: 9,
        notes: 'Armed and armoured Outlaw. Arriving in it gives **+1** to Wardrobe & Style Checks to get into luxury places.',
        att: 'Neon Lights',
        ups: 'Armored Chassis, Bulletproof Glass ×2, CrystalCoat, CrystalDome, NOS ×2, Onboard Machine Gun ×2, Reinforced Tires, Security Upgrade (Complex) (Tech Upgrade: Hardwired Locks), Smuggling Upgrade',
    }),
    v({
        id: 'herrera-riptide-gt2-c77', name: 'Herrera Riptide GT2', type: HP, medium: 'Land', page: '101',
        sdp: 40, seats: 2, move: 40, mph: 200, kph: 322, cost: 48000, moto: 6,
        notes: 'Remake of the classic; sold only to Outlaw owners.',
        ups: 'NOS',
    }),
    v({
        id: 'herrera-riptide-terrier-c77', name: 'Herrera Riptide "Terrier"', type: HP, medium: 'Land', page: '101',
        sdp: 60, seats: 2, move: 45, mph: 212, kph: 341, cost: 57500, moto: 9,
        notes: 'Limited edition of 10. Behind its wheel, the driver counts as **+1 REP** for being recognised and for Facedowns (not real REP).',
        ups: 'Heavy Chassis (Tech Upgrade: Flashbulb Beacon), Improved Engine, NOS ×3, Reinforced Tires',
    }),
    v({
        id: 'herrera-thunderbolt-c77', name: 'Herrera Thunderbolt', type: HP, medium: 'Land', page: '101',
        sdp: 50, seats: 2, move: 50, mph: 250, kph: 402, cost: 63000, moto: 8,
        notes: 'Modernised, amped-up Riptide.',
        enh: 'Racing Tires (Tech Upgrade: Improved Tires/Thrusters, +2 total)',
        ups: 'Autopilot Terminal, Bulletproof Glass, CrystalCoat, Improved Engine, NOS, Sealed Environment, Security Upgrade (Advanced)',
    }),
    v({
        id: 'kaukaz-bratsk-u4020-c77', name: 'Kaukaz Bratsk U4020', type: CG, medium: 'Land', page: '101–102',
        sdp: 70, seats: 2, move: 15, mph: 75, kph: 121, cost: 27000, moto: 3,
        notes: 'Soviet heavy truck. Its Heavy Chassis tows up to **20 tons**. Without Housing Capacity or Seating Upgrade, its rear flatbed carries up to **50 tons** (GM\'s call), best as shipping containers or dumpsters.',
        ups: 'Heavy Chassis',
    }),
    v({
        id: 'kaukaz-bratsk-u4020-longbed-c77', name: 'Kaukaz Bratsk U4020 (Longbed)', type: CG, medium: 'Land', page: '102',
        sdp: 90, seats: 2, move: 15, mph: 75, kph: 121, cost: 34000, moto: 4,
        notes: 'With a linked semi-trailer. Its Heavy Chassis tows up to **20 tons**. Without Housing Capacity, it carries up to **75 tons** (GM\'s call): containers, oil tanks and other huge loads.',
        ups: 'Communications Center, Heavy Chassis (Tech Upgrade: +20 SDP)',
    }),
    v({
        id: 'kaukaz-bratsk-command-center-c77', name: 'Kaukaz Bratsk "Command Center"', type: CG, medium: 'Land', page: '102',
        sdp: 70, seats: 2, move: 15, mph: 75, kph: 121, cost: 37000, moto: 6,
        notes: 'A shipping container of gear on a Bratsk: a mobile command post. Its Heavy Chassis tows up to **20 tons**. Its Executive Protection airlock is Thin Steel (25 HP).',
        ups: 'Communications Center, Heavy Chassis, Housing Capacity (Tech Upgrade: Executive Protection), Sealed Environment, Smuggling Upgrade',
    }),
    v({
        id: 'kaukaz-zeya-u420-c77', name: 'Kaukaz Zeya U420', type: CG, medium: 'Land', page: '102',
        sdp: 55, seats: 2, move: 10, mph: 50, kph: 80, cost: 28000, price: 'Luxury', moto: 2,
        notes: 'Workhorse truck. Without Housing Capacity or Seating Upgrade, its rear flatbed carries up to **25 tons** (GM\'s call), best as containers or dumpsters.',
        ups: 'Heavy Chassis',
    }),
    v({
        id: 'mahir-mt28-coach-c77', name: 'Mahir MT28 Coach', type: CG, medium: 'Land', page: '102',
        sdp: 70, seats: 15, move: 20, mph: 100, kph: 161, cost: 62000, moto: 6,
        notes: 'Self-driving bus (Skill Base 14). A living driver needs an Interface Plug/Personal Link connection to drive it. Bus tickets: about 5eb per city district, or 10eb per mile between cities.',
        ups: 'Autopilot Terminal, Communications Center (Tech Upgrade: Self-Driving Vehicle), Heavy Chassis',
    }),
    v({
        id: 'mahir-supron-fs3-c77', name: 'Mahir Supron FS3', type: CG, medium: 'Land', page: '103',
        sdp: 40, seats: 4, move: 15, mph: 75, kph: 121, cost: 25000, price: 'Luxury', moto: 2,
        notes: 'Cheap van: breaks down often, easy to fix.',
    }),
    v({
        id: 'mahir-supron-fs3-t-c77', name: 'Mahir Supron FS3-T', type: CG, medium: 'Land', page: '103',
        sdp: 40, seats: 4, move: 25, mph: 125, kph: 201, cost: 26000, price: 'Luxury', moto: 3,
        notes: 'Turbocharged Supron.',
        ups: 'Improved Engine',
    }),
    v({
        id: 'mahir-supron-barghest-c77', name: 'Mahir Supron "Barghest"', type: CG, medium: 'Land', page: '103',
        sdp: 60, sp: 13, seats: 4, move: 20, mph: 100, kph: 161, cost: 58000, moto: 8, access: 'usually Barghest only',
        ups: 'Armored Chassis, Bulletproof Glass ×2, Communications Center, CrystalDome, Heavy Chassis, Improved Engine, Onboard Machine Gun, Reinforced Tires, Vehicle Heavy Weapon Mount (with Remote Weapon System and Mini-Swarm Launcher)',
    }),
    v({
        id: 'mahir-supron-trailbruiser-c77', name: 'Mahir Supron "Trailbruiser"', type: CG, medium: 'Land', page: '103',
        sdp: 60, sp: 18, seats: 4, move: 15, mph: 75, kph: 121, cost: 78500, moto: 10, access: 'usually Barghest only',
        notes: 'Barghest VIP transport.',
        ups: 'Armored Chassis (Tech Upgrade: +1 SP), Bulletproof Glass ×2, Bulwark Armor ×2, Combat Plow, Communications Center, CrystalDome, Heavy Chassis (Tech Upgrade: Flashbulb Beacon), Improved Engine, Onboard Machine Gun (with Autoloader), Reinforced Tires, Sealed Environment, Security Upgrade (Advanced), Vehicle Heavy Weapon Mount (with Remote Weapon System and Mini-Swarm Launcher)',
    }),
    v({
        id: 'makigai-maimai-p126-c77', name: 'Makigai MaiMai P126', type: CG, medium: 'Land', page: '103',
        sdp: 30, seats: 2, move: 15, mph: 60, kph: 97, cost: 10000, price: 'Very Expensive', moto: 1,
        notes: "The cheapest mass-produced car in Night City. Can't take Heavy Chassis or Seating Upgrade. Only **1 seat** if anyone aboard has BODY 12+.",
        aka: ['MaiMai'],
    }),
    v({
        id: 'makigai-tanishi-t400-c77', name: 'Makigai Tanishi T400', type: CG, medium: 'Land', page: '104',
        sdp: 70, seats: 2, move: 20, mph: 100, kph: 161, cost: 24500, price: 'Luxury', moto: 2,
        notes: "Small 4×4 with a snorkel. Can't take Seating Upgrade.",
        enh: 'Offroad Tires',
        ups: 'Heavy Chassis',
    }),
    v({
        id: 'makigai-tanishi-kuma-c77', name: 'Makigai Tanishi Kuma', type: CG, medium: 'Land', page: '104',
        sdp: 70, seats: 2, move: 20, mph: 100, kph: 161, cost: 27500, price: 'Luxury', moto: 4,
        notes: "Stripped-down off-roader with no windows. Can't take Bulletproof Glass, CrystalDome, Sealed Environment or Seating Upgrade.",
        enh: 'Offroad Tires (Tech Upgrade: Improved Tires/Thrusters, +2 total)',
        ups: 'Heavy Chassis, Reinforced Tires',
    }),
    v({
        id: 'militech-basilisk-civilian-c77', name: 'Militech Basilisk (Civilian)', type: CG, medium: 'Land', page: '104',
        sdp: 100, sp: 18, seats: 2, move: 15, mph: 75, kph: 121, cost: 85000, moto: 9,
        notes: `Hover convoy carrier. ${BIG_HOVER} Rear cargo hold: up to 2 tons of cargo smaller than the vehicle. Its autopilot drives at Skill Base 14. ${TWO_CREW}`,
        ups: 'Armored Chassis (Tech Upgrade: +1 SP), Autopilot Terminal, Bulletproof Glass ×2, Bulwark Armor ×2 (+4 SP, −5 MOVE and −25 mph/40 kph), Combat Plow, Communications Center (Tech Upgrade: Self-Driving Vehicle), CrystalDome, Heavy Chassis (Tech Upgrade: +30 SDP), Hover Upgrade, NOS ×4, Reinforced Tires, Sealed Environment, Smuggling Upgrade ×2',
    }),
    v({
        id: 'militech-basilisk-military-c77', name: 'Militech Basilisk (Military)', type: CG, medium: 'Land', page: '104–105',
        sdp: 100, sp: 22, seats: 2, move: 10, mph: 75, kph: 121, cost: 121000, moto: 10,
        notes: `Hover tank. ${BIG_HOVER} It turns on a dime. Rear hold: up to 1 ton of cargo smaller than the vehicle. Its autopilot drives at Skill Base 14. ${TWO_CREW}`,
        ups: 'Armored Chassis (Tech Upgrade: MetalGear Coating, +3 SP, −5 MOVE), Autopilot Terminal, Bulletproof Glass ×2, Bulwark Armor ×3 (+6 SP, −10 MOVE, −50 mph/81 kph), Combat Plow, Communications Center (Tech Upgrade: Self-Driving Vehicle), CrystalDome, Heavy Chassis, Hover Upgrade, Improved Engine (+5 MOVE, +25 mph/40 kph), NOS ×4, Onboard Rocket Pod, Reinforced Tires, Sealed Environment, Vehicle Heavy Weapon Mount (with Remote Weapon System and Mil-40L 20mm Recoilless Autocannon)',
    }),
    v({
        id: 'militech-basilisk-militech-internal-c77', name: 'Militech Basilisk (Militech-Internal)', type: CG, medium: 'Land', page: '105',
        sdp: 100, sp: 25, seats: 2, move: 10, mph: 75, kph: 121, cost: 130000, access: "Militech's private property",
        notes: `Militech security's own hover tank. ${BIG_HOVER} It turns on a dime. Rear hold: up to 1 ton of cargo smaller than the vehicle. Its autopilot drives at Skill Base 14. ${TWO_CREW}`,
        ups: 'Armored Chassis (Tech Upgrade: MetalGear Coating, +3 SP, −5 MOVE; with Stalwart Shell), Autopilot Terminal, Bulletproof Glass ×2, Bulwark Armor ×3 (Tech Upgrade: +1 SP each; +9 SP, −10 MOVE, −50 mph/81 kph), Combat Plow, Communications Center (Tech Upgrade: Self-Driving Vehicle), CrystalDome, Heavy Chassis, Hover Upgrade, Improved Engine (+5 MOVE, +25 mph/40 kph), NOS ×4, Reinforced Tires, Sealed Environment, Vehicle Heavy Weapon Mount (with Remote Weapon System and Twin-Linked Autocannons), Vehicle Heavy Weapon Mount (with Remote Weapon System and Mini-Swarm Launcher)',
    }),
    v({
        id: 'militech-behemoth-c77', name: 'Militech Behemoth', type: CG, medium: 'Land', page: '105',
        sdp: 80, sp: 16, seats: 10, move: 15, mph: 100, kph: 161, cost: 63000, moto: 8,
        notes: 'Military armoured truck, sold only to governments and licensed corps. Printed "2 / 10 seats": unmodified, the rear holds up to 5 tons of cargo smaller than the vehicle and benches for 8 more passengers, who can\'t work the vehicle in any way.',
        ups: 'Armored Chassis (Tech Upgrade: MetalGear Coating, +3 SP), Bulletproof Glass ×2, Communications Center, Heavy Chassis, Sealed Environment',
    }),
    v({
        id: 'militech-behemoth-mt-3-c77', name: 'Militech Behemoth MT-3', type: CG, medium: 'Land', page: '105–106',
        sdp: 80, sp: 18, seats: 12, move: 20, mph: 125, kph: 201, cost: 101000, moto: 10,
        notes: 'Printed "2 / 12 seats": unmodified, the rear holds up to 5 tons of cargo smaller than the vehicle and benches for 10 more passengers, who can\'t work the vehicle. Its mount is an automated turret (as Core\'s Automated Turret, p. 214) that fires at any threat to the vehicle; the driver or a front passenger raises or lowers it as an Action (lowered, it\'s hidden and inactive), and a front passenger can fire it by hand.',
        ups: 'Armored Chassis (Tech Upgrade: MetalGear Coating, +3 SP), Autopilot Terminal, Bulletproof Glass ×2, Bulwark Armor, Communications Center, CrystalDome, Heavy Chassis, Improved Engine, Sealed Environment, Smuggling Upgrade ×4, Vehicle Heavy Weapon Mount (Tech Upgrade: Automated; with Remote Weapon System and a Militech Mk.31 HMG)',
    }),
    v({
        id: 'militech-behemoth-ui-9120-mobile-medical-unit-c77', name: 'Militech Behemoth UI-9120 Mobile Medical Unit', type: CG, medium: 'Land', page: '106',
        sdp: 80, sp: 18, seats: 2, move: 15, mph: 75, kph: 121, cost: 130000,
        notes: 'Mobile field hospital. Its medical bay carries 2 [Cryopumps](/compendium/gear/cryopump), 2 [Cryotanks](/compendium/gear/cryotank), 2 [Medscanners](/compendium/gear/medscanner), 5 [Medtech Bags](/compendium/gear/medtech-bag), 4 [Multihypos](/compendium/gear/multihypo), 4 [Tech Bags](/compendium/gear/tech-bag) and 2 [Techscanners](/compendium/gear/techscanner). Medtechs synthesising Pharmaceuticals, Poisons or Street Drugs in it make **twice** as much, at no extra cost or DV.',
        att: 'Climate Control',
        ups: 'Ambulance Conversion, Armored Chassis (Tech Upgrade: MetalGear Coating), Bulletproof Glass ×2, Bulwark Armor, Campervan Conversion, Combat Plow, Communications Center, Crash Control System, Heavy Chassis, Housing Capacity (Tech Upgrade: Executive Protection; with K-Tech Soundproofing Solution), Reinforced Tires, Sealed Environment, Security Upgrade (Advanced) (Tech Upgrade: Hardwired Locks), Smuggling Upgrade',
    }),
    v({
        id: 'militech-hellhound-c77', name: 'Militech Hellhound', type: CG, medium: 'Land', page: '106',
        sdp: 70, sp: 15, seats: 6, move: 20, mph: 100, kph: 161, cost: 67000, moto: 10,
        notes: 'Six-wheeled armoured SUV.',
        ups: 'Armored Chassis, Bulletproof Glass ×2, Bulwark Armor, Communications Center, CrystalDome, Heavy Chassis, Onboard Machine Gun (with Autoloader), Radar/Sonar System, Reinforced Tires, Sealed Environment, Seating Upgrade, Smuggling Upgrade, Vehicle Heavy Weapon Mount (with Remote Weapon System and Mini-Swarm Launcher)',
    }),
    v({
        id: 'militech-missile-carrier-c77', name: 'Militech Missile Carrier', type: CG, medium: 'Land', page: '106',
        sdp: 70, sp: 13, seats: 4, move: 20, mph: 100, kph: 161, cost: 117000, moto: 10,
        notes: 'Corporate War missile truck.',
        ups: 'Armored Chassis, Autopilot Terminal, Bulletproof Glass ×2, Communications Center, CrystalDome, Heavy Chassis, Reinforced Tires, Sealed Environment, Vehicle Heavy Weapon Mount (with Remote Weapon System and Militech VMAT Multi-Launcher) ×2',
    }),
    v({
        id: 'mizutani-20xuf-c77', name: 'Mizutani 20XUF', type: HP, medium: 'Land', page: '107',
        sdp: 50, seats: 2, move: 50, mph: 250, kph: 402, cost: 58000, moto: 7,
        notes: `Japanese concept sports car. Takes at most one Seating Upgrade. When the driver Loses Control (Core p. 192), they can try \`DV19 Drive Land Vehicle\`: success regains control, but their next Move Action in it is at half speed (25 MOVE, 125 mph/201 kph); failure makes the loss of control much worse (GM's call). ${MAKER5}`,
        ups: 'Improved Engine, NOS ×2',
    }),
    v({
        id: 'mizutani-hozuki-mh1-c77', name: 'Mizutani Hozuki MH1', type: CG, medium: 'Land', page: '107',
        sdp: 50, seats: 4, move: 25, mph: 125, kph: 201, cost: 35000, moto: 3,
        notes: 'Family hot hatch.',
    }),
    v({
        id: 'mizutani-hozuki-mh2-c77', name: 'Mizutani Hozuki MH2', type: CG, medium: 'Land', page: '107',
        sdp: 50, seats: 4, move: 35, mph: 175, kph: 282, cost: 37000, moto: 5,
        ups: 'Improved Engine, NOS',
    }),
    v({
        id: 'mizutani-shion-mz1-c77', name: 'Mizutani Shion MZ1', type: HP, medium: 'Land', page: '107',
        sdp: 50, seats: 2, move: 30, mph: 150, kph: 241, cost: 42000, moto: 4,
        notes: "Street racers' sports coupe. Can't take Seating Upgrade.",
        ups: 'NOS ×2',
    }),
    v({
        id: 'mizutani-shion-mz2-c77', name: 'Mizutani Shion MZ2', type: HP, medium: 'Land', page: '107',
        sdp: 50, seats: 2, move: 40, mph: 200, kph: 322, cost: 44000, moto: 5,
        notes: "Can't take Seating Upgrade.",
        ups: 'CrystalCoat, Improved Engine, NOS ×2',
    }),
    v({
        id: 'mizutani-shion-coyote-c77', name: 'Mizutani Shion "Coyote"', type: HP, medium: 'Land', page: '108',
        sdp: 50, seats: 2, move: 30, mph: 150, kph: 241, cost: 56000, moto: 9,
        notes: "Desert-built Shion. Can't take Seating Upgrade.",
        enh: 'Offroad Tires',
        ups: 'Armored Chassis, Bulletproof Glass, CrystalDome, Heavy Chassis, NOS ×2, Onboard Machine Gun (with Autoloader)',
    }),
    v({
        id: 'mizutani-shion-targa-mzt-c77', name: 'Mizutani Shion "Targa" MZT', type: HP, medium: 'Land', page: '108',
        sdp: 50, seats: 2, move: 40, mph: 200, kph: 322, cost: 55000, moto: 4,
        notes: "Convertible MZ2. Can't take Climate Control, CrystalDome, Housing Capacity, Optical Camo Chassis, Sealed Environment or Seating Upgrade.",
        enh: 'Racing Tires',
        ups: 'Autopilot Terminal, CrystalCoat, NOS ×2, Smuggling Upgrade',
    }),
    v({
        id: 'ncpd-riot-walker-c77', name: 'NCPD Riot Walker', type: CG, medium: 'Land', page: '108',
        sdp: 70, sp: 15, seats: 1, move: 10, mph: 20, kph: 32, cost: 48000, moto: 9, access: 'usually NCPD only',
        notes: "Armoured walker: a cyberchair with a big gun. Works only through an Interface Plug/Personal Link connection; the driver fires its mount through the Remote Weapon System with no penalty. Open cockpit: can't take Climate Control, CrystalDome, Housing Capacity, Optical Camo Chassis, Sealed Environment or Seating Upgrade.",
        ups: 'Armored Chassis, Bulwark Armor, Communications Center, Heavy Chassis (Tech Upgrade: Flashbulb Beacon), Reinforced Tires, Security Upgrade (Advanced), Vehicle Heavy Weapon Mount (with Remote Weapon System and a United Armaments Modern Assault Weapon)',
    }),
    v({
        id: 'porsche-911-turbo-930-c77', name: 'Porsche 911 Turbo (930)', type: HP, medium: 'Land', page: '108',
        sdp: 70, seats: 4, move: 45, mph: 225, kph: 362, access: 'priceless; not for sale',
        notes: "Johnny Silverhand's classic. Seen with it, the driver counts as **+2 REP** (max 10) for being recognised and for Facedowns.",
        enh: 'Racing Tires (Tech Upgrade: Improved Tires/Thrusters, +2 total)',
        ups: 'Heavy Chassis, Improved Engine, NOS ×4, Reinforced Tires',
        aka: ['Porsche 911'],
    }),
    v({
        id: 'quadra-sport-r-7-540-c77', name: 'Quadra Sport R-7 540', type: HP, medium: 'Land', page: '108',
        sdp: 50, seats: 4, move: 40, mph: 200, kph: 322, cost: 50000, moto: 5,
        notes: 'Muscle-car homage.',
    }),
    v({
        id: 'quadra-sport-r-7-580-c77', name: 'Quadra Sport R-7 580', type: HP, medium: 'Land', page: '109',
        sdp: 50, seats: 4, move: 40, mph: 200, kph: 322, cost: 52000, moto: 6,
        ups: 'CrystalCoat, NOS',
    }),
    v({
        id: 'quadra-sport-r-7-vigilante-c77', name: 'Quadra Sport R-7 "Vigilante"', type: HP, medium: 'Land', page: '109',
        sdp: 50, seats: 4, move: 50, mph: 250, kph: 402, cost: 60000, moto: 10,
        ups: 'CrystalCoat, Improved Engine, NOS, Sealed Environment, Security Upgrade (Complex), Smuggling Upgrade',
    }),
    v({
        id: 'quadra-turbo-r-740-c77', name: 'Quadra Turbo-R 740', type: 'Super Groundcar', medium: 'Land', page: '109',
        sdp: 50, seats: 2, move: 60, mph: 300, kph: 483, cost: 95000, moto: 8,
        notes: 'Wild to handle: **−2** to all Drive Land Vehicle Checks with it.',
    }),
    v({
        id: 'quadra-turbo-r-v-tech-c77', name: 'Quadra Turbo-R V-Tech', type: 'Super Groundcar', medium: 'Land', page: '109',
        sdp: 70, seats: 2, move: 65, mph: 325, kph: 523, cost: 103000, moto: 10,
        ups: 'Communications Center, Heavy Chassis, Improved Engine',
    }),
    v({
        id: 'quadra-type-66-640-ts-c77', name: 'Quadra Type-66 640 TS', type: HP, medium: 'Land', page: '109',
        sdp: 50, seats: 2, move: 40, mph: 200, kph: 322, cost: 45000, moto: 5,
    }),
    v({
        id: 'quadra-type-66-680-ts-c77', name: 'Quadra Type-66 680 TS', type: HP, medium: 'Land', page: '109–110',
        sdp: 70, seats: 2, move: 45, mph: 225, kph: 362, cost: 50000, moto: 6,
        notes: 'All-wheel-drive Type-66.',
        enh: 'Racing Tires (Tech Upgrade: Improved Tires/Thrusters, +2 total)',
        ups: 'Heavy Chassis, Improved Engine',
    }),
    v({
        id: 'quadra-type-66-avenger-c77', name: 'Quadra Type-66 Avenger', type: HP, medium: 'Land', page: '110',
        sdp: 50, seats: 2, move: 50, mph: 250, kph: 402, cost: 54000, moto: 8,
        ups: 'Armored Chassis, CrystalCoat, Improved Engine, NOS ×2',
    }),
    v({
        id: 'quadra-type-66-reaver-c77', name: 'Quadra Type-66 Reaver', type: HP, medium: 'Land', page: '110',
        sdp: 50, seats: 2, move: 50, mph: 250, kph: 402, cost: 60000, moto: 8,
        notes: "Raffen Shiv Wraiths' kidnap car: a disarmed Wingate.",
        ups: 'Armored Chassis, Bulletproof Glass, Communications Center, CrystalCoat, CrystalDome, Improved Engine, NOS',
    }),
    v({
        id: 'quadra-type-66-javelina-c77', name: 'Quadra Type-66 Javelina', type: HP, medium: 'Land', page: '110',
        sdp: 70, sp: 13, seats: 2, move: 50, mph: 250, kph: 402, cost: 66000, moto: 9,
        notes: 'Desert Type-66.',
        enh: 'Offroad Tires (Tech Upgrade: Improved Tires/Thrusters, +2 total)',
        ups: 'Armored Chassis, Bulletproof Glass, CrystalDome, Heavy Chassis, Improved Engine (Tech Upgrade: Turbocharged), NOS, Onboard Machine Gun ×2',
    }),
    v({
        id: 'quadra-type-66-wingate-c77', name: 'Quadra Type-66 Wingate', type: HP, medium: 'Land', page: '110',
        sdp: 70, sp: 15, seats: 2, move: 50, mph: 250, kph: 402, cost: 100000, moto: 10,
        notes: 'Nomad family leaders\' evolved Javelina; each is unique.',
        att: 'Climate Control',
        enh: 'Offroad Tires (Tech Upgrade: Improved Tires/Thrusters, +2 total)',
        ups: 'Armored Chassis (with Stalwart Shell), Bulletproof Glass ×2, Bulwark Armor, Combat Plow, Communications Center, CrystalCoat, CrystalDome, Heavy Chassis, Improved Engine (Tech Upgrade: Turbocharged), NOS ×2, Onboard Machine Gun (with Autoloader) ×2, Radar/Sonar System, Security Upgrade (Complex), Smuggling Upgrade',
    }),
    v({
        id: 'thorton-colby-c125-c77', name: 'Thorton Colby C125', type: CG, medium: 'Land', page: '111',
        sdp: 50, seats: 4, move: 20, mph: 100, kph: 161, cost: 30000, price: 'Luxury', moto: 1,
        notes: 'The everyman car, loved by Nomads and couriers.',
        aka: ['Thorton Colby'],
    }),
    v({
        id: 'thorton-colby-cst40-c77', name: 'Thorton Colby CST40', type: CG, medium: 'Land', page: '111',
        sdp: 50, seats: 4, move: 20, mph: 100, kph: 161, cost: 31000, moto: 2,
        ups: 'NOS',
    }),
    v({
        id: 'thorton-colby-cx140-butte-c77', name: 'Thorton Colby CX140 Butte', type: CG, medium: 'Land', page: '111',
        sdp: 70, seats: 2, move: 20, mph: 100, kph: 161, cost: 32500, moto: 3,
        notes: 'Pickup-bed Colby.',
        ups: 'Heavy Chassis (Tech Upgrade: Flashbulb Beacon), Smuggling Upgrade',
    }),
    v({
        id: 'thorton-colby-little-mule-c77', name: 'Thorton Colby "Little Mule"', type: CG, medium: 'Land', page: '111',
        sdp: 70, seats: 2, move: 25, mph: 150, kph: 241, cost: 34500, moto: 6,
        notes: 'Nomad pickup.',
        ups: 'Bulletproof Glass, CrystalDome, Heavy Chassis (Tech Upgrade: Flashbulb Beacon), Improved Engine, Onboard Machine Gun',
    }),
    v({
        id: 'thorton-colby-barghest-c77', name: 'Thorton Colby "Barghest"', type: CG, medium: 'Land', page: '111',
        sdp: 70, sp: 15, seats: 2, move: 25, mph: 150, kph: 241, cost: 47000, moto: 9, access: 'usually Barghest only',
        notes: 'Paramilitary Colby.',
        ups: 'Armored Chassis, Bulletproof Glass ×2, Bulwark Armor, Communications Center, CrystalDome, Heavy Chassis, Improved Engine, NOS, Smuggling Upgrade',
    }),
    v({
        id: 'thorton-galena-g240-c77', name: 'Thorton Galena G240', type: CG, medium: 'Land', page: '112',
        sdp: 35, seats: 4, move: 15, mph: 75, kph: 121, cost: 23000, price: 'Luxury', moto: 1,
        notes: 'Unremarkable small car (2031).',
        aka: ['Thorton Galena'],
    }),
    v({
        id: 'thorton-galena-ga32t-c77', name: 'Thorton Galena GA32T', type: CG, medium: 'Land', page: '112',
        sdp: 35, seats: 4, move: 25, mph: 125, kph: 201, cost: 25000, price: 'Luxury', moto: 3,
        notes: 'Cheap "sport" Galena with a one-star safety rating.',
        ups: 'Improved Engine, NOS',
    }),
    v({
        id: 'thorton-galena-gecko-c77', name: 'Thorton Galena "Gecko"', type: CG, medium: 'Land', page: '112',
        sdp: 55, seats: 4, move: 20, mph: 100, kph: 161, cost: 35000, moto: 8,
        notes: 'Nomad desert Galena.',
        att: 'Climate Control',
        enh: 'Offroad Tires',
        ups: 'Bulletproof Glass, Communications Center, CrystalDome, Heavy Chassis, Improved Engine, Onboard Machine Gun (with Autoloader), Smuggling Upgrade',
    }),
    v({
        id: 'thorton-galena-locust-c77', name: 'Thorton Galena "Locust"', type: CG, medium: 'Land', page: '112',
        sdp: 55, sp: 13, seats: 4, move: 20, mph: 100, kph: 161, cost: 46000, moto: 10,
        notes: 'Nomad war Galena.',
        att: 'Climate Control',
        enh: 'Offroad Tires',
        ups: 'Armored Chassis, Bulletproof Glass ×2, Communications Center, CrystalDome, Heavy Chassis, Improved Engine, Onboard Machine Gun (with Autoloader), Smuggling Upgrade, Vehicle Heavy Weapon Mount (with Remote Weapon System and Mini-Swarm Launcher)',
    }),
    v({
        id: 'thorton-mackinaw-mtl1-c77', name: 'Thorton Mackinaw MTL1', type: CG, medium: 'Land', page: '112',
        sdp: 70, seats: 4, move: 20, mph: 100, kph: 161, cost: 32000, price: 'Luxury', moto: 2,
        notes: 'All-purpose pickup.',
        att: 'Trailer Hitch',
        ups: 'Heavy Chassis',
        aka: ['Thorton Mackinaw'],
    }),
    v({
        id: 'thorton-mackinaw-larimore-c77', name: 'Thorton Mackinaw Larimore', type: CG, medium: 'Land', page: '113',
        sdp: 70, seats: 4, move: 20, mph: 100, kph: 161, cost: 34000, moto: 4,
        notes: 'Long-haul pickup.',
        att: 'Trailer Hitch',
        ups: 'Heavy Chassis, Smuggling Upgrade ×2',
    }),
    v({
        id: 'thorton-merrimac-msl3-c77', name: 'Thorton Merrimac MSL3', type: CG, medium: 'Land', page: '113',
        sdp: 70, sp: 13, seats: 5, move: 20, mph: 100, kph: 161, cost: 39000, moto: 6,
        notes: 'Armoured six-wheel SUV.',
        ups: 'Armored Chassis, Heavy Chassis, Reinforced Tires, Smuggling Upgrade ×2',
    }),
    v({
        id: 'thorton-merrimac-msp3-dreadnought-c77', name: 'Thorton Merrimac MSP3 Dreadnought', type: CG, medium: 'Land', page: '113',
        sdp: 70, sp: 13, seats: 5, move: 25, mph: 125, kph: 201, cost: 44000, moto: 8, access: 'usually NCPD only',
        notes: 'Police pursuit Merrimac.',
        ups: 'Armored Chassis, Bulletproof Glass ×2, Combat Plow, Communications Center, Heavy Chassis, Improved Engine, Reinforced Tires, Smuggling Upgrade ×2',
    }),
    v({
        id: 'rayfield-aerondight-s9-c77', name: 'Rayfield Aerondight S9', type: HP, medium: 'Land', page: '113',
        sdp: 50, seats: 4, move: 50, mph: 250, kph: 402, cost: 74000, moto: 8,
        notes: "Most \"Aerondights\" are this model, not the limited [Guinevere](/compendium/vehicles/rayfield-aerondight-2077-guinevere-c77). Can't take Housing Capacity or Seating Upgrade. Arriving in it gives **+2** to Wardrobe & Style Checks to get into luxury places.",
        ups: 'Autopilot Terminal, Bulletproof Glass, Communications Center, CrystalDome, Improved Engine, Sealed Environment, Security Upgrade (Advanced)',
        aka: ['Rayfield Aerondight'],
    }),
    v({
        id: 'rayfield-aerondight-2077-guinevere-c77', name: 'Rayfield Aerondight "2077 Guinevere"', type: 'Super Groundcar', medium: 'Land', page: '113–114',
        sdp: 70, sp: 15, seats: 4, move: 65, mph: 325, kph: 523, cost: 750000, access: 'no Nomad will ever have one',
        notes: "Ultra-luxury limited edition; about 4 in Night City. Can't take Housing Capacity or Seating Upgrade. Arriving in it gives **+8** to Wardrobe & Style Checks to get into luxury places. Comes with a locker of High Fashion clothes (any mix except jewellery, up to 40,000eb) and a box of High Fashion jewellery (up to 500,000eb), all GPS-linked to the car: kept away from it too long, Rayfield comes looking.",
        ups: 'Armored Chassis, Autopilot Terminal, Bulletproof Glass ×2, Bulwark Armor, Combat Plow, Communications Center, CrystalCoat, CrystalDome, Heavy Chassis, Improved Engine, Reinforced Tires, Sealed Environment, Security Upgrade (Advanced) (Tech Upgrade: Hardwired Locks)',
        aka: ['Aerondight Guinevere', 'Guinevere'],
    }),
    v({
        id: 'rayfield-caliburn-c77', name: 'Rayfield Caliburn', type: 'Super Groundcar', medium: 'Land', page: '114',
        sdp: 50, seats: 2, move: 60, mph: 300, kph: 483, cost: 122000, moto: 9,
        notes: 'Sporty luxury hypercar. Its autopilot drives at Skill Base 14.',
        ups: 'Autopilot Terminal, Bulletproof Glass ×2, Communications Center (Tech Upgrade: Self-Driving Vehicle), CrystalCoat, CrystalDome, Sealed Environment, Security Upgrade (Advanced)',
    }),
    v({
        id: 'rayfield-courtain-c77', name: 'Rayfield Courtain', type: HP, medium: 'Land', page: '114',
        sdp: 50, seats: 8, move: 40, mph: 200, kph: 322, cost: 68000, moto: 9,
        notes: 'Luxury lounge van: one driver seat, wrap-around couches, a big side door. Its autopilot drives at Skill Base 14.',
        ups: 'Autopilot Terminal, Bulletproof Glass, Communications Center (Tech Upgrade: Self-Driving Vehicle), CrystalCoat, Sealed Environment, Seating Upgrade ×2, Security Upgrade (Advanced)',
    }),
    v({
        id: 'rayfield-galatine-c77', name: 'Rayfield Galatine', type: CG, medium: 'Land', page: '114',
        sdp: 50, sp: 20, seats: 6, move: 25, mph: 125, kph: 201, cost: 94000,
        notes: `Built to order for heads of state and CEOs. Its autopilot drives at Skill Base 14. Its locks take \`DV23\` to bypass. Can't take Heavy Chassis or Seating Upgrade. Comes with a ${g('Drink Master 3000', 'the-drink-master-3000')}, 2 ${g('Jeeves Executive Garment Bags', 'jeeves-executive-garment-bag')} and a ${g('SecSystems Streetcase', 'streetcase')}.`,
        att: 'Climate Control',
        ups: 'Armored Chassis (Tech Upgrade: +1 SP; with Stalwart Shell), Autopilot Terminal, Bulletproof Glass ×2, Bulwark Armor ×2 (Tech Upgrade: +1 SP each), Communications Center (Tech Upgrade: Self-Driving Vehicle), CrystalDome, Improved Engine, NOS, Radar/Sonar System, Reinforced Tires, Sealed Environment, Security Upgrade (Advanced) (Tech Upgrade: Hardwired Locks)',
    }),
    v({
        id: 'rayfield-wygar-c77', name: 'Rayfield Wygar', type: HP, medium: 'Land', page: '115',
        sdp: 50, sp: 15, seats: 4, move: 40, mph: 200, kph: 322, cost: 76000, moto: 9,
        notes: "Armoured, all-manual \"spy car\". Its locks take `DV23` to bypass. Can't take Seating Upgrade. (Its special features also give it an autopilot at Skill Base 14, though its upgrades list neither Autopilot Terminal nor Self-Driving Vehicle.)",
        ups: 'Armored Chassis (Tech Upgrade: +1 SP; with Stalwart Shell), Bulletproof Glass ×2, Bulwark Armor, CrystalCoat, Reinforced Tires, Sealed Environment, Security Upgrade (Advanced) (Tech Upgrade: Hardwired Locks)',
    }),
    v({
        id: 'villefort-alvarado-v4f-570-delegate-c77', name: 'Villefort Alvarado V4F 570 Delegate', type: CG, medium: 'Land', page: '115',
        sdp: 50, seats: 4, move: 20, mph: 100, kph: 161, cost: 37000, moto: 4,
        notes: 'Flashy underworld cruiser. Arriving in it gives **+1** to Wardrobe & Style Checks to get into luxury places.',
        ups: 'Security Upgrade (Complex)',
        aka: ['Villefort Alvarado'],
    }),
    v({
        id: 'villefort-alvarado-v4fh-570-herman-c77', name: 'Villefort Alvarado V4FH 570 Herman', type: CG, medium: 'Land', page: '115',
        sdp: 70, seats: 2, move: 20, mph: 100, kph: 161, cost: 39500, moto: 7,
        notes: 'Station wagon Alvarado. Arriving in it gives **+1** to Wardrobe & Style Checks to get into luxury places.',
        ups: 'CrystalCoat, Heavy Chassis, Sealed Environment, Security Upgrade (Complex), Smuggling Upgrade ×2',
    }),
    v({
        id: 'villefort-columbus-v340-f-freight-c77', name: 'Villefort Columbus V340-F Freight', type: CG, medium: 'Land', page: '115',
        sdp: 50, seats: 2, move: 20, mph: 100, kph: 161, cost: 26000, price: 'Luxury', moto: 2,
        notes: 'Delivery minivan. More passengers can ride in the back, unprotected from crashes, tight turns and other maneuvers.',
        ups: 'Smuggling Upgrade',
        aka: ['Villefort Columbus'],
    }),
    v({
        id: 'villefort-cortes-v5000-valor-c77', name: 'Villefort Cortes V5000 Valor', type: CG, medium: 'Land', page: '115',
        sdp: 50, sp: 13, seats: 4, move: 20, mph: 100, kph: 161, cost: 35000, moto: 4,
        notes: 'Elegant saloon with a Militech-reinforced body.',
        ups: 'Armored Chassis',
        aka: ['Villefort Cortes'],
    }),
    v({
        id: 'villefort-cortes-v6000-ncpd-overlord-c77', name: 'Villefort Cortes V6000 NCPD Overlord', type: CG, medium: 'Land', page: '116',
        sdp: 50, sp: 13, seats: 4, move: 20, mph: 100, kph: 161, cost: 38000, moto: 6, access: 'usually NCPD only',
        ups: 'Armored Chassis, Bulletproof Glass, Combat Plow, Communications Center, Reinforced Tires',
    }),
    v({
        id: 'villefort-cortes-delamain-cab-c77', name: 'Villefort Cortes "Delamain Cab"', type: CG, medium: 'Land', page: '116',
        sdp: 50, sp: 13, seats: 4, move: 20, mph: 100, kph: 161, cost: 64500, access: 'Delamain only',
        notes: "Used only by the Delamain Corporation for its automated taxis (the book's Ordering Delamain gives the service packages).",
        ups: 'Armored Chassis, Autopilot Terminal, Bulletproof Glass ×2, Combat Plow, Communications Center (Tech Upgrade: Self-Driving Vehicle), Heavy Chassis, Reinforced Tires, Sealed Environment, Onboard Rocket Pod',
        aka: ['Delamain Cab'],
    }),
    v({
        id: 'villefort-deleon-v400-coupe-c77', name: 'Villefort Deleon V400 Coupé', type: CG, medium: 'Land', page: '116',
        sdp: 50, seats: 4, move: 20, mph: 100, kph: 161, cost: 31000, moto: 3,
        notes: `Compact two-door limo. Comes with a ${g('SecSystems Streetcase', 'streetcase')} in the trunk. Can't take Heavy Chassis.`,
        ups: 'CrystalCoat, Security Upgrade (Simple)',
        aka: ['Villefort Deleon', 'Villefort Deleon V400 Coupe'],
    }),
    v({
        id: 'villefort-deleon-vindicator-c77', name: 'Villefort Deleon "Vindicator"', type: CG, medium: 'Land', page: '116',
        sdp: 50, sp: 13, seats: 4, move: 30, mph: 150, kph: 241, cost: 42000, moto: 6,
        notes: `Sporty armoured Deleon. Comes with a ${g('SecSystems Streetcase', 'streetcase')} in the trunk. Can't take Heavy Chassis.`,
        ups: 'Armored Chassis, CrystalCoat, Improved Engine, NOS, Security Upgrade (Complex)',
    }),
    v({
        id: 'villefort-orellana-v-700-c77', name: 'Villefort Orellana V-700', type: CG, medium: 'Land', page: '116',
        sdp: 50, seats: 6, move: 20, mph: 100, kph: 161, cost: 40000, moto: 7,
        notes: 'Upmarket-looking minivan (2076).',
        ups: 'Autopilot Terminal, CrystalCoat, NOS, Seating Upgrade, Security Upgrade (Simple), Smuggling Upgrade',
    }),
    v({
        id: 'yaiba-arv-q340-semimaru-c77', name: 'Yaiba ARV-Q340 Semimaru', type: 'Super Groundcar', medium: 'Land', page: '117',
        sdp: 50, seats: 2, move: 60, mph: 300, kph: 483, cost: 120000, moto: 9,
        notes: "Yaiba's one-off supercar, powered by two Kusanagi engines. Connected by Interface Plug/Personal Link, Maneuvers take only the driver's Action, not their Move Action too. Can't take Heavy Chassis or Seating Upgrade.",
        ups: 'Communications Center, Enhanced Interface Plug Integration (Tech Upgrade: Groundcar Compatible), NOS ×3, Reinforced Tires, Security Upgrade (Advanced) (Tech Upgrade: Hardwired Locks)',
        aka: ['Semimaru', 'Yaiba ARV-1340 Semimaru'],
    }),

    // Sea
    v({
        id: 'arasaka-kujira-supercarrier-c77', name: 'Arasaka Kujira Supercarrier', type: 'Yacht', medium: 'Sea', page: '118–119',
        sdp: 500, sp: 19, seats: 1820, move: 15, mph: 40, kph: 64, cost: 17227000,
        notes: "Arasaka's floating fortress and airfield. Its Radar/Sonar scans air and water at once, out to 2 miles.",
        ups: 'Ambulance Conversion ×3, Armored Chassis (Tech Upgrade: MetalGear Coating, +3 SP, −5 MOVE; with Stalwart Shell), Bulwark Armor (Tech Upgrade: +1 SP), Communications Center, Complex Room Upgrade ×300, Hangar ×48, Heavy Chassis, Improved Engine (Tech Upgrade: Turbocharged; +10 MOVE, +50 mph/81 kph), Luxury Room Upgrade ×10, Radar/Sonar System (Tech Upgrade: air and water at once, 2 miles), Reinforced Hull, Security Upgrade (Advanced), Titanic Hull, Vehicle Heavy Weapon Mount (with Remote Weapon System and Militech VMAT Multi-Launcher) ×2, Vehicle Heavy Weapon Mount (with Remote Weapon System and Twin-Linked Autocannons) ×2',
        rooms: '310: 2 Bars, Bridge, Business Center, Catapult Control Room, 6 Cargo Bays, Captain\'s Quarters (Luxury), Command and Control Center, 120 Crew Bunk Rooms, 40 Crew Lounges, 2 Flight Deck Control Rooms, 6 Generator Rooms, 10 Gyms, 6 Hospital Rooms, 40 Infantry Barracks, 20 Maintenance Workshops, 4 Medical Wards, 4 Mess Halls, 2 Operations Rooms, 3 Saburo Family Suites (Luxury), 20 Special Ops Barracks, 10 Squadron Ready Rooms, 4 Sea Vehicle Wells, 6 VIP Rooms (Luxury); the rest Complex. Hangars: an AV-9 in each, with Communications Center, Heavy Chassis, NOS ×4, Onboard Machine Gun (with Autoloader) ×2, Onboard Rocket Pod ×2 and Radar/Sonar System',
        aka: ['Kujira'],
    }),
    v({
        id: 'arasaka-hydrosubsidium-viper-c77', name: 'Arasaka/Hydrosubsidium Viper', type: 'Speedboat', medium: 'Sea', page: '119',
        sdp: 50, seats: 4, move: 40, mph: 110, kph: 177, cost: 51000, moto: 10,
        notes: "Stealth submersible speedboat. Can't take Heavy Chassis or Seating Upgrade.",
        ups: 'Bulletproof Glass, CrystalDome, Improved Engine (Tech Upgrade: Turbocharged), Radar/Sonar System, Sealed Environment, Security Upgrade (Advanced), Stealth Plating, Submersible Upgrade',
    }),
    v({
        id: 'hydrosubsidium-dumbo-c77', name: 'Hydrosubsidium Dumbo', type: 'Cabin Cruiser', medium: 'Sea', page: '119',
        sdp: 60, seats: 8, move: 10, mph: 15, kph: 24, cost: 92000, moto: 9,
        notes: "Solar-powered luxury research pontoon with near-unlimited range; unarmed and unarmoured. Its autopilot steers at Skill Base 14.",
        att: 'Climate Control',
        ups: 'Autopilot Terminal, Bulletproof Glass, Communications Center (Tech Upgrade: Self-Driving Vehicle), Complex Room Upgrade, CrystalDome, Luxury Room Upgrade, Radar/Sonar System, Sealed Environment, Security Upgrade (Simple)',
        rooms: 'Dive Station (a moon pool for diving without going up on deck; Complex), Luxury Passenger Room (the book says 3 rooms but lists these 2)',
    }),
    v({
        id: 'hydrosubsidium-vulgaris-c77', name: 'Hydrosubsidium Vulgaris', type: 'Speedboat', medium: 'Sea', page: '119',
        sdp: 50, seats: 4, move: 20, mph: 60, kph: 97, cost: 42000, moto: 7,
        notes: 'Well-equipped modern speedboat.',
        ups: 'Bulletproof Glass, CrystalCoat, CrystalDome, Sealed Environment, Security Upgrade (Complex)',
    }),
    v({
        id: 'zetatech-anguilla-c77', name: 'Zetatech Anguilla', type: 'Cabin Cruiser', medium: 'Sea', page: '120',
        sdp: 80, sp: 13, seats: 16, move: 15, mph: 40, kph: 64, cost: 245000, moto: 10,
        notes: "Pleasure mini-yacht. Can't take Submersible Upgrade.",
        att: 'Climate Control',
        ups: 'Armored Chassis, Autopilot Terminal, Bulletproof Glass ×2, Combat Plow, Complex Room Upgrade ×2, CrystalCoat, CrystalDome, Heavy Chassis, Improved Engine, Luxury Room Upgrade ×2, NOS, Reinforced Hull, Sealed Environment',
        rooms: 'Bar, Lounge (Complex), 2 Luxury Passenger Rooms (Luxury)',
    }),
    v({
        id: 'zetatech-catfish-c77', name: 'Zetatech Catfish', type: 'Speedboat', medium: 'Sea', page: '120',
        sdp: 70, sp: 13, seats: 6, move: 25, mph: 85, kph: 137, cost: 51000, moto: 10,
        notes: 'Armoured "civilian" patrol boat.',
        ups: 'Armored Chassis, Bulletproof Glass, CrystalCoat, CrystalDome, Heavy Chassis, Improved Engine, Reinforced Hull, Sealed Environment, Seating Upgrade, Security Upgrade (Complex)',
    }),
];

export const C77_VEHICLES: Entry[] = [...NET, ...UPGRADES, ...WEAPONS, ...VEHICLES];
