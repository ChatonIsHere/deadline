import { netCrafting } from './net-crafting';
import type { RefContent } from './types';

// Converted from the table's Netrunner quick reference
export const netrunner: RefContent = {
    eyebrow: "Cyberpunk RED · Netrunning",
    blurb: "Every NET Action, roll and counter in one place: Core Rulebook netrunning, Interface RED vol. 3 decks and hardware, the Going Quiet stealth rules, and Edgerunners Mission Kit quickhacking.",
    sections: [
        {
            id: "turn",
            title: "Your turn",
            blocks: [
                {
                    cards: [
                        {
                            title: "Each turn, choose one",
                            blocks: [
                                { list: ["**1 Meat Action** (shoot, talk, Scanner, swap decks…) *or*", "**All your NET Actions**"] },
                                { p: "You always get your **Move Action** as well. You can't split Meat and NET in one turn." },
                            ],
                        },
                        {
                            title: "NET Actions per turn",
                            blocks: [
                                {
                                    table: {
                                        head: ["Interface", "NET Actions"],
                                        rows: [
                                            ["1–3", "2"],
                                            ["4–6", "3"],
                                            ["7–9", "4"],
                                            ["10", "5"],
                                        ],
                                        num: [1],
                                    },
                                },
                                {
                                    p: "Interface = your Netrunner Role Rank. In 2070s play Scanner is a NET Action too. Quickhacking uses this table too; the {pill|Mission Kit box set}'s reference sheet gives a flat 3 NET Actions (its rulebook says \"multiple\").",
                                    muted: true,
                                },
                            ],
                        },
                        {
                            title: "Free (not a NET Action)",
                            blocks: [
                                {
                                    list: ["Moving between floors, as many as you like (blocked by Passwords)", "Saving a copy of a File to your deck", "Opposed Watcher checks while stealthed"],
                                },
                            ],
                        },
                        {
                            title: "Core roll",
                            blocks: [
                                {
                                    p: "`Interface + 1d10` vs DV or an opposed roll. Luck adds 1:1. A relevant Complementary Skill check (Electronics/Security Tech, Cryptography…) can give +1 at the GM's call. NET Actions aren't subject to the Trying Again penalty.",
                                },
                            ],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 195–199",
        },
        {
            id: "actions",
            title: "NET actions",
            blocks: [
                {
                    table: {
                        head: ["Action", "Roll", "What it does & limits"],
                        rows: [
                            ["Jack In", "`none`", "Within 6 m of an access point (8 m with Range Upgrade; 20 m with a deck in a Neuroport Cyberdeck Port {warn|Mission Kit}). You enter at floor 1. Walls block. Stealth: spend 1 extra NET Action and see [Stealth](#stealth)."],
                            ["Jack Out (safe)", "`none`", "While still in range. Programs leave with you, you lose all Control Nodes, the Architecture resets. Leaving range, DeckKRASH or Giant force an **unsafe** Jack Out: you suffer the effect of every Black ICE you encountered and didn't derezz."],
                            ["Activate / Deactivate Program", "`none`", "1 NET Action each. Each loaded Program can be activated once per round. Attackers fire as part of activation and auto-deactivate. Restarting a derezzed Program takes 2 (deactivate + activate)."],
                            ["Attack with Attacker", "`Interface + ATK + 1d10` vs `DEF + 1d10`", "This is the Activate action for an Attacker. Hit: roll the Program's damage dice. ATK is never added to damage. Anti-Program Attackers only hit Programs/ICE; Anti-Personnel only hit Netrunners."],
                            ["Backdoor", "`Interface + 1d10` vs Password DV", "Break a Password. Retry as often as you like, 1 action each. Knowing the password = automatic. Worm +2. {warn|Mission Kit} In the 2070s it's renamed **Breach**, and Passwords are Passwalls."],
                            ["Cloak", "`Interface + 1d10`", "Hide your traces and any Virus. Your result becomes the Pathfinder DV to find them. Skip it and the next Netrunner learns everything you did. Eraser +2."],
                            ["Control", "`Interface + 1d10` vs Node DV", "Seize a Control Node (cameras, doors, turrets, drones…). Then 1 NET Action per device operated, from anywhere in the Architecture. Each node: once per turn. Wresting it from another Netrunner/Demon: DV = their Control check. Lost on Jack Out. **Always breaks stealth.**"],
                            ["Eye-Dee", "`Interface + 1d10` vs File DV", "Learn what a File is and what it's worth."],
                            ["Pathfinder", "`Interface + 1d10`", "See floors deep equal to your result, stopping at the first Password with a higher DV. Shows what's on each floor (not DVs) and shows ICE *without triggering it*. Also the Watcher's search roll vs stealth. See Ya +2."],
                            ["Slide", "`Interface + 1d10` vs `PER + 1d10`", "Escape one non-Demon Black ICE you're already fighting, to an adjacent floor (not past a Password). Once per turn. The ICE stops chasing and lies in wait where you left it. Can't Slide from Demons. Skunk −2."],
                            ["Virus", "`Interface + 1d10` vs GM DV", "Lowest floor only. Up to 2 persistent changes; the only way to change an Architecture after you leave. Big viruses take several NET Actions. DV to remove = your check."],
                            ["Zap", "`Interface + 1d10` vs `DEF + 1d10` (program) or `Interface + 1d10` (runner/Demon)", "1d6 to a Program's REZ or straight to a Netrunner's brain. No Program needed, always available."],
                            ["Scanner {warn|Meat Action}", "`Interface + 1d10`", "Find access points in the area. Higher = more, from further away; GM decides what you spot. **2070s (Mission Kit Role Tweaks): becomes a NET Action.**"],
                            ["Swap cyberdeck {warn|Meat Action}", "`none`", "You can only be plugged into one deck at a time."],
                            ["Extinguish deck fire {warn|Meat Action}", "`none`", "Hellhound/Hellbolt fire deals 2 HP per turn until put out (unless Insulated Wiring)."],
                        ],
                    },
                },
                { h3: "Required kit" },
                {
                    table: {
                        head: ["Item", "Type", "Why"],
                        rows: [
                            ["Neural Link", "Cyberware", "Needed for Interface Plugs. (2070s: Neuroport replaces it.)"],
                            ["Interface Plugs", "Cyberware", "Needed to connect to a Cyberdeck. (2070s: the Neuroport's Personal Link.)"],
                            ["Neuroport Cyberdeck Port {warn|Mission Kit}", "Cyberware", "Optional: the deck plugs into your neck, no cable. Range 20 m to normal Architectures, 50 m to Neuroports. See [Cyberdecks & hardware](#decks)."],
                            ["Cyberdeck", "Gear", "Holds Programs and Hardware. Poor 5 slots / 100eb, Standard 7 / 500eb, Excellent 9 / 1,000eb."],
                            ["Virtuality Goggles", "Gear", "Without them you are effectively Unconscious in meatspace while jacked in."],
                        ],
                    },
                },
            ],
            source: "Core Rulebook pp. 199–201",
        },
        {
            id: "arch",
            title: "The Architecture",
            blocks: [
                {
                    p: "An Architecture is a stack of floors you move through like an elevator, top to bottom. Each floor holds one thing. You can only interact with what's on your current floor.",
                },
                {
                    table: {
                        head: ["Floor contents", "Deal with it using", "Notes"],
                        rows: [
                            ["Password", "Backdoor vs DV", "Blocks Netrunners only. Black ICE and Demons pass freely. Also caps Pathfinder vision."],
                            ["File", "Eye-Dee vs DV", "Copying it is free. Some Files have a DV you must beat to learn anything."],
                            ["Control Node", "Control vs DV", "Cameras, doors, turrets, drones, elevators, sprinklers. Demons camp on these."],
                            ["Black ICE", "Fight, Slide, or stealth past", "Triggers the instant you enter the floor. Pathfinder first."],
                            ["Root (lowest floor)", "Virus", "The only place persistent changes can be left. Enemy runners often wait here."],
                        ],
                    },
                },
                {
                    callout: "**Stay within 6 m of the access point** (20 m with a Neuroport Cyberdeck Port {warn|Mission Kit}). Step out of range and you are unsafely Jacked Out, taking every un-derezzed ICE effect on the way. Have the crew guard your body.",
                    tone: "ice",
                },
            ],
            source: "Core Rulebook pp. 209–212",
        },
        {
            id: "combat",
            title: "NET combat",
            blocks: [
                { h3: "Encountering Black ICE" },
                {
                    steps: [
                        "**Speed Check** the moment you enter the floor: `Interface + Speed bonus + 1d10` vs `ICE SPD + 1d10`. Speedy Gonzalvez +2.",
                        "If the ICE wins it gets a **free hit** before anyone acts: you (or one random rezzed Program for Anti-Program ICE) take its Effect.",
                        "The ICE enters Initiative at the top of the queue.",
                        "On each of its turns it attacks once: `ATK + 1d10` vs your `Interface + 1d10`. If it wins, you suffer its Effect.",
                        "It chases you through the whole Architecture, through Passwords, until derezzed or Slid away from. Anti-Program ICE keeps chasing even if you have nothing rezzed.",
                    ],
                },
                { h3: "Hurting things" },
                {
                    cards: [
                        {
                            title: "Attacker Program",
                            blocks: [
                                {
                                    p: "`Interface + ATK + 1d10` vs `DEF + 1d10`. Hit: Program's dice to REZ. Sword 3d6 vs ICE. One shot, then re-activate next round.",
                                },
                            ],
                        },
                        {
                            title: "Zap",
                            blocks: [
                                { p: "`Interface + 1d10` vs `DEF + 1d10`. 1d6. Demons have no DEF: vs their `Interface + 1d10`." },
                            ],
                        },
                        {
                            title: "Derezzed vs Destroyed",
                            blocks: [
                                {
                                    p: "REZ 0 = **derezzed**: disabled, still on the deck, 2 NET Actions to restart. Anti-Program ICE (Killer, Sabertooth, Dragon), Asp and Poison Flatline **destroy** instead: gone until you buy or restore a copy.",
                                },
                            ],
                        },
                        {
                            title: "Your own Black ICE",
                            blocks: [
                                {
                                    p: "2 slots each, non-Demon only. Activate (1 NET Action) to lie in wait on your floor (not in combat) or to attack a target now (enters Initiative at the top). Retarget = deactivate + activate. GM plays it.",
                                },
                            ],
                        },
                    ],
                },
                { h3: "Netrunner vs Netrunner" },
                {
                    p: "Both of you act on normal Initiative with your own NET Actions. Attacks on each other use Anti-Personnel Attackers (`Interface + ATK + 1d10` vs `Interface + 1d10`) or Zap. Brain damage goes straight to HP and ignores armour; Armor Program reduces it by 4. Flak zeroes the ATK of their non-Black-ICE Attackers. A SysOp in their own Architecture passes Passwords freely and can use its Control Nodes and reset the system.",
                },
            ],
            source: "Core Rulebook pp. 204–208",
        },
        {
            id: "stealth",
            title: "Stealth netrunning",
            blocks: [
                {
                    table: {
                        head: ["Step", "Cost", "Roll", "Result"],
                        rows: [
                            ["Quietly Jack In", "Jack In + 1 extra NET Action", "`Interface + 1d10` vs each Watcher's `Interface + 1d10`", "Beat every Watcher (Demons, enemy Netrunners, anything with an Interface rank) currently in the Architecture and you're in undetected."],
                            ["Pass Black ICE", "Replaces the Speed Check", "`Interface + Cloak bonus + 1d10` vs `ICE PER + 1d10`", "Win: the ICE never notices you and doesn't enter Initiative; it doesn't count as \"encountered\" for unsafe Jack Out. Lose: stealth breaks, you take its Effect as a lost Speed Check, it jumps to the top of Initiative."],
                            ["Pass a Watcher", "Free for everyone", "`Interface + Cloak bonus + 1d10` vs `Interface + Pathfinder bonus + 1d10`", "Win: stealth holds. Lose: stealth breaks."],
                            ["Being hunted", "Watcher's NET Action, once per turn", "Watcher `Interface + Pathfinder bonus + 1d10` vs your `Interface + Cloak bonus + 1d10`", "Watcher wins: stealth breaks. Watchers usually sit at the root (runners) or on a Control Node (Demons)."],
                            ["Re-establish", "Jack Out, Quietly Jack In again", "As above, GM may apply a penalty", "Alarms already raised stay raised."],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: "While stealthed you can",
                            blocks: [
                                {
                                    p: "Backdoor, Pathfinder, Eye-Dee, copy Files, leave a Virus (a flashy one will draw attention when it fires), Cloak, Jack Out.",
                                },
                            ],
                            tone: "ok",
                        },
                        {
                            title: "Breaks stealth",
                            blocks: [
                                {
                                    p: "Taking a Control Node, always. Losing any of the checks above. Once broken, every Watcher knows you're there and all ICE behaves normally.",
                                },
                            ],
                            tone: "threat",
                        },
                        {
                            title: "Stack the odds",
                            blocks: [
                                {
                                    p: "Eraser (+2 Cloak) counts for every stealth check. Pathfinder scouting before you step onto an ICE floor still works. Watchers with See Ya get +2 to find you.",
                                },
                            ],
                            tone: "note",
                        },
                    ],
                },
            ],
            source: "Going Quiet, free RTG DLC (July 2025), pp. 4–5",
        },
        {
            id: "quickhack",
            title: "Quickhacking {warn|Mission Kit · 2070s}",
            blocks: [
                {
                    p: "Hacking a person's cyberware directly through their Neuroport. The target must be in line of sight and must have a Neuroport. Range: **50 m** with a deck in a Neuroport Cyberdeck Port; an external Cyberdeck still needs **6 m** (8 m with Range Upgrade). One Meat Action *or* your NET Actions per turn, plus Move. You can be jacked into as many Neuroports in range as you like, each a separate Jack In.",
                },
                { h3: "2070s Role Tweaks for Netrunners" },
                {
                    table: {
                        head: ["Interface rank", "You gain"],
                        rows: [
                            ["1", "Quickhacking as part of Interface; all Simple quickhacks (DV6). Scanner is now a NET Action, not a Meat Action."],
                            ["2", "All Standard quickhacks (DV8)."],
                            ["3", "All Difficult quickhacks (DV10). You automatically overcome a Neuroport's base firewall, no check needed (Self-ICE Passwalls still have to be breached)."],
                            ["4", "All Advanced quickhacks (DV12)."],
                        ],
                    },
                },
                {
                    table: {
                        head: ["Net Action", "Roll", "Notes"],
                        rows: [
                            ["Bypass the firewall {pill|Interface 1–2}", "`Interface + 1d10` vs DV6", "Every Neuroport has basic firewall security. Rolled as you Jack In, before the opposed roll; failing doesn't alert the target. Interface 3+ skips it. The firewall isn't a Passwall and isn't a floor."],
                            ["Jack In", "`Interface + 1d10` vs target `WILL + 1d10`", "You connect either way. Win: they don't know. Lose: they know they've been hacked. A Netrunner always knows when someone hacks their Neuroport, so skip the roll against one."],
                            ["Breach Passwall", "`Interface + 1d10` vs DV 6 / 8 / 10", "One per Self-ICE installed (max 3). DV rises +2 per Self-ICE. All must fall before a quickhack. (Breach is the 2070s name for Backdoor.)"],
                            ["Perform Quickhack", "`Interface + 1d10` vs quickhack DV", "One attempt per target per turn: fail a Puppet and you can't try Overheat on them this turn, even with actions left. A successful hack tells the target their Neuroport is compromised (Lure excepted)."],
                            ["Jack Out", "`none`", "Clean disconnect."],
                        ],
                    },
                },
                { h3: "Quickhacks" },
                {
                    table: {
                        head: ["Quickhack", "DV", "Effect", "Duration"],
                        rows: [
                            ["Impair Movement", "6", "MOVE −1; at 0 they can't move.", "60 s (20 rounds)"],
                            ["Sonic Shock", "6", "Damaged Ear Critical Injury effect, no bonus damage: move over 4 m on foot and they lose their next Move Action; −2 to hearing Perception.", "60 s"],
                            ["Overheat", "8", "On fire: 4 damage straight to HP at the end of their turn, ignores armour, no ablation. Putting it out is an Action (ROF 1) on their own turn.", "Until extinguished"],
                            ["Short Circuit", "8", "GM picks 3 pieces of cyberware (not a Cyberarm, Cyberleg, Cybereye, Cyberaudio Suite, Neuroport or Cyberdeck Port, though options in them like Mantis Blades or Low Light can be picked); they stop working.", "60 s"],
                            ["Cyberware Malfunction", "10", "You pick 1 piece of cyberware (not the Neuroport or Cyberdeck Port) to disable, with its options. Cyberlimbs act as Broken Arm/Leg (the reference sheet says: as dismembered, hanging loose).", "60 s"],
                            ["Lure", "10", "You dictate their Move Action at the start of their next turn. Only on an unaware target, and it doesn't alert them; can't move them into obvious danger.", "Next turn"],
                            ["Slow", "10", "MOVE −1d6; at 0 they can't move.", "60 s"],
                            ["Synapse Burnout", "10", "3d6 straight to HP, ignores armour, no ablation.", "Instant"],
                            ["Puppet", "12", "You control their Action and Move Action, with their STATs and Skills: shoot their friend, pull their own grenade pin.", "Their next turn"],
                            ["Shard Ejection", "12", "Forcibly eject 1 piece of chipware (your pick) into an adjacent square. Not through a shard slot cover, or even tape over the slot.", "Instant"],
                            ["System Reset", "12", "Unconscious and Prone. Taking damage wakes them.", "60 s"],
                        ],
                        num: [1],
                    },
                },
                {
                    cards: [
                        {
                            title: "Defending yourself",
                            blocks: [
                                {
                                    list: ["**Self-ICE** cyberware: +1 Passwall each, +2 DV to all, max 3.", "**Eject** the hacker with an Action: `WILL + Concentration + 1d10` vs their `Interface + 1d10`. Success locks them out of you for 60 minutes.", "A Netrunner is always jacked in to their own Neuroport, can't be jacked out of it, and can fight an intruder there.", "**No Neuroport** = immune."],
                                },
                            ],
                            tone: "ok",
                        },
                        {
                            title: "A typical turn",
                            blocks: [
                                {
                                    p: "Unprotected target: Jack In, then Quickhack (with 3 NET Actions, one to spare). Each Self-ICE adds a Breach before the hack lands, so a 3-Self-ICE target takes at least two turns.",
                                },
                            ],
                            tone: "note",
                        },
                    ],
                },
                { h3: "With the full Core netrunning rules" },
                {
                    p: "A Neuroport is a small NET Architecture. With no Self-ICE or Black ICE it has one floor: the **holophone Control Node (DV10)**. Otherwise one floor per Self-ICE Passwall and per Black ICE. A Neuroport can't install Black ICE itself: it borrows any on a Cyberdeck its owner is connected to, and the owner orders the floors as they like. You can leave a Virus at the bottom as usual.",
                },
                {
                    table: {
                        head: ["Example Neuroport", "Floors, top to bottom"],
                        rows: [
                            ["Bare", "Holophone DV10"],
                            ["1 Self-ICE", "Passwall DV6 · Holophone DV10"],
                            ["2 Self-ICE", "Passwall DV8 · Passwall DV8 · Holophone DV10"],
                            ["Connected deck", "Hellhound (from the deck) · Holophone DV10"],
                            ["1 Self-ICE + deck", "Hellhound · Passwall DV6 · Holophone DV10"],
                            ["2 Self-ICE + deck", "Passwall DV8 · Hellhound · Passwall DV8 · Holophone DV10"],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: "Kicked out",
                            tone: "threat",
                            blocks: [
                                { p: "Booted from a Neuroport any way but your own Jack Out (being ejected, say) is an **Unsafe Jack Out**, with the usual consequences, and you can't hack that target again for 60 minutes." },
                            ],
                        },
                        {
                            title: "Direct connection",
                            tone: "ok",
                            blocks: [
                                { p: "Plug your Personal Link (Interface Plug) into their Neuroport: only on a willing, unconscious or fully restrained target; an awake one knows and can try to eject you. **+1 NET Action** per turn and you bypass every Passwall (not Black ICE). Either of you moving over 2 m apart, or the cord being pulled or cut, forcibly Jacks you Out." },
                            ],
                        },
                    ],
                },
            ],
            source: "Edgerunners Mission Kit pp. 15–17 (quickhacking), 25–27 (2070s Role Tweaks, quickhacking with the Core rules), 36 (Neuroport Cyberdeck Port, Self-ICE); quickhacking reference sheet",
        },
        {
            id: "vehicles",
            title: "Vehicle quickhacking {warn|table homebrew}",
            blocks: [
                {
                    table: {
                        head: ["Net Action", "Roll", "Notes"],
                        rows: [
                            ["Breach vehicle", "`Interface + 1d10` vs DV 6", "Range 50 m. 1 Net Action. Each Drive-ICE installed adds +2 to the DV."],
                            ["Vehicle quickhack", "`Interface + 1d10` vs quickhack DV", "One quickhack per vehicle per turn. A failed hack can't be retried until next turn."],
                        ],
                    },
                },
                { h3: "Vehicle quickhacks" },
                {
                    table: {
                        head: ["Quickhack", "DV", "Effect"],
                        rows: [
                            ["Emergency Brake", "6", "Forces the vehicle to brake suddenly."],
                            ["Lock Doors", "6", "Locks all vehicle doors."],
                            ["Disable Headlights", "8", "Turns off headlights."],
                            ["Jam Ignition", "8", "Stalls the engine for 3 rounds."],
                            ["Open Doors", "8", "Unlocks and opens a door."],
                            ["Engine Kill", "10", "Completely shuts down the engine."],
                            ["Steering Lock", "10", "Prevents the vehicle from turning for 3 rounds."],
                            ["Reverse Override", "10", "Forces the vehicle into reverse."],
                            ["Throttle Surge", "12", "Forces maximum acceleration."],
                            ["System Override", "14", "Takes complete control of the vehicle for 3 rounds."],
                        ],
                        num: [1],
                    },
                },
                {
                    cards: [
                        {
                            title: "How the driver fights back",
                            blocks: [
                                {
                                    list: ["**Drive-ICE**: +2 Breach DV per unit installed.", "The driver knows they've been hacked once an offensive hack succeeds.", "A successful **manual system reboot** ejects the Netrunner and clears all active hacks."],
                                },
                            ],
                            tone: "threat",
                        },
                        {
                            title: "Compared with Neuroport quickhacking",
                            blocks: [
                                {
                                    p: "Same range and roll, but vehicles have no Passwalls: one Breach at DV 6 (+2 per Drive-ICE) and you're in. Failed hacks lock you out for the rest of the turn, where a failed Neuroport hack just costs the action.",
                                },
                            ],
                            tone: "note",
                        },
                    ],
                },
            ],
            source: "GM house rules, 2077-inspired (posted 26 Nov 2026)",
        },
        {
            id: "programs",
            title: "Programs",
            blocks: [
                {
                    p: "Installing or removing a Program takes 1 hour. Copies stack unless noted. REZ is the Program's HP; ATK adds to your hit roll; DEF adds to its roll when Anti-Program ICE targets it.",
                },
                {
                    table: {
                        head: ["Program", "Class", "ATK", "DEF", "REZ", "Cost", "Effect"],
                        rows: [
                            ["Eraser", "Booster", "0", "0", "7", "20eb", "+2 to Cloak checks (and every stealth check)."],
                            ["See Ya", "Booster", "0", "0", "7", "20eb", "+2 to Pathfinder checks."],
                            ["Speedy Gonzalvez", "Booster", "0", "0", "7", "100eb", "+2 Speed on Black ICE Speed Checks."],
                            ["Worm", "Booster", "0", "0", "7", "50eb", "+2 to Backdoor checks."],
                            ["Armor", "Defender", "0", "0", "7", "50eb", "All brain damage you take −4. One copy running at a time, once per netrun."],
                            ["Flak", "Defender", "0", "0", "7", "50eb", "Non-Black-ICE Attacker Programs against you have ATK 0. Once per netrun."],
                            ["Shield", "Defender", "0", "0", "7", "20eb", "Blocks the first successful non-Black-ICE attack entirely, then derezzes. Once per netrun."],
                            ["Sword", "Anti-Program", "1", "0", "0", "50eb", "3d6 vs Black ICE, 2d6 vs other Programs."],
                            ["Banhammer", "Anti-Program", "1", "0", "0", "50eb", "3d6 vs other Programs, 2d6 vs Black ICE."],
                            ["Vrizzbolt", "Anti-Personnel", "1", "0", "0", "50eb", "1d6 brain damage; target loses 1 NET Action next turn (min 2)."],
                            ["DeckKRASH", "Anti-Personnel", "0", "0", "0", "100eb", "Target unsafely Jacked Out."],
                            ["Hellbolt", "Anti-Personnel", "2", "0", "0", "100eb", "2d6 brain damage; deck catches fire (2 HP/turn until extinguished) unless insulated."],
                            ["Nervescrub", "Anti-Personnel", "0", "0", "0", "100eb", "INT, REF and DEX each −1d6 for 1 hour (min 1)."],
                            ["Poison Flatline", "Anti-Personnel", "0", "0", "0", "100eb", "Destroys 1 random non-Black-ICE Program on their deck."],
                            ["Superglue", "Anti-Personnel", "2", "0", "0", "100eb", "Target can't go deeper or safely Jack Out for 1d6 rounds. Once per netrun."],
                            ["Magic Sword {pill|Elflines}", "Anti-Program", "2", "0", "0", "100eb", "As Sword with ATK 2."],
                            ["Vortal {pill|Elflines}", "Anti-Personnel", "1", "0", "0", "50eb", "Target −2 INT for 1 hour, non-stacking."],
                        ],
                        num: [2, 3, 4],
                    },
                },
            ],
            source: "Core Rulebook pp. 201–204; Elflines Online (Interface RED vol. 3) for the expansion rows",
        },
        {
            id: "decks",
            title: "Cyberdecks & hardware",
            blocks: [
                { p: "Hardware takes slots like Programs but is passive, no activation needed. 1 slot unless noted. 1 hour to install or remove." },
                { h3: "Hardware" },
                {
                    table: {
                        head: ["Hardware", "Slots", "Cost", "Effect", "Source"],
                        rows: [
                            ["Backup Drive", "2", "100eb", "Saves destroyed non-Black-ICE Programs; Meat Action to reinstall them all. Removing the drive erases them. Restored once-per-netrun Programs stay used.", "Core"],
                            ["DNA Lock", "2", "100eb", "Biometric lock on the deck. Bypass needs the key or DV17 Electronics/Security Tech.", "Core"],
                            ["Hardened Circuitry", "1", "100eb", "Deck immune to EMP, Microwaver pulses and non-Black-ICE effects that would disable or destroy it.", "Core"],
                            ["Insulated Wiring", "1", "100eb", "Deck and clothing can't be set on fire by Program effects (Hellhound, Hellbolt).", "Core"],
                            ["KRASH Barrier", "2", "100eb", "Immune to effects that force a Jack Out (DeckKRASH, Giant).", "Core"],
                            ["Range Upgrade", "1", "100eb", "Jack In from 8 m instead of 6 m.", "Core"],
                            ["Aerie", "2", "500eb", "Your Raven Black ICE destroys Defenders instead of derezzing them.", "IR3"],
                            ["Bushido Accelerator", "3", "500eb", "Your Killer Black ICE gets +2 SPD.", "IR3"],
                            ["Combat Recorder", "1", "500eb", "Records the last 5 minutes when a Netrunner dies in the NET (recordings sell for 50eb).", "IR3"],
                            ["Defense Sequencer", "2", "500eb", "When your active Armor is derezzed or destroyed, another installed Armor rezzes at the start of your next turn.", "IR3"],
                            ["Feline Instinct", "2", "500eb", "Your Sabertooth gains +1d6 damage per Program it destroys, until you Jack Out.", "IR3"],
                            ["Hangry Hangry Dragon", "1", "500eb", "Your Dragon regains REZ when it destroys a Program.", "IR3"],
                            ["Perfume Shoppe", "2", "500eb", "Skunk Black ICE takes 1 slot instead of 2.", "IR3"],
                            ["Smithy", "1", "500eb", "Convert a Sword into a Banhammer or back (Meat Action).", "IR3"],
                            ["Snaketrap", "1", "500eb", "Blocks the first random Program destruction (e.g. Asp) each netrun.", "IR3"],
                            ["Swamp Mist", "2", "500eb", "Your Wisp deals 2d6 instead of 1d6, but no other Black ICE may be installed.", "IR3"],
                            ["Swifty Clean", "2", "500eb", "Roll Cloak twice with one NET Action and keep the higher; Cloak then usable once per netrun.", "IR3"],
                        ],
                        num: [1],
                    },
                },
                { h3: "Deck upgrades" },
                {
                    table: {
                        head: ["Upgrade", "Cost", "Effect"],
                        rows: [
                            ["Bodyweight Suit", "1,000eb", "SP11 head and body armour with deck storage; +1 Hardware-only slot."],
                            ["Cyberdeck in Cyberarm", "500eb", "+1 Program/Hardware slot. Needs a Cyberarm. Can't be removed without breaking it."],
                            ["Neuroport Cyberdeck Port {warn|Mission Kit}", "100eb", "Neuralware, needs a Neuroport; Hospital install, 3 (1d6) Humanity Loss. Slot a Port-version deck (same price as the usual kind, but it takes no Hardware) into your neck as an Action. Range 20 m to normal Architectures, 50 m to Neuroports; walls still block. Uses the Hardware in your Bodyweight Suit. One Port, one deck at a time."],
                            ["Ex-Disk {warn|Mission Kit}", "1,000eb", "Neuralware, needs a Cyberdeck Port; Hospital install, 3 (1d6) Humanity Loss. Each one is a Hardware-only slot for the deck in your Port. With two or more: +1 NET Action every turn while your Personal Link is physically plugged into an access point."],
                        ],
                    },
                },
                { h3: "Specialist decks (Interface RED vol. 3)" },
                {
                    p: "P = Program-only slot, H = Hardware-only, flex = either. Bodyweight Suit and Cyberarm bonus slots inherit the deck's restrictions.",
                },
                {
                    table: {
                        head: ["Deck", "Slots", "Rule", "Cost"],
                        rows: [
                            ["Kirama Training Deck", "5P", "Range only 2 m; brain damage doubled.", "20eb"],
                            ["Kirama Entry Deck", "5 flex", "Unsafe Jack Outs count as safe.", "100eb"],
                            ["Kirama Advanced Deck", "4P (Black ICE only) + 5H", "—", "500eb"],
                            ["Microtech Assault", "5P (max 1 of each Program)", "Unsafe Jack Outs count as safe.", "500eb"],
                            ["Microtech Scout", "5 flex", "Free Pathfinder check on Jack In.", "500eb"],
                            ["Microtech Warrior", "7P", "Rez an installed Armor for free on Jack In.", "1,000eb"],
                            ["Raven Microcyb Hummingbird", "2H", "+1 NET Action per turn.", "1,000eb"],
                            ["Raven Microcyb Kestrel 2", "7P", "Rez up to 2 Speedy Gonzalvez for free on Jack In.", "1,000eb"],
                            ["Raven Microcyb Phoenix", "6 flex", "A safe Jack Out restores Programs destroyed this run.", "1,000eb"],
                            ["SGI Kerberos", "6P (Hellhound only) + 5H", "—", "1,000eb"],
                            ["SGI Verdant Knight", "9P (Sword/Shield only)", "—", "500eb"],
                            ["SGI Warlock's Book", "9 flex", "No Attackers or Black ICE.", "500eb"],
                            ["Zetatech Kaliya", "3P (Flak only) + 6 flex", "No Defender but Flak; no Black ICE but Asp.", "500eb"],
                            ["Zetatech MicroMate", "9 flex", "No Defenders; brain damage doubled.", "500eb"],
                            ["Zetatech Parraline 6000", "3P + 6H", "—", "500eb"],
                        ],
                    },
                },
            ],
            source: "Core Rulebook p. 207; Interface RED vol. 3, \"Midnight with the Upload\" pp. 37–43; Edgerunners Mission Kit pp. 35–36 (Ex-Disk, Neuroport Cyberdeck Port)",
        },
        {
            id: "ice",
            title: "Black ICE & Demons",
            blocks: [
                {
                    p: "PER: Slide against it. SPD: Speed Check on encounter. ATK: its attack roll vs your Interface. DEF: your attack roll must beat it. REZ: hit points. Cost is what you pay to run it on your own deck (2 slots).",
                },
                { h3: "Anti-Personnel {ice|hits you}" },
                {
                    table: {
                        head: ["ICE", "PER", "SPD", "ATK", "DEF", "REZ", "Cost", "Effect on a hit"],
                        rows: [
                            ["Raven", "6", "4", "4", "2", "15", "50eb", "Derezzes 1 random rezzed Defender, then 1d6 brain damage."],
                            ["Wisp", "4", "4", "4", "2", "15", "50eb", "1d6 brain damage; you lose 1 NET Action next turn (min 2)."],
                            ["Scorpion", "2", "6", "2", "2", "15", "100eb", "MOVE −1d6 for 1 hour (min 1)."],
                            ["Asp", "4", "6", "2", "2", "15", "100eb", "Destroys 1 random installed Program."],
                            ["Skunk", "2", "4", "4", "2", "10", "500eb", "While rezzed, −2 to your Slide checks. Stacks."],
                            ["Liche", "8", "4", "4", "2", "25", "500eb", "Every rezzed non-Black-ICE Program loses 1d6 REZ."],
                            ["Hellhound", "6", "6", "6", "2", "20", "500eb", "2d6 brain damage; deck on fire (2 HP/turn until extinguished)."],
                            ["Kraken", "6", "2", "8", "4", "30", "1,000eb", "3d6 brain damage; can't go deeper or safely Jack Out until end of your next turn."],
                            ["Giant", "2", "2", "8", "4", "25", "1,000eb", "3d6 brain damage; forced unsafe Jack Out (Giant's own effect not repeated)."],
                        ],
                        num: [1, 2, 3, 4, 5],
                    },
                },
                { h3: "Anti-Program {ice|destroys programs}" },
                {
                    table: {
                        head: ["ICE", "PER", "SPD", "ATK", "DEF", "REZ", "Cost", "Effect on a hit"],
                        rows: [
                            ["Killer", "4", "6", "4", "4", "20", "500eb", "4d6 REZ to one random rezzed Program. Destroyed at 0."],
                            ["Sabertooth", "8", "4", "8", "4", "25", "1,000eb", "6d6 REZ to one random rezzed Program. Destroyed at 0."],
                            ["Dragon", "4", "4", "8", "4", "30", "1,000eb", "6d6 REZ to *every* rezzed Program. Destroyed at 0."],
                        ],
                        num: [1, 2, 3, 4, 5],
                    },
                },
                {
                    p: "Anti-Program ICE attacks roll ATK + 1d10 vs the Program's DEF + 1d10, and keeps hunting you even with nothing rezzed.",
                    muted: true,
                },
                { h3: "Demons {ice|run the building}" },
                {
                    table: {
                        head: ["Demon", "REZ", "Interface", "NET Actions", "Combat #", "Cost"],
                        rows: [
                            ["Imp", "15", "3", "2", "10", "1,000eb"],
                            ["Efreet", "25", "4", "3", "12", "5,000eb"],
                            ["Balron", "30", "7", "4", "14", "10,000eb"],
                        ],
                        num: [1, 2, 3, 4],
                    },
                },
                {
                    cards: [
                        {
                            title: "What a Demon does",
                            blocks: [
                                {
                                    p: "Only Zap and Control. Aware of the whole Architecture, ignores Passwords, always knows when you Jack In (unless you're stealthed). Fires Control Node defences (turrets, drones) at your crew first, Zaps you with leftover actions. Meatspace attacks roll `Combat # + 1d10`.",
                                },
                            ],
                            tone: "threat",
                        },
                        {
                            title: "Fighting one",
                            blocks: [
                                {
                                    p: "No PER, SPD or DEF: no Speed Check, no free hit, and you can't Slide. You hit it with `Interface (+ATK) + 1d10` vs its `Interface + 1d10`; it defends your attacks and attacks you the same way. Take its Control Nodes off it (Control vs its check) to protect the crew. Max 1 Demon per 6 floors.",
                                },
                            ],
                            tone: "ok",
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 204–211",
        },
        netCrafting,
        {
            id: "defence",
            title: "Defence matrix",
            blocks: [
                { p: "Everything that can come at you, what it rolls, what you roll, and what blunts it." },
                {
                    table: {
                        head: ["Threat", "They roll", "You roll", "Counters"],
                        rows: [
                            ["ICE free hit on entry", "`SPD + 1d10`", "`Interface + Speed bonus + 1d10`", "Pathfinder first so you rez Armor before stepping in; Speedy Gonzalvez +2 (Kestrel 2 rezzes two free); stealth swaps this for a Cloak-vs-PER roll."],
                            ["Anti-Personnel ICE attack", "`ATK + 1d10`", "`Interface + 1d10`", "Armor (−4 brain damage, Defense Sequencer re-rezzes it); Insulated Wiring vs Hellhound fire; KRASH Barrier vs Giant; Snaketrap vs Asp; Slide away (watch Skunk); derezz it."],
                            ["Anti-Program ICE attack", "`ATK + 1d10`", "Program's `DEF + 1d10`", "Keep fewer Programs rezzed; Backup Drive; spare copies; Phoenix deck restores on safe Jack Out; Slide."],
                            ["Demon Zap", "`Interface + 1d10`", "`Interface + 1d10`", "Armor; derezz it; take its Control Nodes; no Slide possible."],
                            ["Enemy Netrunner Zap", "`Interface + 1d10`", "`Interface + 1d10`", "Armor. 1d6 only."],
                            ["Enemy Attacker Program", "`Interface + ATK + 1d10`", "`Interface + 1d10`", "Flak (their ATK → 0); Shield blocks first hit; Armor; Insulated Wiring vs Hellbolt; KRASH Barrier vs DeckKRASH; Hardened Circuitry; Backup Drive vs Poison Flatline."],
                            ["Enemy Black ICE from their deck", "As the ICE", "As the ICE", "Same counters as architecture ICE. Their Anti-Program ICE still only hits Programs."],
                            ["Watcher searching for you (stealth)", "`Interface + Pathfinder bonus + 1d10`", "`Interface + Cloak bonus + 1d10`", "Eraser; Swifty Clean doesn't apply (that's the Cloak action); don't touch Control Nodes; be quick."],
                            ["Someone wresting your Control Node", "`Interface + 1d10` vs DV", "DV = your Control check", "Roll high on Control; re-take it the same way."],
                            ["Someone finding your Virus / traces", "Pathfinder vs DV", "DV = your Cloak check", "Eraser; Swifty Clean (best of two). DV to remove the Virus = your Virus check."],
                            ["Being pulled out of range", "—", "—", "Unsafe Jack Out, all un-derezzed ICE effects. Crew guards your body; Range Upgrade; Entry/Assault decks make unsafe count as safe."],
                            ["Deck stolen", "DV17 Electronics/Security Tech", "—", "DNA Lock."],
                            ["Your vehicle being quickhacked (homebrew)", "`Interface + 1d10` vs DV 6 (+2 per Drive-ICE)", "—", "Drive-ICE; manual system reboot ejects the runner and clears hacks."],
                            ["Being quickhacked (2070s)", "`Interface + 1d10`", "`WILL + 1d10`", "Base firewall (DV6, only vs Interface 1–2); Self-ICE Passwalls (DV 6/8/10); Black ICE on a deck you're connected to; Eject with WILL + Concentration; no Neuroport = immune."],
                            ["Your crew vs a Demon's turrets/drones", "`Combat # + 1d10`", "Normal Evasion / armour", "You seize the Control Node; they shoot the turret (HP 50, SP 25)."],
                        ],
                    },
                },
            ],
            source: "Collected from the sections above",
        },
        {
            id: "security",
            title: "Physical security run from the NET",
            blocks: [
                {
                    cards: [
                        {
                            title: "Automated Turret",
                            blocks: [
                                {
                                    p: "HP 50, SP 25, 5,000eb plus the weapon (usually an assault rifle or heavy weapon). Fired by a Demon through a Control Node (`Combat # + 1d10`) or by a Netrunner holding the node.",
                                },
                            ],
                            tone: "threat",
                        },
                        {
                            title: "Active defences (drones)",
                            blocks: [
                                {
                                    p: "Security drones need a NET Architecture and Control Node to operate; Interface RED vol. 1 adds the Savannah Eagle and Panther. Personal drones (same book) run off an Agent and need no Architecture.",
                                },
                            ],
                            tone: "threat",
                        },
                        {
                            title: "Environmental",
                            blocks: [
                                {
                                    p: "Laser grids (alarm or damage), electrified floors, gas vents (tear gas, sleep gas, biotoxin), sprinklers, lockable doors and elevators. All Control Node devices: 1 NET Action each once you hold the node.",
                                },
                            ],
                            tone: "threat",
                        },
                        {
                            title: "Taking it over",
                            blocks: [
                                {
                                    list: ["Pathfinder to find the node", "Control vs node DV (breaks stealth)", "1 NET Action per device per use", "Each node once per turn; you lose them all on Jack Out"],
                                    ordered: true,
                                },
                            ],
                            tone: "ok",
                        },
                    ],
                },
            ],
            source: "Core Rulebook p. 213; Interface RED vol. 1 \"All About Drones\"",
        },
    ],
    sources: [
        "Cyberpunk RED Core Rulebook, pp. 195–213 (netrunning, programs, Black ICE, hardware, NET defences)",
        "Interface RED vol. 3: Midnight with the Upload (decks, hardware), Elflines Online (Magic Sword, Vortal)",
        "Interface RED vol. 1: All About Drones, Single Shot Pack architectures",
        "Going Quiet, free RTG DLC, July 2025 (stealth netrunning)",
        "Edgerunners Mission Kit, pp. 15–17 (quickhacking), 25–27 (2070s Role Tweaks, quickhacking with the Core rules), 35–36 (Ex-Disk, Neuroport, Cyberdeck Port, Self-ICE), quickhacking reference sheet",
    ],
};
