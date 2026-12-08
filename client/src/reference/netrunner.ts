import { itemBlock } from './from-compendium';
import { netCrafting } from './net-crafting';
import type { RefContent } from './types';

// Converted from the table's Netrunner quick reference. Program, Black ICE, Demon, deck and hardware
// tables come from the compendium (src/shared/compendium), so both always agree.
const byCost = (a: { cost?: number }, b: { cost?: number }) => (a.cost ?? 0) - (b.cost ?? 0);

export const netrunner: RefContent = {
    eyebrow: "Cyberpunk RED · Netrunning",
    blurb: "Every NET Action, roll and counter in one place: Core Rulebook netrunning with the FAQ rulings, programs, Black ICE, Demons, decks and hardware, NET security and its prices, Interface RED vol. 3 decks, the Going Quiet stealth rules, Mission Kit quickhacking, and the Netrunner's lifepath, starting kit and hustle.",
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
                {
                    p: "Every program, Black ICE and Demon: [the compendium](/compendium/programs). Every cyberdeck and piece of hardware: [the compendium](/compendium/hardware).",
                    muted: true,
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
                            ["Jack Out (safe)", "`none`", "While still in range. Programs leave with you, you lose all Control Nodes, and the Architecture resets once **every** Netrunner in it has jacked out (team netrunning, below). Leaving range, DeckKRASH or Giant force an **unsafe** Jack Out: you suffer the effect of every Black ICE you encountered and didn't derezz."],
                            ["Activate / Deactivate Program", "`none`", "1 NET Action each. Each loaded Program can be activated once per round. Attackers fire as part of activation and auto-deactivate. Restarting a derezzed Program takes 2 (deactivate + activate)."],
                            ["Attack with Attacker", "`Interface + ATK + 1d10` vs `DEF + 1d10`", "This is the Activate action for an Attacker. Hit: roll the Program's damage dice. ATK is never added to damage. Anti-Program Attackers only hit Programs/ICE; Anti-Personnel only hit Netrunners."],
                            ["Backdoor", "`Interface + 1d10` vs Password DV", "Break a Password. Retry as often as you like, 1 action each. Knowing the password = automatic. Worm +2. {warn|Mission Kit} In the 2070s it's renamed **Breach**, and Passwords are Passwalls."],
                            ["Cloak", "`Interface + 1d10`", "Hide your traces and any Virus. Your result becomes the Pathfinder DV to find them. Skip it and the next Netrunner learns everything you did. Eraser +2."],
                            ["Control", "`Interface + 1d10` vs Node DV", "Seize a Control Node (cameras, doors, turrets, drones…). Then 1 NET Action per device operated, from anywhere in the Architecture. Each node: once per turn. Wresting it from another Netrunner/Demon: DV = their Control check. Lost on Jack Out. **Always breaks stealth.**"],
                            ["Eye-Dee", "`Interface + 1d10` vs File DV", "Learn what a File is and what it's worth."],
                            ["Pathfinder", "`Interface + 1d10`", "See floors deep equal to your result, stopping at the first Password with a higher DV. Shows what's on each floor (not DVs) and shows ICE *without triggering it*. Also the Watcher's search roll vs stealth. See Ya +2."],
                            ["Slide", "`Interface + 1d10` vs `PER + 1d10`", "Escape one non-Demon Black ICE you're already fighting, to an adjacent floor (not past a Password). Once per turn. You can't Slide preemptively, only from ICE already in combat with you. The ICE stops chasing and lies in wait where you left it. Can't Slide from Demons. Skunk −2."],
                            ["Virus", "`Interface + 1d10` vs GM DV", "Lowest floor only. Up to 2 persistent changes within reason; the only way to change an Architecture after you leave. Big viruses take several NET Actions, spent over as many turns as needed, then one roll; fail and you spend them all again to retry. DV to remove = your check. Examples below."],
                            ["Zap", "`Interface + 1d10` vs `DEF + 1d10` (program) or `Interface + 1d10` (runner/Demon)", "1d6 to a Program's REZ or straight to a Netrunner's brain. No Program needed, always available."],
                            ["Scanner {warn|Meat Action}", "`Interface + 1d10`", "Find access points in the area. Higher = more, from further away; GM decides what you spot. **2070s (Mission Kit Role Tweaks): becomes a NET Action.**"],
                            ["Swap cyberdeck {warn|Meat Action}", "`none`", "You can only be plugged into one deck at a time."],
                            ["Extinguish deck fire {warn|Meat Action}", "`none`", "Hellhound/Hellbolt fire deals 2 HP per turn until put out (unless Insulated Wiring)."],
                        ],
                    },
                },
                { h3: "Virus examples" },
                {
                    table: {
                        head: ["The Virus", "DV", "NET Actions"],
                        rows: [
                            ["Changes the icon of every Asp in the Architecture (cosmetic)", "6", "1"],
                            ["Shuts down one particular Black ICE in the Architecture until the Virus is destroyed", "10", "2"],
                            ["Makes one Control Node malfunction until the Virus is destroyed", "10", "2"],
                            ["Changes every Password in the Architecture every 5 minutes", "12", "9"],
                            ["Permanently deletes every Black ICE installed in the Architecture", "12", "10"],
                            ["Lasting damage to the Architecture: permanently halves its number of floors", "12", "10"],
                        ],
                        num: [1, 2],
                    },
                },
                { p: "The GM sets the DV and NET Actions for anything else you describe.", muted: true },
                { h3: "Jacking in, practically {pill|FAQ}" },
                {
                    cards: [
                        {
                            title: "Access points",
                            blocks: [
                                {
                                    p: "Wherever someone uses the Architecture in the real world: a computer, an electrical panel, the printer, a ceiling turret, an elevator's stun panel, the climate unit on the roof. Anything a Control Node runs is likely one; Scanner finds them. Your cables go into your deck, and the deck links **wirelessly** to the access point: stay within 6 m, and a wall between you breaks the link.",
                                },
                            ],
                        },
                        {
                            title: "Team netrunning",
                            tone: "ok",
                            blocks: [
                                {
                                    p: "An Architecture resets only once **every** Netrunner has jacked out, so a second Netrunner can hold your place. Exception: an enemy Netrunner who controls the lowest floor may have administrator privileges and can reset it while they're the only one left inside.",
                                },
                            ],
                        },
                        {
                            title: "What can't be netrun",
                            tone: "threat",
                            blocks: [
                                {
                                    p: "Plenty of electronics have no NET Architecture: analog devices (most toasters), and things that run entirely on the CitiNet and memory chips, like **Agents and video cameras**. Counter them with Electronics/Security Tech, not Interface. Cyberware isn't netrun either; it's Cybertech's business (2070s Neuroport [quickhacking](#quickhack) is the exception). Getting data off an Agent takes physical access and its password, an Electronics/Security Tech check at a GM-set DV (like jailbreaking a phone), or talking the owner round; a [Crunch Whistle](/compendium/hardware/crunch-whistle) adds your Interface to that check.",
                                },
                            ],
                        },
                    ],
                },
                { h3: "Required kit" },
                {
                    table: {
                        head: ["Item", "Type", "Why"],
                        rows: [
                            ["[Neural Link](/compendium/cyberware/neural-link)", "Cyberware", "Needed for Interface Plugs. (2070s: Neuroport replaces it.)"],
                            ["[Interface Plugs](/compendium/cyberware/interface-plugs)", "Cyberware", "Needed to connect to a Cyberdeck. (2070s: the Neuroport's Personal Link.)"],
                            ["[Neuroport Cyberdeck Port](/compendium/cyberware/neuroport-cyberdeck-port) {warn|Mission Kit}", "Cyberware", "Optional: the deck plugs into your neck, no cable. Range 20 m to normal Architectures, 50 m to Neuroports. See [Cyberdecks & hardware](#decks)."],
                            ["[Cyberdeck](/compendium/hardware/cyberdeck)", "Gear", "Holds Programs and Hardware. Poor 5 slots / 100eb, Standard 7 / 500eb, Excellent 9 / 1,000eb. [Every deck](#decks)."],
                            ["[Virtuality Goggles](/compendium/gear/virtuality-goggles)", "Gear", "Without them you are effectively Unconscious in meatspace while jacked in."],
                        ],
                    },
                },
            ],
            source: "Core Rulebook pp. 199–201; FAQ v1.3 pp. 8–9 (access points, team netrunning, what can't be netrun); Core p. 209",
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
                {
                    p: "Six ready-made Architectures, from a drone rig to a vault: [Ready-made NET Architectures](/reference/gm#sample-architectures). Rolling up your own: [Building a NET Architecture](/reference/gm#net-architecture).",
                    muted: true,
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
                                    p: "2 slots each, non-Demon only. Activate (1 NET Action) to lie in wait on your floor (not in combat) or to attack a target now: it enters Initiative at the top (one above the current highest) and attacks that target once every turn until Derezzed, Destroyed or Slid away from. It does only the one thing it was coded for. Retarget = deactivate + activate. GM plays it.",
                                },
                            ],
                        },
                        {
                            title: "Black ICE lying in wait {pill|FAQ}",
                            tone: "note",
                            blocks: [
                                {
                                    p: "**Anti-Personnel** ICE is triggered only by an enemy Netrunner coming to its floor. **Anti-Program** ICE is triggered by any enemy Program arriving: enemy Black ICE, or an enemy Netrunner's rezzed non-Black-ICE Programs. Walk in with **no Programs rezzed** and Anti-Program ICE lying in wait ignores you (once it's chasing you, it keeps chasing). Your own Anti-Program ICE lying in wait fights enemy Black ICE that reaches its floor.",
                                },
                            ],
                        },
                    ],
                },
                { h3: "Netrunner vs Netrunner" },
                {
                    p: "Both of you act on normal Initiative with your own NET Actions. Attacks on each other use Anti-Personnel Attackers (`Interface + ATK + 1d10` vs `Interface + 1d10`) or Zap. Brain damage (from Zap, Attackers and Black ICE) goes straight to HP, isn't reduced by worn or implanted armour, and **can't cause a Critical Injury**; the Armor Program reduces it by 4. Flak zeroes the ATK of their non-Black-ICE Attackers. A SysOp in their own Architecture passes Passwords freely and can use its Control Nodes and reset the system.",
                },
            ],
            source: "Core Rulebook pp. 204–208; FAQ v1.3 p. 9 (Black ICE lying in wait)",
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
                            ["Re-establish", "Jack Out, Quietly Jack In again", "As above; the GM may apply a penalty (hiding again from a Netrunner who spotted you seconds ago is harder)", "Alarms already raised stay raised."],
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
                                    p: "Taking a Control Node, always. Directly interacting with Black ICE or a Watcher (attacking it, say), always. Losing any of the checks above. Once broken, every Watcher knows you're there and all ICE behaves normally.",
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
                                    p: "Unprotected target: Jack In, then Quickhack: two NET Actions, everything an Interface 1–3 Netrunner gets ([NET Actions per turn](#turn)). Each Self-ICE adds a Breach before the hack lands, so a 3-Self-ICE target needs 5 NET Actions: three turns at Interface 1–3, two at Interface 4–6.",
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
                    p: "Installing or removing a Program takes 1 hour. Copies stack unless noted. REZ is the Program's HP; ATK adds to your hit roll; DEF adds to its roll when Anti-Program ICE targets it. Boosters and Defenders work while rezzed; Attackers fire as you activate them, then deactivate.",
                },
                { h3: "Boosters" },
                itemBlock("programs", { filter: (e) => e.category === "Booster", columns: ["ATK", "DEF", "REZ"] }),
                { h3: "Defenders" },
                itemBlock("programs", { filter: (e) => e.category === "Defender", columns: ["ATK", "DEF", "REZ"] }),
                { h3: "Anti-Program Attackers {pill|hit Programs and ICE}" },
                itemBlock("programs", { filter: (e) => e.category === "Anti-Program Attacker", columns: ["ATK", "DEF", "REZ"] }),
                { h3: "Anti-Personnel Attackers {ice|hit Netrunners}" },
                itemBlock("programs", { filter: (e) => e.category === "Anti-Personnel Attacker", columns: ["ATK", "DEF", "REZ"] }),
                { h3: "Expansion programs {pill|Elflines}" },
                {
                    table: {
                        head: ["Program", "Class", "ATK", "DEF", "REZ", "Cost", "Effect"],
                        rows: [
                            ["Magic Sword {pill|Elflines}", "Anti-Program", "2", "0", "0", "100eb", "As Sword with ATK 2."],
                            ["Vortal {pill|Elflines}", "Anti-Personnel", "1", "0", "0", "50eb", "Target −2 INT for 1 hour, non-stacking."],
                        ],
                        num: [2, 3, 4],
                    },
                },
            ],
            source: "Core Rulebook pp. 201–204; Night Market Index pp. 41–42 (prices); Elflines Online for the two expansion rows",
        },
        {
            id: "decks",
            title: "Cyberdecks & hardware",
            blocks: [
                { p: "Hardware takes slots like Programs but is passive, no activation needed. 1 slot unless noted. 1 hour to install or remove." },
                { h3: "Hardware" },
                itemBlock("hardware", { filter: (e) => e.category === "Hardware", columns: ["Slots"] }),
                { h3: "Add-ons and accessories" },
                itemBlock("hardware", { filter: (e) => e.category === "Invented Tech upgrade" || e.category === "Netrunning accessory", columns: [] }),
                { p: "Who fits the Invented Tech upgrades, and how: [Invented Tech upgrades](/reference/tech#invented-upgrades).", muted: true },
                { h3: "Deck upgrades" },
                {
                    table: {
                        head: ["Upgrade", "Cost", "Effect"],
                        rows: [
                            ["[Bodyweight Suit](/compendium/armor/bodyweight-suit)", "1,000eb", "SP11 head and body armour with deck storage; +1 Hardware-only slot."],
                            ["[Cyberdeck in Cyberarm](/compendium/cyberware/integrated-cyberdeck)", "500eb", "+1 Program/Hardware slot. Needs a Cyberarm (3 option slots, 3 (1d6) Humanity Loss). Can't be removed without breaking it; its Programs and Hardware survive."],
                            ["[Integrated Cyberdeck Upgrade](/compendium/cyberware/integrated-cyberdeck-upgrade) {pill|BC}", "500eb", "+1 Program/Hardware slot for the Cyberdeck in the same Cyberarm; 1 option slot, 7 (2d6) Humanity Loss. Can be installed more than once."],
                            ["[Neuroport Cyberdeck Port](/compendium/cyberware/neuroport-cyberdeck-port) {warn|Mission Kit}", "100eb", "Neuralware, needs a Neuroport; Hospital install, 3 (1d6) Humanity Loss. Slot a Port-version deck (same price as the usual kind, but it takes no Hardware) into your neck as an Action. Range 20 m to normal Architectures, 50 m to Neuroports; walls still block. Uses the Hardware in your Bodyweight Suit. One Port, one deck at a time."],
                            ["[Ex-Disk](/compendium/cyberware/ex-disk) {warn|Mission Kit}", "1,000eb", "Neuralware, needs a Cyberdeck Port; Hospital install, 3 (1d6) Humanity Loss. Each one is a Hardware-only slot for the deck in your Port. With two or more: +1 NET Action every turn while your Personal Link is physically plugged into an access point."],
                        ],
                    },
                },
                { h3: "Cyberdecks" },
                itemBlock("hardware", { filter: (e) => e.category === "Cyberdeck" && e.sources[0].book !== "ir3", columns: ["Slots"] }),
                { h3: "Specialist decks {pill|IR3}" },
                {
                    p: "P = Program-only slot, H = Hardware-only, otherwise either. Bodyweight Suit and Cyberarm bonus slots inherit the deck's restrictions.",
                },
                itemBlock("hardware", { filter: (e) => e.category === "Cyberdeck" && e.sources[0].book === "ir3", columns: ["Slots"] }),
            ],
            source: "Core Rulebook pp. 207–208, 353, 364; Interface RED vol. 3, \"Midnight with the Upload\" pp. 37–43; Black Chrome p. 19; Edgerunners Mission Kit pp. 35–36 (Ex-Disk, Neuroport Cyberdeck Port, Port decks); Invented Tech Upgrades pp. 6–7; Solo of Fortune 2045 pp. 29, 101; Tales of the RED: Hope Reborn p. 179",
        },
        {
            id: "ice",
            title: "Black ICE & Demons",
            blocks: [
                {
                    p: "PER: Slide against it. SPD: Speed Check on encounter. ATK: its attack roll vs your Interface. DEF: your attack roll must beat it. REZ: hit points. Cost is what you pay to run it on your own deck (2 slots) or to put it in an Architecture.",
                },
                { h3: "Anti-Personnel {ice|hits you}" },
                itemBlock("programs", { filter: (e) => e.category === "Anti-Personnel Black ICE", columns: ["PER", "SPD", "ATK", "DEF", "REZ"], sort: byCost }),
                { h3: "Anti-Program {ice|destroys programs}" },
                itemBlock("programs", { filter: (e) => e.category === "Anti-Program Black ICE", columns: ["PER", "SPD", "ATK", "DEF", "REZ"], sort: byCost }),
                {
                    p: "Anti-Program ICE attacks roll ATK + 1d10 vs the Program's DEF + 1d10, and once it's chasing you it keeps hunting you even with nothing rezzed. Lying in wait, it ignores a Netrunner with no Programs rezzed ([Black ICE lying in wait](#combat)).",
                    muted: true,
                },
                { h3: "Demons {ice|run the building}" },
                itemBlock("programs", { filter: (e) => e.category === "Demon", columns: ["REZ"], sort: byCost }),
                {
                    cards: [
                        {
                            title: "What a Demon does",
                            blocks: [
                                {
                                    p: "Only Zap and Control; it can't run Programs or Black ICE. Aware of the whole Architecture, ignores Passwords, always knows when you Jack In (unless you're stealthed), and automatically wins any Speed contest against a Program. It enters Initiative **at the top** when one of its Observation Cameras spots an intruder or a Netrunner enters its Architecture. On its turn it works its Control Node defences (turrets, drones) on your crew first and Zaps you with leftover actions. Meatspace attacks roll `Combat # + 1d10`.",
                                },
                            ],
                            tone: "threat",
                        },
                        {
                            title: "It only follows triggers",
                            blocks: [
                                {
                                    p: "A Demon acts on set conditions (\"attack anyone entering this room without badge X\"), nothing more: the wrong badge on the right person makes them an intruder, the right badge on an intruder gets them ignored. It can hold several Control Nodes, but each node still works only once per turn.",
                                },
                            ],
                            tone: "note",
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
                {
                    p: "{pill|Elflines} An ELO boss that can reach into real Architectures from a RUSH REVOLUTION headset, Miasmatasm: [Elflines Online on Gear](/reference/gear#elflines).",
                    muted: true,
                },
            ],
            source: "Core Rulebook pp. 204–212, 218; Night Market Index pp. 41–42",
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
                            ["Enemy Attacker Program", "`Interface + ATK + 1d10`", "`Interface + 1d10`", "Flak (their ATK → 0); Shield stops the first hit's brain damage; Armor; Insulated Wiring vs Hellbolt; KRASH Barrier vs DeckKRASH; Hardened Circuitry; Backup Drive vs Poison Flatline."],
                            ["Enemy Black ICE from their deck", "As the ICE", "As the ICE", "Same counters as architecture ICE. Their Anti-Program ICE still only hits Programs."],
                            ["Watcher searching for you (stealth)", "`Interface + Pathfinder bonus + 1d10`", "`Interface + Cloak bonus + 1d10`", "Eraser; Swifty Clean doesn't apply (that's the Cloak action); don't touch Control Nodes; be quick."],
                            ["Someone wresting your Control Node", "`Interface + 1d10` vs DV", "DV = your Control check", "Roll high on Control; re-take it the same way."],
                            ["Someone finding your Virus / traces", "Pathfinder vs DV", "DV = your Cloak check", "Eraser; Swifty Clean (best of two). DV to remove the Virus = your Virus check."],
                            ["Being pulled out of range", "—", "—", "Unsafe Jack Out, all un-derezzed ICE effects. Crew guards your body; Range Upgrade; Kirama Entry and Advanced decks make unsafe count as safe."],
                            ["Deck stolen", "DV17 Electronics/Security Tech", "—", "DNA Lock."],
                            ["Your vehicle being quickhacked (homebrew)", "`Interface + 1d10` vs DV 6 (+2 per Drive-ICE)", "—", "Drive-ICE; manual system reboot ejects the runner and clears hacks."],
                            ["Being quickhacked (2070s)", "`Interface + 1d10`", "`WILL + 1d10`", "Base firewall (DV6, only vs Interface 1–2); Self-ICE Passwalls (DV 6/8/10); Black ICE on a deck you're connected to; Eject with WILL + Concentration; no Neuroport = immune."],
                            ["Your crew vs a Demon's turrets/drones", "`Combat # + 1d10`", "Normal Evasion / armour", "You seize the Control Node; they shoot the turret (Combat Number 14, 25 HP, can't dodge)."],
                            ["Your crew vs an uncontrolled emplaced or environmental defence", "`Combat # + 1d10`, or its fixed effect", "Evasion, or the check it calls for", "Counter it first with Electronics/Security Tech (DV9–21); gas filters stop a Blood Swarm; Perception DV17 spots environmental ones. [Security](#security)."],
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
                    p: "Three kinds of defence, each on its own Control Node. Default trigger for most: someone comes in without the proper pass or badge. Prices are the Core's, set by the DV to counter the defence: DV9 500eb, DV13 1,000eb, DV17 5,000eb, DV21 10,000eb, sold only at a Night Market with Personal Electronics run by a Fixer of Rank 4+. The buyer needs a way for it to tell friend from foe, and maybe a Demon to run the nodes.",
                },
                {
                    cards: [
                        {
                            title: "Countering one",
                            tone: "ok",
                            blocks: [
                                {
                                    p: "While no Demon or Netrunner controls it, any defence can be **countered** with Electronics/Security Tech (DV and time below). Once countered, anyone with an Agent within 6 m of one of the Architecture's access points can control it with an Action, like the Control ability. A Netrunner controlling a defence attacks (and, for drones, dodges) with their own Skills, as if holding the weapon.",
                                },
                            ],
                        },
                        {
                            title: "Taking it over from the NET",
                            tone: "ok",
                            blocks: [
                                {
                                    list: ["Pathfinder to find the node", "Control vs node DV (breaks stealth)", "1 NET Action per device per use", "Each node once per turn; you lose them all on Jack Out"],
                                    ordered: true,
                                },
                            ],
                        },
                        {
                            title: "Active defences (drones)",
                            tone: "threat",
                            blocks: [
                                {
                                    p: "Small robots that chase a target up to the perimeter of the site. Uncontrolled ones stay running only while a Demon holds their Control Node, unless a Netrunner runs them by hand. Stats: [Drones](/reference/vehicles#drones) and [the compendium](/compendium/drones). Interface RED vol. 1 adds the Savannah Eagle and Panther; its personal drones run off an Agent and need no Architecture.",
                                },
                            ],
                        },
                    ],
                },
                { h3: "Emplaced defences" },
                { p: "Fixed in place and need no Demon or Netrunner: left alone they attack with `Combat Number + 1d10`. They can't dodge." },
                {
                    table: {
                        head: ["Defence", "What it does", "Data", "Counter", "Cost"],
                        rows: [
                            ["Automated Blood Swarm", "A red fog of nanites. Everyone meat in the area: `DV15 Resist Torture/Drugs` or **3d6 straight to HP**, armour not ablated. Anything that filters gas (Anti-Smog Mask, Nasal Filters) blocks it.", "One attack on every target; covers the defended area", "DV21, 5 min", "10,000eb"],
                            ["Automated Melee Weapon", "A Very Heavy Melee Weapon striking from a corner (industrial water cutter, spinning monowire). Keeps attacking until every target is dead or out of reach, or shows the badge.", "Combat Number 14, 25 HP", "DV17, 5 min", "5,000eb"],
                            ["Automated Turret", "Usually in the ceiling; most ranged weapons fit. Typically one of: Assault Rifle (25 basic), Flamethrower (4 incendiary shells), Dartgun (8 poison arrows), Very Heavy Pistol (8 armour-piercing), Heavy SMG (40 basic). Fires until the target is dead, out of range or shows the badge.", "Combat Number 14, 25 HP", "DV17, 5 min", "5,000eb"],
                        ],
                    },
                },
                { h3: "Environmental defences" },
                {
                    p: "Built into floors, walls and ceilings, and always automatic: even a Demon or Netrunner holding the node can only switch one **on or off**, and it fires exactly on its trigger. With no Demon, switching them on at night is somebody's job. Spotting one: `Perception DV17`.",
                },
                {
                    table: {
                        head: ["Defence", "What it does", "Trigger", "HP", "Counter", "Cost"],
                        rows: [
                            ["Observation Cameras", "See in low light, infrared and UV; report to a Demon or the guards. One covers a room or corridor.", "Someone enters the room", "5", "DV9, 1 min", "500eb"],
                            ["Tanglefoot Flooring", "Nanowire in the carpet wraps the legs: **MOVE −1d6** until the carpet is destroyed or they get off it.", "Stepping on the carpet", "20", "DV13, 1 min", "1,000eb"],
                            ["Electrical Flooring", "**6d6** to the body, armour applies but isn't ablated; again at the end of each of their turns until they get off.", "Stepping onto the grid", "20", "DV13, 1 min", "1,000eb"],
                            ["Laser Grid", "Touching a laser = hit in the body by a Very Heavy Melee Weapon. Once seen, cross it with `DV17 Contortionist` (fail: touch one).", "Entering the area, or moving 2 m inside it", "–", "DV17, 5 min", "5,000eb"],
                            ["Tip-floor", "Drops them into a pit: `DV15 Athletics` to save themselves (no check with a Grapple Hand or Grapple Gun to hand). The pit may hold nanowire or spikes: **6d6** to the body, armour applies.", "Stepping on the tip-floor", "–", "DV13, 1 min", "1,000eb"],
                            ["Goop", "Sprayed goo glues feet and legs: **MOVE −2d6** until the goop is destroyed or they leave the area.", "Stepping into the spray area", "10", "DV13, 1 min", "1,000eb"],
                            ["Ceiling/Wall Punchers", "Steel rods slam down or out: **6d6** to the body, armour applies.", "Stepping onto the grid", "20", "DV13, 5 min", "1,000eb"],
                            ["Slip-floor", "A slick spray: anyone taking a Move Action there makes `DV15 Athletics` or falls Prone.", "Stepping into the spray area", "10", "DV13, 1 min", "1,000eb"],
                            ["Stun Panels", "Disguised as art or whiteboards. Light and sound over a 10 × 10 m square centred on the panel: `DV15 Resist Torture/Drugs` or Damaged Eye and Damaged Ear for a minute (no bonus damage).", "Coming within 2 m of a panel", "5", "DV13, 1 min", "1,000eb"],
                            ["Sleep Gas Elevator", "Seals the space; the trap goes to the top of Initiative and on its turn everyone inside makes `DV13 Resist Torture/Drugs` or falls Unconscious (until damaged or woken with someone's Action). Beat it by taking it to 0 HP before everyone drops, or disarm it.", "Stepping into the enclosed space", "60", "DV17, 5 min", "5,000eb"],
                        ],
                        num: [3],
                    },
                },
                {
                    p: "Other Control Node devices (sprinklers, lockable doors, elevators, alarms) are 1 NET Action each once you hold the node. Buying the Architecture itself, Passwords, Files, Black ICE and Demons: [Core prices on the GM page](/reference/gm#home-security-core).",
                    muted: true,
                },
            ],
            source: "Core Rulebook pp. 212–218, 373–375; Night Market Index p. 43; Interface RED vol. 1 \"All About Drones\"",
        },
        {
            id: "hustle",
            title: "The Netrunner hustle",
            blocks: [
                { p: "With a full seven days free, hustle: roll `1d6` and take the pay for your Interface Rank." },
                {
                    table: {
                        head: ["1d6", "That week", "Rank 1–4", "Rank 5–7", "Rank 8–10"],
                        rows: [
                            ["1", "Cracked a small system and sold the data.", "100eb", "200eb", "500eb"],
                            ["2", "Cracked a major Corp system and sold the data.", "200eb", "300eb", "600eb"],
                            ["3", "Got sidetracked and hacked nothing.", "0eb", "100eb", "300eb"],
                            ["4", "Found a valuable data cache in an abandoned system and sold it.", "200eb", "300eb", "600eb"],
                            ["5", "Ransomwared a major system and got paid to remove it.", "200eb", "300eb", "600eb"],
                            ["6", "Sabotaged a major system for a faceless client.", "200eb", "300eb", "600eb"],
                        ],
                        num: [0, 2, 3, 4],
                    },
                },
                { p: "What everyone else earns, and the rules for it: [The hustle](/reference/living#hustle).", muted: true },
            ],
            source: "Core Rulebook pp. 381–382",
        },
        {
            id: "lifepath",
            title: "Netrunner lifepath",
            blocks: [
                { p: "Roll `1d6` on each, or choose. Decide first whether you've **got a partner** or **work alone**; only roll the partner row if you have one." },
                {
                    table: {
                        head: ["Question", "1", "2", "3", "4", "5", "6"],
                        rows: [
                            ["Kind of runner", "Freelancer, hacks for hire", "Corporate \"clone runner\" hacking for the Man", "Hacktivist cracking systems to expose bad guys", "Cracks systems for the fun of it", "Part of a regular team of freelancers", "Hacks for a Media, politico or Lawman as needed"],
                            ["Workspace", "Screens everywhere", "Looks better in Virtuality, you swear", "A filthy bed covered in wires", "Corporate, modular, utilitarian", "Minimalist, clean, organized", "It's taken over your whole living space"],
                            ["Partner", "Family member", "Old friend", "Possibly a romantic partner too", "Secret partner who might be a rogue AI. Might.", "Secret partner with mob or gang connections", "Secret partner with Corporate connections"],
                            ["Other clients", "Local Fixers who send you clients", "Local gangers who also guard your work area while you sweep for NET threats", "Corporate Execs, for \"black project\" work", "Local Solos and combat types keeping their own systems secure", "Local Nomads and Fixers keeping family systems secure", "You work for yourself, selling whatever data you find"],
                            ["Where you get Programs", "Digging in abandoned City Zones", "Stealing them from Netrunners you brain-burn", "A local Fixer, in exchange for hack work", "Corporate Execs, in exchange for your services", "Backdoors into a few Corporate warehouses", "Night Markets, whenever you can"],
                            ["Who's gunning for you", "Maybe a rogue AI or a NET Ghost", "Rival Netrunners who just don't like you", "Corporates who want you working for them alone", "Lawmen who see you as an illegal \"black hat\"", "Old clients who think you screwed them", "A Fixer or client who wants you exclusively"],
                        ],
                    },
                },
            ],
            source: "Core Rulebook pp. 56–57",
        },
        {
            id: "starting",
            title: "Starting out {pill|Streetrat · Edgerunner}",
            blocks: [
                {
                    p: "**Streetrat**: roll `1d10` once and copy that whole row of STATs, in order, and take the Skill levels below. **Edgerunner**: roll `1d10` separately for each STAT and take that STAT from the row rolled; take the same 20 Skills but spread **86 points** over them yourself, each from 2 to 6, ×2 Skills costing double. Both start at Interface 4 with your Cultural Origin language at 4, and get the kit below plus **500eb**.",
                },
                {
                    table: {
                        head: ["1d10", "INT", "REF", "DEX", "TECH", "COOL", "WILL", "LUCK", "MOVE", "BODY", "EMP"],
                        rows: [
                            ["1", "5", "8", "7", "7", "7", "4", "8", "7", "7", "4"],
                            ["2", "5", "6", "7", "5", "8", "3", "8", "7", "5", "5"],
                            ["3", "5", "6", "8", "6", "6", "4", "7", "6", "7", "4"],
                            ["4", "5", "7", "7", "7", "7", "5", "8", "6", "5", "5"],
                            ["5", "5", "8", "8", "5", "7", "3", "7", "5", "5", "6"],
                            ["6", "6", "6", "6", "7", "8", "4", "7", "7", "6", "6"],
                            ["7", "6", "6", "6", "7", "6", "5", "7", "7", "7", "6"],
                            ["8", "5", "7", "8", "6", "8", "4", "8", "5", "7", "4"],
                            ["9", "7", "6", "7", "7", "6", "3", "6", "5", "6", "5"],
                            ["10", "7", "8", "6", "6", "6", "4", "7", "7", "5", "6"],
                        ],
                        num: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                    },
                },
                {
                    list: [
                        "**Skills, Streetrat levels**. **6**: Education, Evasion, Stealth, Basic Tech, Conceal/Reveal Object, Cryptography, Cybertech, Electronics/Security Tech (×2), Handgun, Library Search. **2**: Athletics, Brawling, Concentration, Conversation, First Aid, Human Perception, Language (Streetslang), Local Expert (Your Home), Perception, Persuasion.",
                        "**Weapons and armour**: [Very Heavy Pistol](/compendium/weapons/very-heavy-pistol), 30 Basic VH Pistol rounds, [Light Armorjack](/compendium/armor/light-armorjack) body and head (SP11).",
                        "**Cyberware**: [Interface Plugs](/compendium/cyberware/interface-plugs), [Neural Link](/compendium/cyberware/neural-link), [Shift Tacts](/compendium/cyberware/shift-tacts). **14 Humanity Loss** already worked out: −2 EMP from the row you rolled.",
                        "**Outfit**: Agent, Cyberdeck (7 slots), Virtuality Goggles, and the Programs Armor, Sword, See Ya or Eraser, Sword or Vrizzbolt, Worm or Sword; fashion with it: [starting gear and fashion](/reference/gear#outfit).",
                    ],
                },
                { p: "Complete Package instead: buy your STATs, put 86 Skill points anywhere (Basic Skills at least 2, none over 6) and buy everything from 2,550eb, plus 800eb for fashion. {warn|Mission Kit} In the 2070s you connect through a [Neuroport](/reference/cyberware#neuroport).", muted: true },
            ],
            source: "Core Rulebook pp. 41–42, 73–74, 77, 86–88, 98, 103, 117",
        },
    ],
    sources: [
        "Cyberpunk RED Core Rulebook, pp. 195–218 (netrunning, programs, Black ICE, Demons, hardware, NET defences and their prices)",
        "Cyberpunk RED Core Rulebook, pp. 56–57 (Netrunner lifepath), 41–42, 73–74, 77, 86–88, 98, 103, 117 (Streetrat and Edgerunner templates), 353, 364 (cyberdecks), 373–375 (security price list), 381–382 (the Hustle)",
        "Cyberpunk RED Core Rulebook FAQ v1.3, pp. 8–9 (access points, team netrunning, what can't be netrun, Black ICE lying in wait)",
        "Night Market Index, pp. 40–43 (program, hardware and security prices)",
        "Interface RED vol. 3: Midnight with the Upload (decks, hardware), Elflines Online (Magic Sword, Vortal)",
        "Interface RED vol. 1: All About Drones",
        "Black Chrome p. 19 (Integrated Cyberdeck Upgrade); Solo of Fortune 2045 pp. 29, 101 (Crunch Whistle, Zetatech CyberConductor); Tales of the RED: Hope Reborn p. 179 (Crunch Whistle); Invented Tech Upgrades, free RTG DLC, pp. 6–7",
        "Going Quiet, free RTG DLC, July 2025 (stealth netrunning)",
        "Edgerunners Mission Kit, pp. 15–17 (quickhacking), 25–27 (2070s Role Tweaks, quickhacking with the Core rules), 35–36 (Ex-Disk, Neuroport, Cyberdeck Port, Port decks, Self-ICE), quickhacking reference sheet",
    ],
};
