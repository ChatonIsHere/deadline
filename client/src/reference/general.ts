import type { RefPage } from './types';

// Rules every character uses, whatever their role. Core Rulebook only.
export const general: RefPage = {
    slug: "general",
    title: "General",
    eyebrow: "Cyberpunk RED · Everyone",
    blurb: "Skill checks, combat turns, guns, blades, armour, wounds, healing, vehicles, facedowns and the full skill list: the Core Rulebook rules every character uses.",
    sections: [
        {
            id: "basics",
            title: "Skill checks",
            blocks: [
                {
                    cards: [
                        {
                            title: "Against a DV",
                            blocks: [
                                { p: "`STAT + Skill + 1d10` vs a Difficulty Value set by the GM. You must **beat** it: equal isn't enough." },
                            ],
                        },
                        {
                            title: "Opposed",
                            blocks: [
                                { p: "Attacker's `STAT + Skill + 1d10` vs defender's `STAT + Skill + 1d10`. The defender's total is the DV. **Defender wins ties.**" },
                            ],
                        },
                        {
                            title: "No Skill?",
                            blocks: [
                                { p: "Roll `STAT + 1d10` using the STAT that Skill is linked to. That's all you get." },
                            ],
                        },
                        {
                            title: "LUCK",
                            tone: "ok",
                            blocks: [
                                { p: "**Before** rolling, spend LUCK points from your pool: +1 per point. The pool equals your LUCK STAT and refills at the start of each session." },
                            ],
                        },
                    ],
                },
                { h3: "Difficulty Values" },
                {
                    table: {
                        head: ["Difficulty", "DV", "Means"],
                        rows: [
                            ["Simple", "9", "Most people can do it without thinking."],
                            ["Everyday", "13", "Most people can do it without special training."],
                            ["Difficult", "15", "Hard without training or natural talent."],
                            ["Professional", "17", "Takes real training; a professional."],
                            ["Heroic", "21", "Best of the best: sports-star level."],
                            ["Incredible", "24", "Among the very best in your profession."],
                            ["Legendary", "29", "People write stories about it."],
                        ],
                        num: [1],
                    },
                },
                {
                    cards: [
                        {
                            title: "Critical Success: natural 10",
                            tone: "ok",
                            blocks: [{ p: "Roll another d10 and add it. A second 10 doesn't crit again." }],
                        },
                        {
                            title: "Critical Failure: natural 1",
                            tone: "threat",
                            blocks: [{ p: "Roll another d10 and subtract it. A second 1 doesn't fumble again. A high Skill Base can still succeed after one." }],
                        },
                        {
                            title: "Complementary Skill",
                            blocks: [{ p: "At the GM's call, a good roll with a related Skill (even by someone else) gives **+1** to your next check with this one. Once only; doesn't stack." }],
                        },
                        {
                            title: "Taking extra time",
                            blocks: [{ p: "Take **four times** as long as the GM says the task needs: a single **+1**." }],
                        },
                        {
                            title: "Trying again",
                            blocks: [{ p: "After a failure you can't retry until your odds improve: more time, a better tool, or a Complementary Skill check." }],
                        },
                        {
                            title: "Ties",
                            blocks: [
                                {
                                    list: [
                                        "Opposed checks and attacks: defender wins.",
                                        "Against a DV: you need to beat it.",
                                        "Initiative: roll again.",
                                        "Facedown: nothing happens.",
                                    ],
                                },
                            ],
                        },
                    ],
                },
                { h3: "Negative modifiers (cumulative)" },
                {
                    table: {
                        head: ["Condition", "Mod"],
                        rows: [
                            ["Night or low light", "−1"],
                            ["Never done this before", "−1"],
                            ["Complex task", "−2"],
                            ["Wrong tools or parts", "−2"],
                            ["Slept badly last night", "−2"],
                            ["Under extreme stress", "−2"],
                            ["Exhausted", "−4"],
                            ["Extremely drunk or sedated", "−4"],
                            ["Doing it secretly", "−4"],
                            ["Obscured by smoke or darkness", "−4"],
                        ],
                        num: [1],
                    },
                },
                { p: "Positive modifiers usually come from gear, cyberware, Role Abilities or drugs.", muted: true },
            ],
            source: "Core Rulebook pp. 128–130",
        },
        {
            id: "turn",
            title: "Combat time",
            blocks: [
                {
                    cards: [
                        {
                            title: "Initiative",
                            blocks: [
                                { p: "Everyone rolls `REF + 1d10`. Act highest to lowest; ties roll again. When the queue ends, a new Round starts from the top in the same order. A Turn and a Round are both about **3 seconds**." },
                            ],
                        },
                        {
                            title: "Your Turn",
                            blocks: [
                                { p: "**1 Move Action + 1 Action.** See [Actions](#actions)." },
                            ],
                        },
                        {
                            title: "Move Action",
                            blocks: [
                                { p: "Move **MOVE × 2** m/yds, or **MOVE** squares on a grid (1 square = 2 m, diagonals fine, you can't stop between squares). Prone: you can't move until you Get Up." },
                            ],
                        },
                        {
                            title: "Splitting",
                            blocks: [
                                { p: "You can take your Action in the middle of your move and keep moving. A 2 ROF attack can be split too: move, shoot, move, shoot, move, even one shot from each of two 2 ROF weapons." },
                            ],
                        },
                    ],
                },
                { h3: "Limits" },
                {
                    list: [
                        "Never more than **two Attack Checks** in one Action, however many weapons you hold.",
                        "You can't attack with two 1 ROF weapons in the same Action, even dual wielding.",
                        "Swimming, climbing and running jumps cost **2 m of movement per 1 m** (2 squares per square). A standing jump clears half a running one.",
                        "Reach is 2 m: anything further needs a longer weapon or a ranged attack.",
                    ],
                },
                { h3: "Holding" },
                {
                    p: "There's no delay rule; use the **Hold Action** Action. Name the Action, its target, and the trigger (an event or an Initiative number). When it comes, do it or let it go. You can't change the trigger, can't hold across Rounds, and Move Actions and NET Actions can't be held.",
                },
                {
                    callout: "Starting a vehicle puts the driver straight to the **top** of the Initiative Queue. See [Vehicles](#vehicles).",
                },
            ],
            source: "Core Rulebook pp. 126–127, 168–169",
        },
        {
            id: "actions",
            title: "Actions",
            blocks: [
                {
                    table: {
                        head: ["Action", "Roll", "What it does"],
                        rows: [
                            ["Attack (ranged)", "`REF + weapon Skill + 1d10` vs range DV or dodge", "Shoot. See [Ranged](#ranged), [Autofire](#autofire), [Explosives](#explosives)."],
                            ["Attack (melee)", "`DEX + Melee Weapon / Brawling / Martial Arts + 1d10` vs `DEX + Evasion + 1d10`", "Hit someone within 2 m. See [Melee](#melee)."],
                            ["Aimed Shot", "Attack at −8", "One shot or swing only (max 1 ROF), whole Action: head, held item or leg. See [Ranged](#ranged)."],
                            ["Grab", "`DEX + Brawling + 1d10`, both sides", "Grapple someone, snatch one item from their hands, or break a grapple. Needs a free hand."],
                            ["Choke", "`none`", "Attacker in a grapple only: your BODY straight to their HP."],
                            ["Throw", "`none` / `DEX + Athletics + 1d10`", "Throw your grappled target to the ground (BODY to HP, Prone), or throw an object as a ranged attack."],
                            ["Human Shield", "`none`", "Attacker in a grapple: use them as cover. See [Armour & cover](#armor)."],
                            ["Equip / Drop Shield", "`none`", "Each takes an Action."],
                            ["Reload", "`none`", "Fully reload with one ammo type. Never needed for bows and crossbows."],
                            ["Run", "`none`", "A second Move Action, only after you've taken your first this Turn. Not while driving."],
                            ["Get Up", "`none`", "Stand from Prone. Needed before you can move."],
                            ["Stabilize", "`TECH + First Aid or Paramedic + 1d10` vs DV 10/13/15", "Start natural healing, or pull someone out of Mortally Wounded. See [Healing](#healing)."],
                            ["Use a Skill", "`STAT + Skill + 1d10`", "A quick task (3 s). Longer tasks take an Action every Turn; roll once the time is paid."],
                            ["Use an Object", "`none`", "Open a door, swap weapons, pick something up, press a detonator: anything quick that needs no Skill."],
                            ["Get into a Vehicle", "`none`", "Must be unlocked or you have the key. Getting **out** is just movement."],
                            ["Start a Vehicle", "`none`", "Needs the key. Driver jumps to the top of Initiative; the vehicle's MOVE becomes yours. Stopping is also an Action."],
                            ["Vehicle Maneuver", "`REF + Control Skill + 1d10` vs DV", "Uses your Action **and** Move Action. Fail = lose control. See [Vehicles](#vehicles)."],
                            ["Use NET Actions", "See the Netrunner page", "Netrunners only: all your NET Actions instead of another Action."],
                            ["Hold Action", "`none`", "Wait for a trigger; see [Combat time](#turn)."],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: "Free (no Action)",
                            tone: "ok",
                            blocks: [
                                {
                                    list: [
                                        "Drawing an easily reached weapon into a free hand",
                                        "Dropping a held weapon (not a shield)",
                                        "Getting out of a vehicle",
                                        "Letting go of a grapple you started",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Costs an Action",
                            tone: "threat",
                            blocks: [
                                {
                                    list: [
                                        "Stowing a held weapon on your person",
                                        "Equipping or dropping a shield (or a corpse shield)",
                                        "Clearing a Poor Quality weapon's jam (no roll)",
                                        "Calling Trauma Team (unless your Agent does it)",
                                    ],
                                },
                            ],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 127–128, 168–170",
        },
        {
            id: "ranged",
            title: "Ranged combat",
            blocks: [
                {
                    cards: [
                        {
                            title: "The roll",
                            blocks: [
                                { p: "`REF + weapon Skill + 1d10` vs the DV for that weapon at that range. Beat it to hit (defender wins ties); armour then reduces the damage." },
                            ],
                        },
                        {
                            title: "Dodging bullets {pill|REF 8+}",
                            tone: "ok",
                            blocks: [
                                { p: "A target with **REF 8 or higher** may choose to dodge instead: your attack must beat their `DEX + Evasion + 1d10` rather than the range DV. Works against Autofire, shotgun shells, thrown objects and explosions too." },
                            ],
                        },
                        {
                            title: "Weapon quality",
                            blocks: [
                                { p: "**Excellent**: +1 to attack with it. **Poor**: jams on a Critical Failure (a natural 1); an Action to clear it, no roll." },
                            ],
                        },
                    ],
                },
                { h3: "Ranged weapons" },
                {
                    table: {
                        head: ["Weapon", "Skill", "Damage", "Mag", "ROF", "Hands", "Conceal", "Alt fire"],
                        rows: [
                            ["Medium Pistol", "Handgun", "2d6", "12", "2", "1", "Yes", "—"],
                            ["Heavy Pistol", "Handgun", "3d6", "8", "2", "1", "Yes", "—"],
                            ["Very Heavy Pistol", "Handgun", "4d6", "8", "1", "1", "No", "—"],
                            ["SMG", "Handgun", "2d6", "30", "1", "1", "Yes", "Autofire (3), Suppressive"],
                            ["Heavy SMG", "Handgun", "3d6", "40", "1", "1", "No", "Autofire (3), Suppressive"],
                            ["Shotgun", "Shoulder Arms", "5d6", "4", "1", "2", "No", "Shotgun Shell"],
                            ["Assault Rifle", "Shoulder Arms", "5d6", "25", "1", "2", "No", "Autofire (4), Suppressive"],
                            ["Sniper Rifle", "Shoulder Arms", "5d6", "4", "1", "2", "No", "—"],
                            ["Bow / Crossbow", "Archery", "4d6", "—", "1", "2", "No", "Arrows"],
                            ["Grenade Launcher", "Heavy Weapons", "6d6", "2", "1", "2", "No", "Explosive"],
                            ["Rocket Launcher", "Heavy Weapons", "8d6", "1", "1", "2", "No", "Explosive"],
                        ],
                        num: [2, 3, 4, 5],
                    },
                },
                { h3: "Single shot DV by range (m/yds)" },
                {
                    table: {
                        head: ["Weapon", "0–6", "7–12", "13–25", "26–50", "51–100", "101–200", "201–400", "401–800"],
                        rows: [
                            ["Pistol", "13", "15", "20", "25", "30", "30", "—", "—"],
                            ["SMG", "15", "13", "15", "20", "25", "25", "30", "—"],
                            ["Shotgun (slug)", "13", "15", "20", "25", "30", "35", "—", "—"],
                            ["Assault Rifle", "17", "16", "15", "13", "15", "20", "25", "30"],
                            ["Sniper Rifle", "30", "25", "25", "20", "15", "16", "17", "20"],
                            ["Bow & Crossbow", "15", "13", "15", "17", "20", "22", "—", "—"],
                            ["Grenade Launcher", "16", "15", "15", "17", "20", "22", "25", "—"],
                            ["Rocket Launcher", "17", "16", "15", "15", "20", "20", "25", "30"],
                        ],
                        num: [1, 2, 3, 4, 5, 6, 7, 8],
                    },
                },
                { p: "\"Pistol\" covers all pistols. Thrown objects use the Grenade Launcher row, up to 25 m.", muted: true },
                { h3: "Aimed shots" },
                { p: "Max 1 ROF, your whole Action, **−8** to the check. Works for melee too. Not with Autofire or shotgun shells." },
                {
                    table: {
                        head: ["Aim for", "Extra effect on a hit"],
                        rows: [
                            ["Head", "Damage that gets through **head** armour is doubled (tripled with the Cracked Skull injury)."],
                            ["Held item", "If even 1 damage gets through body armour, they drop one held item of your choice at their feet."],
                            ["Leg", "If even 1 damage gets through body armour, they also suffer **Broken Leg** (if they have an unbroken leg)."],
                            ["Vehicle weak point", "Damage through the vehicle's SP is doubled: tyres, engine, fuel cap. See [Vehicles](#vehicles)."],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: "Shotgun shells",
                            blocks: [
                                { p: "One attack, `REF + Shoulder Arms + 1d10` vs **DV13**. Hit: **3d6** to every target you can see in front of you within **6 m** (3 squares), damage rolled once. REF 8+ targets can dodge individually. No Aimed Shots." },
                            ],
                        },
                        {
                            title: "Arrows",
                            blocks: [
                                { p: "Loading is part of the attack, so bows and crossbows never Reload. Basic arrows can always be recovered after the fight." },
                            ],
                        },
                        {
                            title: "Cover",
                            blocks: [
                                { p: "If they can't see you, they can't shoot you: they must move or destroy the cover. No partial cover. HP of common cover is under [Armour & cover](#armor)." },
                            ],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 170–174, 182; weapon quality p. 342",
        },
        {
            id: "autofire",
            title: "Autofire & suppressive fire",
            blocks: [
                {
                    cards: [
                        {
                            title: "Autofire",
                            blocks: [
                                {
                                    list: [
                                        "An Action and **10 bullets** (can't fire with fewer left).",
                                        "Roll `REF + Autofire + 1d10` vs the **Autofire** DV table below, not the single-shot one.",
                                        "Hit: roll **2d6 × the amount you beat the DV by**, up to the weapon's cap: **×3** SMG / Heavy SMG, **×4** Assault Rifle. Armour applies to the total.",
                                        "Both damage dice show 6: a **Critical Injury** too.",
                                        "No Aimed Shots. REF 8+ targets can still dodge (their roll is the DV to beat).",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Suppressive Fire",
                            blocks: [
                                {
                                    list: [
                                        "An Action and **10 bullets**.",
                                        "Everyone **on foot**, within **25 m**, **out of cover** and in your line of sight rolls `WILL + Concentration + 1d10` vs your `REF + Autofire + 1d10`.",
                                        "Anyone who fails must spend their next Move Action getting into cover, and their Run Action as well if one move won't reach it (or get as close as they can).",
                                        "No damage.",
                                    ],
                                },
                            ],
                        },
                    ],
                },
                { h3: "Autofire DV by range (m/yds)" },
                {
                    table: {
                        head: ["Weapon", "0–6", "7–12", "13–25", "26–50", "51–100"],
                        rows: [
                            ["SMG / Heavy SMG", "20", "17", "20", "25", "30"],
                            ["Assault Rifle", "22", "20", "17", "20", "25"],
                        ],
                        num: [1, 2, 3, 4, 5],
                    },
                },
                { p: "Example from the book: beat DV17 by 4 with an assault rifle, roll 10 on 2d6, deal 40.", muted: true },
            ],
            source: "Core Rulebook pp. 173–174",
        },
        {
            id: "explosives",
            title: "Grenades & explosives",
            blocks: [
                {
                    cards: [
                        {
                            title: "Area",
                            blocks: [
                                { p: "Everything (terrain too) in a **10 × 10 m** area (5 × 5 squares) centred on the 2 m square you targeted takes the damage. Roll damage once for everyone." },
                            ],
                        },
                        {
                            title: "Miss",
                            tone: "threat",
                            blocks: [
                                { p: "Roll under the DV and the GM picks where it landed within that 10 × 10 m area around your target; the blast is a new 10 × 10 m area centred there." },
                            ],
                        },
                        {
                            title: "Dodging a blast {pill|REF 8+}",
                            tone: "ok",
                            blocks: [
                                { p: "Anyone with REF 8+ can dodge individually by rolling higher than your attack check, ending up outside the area." },
                            ],
                        },
                        {
                            title: "Cover vs blasts",
                            blocks: [
                                { p: "Someone behind cover is untouched unless the blast is enough to destroy the cover; if it is, they take **full** damage. The one exception to \"excess damage to cover is lost\"." },
                            ],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Delivery", "Roll", "Damage", "Notes"],
                        rows: [
                            ["Thrown grenade", "`DEX + Athletics + 1d10` vs Grenade Launcher DV", "6d6", "Max 25 m. An Action (Throw)."],
                            ["Grenade Launcher", "`REF + Heavy Weapons + 1d10` vs its DV", "6d6", "Mag 2. Heavy Weapons is a x2 Skill."],
                            ["Rocket Launcher", "`REF + Heavy Weapons + 1d10` vs its DV", "8d6", "Mag 1."],
                        ],
                        num: [2],
                    },
                },
                { h3: "Grenade loads" },
                {
                    p: "Armor-Piercing is the standard load for grenades and rockets: it ablates armour by **2** instead of 1. Other grenade types deal no damage; anyone hit rolls to resist:",
                },
                {
                    table: {
                        head: ["Type", "Resist", "On a failure"],
                        rows: [
                            ["Flashbang", "Resist Torture/Drugs DV15", "Damaged Eye + Damaged Ear for 1 minute, no bonus damage."],
                            ["Teargas", "Resist Torture/Drugs DV13", "Meat eyes only: Damaged Eye for 1 minute, no bonus damage."],
                            ["Sleep", "Resist Torture/Drugs DV13", "Prone and Unconscious for 1 minute, or until damaged or touched with an Action."],
                            ["Poison", "Resist Torture/Drugs DV13", "2d6 straight to HP."],
                            ["Biotoxin", "Resist Torture/Drugs DV15", "3d6 straight to HP."],
                            ["EMP", "Cybertech DV15", "GM picks 2 cyberware or carried electronics: dead for 1 minute. Cyberlimbs act as dismembered."],
                            ["Smoke", "—", "10 × 10 m of smoke for a minute (−4 to tasks obscured by it)."],
                            ["Incendiary", "—", "Damage through armour sets them alight: 2 to HP at the end of each of their Turns until they spend an Action putting it out."],
                        ],
                    },
                },
                { p: "Setting and defusing explosives is Demolitions (x2, TECH).", muted: true },
            ],
            source: "Core Rulebook pp. 171–174, 177; ammunition pp. 96, 345–347",
        },
        {
            id: "melee",
            title: "Melee combat",
            blocks: [
                {
                    cards: [
                        {
                            title: "The roll",
                            blocks: [
                                { p: "`DEX + Melee Weapon / Brawling / Martial Arts + 1d10` vs `DEX + Evasion + 1d10`. Defender wins ties. Target within reach (2 m). Everyone can dodge melee." },
                            ],
                        },
                        {
                            title: "Two swings",
                            blocks: [
                                { p: "All melee is **ROF 2** except Very Heavy weapons (ROF 1)." },
                            ],
                        },
                        {
                            title: "Armour",
                            tone: "ok",
                            blocks: [
                                { p: "Melee weapons and Martial Arts **ignore half the target's SP** (round the SP up: SP11 counts as 6). Brawling and thrown melee weapons don't." },
                            ],
                        },
                    ],
                },
                { h3: "Melee weapons" },
                {
                    table: {
                        head: ["Type", "Examples", "Damage", "ROF", "Conceal"],
                        rows: [
                            ["Light", "Combat knife, tomahawk", "1d6", "2", "Yes"],
                            ["Medium", "Baseball bat, crowbar, machete", "2d6", "2", "No"],
                            ["Heavy", "Lead pipe, sword, spiked bat", "3d6", "2", "No"],
                            ["Very Heavy", "Chainsaw, sledgehammer, naginata", "4d6", "1", "No"],
                        ],
                        num: [2, 3],
                    },
                },
                { p: "Hands depend on the weapon itself. BODY 8+ lets you wield a two-handed melee weapon in one hand.", muted: true },
                { h3: "Brawling & Martial Arts damage" },
                {
                    table: {
                        head: ["BODY", "4 or under", "5–6", "7–10", "11+"],
                        rows: [
                            ["Damage", "1d6", "2d6", "3d6", "4d6"],
                        ],
                        num: [1, 2, 3, 4],
                    },
                },
                { p: "With a Cyberarm, Brawling damage is at least 2d6. Brawling doesn't halve SP; Martial Arts does. Martial Arts needs at least 1 point in the Skill.", muted: true },
                { h3: "Grappling" },
                {
                    table: {
                        head: ["Move", "Roll", "Effect"],
                        rows: [
                            ["Grab", "`DEX + Brawling + 1d10` vs `DEX + Brawling + 1d10`", "Win: take one item from their hands, or grapple them. Grappled: **both −2 to all Actions**; they can't use their Move Action and are dragged when you move; nobody in it uses two-handed weapons. You can let go for free; they (or anyone) must win a Grab against you to break it."],
                            ["Choke", "`none`", "Attacker only. Your **BODY** straight to their HP, ignores armour, no ablation. Would drop them below 0: they stay at 1 HP, Unconscious. 3 Rounds in a row: Unconscious whatever their HP."],
                            ["Throw", "`none`", "Attacker only. Your **BODY** straight to their HP, ignores armour, no ablation. Ends the grapple; they're Prone."],
                            ["Human Shield", "`none`", "Attacker only. See [Armour & cover](#armor)."],
                        ],
                    },
                },
                { h3: "Martial Arts special moves" },
                {
                    p: "Rolled `DEX + Martial Arts (that form) + 1d10`, vs a DV or the target's `DEX + Evasion + 1d10`. Need at least 1 point in that form. No Aimed Shots unless the move says so.",
                },
                {
                    table: {
                        head: ["Move", "Form", "Needs", "Roll", "Effect"],
                        rows: [
                            ["Recovery", "All", "Using Get Up", "DV13", "That Get Up costs no Action."],
                            ["Disarming Combination", "Aikido", "Hit the same target with Brawling and Martial Arts this Turn", "DV15", "One object in their hands is now yours or on the floor. Once per Turn."],
                            ["Iron Grip", "Aikido", "Grappling a target; an Action", "DV15", "Their escape attempts at −2 more; no ranged attacks until the grapple ends."],
                            ["Armor Breaking Combination", "Karate", "Hit the same target with a Melee Weapon and Martial Arts this Turn", "DV15", "All their worn armour ablated by 2 more."],
                            ["Bone Breaking Strike", "Karate", "WILL 8+; replaces your 2 attacks", "vs Evasion", "Hit: damage plus **Broken Ribs**. At −8 aimed at the head: **Cracked Skull** instead."],
                            ["Counter Throw", "Judo", "Dodged every melee attack at you since your last Turn; an Action", "DV15", "Throw one of those attackers in reach, no grapple needed, can't be avoided."],
                            ["Grab Escape", "Judo", "Hit someone grappling you with 2 melee attacks this Turn", "DV15", "You're free, and they suffer **Broken Arm** (your pick)."],
                            ["Pressure Point Strike", "Taekwondo", "WILL 8+; replaces your 2 attacks", "vs Evasion", "Hit: damage plus **Spinal Injury**. At −8 aimed at the head: **Brain Injury** instead."],
                            ["Flying Kick", "Taekwondo", "MOVE 8+, already moved 4 m this Turn; uses the rest of your move", "vs Evasion", "Leap up to 4 m in a line. Hit: Martial Arts damage, target Prone and knocked off any bike or open vehicle."],
                        ],
                    },
                },
            ],
            source: "Core Rulebook pp. 175–180",
        },
        {
            id: "armor",
            title: "Damage, armour & cover",
            blocks: [
                { h3: "Taking damage" },
                {
                    steps: [
                        "The attacker rolls damage.",
                        "Subtract the SP of the location hit: always **body** unless it was an Aimed Shot at the head. The rest comes off HP. (Poison, fire and similar bypass armour.)",
                        "If any damage got through, that location's armour is **ablated**: −1 SP until repaired.",
                    ],
                },
                {
                    cards: [
                        {
                            title: "SP doesn't stack",
                            blocks: [{ p: "Only your highest SP in a location counts, but every piece worn there is ablated together. Buy body and head armour separately." }],
                        },
                        {
                            title: "Armour penalty",
                            blocks: [{ p: "You take the single worst penalty of anything you're wearing to REF, DEX and MOVE, once, not per piece. It can take MOVE to 0." }],
                        },
                        {
                            title: "What changes the maths",
                            blocks: [
                                {
                                    list: [
                                        "Melee weapons and Martial Arts: target's SP halved, round up.",
                                        "Armor-Piercing ammo: ablates **2** instead of 1.",
                                        "Rubber ammo: never ablates, no Critical Injuries, can't drop someone below 1 HP.",
                                        "Choke, Throw, drowning, fire: straight to HP, no ablation.",
                                    ],
                                },
                            ],
                        },
                    ],
                },
                { h3: "Armour" },
                {
                    table: {
                        head: ["Armour", "SP", "Penalty", "Cost"],
                        rows: [
                            ["Leathers", "4", "—", "20eb"],
                            ["Kevlar", "7", "—", "50eb"],
                            ["Light Armorjack", "11", "—", "100eb"],
                            ["Bodyweight Suit", "11", "—", "1,000eb"],
                            ["Medium Armorjack", "12", "−2 REF, DEX, MOVE", "100eb"],
                            ["Heavy Armorjack", "13", "−2 REF, DEX, MOVE", "500eb"],
                            ["Flak", "15", "−4 REF, DEX, MOVE", "500eb"],
                            ["Metalgear", "18", "−4 REF, DEX, MOVE", "5,000eb"],
                        ],
                        num: [1],
                    },
                },
                { p: "Prices are per location (body or head).", muted: true },
                { h3: "Cover" },
                {
                    p: "You're in cover only if you're fully behind something that can stop a bullet and they have no line of sight. No partial cover. A 2 × 2 m section of cover can be attacked like a person; at 0 HP it's destroyed and the excess is lost (except [explosives](#explosives)). Steel can't be hurt by Brawling or Martial Arts unless the attacker has a Cyberarm or BODY 10+. Thick cover needs BODY 10+ (or gear) to move.",
                },
                {
                    table: {
                        head: ["Material", "Thick HP", "Thin HP", "Examples"],
                        rows: [
                            ["Steel", "50", "25", "Bank vault door, engine block, hydrant (thick); car door, fridge, shipping container (thin). A metal door is listed at 20."],
                            ["Stone", "40", "20", "Boulder (thick); statue (thin)"],
                            ["Bulletproof Glass", "30", "15", "Bank window (thick); prison visitation glass (thin)"],
                            ["Concrete", "25", "10", "Utility pole, data term (thick)"],
                            ["Wood", "20", "5", "Bar, tree, log wall (thick); overturned table, wooden door, wardrobe (thin)"],
                            ["Plaster / Foam / Plastic", "15", "0 (not cover)", "Office wall, sofa (thick). Cubicles and windshields aren't cover."],
                        ],
                        num: [1, 2],
                    },
                },
                { h3: "Shields" },
                {
                    cards: [
                        {
                            title: "Shield",
                            blocks: [
                                { p: "Equip or drop: an Action each; it takes up that hand. While it has HP you're in cover. Against an attacker you can see, interpose it: you can't dodge, and the shield takes the whole attack. **Bulletproof Shield: 10 HP**, 100eb. At 0 HP it's useless until repaired but still in your hand." },
                            ],
                        },
                        {
                            title: "Human Shield",
                            blocks: [
                                { p: "Grapple attacker only, an Action, same hand. You're in cover. Blocks ranged attacks only, and not Aimed Shots at your head. They take the hit normally and can't dodge. Dead, they become a shield with HP equal to their BODY (dropping a corpse costs an Action; letting a live one go doesn't)." },
                            ],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 97, 182–186",
        },
        {
            id: "wounds",
            title: "Wounds & critical injuries",
            blocks: [
                { p: "**HP** = 10 + 5 × (BODY and WILL averaged, round up). **Seriously Wounded** threshold = half HP, round up. Your **Death Save** = BODY." },
                {
                    table: {
                        head: ["Wound State", "When", "Effect", "Stabilize"],
                        rows: [
                            ["Lightly Wounded", "Below full HP", "None", "DV10"],
                            ["Seriously Wounded", "Below half HP", "**−2 to all Actions**", "DV13"],
                            ["Mortally Wounded", "Below 1 HP", "**−4 to all Actions**, −6 MOVE (min 1). Death Save at the start of every Turn. Every melee or ranged hit causes a Critical Injury and adds +1 to your Death Save penalty.", "DV15: back to 1 HP, Unconscious for 1 minute"],
                            ["Dead", "One failed Death Save", "Dead", "Never coming back"],
                        ],
                    },
                },
                { p: "Each new Wound State replaces the previous one's effect.", muted: true },
                {
                    cards: [
                        {
                            title: "Death Saves",
                            tone: "threat",
                            blocks: [
                                {
                                    p: "Start of each Turn while Mortally Wounded: roll `1d10` + your Death Save penalty. **Under your BODY**: you live and take your Turn. A natural **10 always fails**. Each save adds +1 to the penalty until Stabilization brings you to 1 HP, when it resets to your base penalty (which some Critical Injuries raise permanently).",
                                },
                            ],
                        },
                        {
                            title: "Critical Injuries",
                            tone: "threat",
                            blocks: [
                                {
                                    p: "Whenever **two or more damage dice show 6** on a melee or ranged attack (both dice on Autofire's 2d6). Roll `2d6` on the Body table (Head table for an Aimed Shot at the head), rerolling injuries they already have. Each deals **5 bonus damage** straight to HP: no ablation, not doubled by a head shot, and it happens even if no damage got past SP.",
                                },
                            ],
                        },
                        {
                            title: "What can't crit",
                            blocks: [
                                { p: "Fire, radiation and other environmental damage. Poisons, drugs and biotoxins unless their description says so. Rubber ammo." },
                            ],
                        },
                    ],
                },
                { h3: "Critical Injuries to the Body" },
                {
                    table: {
                        head: ["2d6", "Injury", "Effect", "Quick Fix", "Treatment"],
                        rows: [
                            ["2", "Dismembered Arm", "Arm gone; drop what it held. Base Death Save penalty +1.", "—", "Surgery DV17"],
                            ["3", "Dismembered Hand", "Hand gone; drop what it held. Base Death Save penalty +1.", "—", "Surgery DV17"],
                            ["4", "Collapsed Lung", "−2 MOVE (min 1). Base Death Save penalty +1.", "Paramedic DV15", "Surgery DV15"],
                            ["5", "Broken Ribs", "Each Turn you move more than 4 m on foot, take the 5 bonus damage again.", "Paramedic DV13", "Paramedic DV15 or Surgery DV13"],
                            ["6", "Broken Arm", "Arm unusable; drop what it held.", "Paramedic DV13", "Paramedic DV15 or Surgery DV13"],
                            ["7", "Foreign Object", "Each Turn you move more than 4 m on foot, take the 5 bonus damage again.", "First Aid or Paramedic DV13", "The Quick Fix is permanent"],
                            ["8", "Broken Leg", "−4 MOVE (min 1).", "Paramedic DV13", "Paramedic DV15 or Surgery DV13"],
                            ["9", "Torn Muscle", "−2 to melee attacks.", "First Aid or Paramedic DV13", "The Quick Fix is permanent"],
                            ["10", "Spinal Injury", "No Action next Turn (Move Action still allowed). Base Death Save penalty +1.", "Paramedic DV15", "Surgery DV15"],
                            ["11", "Crushed Fingers", "−4 to all Actions with that hand.", "Paramedic DV13", "Surgery DV15"],
                            ["12", "Dismembered Leg", "Leg gone. −6 MOVE (min 1), can't dodge. Base Death Save penalty +1.", "—", "Surgery DV17"],
                        ],
                        num: [0],
                    },
                },
                { h3: "Critical Injuries to the Head" },
                {
                    table: {
                        head: ["2d6", "Injury", "Effect", "Quick Fix", "Treatment"],
                        rows: [
                            ["2", "Lost Eye", "Eye gone. −4 to ranged attacks and sight-based Perception. Base Death Save penalty +1.", "—", "Surgery DV17"],
                            ["3", "Brain Injury", "−2 to all Actions. Base Death Save penalty +1.", "—", "Surgery DV17"],
                            ["4", "Damaged Eye", "−2 to ranged attacks and sight-based Perception.", "Paramedic DV15", "Surgery DV13"],
                            ["5", "Concussion", "−2 to all Actions.", "First Aid or Paramedic DV13", "The Quick Fix is permanent"],
                            ["6", "Broken Jaw", "−4 to all Actions involving speech.", "Paramedic DV13", "Paramedic or Surgery DV13"],
                            ["7", "Foreign Object", "Each Turn you move more than 4 m on foot, take the 5 bonus damage again.", "First Aid or Paramedic DV13", "The Quick Fix is permanent"],
                            ["8", "Whiplash", "Base Death Save penalty +1.", "Paramedic DV13", "Paramedic or Surgery DV13"],
                            ["9", "Cracked Skull", "Head shots on you triple damage through SP instead of doubling. Base Death Save penalty +1.", "Paramedic DV15", "Paramedic or Surgery DV15"],
                            ["10", "Damaged Ear", "Move more than 4 m on foot in a Turn: no Move Action next Turn. −2 to hearing Perception.", "Paramedic DV13", "Surgery DV13"],
                            ["11", "Crushed Windpipe", "You can't speak. Base Death Save penalty +1.", "—", "Surgery DV15"],
                            ["12", "Lost Ear", "Ear gone. Move more than 4 m on foot in a Turn: no Move Action next Turn. −4 to hearing Perception. Base Death Save penalty +1.", "—", "Surgery DV17"],
                        ],
                        num: [0],
                    },
                },
                { p: "Quick Fix and Treatment rules are under [Healing](#healing). Surgery is Medtech only.", muted: true },
            ],
            source: "Core Rulebook pp. 79, 186–188 (repeated pp. 220–222)",
        },
        {
            id: "healing",
            title: "Stabilization & healing",
            blocks: [
                {
                    cards: [
                        {
                            title: "Stabilize",
                            blocks: [
                                { p: "An Action: `TECH + First Aid or Paramedic + 1d10`. You can stabilize yourself." },
                                {
                                    table: {
                                        head: ["Wound State", "DV"],
                                        rows: [
                                            ["Lightly Wounded", "10"],
                                            ["Seriously Wounded", "13"],
                                            ["Mortally Wounded", "15"],
                                        ],
                                        num: [1],
                                    },
                                },
                            ],
                        },
                        {
                            title: "Natural healing",
                            blocks: [
                                { p: "Once stabilized, heal **BODY HP per full day** of rest (light activity only) until full. Push yourself and you heal nothing that day, your wounds reopen, and you need stabilizing again. No natural healing while exposed to the extreme elements." },
                            ],
                        },
                        {
                            title: "Stabilizing the Mortally Wounded",
                            tone: "threat",
                            blocks: [
                                { p: "They go straight to **1 HP** and are **Unconscious for 1 minute**. If someone damages them back into Mortally Wounded while they're out, they roll Death Saves again." },
                            ],
                        },
                    ],
                },
                { h3: "Critical Injuries" },
                {
                    table: {
                        head: ["Fix", "Takes", "Lasts", "On yourself?"],
                        rows: [
                            ["Quick Fix", "1 minute per attempt", "Removes the Injury Effect for the rest of the day", "Yes"],
                            ["Treatment", "4 hours per attempt", "Removes the Injury Effect permanently", "No"],
                        ],
                    },
                },
                {
                    table: {
                        head: ["Skill", "Stabilize", "Critical Injuries"],
                        rows: [
                            ["First Aid (TECH)", "Yes", "Quick Fixes the common ones. Everyone has it at 2+."],
                            ["Paramedic (TECH, x2)", "Yes", "Quick Fixes or Treats all but the worst."],
                            ["Surgery", "—", "Treats anything. Medtech Role Ability only."],
                            ["Cybertech (TECH)", "No", "Quick Fix or Treat injuries to cyberware that replaced a body part, at the listed DV and time."],
                        ],
                    },
                },
                { h3: "Speeding it up" },
                {
                    cards: [
                        {
                            title: "Pharmaceuticals {pill|Medtech only}",
                            tone: "ok",
                            blocks: [
                                {
                                    list: [
                                        "**Speedheal**: heal BODY + WILL HP at once (not if Mortally Wounded). Once per day.",
                                        "**Antibiotic**: +2 HP per day of natural healing for a week. One at a time.",
                                        "**Stim**: ignore Seriously Wounded penalties for an hour. Once per day.",
                                    ],
                                },
                                { p: "Only a Medtech can administer these correctly.", muted: true },
                            ],
                        },
                        {
                            title: "Hospital",
                            blocks: [
                                { p: "You pay only for the highest-DV stabilization or Treatment you need; the rest is free. Each Treatment is an outpatient visit of up to 4 hours. A bed is 100eb a night." },
                                {
                                    table: {
                                        head: ["Highest DV", "Cost"],
                                        rows: [
                                            ["DV10", "50eb"],
                                            ["DV13", "100eb"],
                                            ["DV15", "500eb"],
                                            ["DV17+", "1,000eb"],
                                        ],
                                    },
                                },
                            ],
                        },
                        {
                            title: "Trauma Team",
                            blocks: [
                                { p: "Silver 500eb/month, Executive 1,000eb/month (Executive includes Surgery). Calling is an Action, unless an Agent with a Biomonitor does it for you. They arrive in `1d6` Rounds, at the top of the Initiative Queue, and leave as soon as their client is aboard." },
                            ],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 150, 222–225",
        },
        {
            id: "hazards",
            title: "Other ways to get hurt",
            blocks: [
                {
                    table: {
                        head: ["Hazard", "Damage", "Notes"],
                        rows: [
                            ["On fire: Mild (wood)", "2 / Turn", "Straight to HP at the end of your Turn, no ablation, until you spend an Action putting yourself out."],
                            ["On fire: Strong (gasoline)", "4 / Turn", "As above."],
                            ["On fire: Deadly (thermite)", "6 / Turn", "As above."],
                            ["Drowning / asphyxiation", "BODY / Turn", "Hold your breath for BODY minutes. Then BODY to HP at the start of each Turn, ignores armour. In vacuum also 1d6 to INT, REF and DEX each Turn (INT 0 = dead; restored when you breathe)."],
                            ["Electrocution", "6d6", "Armour applies. Repeats at the end of each of your Turns until you get away from the source."],
                            ["Exposure", "1d6 / day", "Straight to HP; no natural healing meanwhile. Proper gear prevents it."],
                            ["Falling", "2d6 per 10 m", "Fall 40 m at the end of your Turn. DV15 Athletics to catch a nearby ledge as you go. Landing after 10 m+: body armour applies, and DV15 Athletics or Broken Leg. Two Cyberlegs ignore falls up to 30 m."],
                            ["High radiation", "As Mild fire", "Every Turn in the hot zone, and you can't put it out. A leaking reactor counts as Deadly fire."],
                        ],
                    },
                },
                { h3: "Poisons & drugs" },
                { p: "Roll `WILL + Resist Torture/Drugs + 1d10` vs the DV. Fail and you suffer the effect. Armour isn't ablated." },
                {
                    table: {
                        head: ["Intensity", "DV", "Poison (e.g.)", "Drug (e.g.)"],
                        rows: [
                            ["Mild", "11", "1d6 to HP (belladonna, toxic waste)", "Inebriation (alcohol)"],
                            ["Strong", "13", "2d6 to HP (arsenic)", "Suggestibility (sodium pentothal)"],
                            ["Deadly", "15", "3d6 to HP (biotoxin, designer poison)", "Whatever the designer intended"],
                        ],
                        num: [1],
                    },
                },
                { p: "Environmental damage, fire, radiation, poisons and drugs can't cause Critical Injuries unless their description says they do.", muted: true },
            ],
            source: "Core Rulebook pp. 180–181",
        },
        {
            id: "vehicles",
            title: "Vehicle combat",
            blocks: [
                {
                    cards: [
                        {
                            title: "Getting going",
                            blocks: [
                                {
                                    list: [
                                        "**Get in**: an Action. **Get out**: just movement.",
                                        "**Start** (needs the key) or **stop**: an Action, so you can't get in and drive off in one Turn.",
                                        "On starting, you jump to the **top of Initiative**, the vehicle's MOVE replaces yours (your own MOVE penalties don't apply), and you can't Run.",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Hands",
                            blocks: [
                                { p: "One hand stays on the controls. Take it off and you Lose Control at the start of your next Turn. Interface Plugs let you drive hands-free." },
                            ],
                        },
                        {
                            title: "Basic driving",
                            blocks: [
                                { p: "**REF + Control Skill above 9**: no roll; it works like a normal Move Action at the vehicle's MOVE. Otherwise spend your Action every Turn on a DV10 `REF + Control Skill + 1d10` check or Lose Control." },
                            ],
                        },
                        {
                            title: "Losing Control",
                            tone: "threat",
                            blocks: [
                                { p: "The GM decides all your movement that Turn. Anything you hit counts as ramming it." },
                            ],
                        },
                    ],
                },
                { h3: "Maneuvers" },
                { p: "Anything riskier than basic driving, when the GM says so. Uses your **Action and Move Action**: `REF + Control Skill + 1d10` vs DV. Fail = Lose Control." },
                {
                    table: {
                        head: ["Maneuver", "DV"],
                        rows: [
                            ["Swerve", "13"],
                            ["Sharp Turn", "13"],
                            ["Emergency Stop", "13"],
                            ["Landing (air)", "13"],
                            ["Bootleg Turn", "17"],
                            ["Jump", "17"],
                            ["Aerobatic Maneuver (air)", "17"],
                        ],
                        num: [1],
                    },
                },
                { h3: "Ramming" },
                {
                    list: [
                        "Driving into anything with HP (person, cover, vehicle): **6d6 to both** sides, and **everyone involved** suffers **Whiplash** (Critical Injury).",
                        "Cover or vehicle reduced to 0 HP: you keep going. Otherwise you stop. You always keep going after hitting a pedestrian; if they're still above 0 HP they can choose to end up on your vehicle.",
                        "On foot, dodge a ramming vehicle with `DEX + Evasion + 1d10` vs **DV13** (anyone can). Success: you can choose to end up on top of it.",
                    ],
                },
                { h3: "Shooting vehicles and the people in them" },
                {
                    cards: [
                        {
                            title: "The vehicle",
                            blocks: [
                                { p: "Its HP are **SDP**. At 0 it's Destroyed: no longer cover and won't move until repaired with the right Vehicle Tech Skill. Vehicles can't dodge, but you still roll against the range DV. Stock vehicles have no listed SP; the Nomad's Armored Chassis upgrade gives SP13." },
                            ],
                        },
                        {
                            title: "Weak points",
                            blocks: [
                                { p: "Aimed Shot (−8, whole Action) at tyres, engine, fuel cap: damage through SP doubled. Melee vs a stationary vehicle hits automatically; vs a moving one, beat **DV13** with the −8 still applied." },
                            ],
                        },
                        {
                            title: "The occupants",
                            tone: "threat",
                            blocks: [
                                { p: "You can be shot through the glass, which has no HP and gives no cover (bulletproof glass is a Nomad upgrade). You can still dodge anything aimed at **you** that you could dodge on foot." },
                            ],
                        },
                    ],
                },
                { h3: "Vehicles" },
                {
                    table: {
                        head: ["Vehicle", "SDP", "Seats", "Combat MOVE", "Top speed"],
                        rows: [
                            ["Roadbike", "35", "2", "20", "100 mph"],
                            ["Superbike", "35", "2", "60", "300 mph"],
                            ["Compact Groundcar", "50", "4", "20", "100 mph"],
                            ["High Performance Groundcar", "50", "4", "40", "200 mph"],
                            ["Super Groundcar", "50", "2", "60", "300 mph"],
                            ["Jetski", "35", "2", "20", "60 mph"],
                            ["Speedboat", "50", "4", "20", "60 mph"],
                            ["Cabin Cruiser", "60", "2 per room", "10", "15 mph"],
                            ["Yacht", "100", "4 per room", "10", "15 mph"],
                            ["Gyrocopter", "35", "2", "20", "100 mph"],
                            ["Helicopter", "60", "4", "40", "200 mph"],
                            ["AV-4", "100", "6", "40", "200 mph"],
                            ["AV-9", "60", "2", "60", "300 mph"],
                            ["Aerozep", "100", "2 per room", "20", "100 mph"],
                        ],
                        num: [1, 2, 3],
                    },
                },
                {
                    p: "Repair with Land / Sea / Air Vehicle Tech: minor damage DV9, 3 hours; major DV13, 1 day; destroyed DV17, 1 week. Fail and you find out halfway that you have to start again. The book doesn't define minor and major.",
                    muted: true,
                },
            ],
            source: "Core Rulebook pp. 189–192; repair p. 140",
        },
        {
            id: "social",
            title: "Facedowns, reputation & talking",
            blocks: [
                {
                    cards: [
                        {
                            title: "Facedown",
                            blocks: [
                                { p: "When the GM calls it, both sides roll `COOL + Reputation + 1d10` (a Reputation for cowardice counts as negative). Tie: nothing happens. The loser either **backs down** or takes **−2 to all Actions against that opponent** until they've beaten them once." },
                            ],
                        },
                        {
                            title: "Have they heard of you?",
                            blocks: [
                                { p: "On meeting someone new, they roll `1d10`: **under** your Reputation and they know of you. Good or bad, depending on what you're known for." },
                            ],
                        },
                        {
                            title: "Earning Reputation",
                            blocks: [
                                { p: "The GM awards a Level for a deed. Most characters start at 0. A new deed only replaces your Reputation if its Level is higher, except that an uncool deed (cowardice, betrayal) can replace a good one." },
                            ],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Rep", "Who knows about you"],
                        rows: [
                            ["1", "Anyone who was there."],
                            ["2", "Your immediate friends."],
                            ["3", "Co-workers and casual acquaintances."],
                            ["4", "The whole local area."],
                            ["5", "People beyond your area know your name."],
                            ["6", "People beyond your area know you on sight."],
                            ["7", "A news story or two."],
                            ["8", "Regular headlines and screamsheets."],
                            ["9", "Always on the screamsheets and TV."],
                            ["10", "Known worldwide."],
                        ],
                        num: [0],
                    },
                },
                { h3: "Social skills" },
                {
                    p: "The Core Rulebook doesn't pair each social skill with a set opposing roll: the GM sets a DV, or calls an opposed check against the target's relevant `STAT + Skill + 1d10` (defender wins ties). Where the book does name one, it's below.",
                },
                {
                    table: {
                        head: ["Skill", "STAT", "What it's for", "Book notes"],
                        rows: [
                            ["Persuasion {pill|basic}", "COOL", "Convincing, persuading, influencing; talking people into what you want. Works on one person or a crowd.", "—"],
                            ["Human Perception {pill|basic}", "EMP", "Reading faces and body language: emotional state, lies, deception.", "At Base 18 you can tell roughly what they're hiding."],
                            ["Conversation {pill|basic}", "EMP", "Getting information out of someone through careful talk, without them noticing.", "—"],
                            ["Interrogation", "COOL", "Forcibly extracting information.", "Resist Torture/Drugs (WILL) is described as the skill for resisting interrogation and torture."],
                            ["Bribery", "COOL", "Knowing when to bribe, how to approach, and how much to offer.", "—"],
                            ["Trading", "COOL", "Striking a good bargain with a merchant or customer.", "—"],
                            ["Streetwise", "COOL", "Finding contraband and illegal goods, dealing with criminals, staying out of trouble in bad areas.", "—"],
                            ["Wardrobe & Style", "COOL", "The right clothes for the moment; looking cool even in a spacesuit.", "—"],
                            ["Personal Grooming", "COOL", "Grooming and styling to look your best.", "The book says it improves your chances at seduction or persuasion."],
                            ["Acting", "COOL", "Playing a role, disguise, faking emotions.", "—"],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: "Opposed pairs the book names",
                            blocks: [
                                {
                                    list: [
                                        "Stealth vs Perception (finding someone hiding)",
                                        "Conceal/Reveal Object hides and finds hidden objects (Perception doesn't)",
                                        "Forgery is usually opposed by Forgery",
                                        "Facedown: COOL + Reputation each side",
                                    ],
                                },
                            ],
                            tone: "note",
                        },
                        {
                            title: "Drugs that help (and hurt)",
                            blocks: [
                                { p: "**Smash** gives +2 to Conversation, Human Perception, Persuasion, Acting, Dance and Contortionist for 4 hours; addiction turns that into −2. See [Street drugs](#drugs)." },
                            ],
                            tone: "threat",
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 82–84, 131–141, 193–194",
        },
        {
            id: "skills",
            title: "Skill list",
            blocks: [
                {
                    p: "{warn|x2} skills cost double to buy and raise. {pill|basic} skills everyone has at 2 or more. Skills you must specialise when you raise them: Language (a language), Local Expert (one neighbourhood), Science (a field), Play Instrument (an instrument), Martial Arts (a form).",
                },
                { h3: "Awareness" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Concentration {pill|basic}", "WILL", "Focus, memory, keeping your head under fire. Resists Suppressive Fire."],
                            ["Conceal/Reveal Object", "INT", "Hiding objects (weapons under clothes) and finding hidden ones."],
                            ["Lip Reading", "INT", "Reading what someone says from their lips."],
                            ["Perception {pill|basic}", "INT", "Spotting clues, traps and people using Stealth (not hidden objects)."],
                            ["Tracking", "INT", "Following a trail."],
                        ],
                    },
                },
                { h3: "Body" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Athletics {pill|basic}", "DEX", "Jumping, climbing, swimming, lifting, throwing: also thrown weapons and grenades."],
                            ["Contortionist", "DEX", "Slipping cuffs and bindings, squeezing into tight spaces."],
                            ["Dance", "DEX", "Dancing at a professional level."],
                            ["Endurance", "WILL", "Harsh conditions and hardship; going without food, sleep or water."],
                            ["Resist Torture/Drugs", "WILL", "Resisting interrogation, torture, drugs and poisons."],
                            ["Stealth {pill|basic}", "DEX", "Moving quietly, hiding, doing things discreetly. Opposed by Perception."],
                        ],
                    },
                },
                { h3: "Control" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Drive Land Vehicle", "REF", "Cars and bikes."],
                            ["Pilot Air Vehicle {warn|x2}", "REF", "AVs, helicopters, gyrocopters."],
                            ["Pilot Sea Vehicle", "REF", "Boats."],
                            ["Riding", "REF", "Riding an animal trained for it."],
                        ],
                    },
                },
                { h3: "Education" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Accounting", "INT", "Books, budgets, false books and spotting them."],
                            ["Animal Handling", "INT", "Handling, training and caring for animals."],
                            ["Bureaucracy", "INT", "Working a bureaucracy: who to talk to, getting information out of it."],
                            ["Business", "INT", "Business practice, supply and demand, management, sales."],
                            ["Composition", "INT", "Writing songs, articles or stories professionally."],
                            ["Criminology", "INT", "Fingerprints, ballistics, evidence, police records."],
                            ["Cryptography", "INT", "Encrypting and decoding messages."],
                            ["Deduction", "INT", "Leaping from clues to a non-obvious conclusion or diagnosis."],
                            ["Education {pill|basic}", "INT", "General schooling: reading, writing, maths, history."],
                            ["Gamble", "INT", "Figuring odds and winning games of chance."],
                            ["Language", "INT", "Speaking a language. Everyone has Streetslang 2+, plus 4 in a cultural language."],
                            ["Library Search", "INT", "Databases, Data Pools, libraries."],
                            ["Local Expert {pill|basic}", "INT", "One neighbourhood: its places, factions and agendas."],
                            ["Science", "INT", "A field of science: experiments, papers, hypotheses."],
                            ["Tactics", "INT", "Directing a large-scale battle and predicting the enemy."],
                            ["Wilderness Survival", "INT", "Living comfortably in the wild."],
                        ],
                    },
                },
                { h3: "Fighting" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Brawling {pill|basic}", "DEX", "Unarmed fighting; starting and resisting grapples."],
                            ["Evasion {pill|basic}", "DEX", "Dodging melee; with REF 8+ also dodging ranged attacks."],
                            ["Martial Arts {warn|x2}", "DEX", "Fighting in a form (Aikido, Karate, Judo, Taekwondo), each learned separately."],
                            ["Melee Weapon", "DEX", "Knives, clubs, swords, anything you swing or stab with."],
                        ],
                    },
                },
                { h3: "Performance" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Acting", "COOL", "Roles, disguises, faking moods."],
                            ["Play Instrument", "TECH", "Playing an instrument (or singing) professionally."],
                        ],
                    },
                },
                { h3: "Ranged weapons" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Archery", "REF", "Bows and crossbows."],
                            ["Autofire {warn|x2}", "REF", "Autofire and Suppressive Fire with SMGs and assault rifles."],
                            ["Handgun", "REF", "Pistols, and SMGs on single shot."],
                            ["Heavy Weapons {warn|x2}", "REF", "Grenade and rocket launchers, railguns."],
                            ["Shoulder Arms", "REF", "Rifles, shotguns, sniper rifles."],
                        ],
                    },
                },
                { h3: "Social" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Bribery", "COOL", "When, how and how much to bribe."],
                            ["Conversation {pill|basic}", "EMP", "Drawing out information without alerting them."],
                            ["Human Perception {pill|basic}", "EMP", "Reading emotions; spotting lies."],
                            ["Interrogation", "COOL", "Forcibly extracting information."],
                            ["Persuasion {pill|basic}", "COOL", "Convincing and influencing people."],
                            ["Personal Grooming", "COOL", "Looking your best."],
                            ["Streetwise", "COOL", "Contraband, criminal contacts, bad neighbourhoods."],
                            ["Trading", "COOL", "Haggling."],
                            ["Wardrobe & Style", "COOL", "Dressing right for the occasion."],
                        ],
                    },
                },
                { h3: "Technique" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Air Vehicle Tech", "TECH", "Repairing air vehicles."],
                            ["Basic Tech", "TECH", "Simple electronic and mechanical devices; anything no other Tech skill covers."],
                            ["Cybertech", "TECH", "Cyberware: repairs, and Quick Fixes / Treatments to cyber body parts."],
                            ["Demolitions {warn|x2}", "TECH", "Setting and defusing explosives."],
                            ["Electronics/Security Tech {warn|x2}", "TECH", "Computers, cyberdecks, security systems, bugs, tripwires."],
                            ["First Aid {pill|basic}", "TECH", "Stabilizing and Quick Fixing common Critical Injuries."],
                            ["Forgery", "TECH", "Making and spotting false documents and IDs."],
                            ["Land Vehicle Tech", "TECH", "Repairing land vehicles."],
                            ["Paint/Draw/Sculpt", "TECH", "Professional art."],
                            ["Paramedic {warn|x2}", "TECH", "Stabilizing; Quick Fixing and Treating all Critical Injuries that don't need Surgery."],
                            ["Photography/Film", "TECH", "Photos, video, braindance."],
                            ["Pick Lock", "TECH", "Non-electronic locks."],
                            ["Pick Pocket", "TECH", "Lifting items from people; shoplifting."],
                            ["Sea Vehicle Tech", "TECH", "Repairing sea vehicles."],
                            ["Weaponstech", "TECH", "Repairing and maintaining weapons."],
                        ],
                    },
                },
                { p: "Surgery and Medical Tech exist only through the Medtech's Role Ability.", muted: true },
                { h3: "Repairing an item" },
                {
                    table: {
                        head: ["Item's price category", "DV", "Time"],
                        rows: [
                            ["Cheap / Everyday", "9", "1 hour"],
                            ["Costly", "13", "6 hours"],
                            ["Premium", "17", "1 day"],
                            ["Expensive", "21", "1 week"],
                            ["Very Expensive", "24", "2 weeks"],
                            ["Luxury", "29", "1 month"],
                            ["Super Luxury", "29", "1 month per 10,000eb"],
                        ],
                        num: [1],
                    },
                },
                { p: "Using the relevant TECH skill, to perfect condition. Fail and halfway through you realise you have to start again.", muted: true },
            ],
            source: "Core Rulebook pp. 82–85, 130–141",
        },
        {
            id: "drugs",
            title: "Street drugs",
            blocks: [
                {
                    p: "Dosing takes an Action with an Airhypo (or a melee attack on an unwilling target: a hit doses instead of damaging). The Primary Effect is automatic. When it ends, roll `WILL + Resist Torture/Drugs + 1d10` vs the Secondary Effect DV; fail and the Secondary Effect is permanent and you're addicted until therapy. Extra doses extend the Primary Effect by its full duration.",
                },
                {
                    table: {
                        head: ["Drug", "Cost", "Lasts", "Primary effect", "DV", "Addicted"],
                        rows: [
                            ["Black Lace", "50eb", "24 h", "Ignore Seriously Wounded. 2d6 Humanity Loss, returned if you aren't hooked.", "17", "Humanity Loss stays. −2 REF except while on it."],
                            ["Blue Glass", "20eb", "4 h", "You randomly \"flash out\" and lose your Action that Turn.", "15", "Flash out about once an hour; while on it you don't."],
                            ["Boost", "50eb", "24 h", "+2 INT (can exceed 8).", "17", "−2 INT."],
                            ["Smash", "10eb", "4 h", "+2 Dance, Contortionist, Conversation, Human Perception, Persuasion, Acting.", "15", "−2 to those Skills; cravings."],
                            ["Synthcoke", "20eb", "4 h", "+1 REF (can exceed 8); paranoia.", "15", "−2 REF except while on it; cravings."],
                        ],
                        num: [4],
                    },
                },
            ],
            source: "Core Rulebook pp. 227–229",
        },
        {
            id: "humanity",
            title: "Humanity",
            blocks: [
                {
                    p: "Humanity = EMP × 10. Every time Humanity Loss drops the tens digit, your EMP drops to match (44 → 39 takes EMP 4 → 3). Most loss comes from cyberware; replacing a lost part with a clone or Medical-grade cyberware costs none.",
                },
                {
                    table: {
                        head: ["EMP", "Result"],
                        rows: [
                            ["3+", "Fine."],
                            ["2", "Borderline dissociative disorder. Roleplay it."],
                            ["1", "Borderline cyberpsychosis: at least 3 Hare Psychopathy traits."],
                            ["0", "Cyberpsychosis: at least 5 traits."],
                            ["0, Humanity negative", "Extreme cyberpsychosis: the GM plays your character until Humanity is positive again."],
                        ],
                        num: [0],
                    },
                },
                {
                    table: {
                        head: ["Trauma", "Example", "Loss"],
                        rows: [
                            ["Physical incident", "Torture", "1d6"],
                            ["Mental incident", "Witnessing a horrific death or mutilation", "1d6"],
                            ["Long-term mental stress", "Kidnapping, imprisonment, long abuse", "2d6"],
                            ["Long-term environmental stress", "Starvation, a war zone, a month in constant danger", "2d6"],
                        ],
                        num: [2],
                    },
                },
                { h3: "Therapy" },
                { p: "Pay the listed cost, or a Medtech uses Medical Tech and buys only the materials (Biotechnica sells them). One full week doing nothing else, then a roll vs the DV; failure wastes the week and materials. Medtechs can't treat themselves." },
                {
                    table: {
                        head: ["Therapy", "Cost", "Materials", "DV", "Effect"],
                        rows: [
                            ["Standard Humanity Loss", "500eb", "100eb", "15", "Regain 2d6 Humanity."],
                            ["Extreme Humanity Loss", "1,000eb", "500eb", "17", "Regain 4d6 Humanity."],
                            ["Addiction", "1,000eb", "500eb", "15", "Cured of one addiction, but you auto-fail that drug's Secondary Effect roll for a year."],
                        ],
                        num: [3],
                    },
                },
                { p: "Each piece of cyberware lowers your maximum Humanity by 2 (borgware by 4; cyberware with 0 Humanity Loss doesn't count).", muted: true },
            ],
            source: "Core Rulebook pp. 80, 229–232",
        },
    ],
    sources: [
        "Cyberpunk RED Core Rulebook, pp. 79–85 (hit points, Humanity, skill list)",
        "Core Rulebook pp. 91–97 (weapons and armour)",
        "Core Rulebook pp. 125–141, 150 (Getting it Done: actions, skill checks, skill descriptions, repair, pharmaceuticals)",
        "Core Rulebook pp. 167–194 (Friday Night Firefight: combat, damage, vehicles, reputation, facedowns)",
        "Core Rulebook pp. 219–232 (Trauma Team: wounds, healing, street drugs, therapy, cyberpsychosis)",
        "Core Rulebook pp. 342–347 (weapon quality, ammunition)",
    ],
};
