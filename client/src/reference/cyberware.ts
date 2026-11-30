import type { RefPage } from './types';

const HEAD = ["Cyberware", "Install", "HL", "Cost", "Slots · needs", "Effect"];

export const cyberware: RefPage = {
    slug: "cyberware",
    title: "Cyberware",
    eyebrow: "Cyberpunk RED · Chrome",
    blurb: "Every piece of cyberware you can buy, by type: install, Humanity Loss, cost, slots and what it does. Plus option slots, installation, Humanity and maximum Humanity, EMP and damage, removing chrome, full-body conversions and Bioexotics. Core Rulebook, the Edgerunners Mission Kit (Neuroport and 2070s chrome), Black Chrome (cyberfingers, linear frames) and Interface RED.",
    sections: [
        {
            id: "basics",
            title: "How cyberware works",
            source: "Core Rulebook pp. 110–111, 220, 226, 338, 358; FAQ v1.3 p. 6",
            blocks: [
                {
                    cards: [
                        {
                            title: "Foundations and option slots",
                            blocks: [
                                { p: "Most types have a **foundational** piece you need first, which has **Option Slots** for that type's options: Neural Link (5), Cybereye (3 each), Cyberaudio Suite (3), Cyberarm (4), Cyberleg (3)." },
                                { p: "2070s {warn|Mission Kit}: the [Neuroport](#neuroport) is the Neural Link (5 slots) and comes before everything else." },
                                { p: "Fashionware, Internal Body and External Body have no foundation, but each type holds at most **7 slots** of cyberware. The 7s are separate per type (FAQ)." },
                                { p: "An option takes **1 slot** unless its entry says otherwise. Chipware sits in a Chipware Socket, not a Neural Link slot." },
                            ],
                        },
                        {
                            title: "Paired and stacking",
                            blocks: [
                                { p: "**Paired** options (some cybereye and most cyberleg options) must be bought twice and installed in two different eyes or legs to work. Pay the cost and Humanity Loss for each." },
                                { p: "Installing the same cyberware twice gives no extra benefit unless its entry says it stacks." },
                            ],
                        },
                        {
                            title: "Meat arms and legs",
                            blocks: [
                                { p: "Options marked **meat arm OK** (or meat leg OK) can go into a flesh limb as the **only** piece of cyberware in it. A Standard Hand or Foot doesn't count toward that one." },
                            ],
                        },
                        {
                            title: "Buying it",
                            blocks: [
                                { p: "Installation surgery is included in the price, at character generation too. A Night Market seller sends you to their ripperdoc for a free install." },
                                { p: "You can buy anything 100eb (Premium) or less without a Fixer (FAQ). Pricier chrome comes through a Fixer or a Night Market. See [Fixer](/reference/fixer)." },
                                { p: "Upgrades can be added to old hardware later for the cost of the new part." },
                            ],
                        },
                        {
                            title: "You can't install it",
                            tone: "threat",
                            blocks: [
                                { list: ["While you have a Critical Injury related to it: get it Treated first.", "On yourself, unless its typical installation is **Mall**.", "Without its foundation or required piece (each row's Slots · needs column).", "Without a [Neuroport](#neuroport), if it isn't Medical-grade {warn|Mission Kit}."] },
                            ],
                        },
                    ],
                },
                { h3: "Where it goes in" },
                {
                    table: {
                        head: ["Install", "Where", "Surgery DV (Medtech)", "Hospital charge to install"],
                        rows: [
                            ["Mall", "Any mall or street-corner bio-mod shop. Like ear piercing.", "13", "100eb"],
                            ["Clinic", "A Medtech in a surgery clinic. Most ripperdocs.", "15", "500eb"],
                            ["Hospital", "Major surgery in a full hospital or the nearest equivalent; rare.", "17", "1,000eb"],
                        ],
                        num: [2, 3],
                    },
                },
                {
                    p: "Doing your own installs (privacy, found chrome): `TECH + Surgery + 1d10` vs the DV, 4 hours; failure destroys the cyberware and wastes 2 hours. Only a Medtech has the Surgery Skill. See [Installing cyberware](/reference/medtech#cyberware).",
                },
                { h3: "Reading the tables" },
                {
                    list: [
                        "**HL** is Humanity Loss: the fixed number is taken at character generation; after that you roll the dice in brackets. 1d6/2 means half a d6, rounded up (Black Chrome's cyberfingers say round down).",
                        "**Cost** is in eurobucks with its price category, which sets how hard it is to find. Where the two differ, the category is the one for availability.",
                        "Melee cyberweapons: Light 1d6 ROF 2, Medium 2d6 ROF 2, Heavy 3d6 ROF 2, Very Heavy 4d6 ROF 1. Concealed means concealed without a Check.",
                        "Rows tagged {warn|Mission Kit} come from the Edgerunners Mission Kit (the table's rules), {pill|BC} from Black Chrome, {pill|IR1} … {pill|IR5} from Interface RED volumes 1–5; untagged rows are Core Rulebook.",
                    ],
                },
                {
                    callout: "Broke? At character generation, with the GM's say-so and if the whole table agrees, signing up with the covert military, the Mob or a Corporation gets you 1,500eb of cyberware plus a free Neural Link. You belong to them now, with hostages, blackmail or sabotage chips to keep you in line (p. 118).",
                },
            ],
        },
        {
            id: "neuroport",
            title: "The Neuroport {warn|Mission Kit}",
            source: "Edgerunners Mission Kit Rule Book pp. 25–27 (The 2070s: Neuroports, Quickhacking Cyberware), 35–36 (Neuroport, Neuroport Cyberdeck Port, Self-ICE), 40 (rules reference); Edgerunner's Handbook pp. 8–9",
            blocks: [
                {
                    callout: "The rule in play: every character may take a **Neuroport** at character generation for **free, 0 Humanity Loss, no drop in maximum Humanity**. Any cyberware that isn't Medical-grade **needs a Neuroport first**; older chrome has been retrofitted to work with it.",
                },
                {
                    cards: [
                        {
                            title: "What's in it",
                            tone: "ok",
                            blocks: [
                                { list: ["**Neural Link** with its 5 Neuralware slots, none used by the rest of the package.", "**Holophone**: brain-controlled phone, talk, text, scheduling, limited CitiNet.", "**Biomonitor**, broadcasting to your HUD.", "**Virtu** (Virtuality): virtual presentations and sims; not braindance.", "**HUD** (Chyron), no cybereye needed: labels, transcripts, translation.", "**Two shard slots** (Chipware Sockets).", "**Personal Link** (Interface Plugs), usually a cord in the wrist."] },
                                { p: "None of it needs other cyberware or takes option slots anywhere." },
                            ],
                        },
                        {
                            title: "What it replaces",
                            blocks: [
                                { p: "A Core character would buy these one by one: Neural Link (500eb, 2d6), two Chipware Sockets (500eb, 2d6 each), Interface Plugs (500eb, 2d6), a Biomonitor (100eb) and, with a Cybereye, Chyron and Virtuality. The Neuroport is all of them in one piece." },
                                { p: "Bought later it's **1,000eb (V. Expensive), Hospital, HL 7 (2d6)**." },
                            ],
                        },
                        {
                            title: "The catch: quickhacks",
                            tone: "threat",
                            blocks: [
                                { p: "A Neuroport is a door. A Netrunner with a deck in a Neuroport Cyberdeck Port can Jack In to it from **50 m/yds** with line of sight and Quickhack your chrome. No Neuroport, no quickhacks." },
                                { p: "Its basic firewall stops Netrunners with Interface 1–2 unless they pass **DV6 Interface**; Interface 3+ walks through. Unprotected, it's one floor: the holophone Control Node (DV10)." },
                                { p: "Rules and quickhacks: [Netrunner: Quickhacking](/reference/netrunner#quickhack)." },
                            ],
                        },
                        {
                            title: "Hardening it",
                            tone: "ok",
                            blocks: [
                                { list: ["**Self-ICE** (up to 3): one Passwall each; all your Passwalls are DV6 with one, DV8 with two, DV10 with three. A hacker spends a NET Action to Breach each.", "Black ICE can't go in a Neuroport, but it borrows the Black ICE of any Cyberdeck you're connected to, as extra floors. You order the floors.", "A Netrunner is always Jacked In to their own Neuroport and can fight an intruder there; they can't be Jacked Out of it."] },
                            ],
                        },
                        {
                            title: "Plugged in by hand",
                            blocks: [
                                { p: "A Netrunner can Jack In with their Personal Link to someone unconscious, restrained, or willing: **+1 NET Action** per Turn and they skip Passwalls (not Black ICE). Either of you moving over 2 m/yds away, or the cord cut, forcibly Jacks them Out." },
                            ],
                        },
                    ],
                },
                {
                    p: "The Neuroport, Neuroport Cyberdeck Port, Self-ICE, Ex-Disk, Berserk Implant and David's Experimental Sandevistan are rows under [Neuralware](#neuralware); Gorilla Arm, Mantis Blade, Monowire and Projectile Launch System under [Cyberlimbs](#cyberlimbs). In 2045 play the GM can still allow them: someone had to invent them.",
                    muted: true,
                },
            ],
        },
        {
            id: "humanity",
            title: "Humanity Loss",
            source: "Core Rulebook pp. 80, 108–109, 111, 148, 226–232",
            blocks: [
                {
                    cards: [
                        {
                            title: "Humanity and EMP",
                            blocks: [
                                { p: "Humanity starts at **EMP × 10**. Every time Humanity Loss drops the tens digit, EMP drops to match (44 → 39 takes EMP 4 → 3)." },
                            ],
                        },
                        {
                            title: "Maximum Humanity",
                            tone: "threat",
                            blocks: [
                                { p: "Therapy can win Humanity back, but never above your maximum while the chrome is in you:" },
                                { list: ["Each piece of cyberware: **−2** maximum Humanity", "Each piece of borgware: **−4**", "Cyberware with 0 Humanity Loss: no effect", "Internal Linear Frame Omega counts as 2 borgware: **−8** {pill|IR3}"] },
                                { p: "Removing the cyberware is the only way to raise the maximum back. Therapy: [Medtech](/reference/medtech#therapy)." },
                            ],
                        },
                        {
                            title: "No Humanity Loss",
                            tone: "ok",
                            blocks: [
                                { list: ["A cloned replacement or **Medical-grade** cyberware for a lost or missing part: full function, no option slots, no Humanity Loss. Included with a hospital visit, or 50eb on its own.", "Medical implants with a therapeutic use.", "A [Neuroport](#neuroport) taken at character generation, which doesn't lower maximum Humanity either {warn|Mission Kit}.", "Standard Bodysculpting (therapeutic or cosmetic). Exotic Bodysculpting costs 4d6 Humanity ([Bioexotics](#exotics))."] },
                            ],
                        },
                        {
                            title: "Lowering it",
                            blocks: [
                                { p: "A Tech's **Upgrade** can lower the Humanity Loss of a non-borgware piece by 1d6, if its HL would be 2d6 or more. One upgrade per item. See [Tech](/reference/tech#upgrade)." },
                                { p: "In a full-body conversion you can always take the average HL instead of rolling {pill|IR3}." },
                            ],
                        },
                    ],
                },
                { h3: "Cyberpsychosis" },
                {
                    table: {
                        head: ["EMP", "What happens"],
                        rows: [
                            ["3+", "Fine."],
                            ["2", "Borderline dissociative disorder. Roleplay it."],
                            ["1", "Borderline cyberpsychosis: at least 3 Hare Psychopathy traits, strongly."],
                            ["0", "Cyberpsychosis: at least 5 traits."],
                            ["0 and negative Humanity", "Extreme cyberpsychosis: the GM plays your character until Humanity is positive again."],
                        ],
                        num: [0],
                    },
                },
                {
                    p: "Trauma takes Humanity too (1d6 to 2d6 by type). The full rules: [General: Humanity](/reference/general#humanity). Violent cyberpsychos get the Psycho Squad (C-SWAT, MAX-TAC).",
                    muted: true,
                },
            ],
        },
        {
            id: "damage",
            title: "EMP and damage",
            source: "Core Rulebook pp. 223, 345, 348, 367; FAQ v1.3 pp. 4–6; Interface RED vol. 3 p. 97; Black Chrome pp. 17, 19–20",
            blocks: [
                {
                    cards: [
                        {
                            title: "EMP: Microwaver and EMP grenades",
                            tone: "threat",
                            blocks: [
                                { p: "On a hit the target rolls a **DV15 Cybertech** Check. Fail: the GM picks **2** pieces of their cyberware or carried electronics, inoperable for **1 minute**." },
                                { p: "An inoperable cyberlimb works like a dismembered one, though it still hangs on." },
                                { p: "A shorted Implanted Linear Frame drops your BODY and Death Save back to normal until it works again; you keep the HP (FAQ)." },
                                { p: "A full-body conversion is shut down piece by piece, never all at once {pill|IR3}." },
                            ],
                        },
                        {
                            title: "Hardened against EMP",
                            tone: "ok",
                            blocks: [
                                { list: ["Hardened Shielding: a cyberlimb and its options", "Hardened Cybereye Casing: an eye and its options {pill|IR5} {pill|BC}", "Borgware Hardened Shielding: one chosen piece of borgware {pill|BC}", "Internal Body Cyberware Hardened Shielding: all your Internal Body cyberware {pill|BC}", "Sycust Cyberspine {pill|IR5}, Biosystem {pill|IR3}, Cyberchairs {pill|IR1}", "FBC EMP Coating soaks one EMP effect per installation {pill|IR3}"] },
                                { p: "These also ignore Non-Black ICE Program effects." },
                            ],
                        },
                        {
                            title: "Critical Injuries to cyberware",
                            blocks: [
                                { p: "A Critical Injury to a cyber part (cyberarm, cyberleg, cybereye, cyberaudio…) still applies its effect and Bonus Damage." },
                                { p: "**Cybertech** can Quick Fix or Treat it in place of First Aid, Paramedic or Surgery: same DV, same time." },
                                { p: "Broken cyberware is repaired with Cybertech ([Tech](/reference/tech#repair))." },
                            ],
                        },
                        {
                            title: "Cyberweapons",
                            blocks: [
                                { p: "Scratchers, Rippers, Wolvers, Slice 'N Dice, Big Knucks, Talon Foot, Cybersnake and Vampyres can't be bought in Poor or Excellent Quality; get a Tech to upgrade them." },
                                { p: "A **Popup Melee Weapon** can hold any one-handed Light, Medium or Heavy Melee Weapon, Exotic or Poor or Excellent ones included (FAQ)." },
                            ],
                        },
                    ],
                },
            ],
        },
        {
            id: "removing",
            title: "Removing and replacing",
            source: "Core Rulebook pp. 226, 229–231, 359, 365; FAQ v1.3 p. 6; Interface RED vol. 3 pp. 93–94",
            blocks: [
                {
                    cards: [
                        {
                            title: "Taking it out",
                            blocks: [
                                { p: "The book's procedure is for **harvesting** from a corpse: a Medtech, same DV as installing it (13/15/17), 4 hours. Failure destroys it and wastes 2 hours." },
                                { p: "A machete takes a minute, but the part comes out destroyed and needs a Cybertech repair before it's worth anything." },
                                { p: "Chipware and Quick Change Mount cyberarms come out with an Action. Removal is the only way to lift your maximum Humanity." },
                            ],
                        },
                        {
                            title: "Putting it back",
                            tone: "threat",
                            blocks: [
                                { p: "Reinstalling something that was **uninstalled** costs its Humanity Loss again (FAQ)." },
                                { p: "Exceptions: a chip you've used before, and a cyberarm you've used before on a Quick Change Mount." },
                                { p: "A **severed** limb reattached isn't a new install; it was already part of you." },
                            ],
                        },
                        {
                            title: "Replacing a lost part",
                            blocks: [
                                { p: "Hospitals Treat the Critical Injury and fit a clone or Medical-grade replacement (no HL)." },
                                { p: "For real cyberware, pay the Treatment and then the cyberware: losing an arm and taking a cyberarm is 1,000eb Treatment + 500eb arm." },
                            ],
                        },
                        {
                            title: "Swapping bodies {pill|IR3}",
                            blocks: [
                                { p: "Moving a Biosystem into a new full-body conversion: **DV17 Cybertech or Surgery**, 4 hours, retry freely, no harm on failure; you can do it yourself." },
                                { p: "A new body costs Humanity Loss for all its applicable cyberware, even duplicates of what you had. See [Full-body conversions](#fbc)." },
                            ],
                        },
                    ],
                },
            ],
        },
        {
            id: "fashionware",
            title: "Fashionware",
            source: "Core Rulebook pp. 111, 358–359; Interface RED vol. 2 p. 73, vol. 3 pp. 46–49; Black Chrome p. 19",
            blocks: [
                { p: "No foundation; up to 7 slots of it. All of it costs 0 Humanity, so none of it lowers your maximum." },
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ["Biomonitor", "Mall", "0", "100eb (Premium)", "1 of 7", "Subdermal readout of pulse, temperature, blood sugar etc. Can link to your Agent."],
                            ["Chemskin", "Mall", "0", "100eb (Premium)", "1 of 7", "Permanent skin colour. With Techhair: +2 Personal Grooming (once)."],
                            ["EMP Threading", "Mall", "0", "10eb (Cheap)", "1 of 7", "Silver circuit lines on the skin. Purely for looks: no protection."],
                            ["Light Tattoo", "Mall", "0", "100eb (Premium)", "1 of 7 each", "Glowing subdermal tattoo; bigger pieces take more installs. Three or more: +2 Wardrobe & Style (once)."],
                            ["Shift Tacts", "Mall", "0", "100eb (Premium)", "1 of 7", "Colour-changing eye lenses, one chosen colour and pattern; switch off freely."],
                            ["Skinwatch", "Mall", "0", "100eb (Premium)", "1 of 7", "LED time and date under the skin."],
                            ["Techhair", "Mall", "0", "100eb (Premium)", "1 of 7", "Light-emitting artificial hair. With Chemskin: +2 Personal Grooming (once)."],
                            ["Heuristic Health Monitor {pill|IR2} {pill|BC}", "Clinic", "0", "500eb (Expensive)", "1 of 7 · Biomonitor", "You know your own current Hit Points at a glance."],
                            ["Kill Display {pill|IR3}", "Mall", "0", "100eb (Premium)", "1 of 7", "Lit KILLS: counter on the skin, up to 999, set through your Agent. Counts as a Light Tattoo."],
                            ["Lead's Turn-On-Show-Off Nails {pill|IR3}", "Mall", "0", "100eb (Premium)", "1 of 7", "10 programmable lit fingernails, meat or cyber hands. Counts as a Light Tattoo."],
                            ["Mood Eye {pill|IR3}", "Mall", "0", "100eb (Premium)", "1 of 7 · Neural Link", "Eye colour shows your mood (red anger, blue sadness…). Faking it: DV21 Acting. Switch off freely."],
                        ],
                        num: [2],
                    },
                },
            ],
        },
        {
            id: "neuralware",
            title: "Neuralware and chipware",
            source: "Core Rulebook pp. 112, 359–360; Interface RED vol. 2 p. 73, vol. 3 pp. 85–86; Black Chrome pp. 17–18, 21; Edgerunners Mission Kit Rule Book pp. 34–36",
            blocks: [
                {
                    cards: [
                        {
                            title: "Chipware",
                            blocks: [
                                { p: "Each chip needs its own **Chipware Socket**; plugging or pulling a chip is an **Action**. You take a chip's Humanity Loss only the first time you ever install it. Chips don't use Neural Link slots. A Neuroport has two sockets built in." },
                            ],
                        },
                        {
                            title: "Speedware",
                            tone: "threat",
                            blocks: [{ p: "Kerenzikov, Sandevistan and David's Experimental Sandevistan are all Speedware: only **one** piece of Speedware at a time." }],
                        },
                        {
                            title: "Netrunning chrome {warn|Mission Kit}",
                            blocks: [
                                { p: "A Neuroport Cyberdeck Port takes a Neuroport-compatible deck (same price as any deck, but no Hardware options of its own). Hardware comes from your Bodyweight suit and Ex-Disks instead. Quickhacking: [Netrunner](/reference/netrunner#quickhack)." },
                            ],
                        },
                    ],
                },
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ["Neural Link", "Clinic", "7 (2d6)", "500eb (Expensive)", "Foundation: **5 slots**", "Wired artificial nervous system. Needed for all Neuralware and for Subdermal Grip. 2070s: it comes inside the Neuroport."],
                            ["Neuroport {warn|Mission Kit}", "Hospital", "7 (2d6); free and 0 at character generation", "1,000eb (V. Expensive); free at character generation", "Foundation: **5 slots**; needed for all non-Medical-grade cyberware", "Neural Link, holophone, Biomonitor, Virtuality, HUD (Chyron), two Chipware Sockets and Interface Plugs in one, none taking slots. Quickhackers get in through it. See [The Neuroport](#neuroport)."],
                            ["Braindance Recorder", "Clinic", "7 (2d6)", "500eb (Expensive)", "1 · Neural Link", "Records braindance of your experiences to a Memory Chip or linked Agent."],
                            ["Chipware Socket", "Clinic", "7 (2d6)", "500eb (Expensive)", "1 · Neural Link", "Socket in the back of the neck for one chip. Buy more sockets for more chips."],
                            ["Interface Plugs", "Clinic", "7 (2d6)", "500eb (Expensive)", "1 · Neural Link", "Jack into Smartguns, Cyberdecks, heavy machinery and vehicles hands-free. Each extra set: one more thing plugged in at once."],
                            ["Kerenzikov", "Clinic", "14 (4d6)", "500eb (Expensive)", "1 · Neural Link", "Speedware, always on: **+2 Initiative**."],
                            ["Sandevistan", "Clinic", "7 (2d6)", "500eb (Expensive)", "1 · Neural Link", "Speedware: activate as an Action for **+3 Initiative** for a minute; then 1 hour before it works again."],
                            ["DeathTrance {pill|IR3}", "Clinic", "3 (1d6)", "500eb (Expensive)", "1 · Neural Link", "Action: vitals slow until you look dead, −4 to all Actions. Seeing you're alive: DV17 Medical Tech or DV21 Criminology, Deduction or Perception. End it freely."],
                            ["Budget Chipware Socket {pill|BC}", "Clinic", "7 (2d6)", "100eb (Premium)", "1 · Neural Link", "A Chipware Socket, cheap. Whenever you take damage to the head it fires its chip 30 m/yds behind you; roll 1d10, on a 1 the chip is destroyed. Easy to find (it's glowing)."],
                            ["Berserk Implant {warn|Mission Kit}", "Clinic", "7 (2d6)", "1,000eb (V. Expensive)", "1 · Neural Link", "Action: for 60 seconds (20 Rounds) ignore the effects of the Seriously and Mortally Wounded Wound States; Mortally Wounded still makes Death Saves. Then 1 hour before it works again."],
                            ["David's Experimental Sandevistan {warn|Mission Kit}", "Hospital", "14 (4d6)", "250,000eb (Super Luxury)", "**2** · Neural Link · **Borgware** · Speedware", "Activate with no Action, any time: **2d6 Humanity Loss** each time. At the start of combat you go to the top of the Initiative Queue; during combat you move to the top at once; on your own Turn you get an extra Move or other Action. With negative Humanity each activation also deals its HL straight to your HP (no armour, no ablation), and you're in Extreme Cyberpsychosis."],
                            ["Ex-Disk {warn|Mission Kit}", "Hospital", "3 (1d6)", "1,000eb (V. Expensive)", "Neuralware · Neuroport Cyberdeck Port", "Each one: a Hardware-only slot that counts as part of the deck in your Neuroport Cyberdeck Port. Two or more: **+1 NET Action** a Turn while physically plugged into an Access Point by your Personal Link."],
                            ["Neuroport Cyberdeck Port {warn|Mission Kit}", "Hospital", "3 (1d6)", "100eb (Premium)", "Neuralware · Neuroport; max 1", "Neck port for a Neuroport-compatible Cyberdeck (bought separately; in or out as an Action). Fully connected; uses your Bodyweight suit's hardware. Range **20 m/yds** to NET Architectures, **50 m/yds** to Neuroports; walls still block. One deck at a time."],
                            ["Self-ICE {warn|Mission Kit}", "Hospital", "3 (1d6)", "500eb (Expensive)", "Neuralware · Neuroport; max 3", "Each adds a Passwall to your Neuroport. All its Passwalls are **DV6** with one, **DV8** with two, **DV10** with three; a hacker must Breach each, a NET Action apiece, before quickhacking you."],
                            ["Reflex Co-Processor {pill|IR2} {pill|BC}", "Hospital", "14 (4d6)", "500eb (Expensive)", "1 · Neural Link", "You can dodge bullets whatever your REF ([ranged combat](/reference/general#ranged))."],
                            ["Subdermal Grip", "Clinic", "3 (1d6)", "100eb (Premium)", "1 Neuralware slot · Neural Link", "Palm plate to use Smartguns without Interface Plugs. Also a Cyberarm option; meat arm OK."],
                            ["MicroWaldo {pill|IR3}", "Clinic", "7 (2d6)", "1,000eb (V. Expensive)", "Cyberarm + Neuralware option", "Raven Microcybernetics probes: a Medtech gets +1 to Surgery."],
                        ],
                        num: [2],
                    },
                },
                { h3: "Chips" },
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ["Chemical Analyzer", "N/A", "3 (1d6)", "500eb (Expensive)", "Chipware Socket", "Action: identify a substance's exact chemical make-up from a database."],
                            ["Explicit Memory Stimulator {pill|BC}", "N/A", "3 (1d6)", "100eb (Premium)", "Chipware Socket", "+2 to Concentration Checks to remember information."],
                            ["Memory Chip", "N/A", "0", "10eb (Cheap)", "Chipware Socket", "Data storage your cyberware can read and write."],
                            ["Olfactory Boost", "N/A", "7 (2d6)", "100eb (Premium)", "Chipware Socket", "Use Tracking by scent as well as sight."],
                            ["Pain Editor", "N/A", "14 (4d6)", "1,000eb (V. Expensive)", "Chipware Socket", "Ignore the effects of the Seriously Wounded Wound State."],
                            ["Skill Chip", "N/A", "7 (2d6)", "500eb (Expensive); 1,000eb for a (x2) Skill", "Chipware Socket", "One Skill counts as Level 3, unless yours is already higher."],
                            ["Tactile Boost", "N/A", "7 (2d6)", "100eb (Premium)", "Chipware Socket", "Hand on a surface: detect motion within 20m/yds. That hand does nothing else meanwhile."],
                            ["Poser Chip {pill|IR3}", "N/A", "14 (4d6)", "500eb (famous persona) or 1,000eb (private, 10+ hours of footage)", "Chipware Socket", "+4 Acting to impersonate the persona; +5 if you don't fight the chip and roleplay it."],
                        ],
                        num: [2],
                    },
                },
            ],
        },
        {
            id: "cyberoptics",
            title: "Cyberoptics",
            source: "Core Rulebook pp. 112–113, 360–361; Interface RED vol. 3 pp. 85–86, vol. 5 p. 82; Black Chrome pp. 19, 22",
            blocks: [
                { p: "Each Cybereye replaces a meat eye and has **3 slots**. Paired options need two cybereyes, one in each, and you pay cost and HL for both. Bigger eye mounts are under [Borgware](#borgware)." },
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ["Cybereye", "Clinic", "7 (2d6)", "100eb (Premium)", "Foundation: **3 slots**", "Artificial eye."],
                            ["Sponsored Cybereye {pill|BC}", "Clinic", "7 (2d6)", "50eb (Costly)", "Foundation: **2 slots**", "Cheap cybereye with a built-in Chyron (no slot, no HL; removing it destroys the eye). Up to once per waking hour, when the GM likes, an ad pops up: −1 to Checks needing sight until you spend an Action closing it. Some ads are real deals."],
                            ["Anti-Dazzle", "Mall", "2 (1d6/2)", "100eb (Premium)", "1 · paired", "Immune to blindness and effects from bright flashes (flashbangs)."],
                            ["Chyron", "Mall", "2 (1d6/2)", "100eb (Premium)", "1", "Picture-in-picture subscreen for messages and video from your other gear."],
                            ["Color Shift", "Mall", "2 (1d6/2)", "100eb (Premium)", "1", "Change eye colour and pattern as an Action."],
                            ["Dartgun", "Clinic", "2 (1d6/2)", "500eb (Expensive)", "3", "Dartgun Exotic Weapon with a single shot, hidden in the eye."],
                            ["Image Enhance", "Mall", "3 (1d6)", "500eb (Expensive)", "1 · paired", "+2 Perception, Lip Reading and Conceal/Reveal Object for sight."],
                            ["Low Light / Infrared / UV", "Mall", "3 (1d6)", "500eb (Expensive)", "2 per eye · paired", "Penalties from darkness, smoke, fog etc. drop to 0. Tells hot meat from cold metal; can't see through cover."],
                            ["MicroOptics", "Clinic", "2 (1d6/2)", "100eb (Premium)", "1", "Microscope, up to 400× magnification."],
                            ["MicroVideo", "Clinic", "2 (1d6/2)", "500eb (Expensive)", "2", "Camera in the eye: video and audio to a Memory Chip or linked Agent."],
                            ["Radiation Detector", "Clinic", "3 (1d6)", "1,000eb (V. Expensive)", "1", "Radiation within 100m/yds shows as a blue glow over its source."],
                            ["Targeting Scope", "Clinic", "3 (1d6)", "500eb (Expensive)", "1", "**+1 to Aimed Shots**."],
                            ["TeleOptics", "Clinic", "3 (1d6)", "500eb (Expensive)", "1", "See detail to 800m/yds. **+1** to single shots and Aimed Shots at targets 51m/yds+. Doesn't stack with a Sniping Scope."],
                            ["Virtuality", "Mall", "2 (1d6/2)", "100eb (Premium)", "1 · paired", "Overlays cyberspace imagery on your view, like built-in Virtuality Goggles."],
                            ["Chipware Compartment {pill|IR5}", "Clinic", "3 (1d6)", "100eb (Premium)", "3", "Hides up to 4 chips without a roll. Spin the eye to take one out as an Action."],
                            ["Hardened Cybereye Casing {pill|IR5} {pill|BC}", "Clinic", "3 (1d6)", "500eb (Expensive)", "1", "The eye and its options can't be disabled or destroyed by shock, EMP or Non-Black ICE."],
                        ],
                        num: [2],
                    },
                },
            ],
        },
        {
            id: "cyberaudio",
            title: "Cyberaudio",
            source: "Core Rulebook pp. 113, 361–362; Interface RED vol. 5 pp. 31, 101; Black Chrome p. 17",
            blocks: [
                { p: "One Cyberaudio Suite only, hidden in the inner skull, with **3 slots**. A Sensor Array ([Borgware](#borgware)) adds 5 more." },
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ["Cyberaudio Suite", "Clinic", "7 (2d6)", "500eb (Expensive)", "Foundation: **3 slots**; max 1", "Inner-ear system for the options below."],
                            ["Discount Cyberaudio Suite {pill|BC}", "Clinic", "3 (1d6)", "100eb (Premium)", "Foundation: **1 slot**; max 1 suite of any kind", "A Cyberaudio Suite with a big, obvious outer part around the ears."],
                            ["Amplified Hearing", "Mall", "3 (1d6)", "100eb (Premium)", "1", "+2 Perception for Checks that involve hearing."],
                            ["Audio Recorder", "Clinic", "2 (1d6/2)", "100eb (Premium)", "1", "Records audio to a Memory Chip or linked Agent."],
                            ["Bug Detector", "Mall", "2 (1d6/2)", "100eb (Premium)", "1", "Beeps within 2m/yds of a tap, bug or other listening device."],
                            ["Homing Tracer", "Clinic", "2 (1d6/2)", "100eb (Premium)", "1", "Follows a linked tracer up to 1 mile. One button tracer free; more are 50eb."],
                            ["Internal Agent", "Mall", "3 (1d6)", "100eb (Premium)", "1", "Voice-controlled Agent. Visual output through a Chyron or nearby screen. Its Memory Chip only comes out with surgery."],
                            ["Level Damper", "Mall", "2 (1d6/2)", "100eb (Premium)", "1", "Immune to deafness and effects from dangerously loud noise (flashbangs)."],
                            ["Radio Communicator", "Mall", "2 (1d6/2)", "100eb (Premium)", "1", "Talk by radio, 1-mile range."],
                            ["Radio Scanner / Music Player", "Clinic", "2 (1d6/2)", "50eb (Costly)", "1", "Action: scan and tune into radio bands in use within a mile. Music from the Data Pool or a chip. Scrambled channels need a Scrambler/Descrambler."],
                            ["Radar Detector", "Clinic", "2 (1d6/2)", "500eb (Expensive)", "1", "Beeps if an active radar beam is within 100m/yds."],
                            ["Scrambler / Descrambler", "Mall", "2 (1d6/2)", "100eb (Premium)", "1", "Scramble your outgoing comms and descramble incoming."],
                            ["Voice Stress Analyzer", "Mall", "3 (1d6)", "100eb (Premium)", "1", "+2 Human Perception and Interrogation. Action: for a minute the GM rolls those Checks secretly and it beeps at lies (not infallible)."],
                            ["EBM PiR2 {pill|IR5}", "Mall", "3 (1d6)", "500eb (Expensive)", "1", "Excellent Quality Internal Agent (DV24 to hack)."],
                            ["Mediaware BrainGen {pill|IR5}", "Mall", "3 (1d6)", "50eb (Costly)", "1", "Poor Quality Internal Agent (DV17 to hack)."],
                            ["Raven Microcybernetics Drake {pill|IR5}", "Mall", "3 (1d6)", "100eb (Premium)", "1", "Standard Quality Internal Agent (DV21 to hack)."],
                            ["Rocklin Augmentics Neuron {pill|IR5}", "Mall", "3 (1d6)", "1,000eb (V. Expensive)", "1", "Excellent Quality Internal Agent that shows video in your vision with no cybereye or Chyron."],
                            ["Smart Ears {pill|IR5}", "Worn", "—", "1,000eb (V. Expensive)", "Gear: 2 Cyberaudio option slots", "Worn ears with a fixed Radio Scanner/Music Player; you get the options in them while wearing them. Changing an option takes 1 hour. One set at a time."],
                        ],
                        num: [2],
                    },
                },
            ],
        },
        {
            id: "internal",
            title: "Internal body cyberware",
            source: "Core Rulebook pp. 114, 362–363; Interface RED vol. 2 pp. 72–73, vol. 3 pp. 46–48, 105, vol. 4 p. 7, vol. 5 pp. 82, 101; Black Chrome pp. 20, 22",
            blocks: [
                { p: "No foundation; up to **7 slots**. Full-body conversions double that ([FBC](#fbc))." },
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ["AudioVox", "Clinic", "3 (1d6)", "500eb (Expensive)", "1 of 7", "Voice synthesizer: +2 Acting, and +2 Play Instrument while singing."],
                            ["Contraceptive Implant", "Mall", "0", "10eb (Cheap)", "1 of 7", "Prevents pregnancy."],
                            ["Cybersnake", "Hospital", "14 (4d6)", "1,000eb (V. Expensive)", "1 of 7", "Throat-mounted tentacle: Very Heavy Melee Weapon (4d6, ROF 1), concealed."],
                            ["Enhanced Antibodies", "Mall", "2 (1d6/2)", "500eb (Expensive)", "1 of 7", "Once stabilized, heal **BODY × 2** HP per day of rest instead of the usual rate."],
                            ["Gills", "Hospital", "7 (2d6)", "1,000eb (V. Expensive)", "1 of 7", "Breathe underwater."],
                            ["Grafted Muscle and Bone Lace", "Hospital", "14 (4d6)", "1,000eb (V. Expensive)", "1 of 7 each", "**+2 BODY** (HP, Wound Threshold, Death Save change). Stacks, but not above BODY 10."],
                            ["Independent Air Supply", "Hospital", "2 (1d6/2)", "1,000eb (V. Expensive)", "1 of 7", "30 minutes of air. Refill from ambient air in 1 hour, or swap in a full tank (50eb) as an Action."],
                            ["Midnight Lady Sexual Implant", "Clinic", "7 (2d6)", "100eb (Premium)", "1 of 7", "Be a Venus, be the fire."],
                            ["Mr. Studd Sexual Implant", "Clinic", "7 (2d6)", "100eb (Premium)", "1 of 7", "All night, every night."],
                            ["Nasal Filters", "Clinic", "2 (1d6/2)", "100eb (Premium)", "1 of 7", "Immune to toxic gases, fumes and anything that has to be inhaled. Switch off freely."],
                            ["Radar / Sonar Implant", "Clinic", "7 (2d6)", "1,000eb (V. Expensive)", "1 of 7", "Scans 50m/yds around you, underwater too, not behind cover. The GM beeps you with the direction of each new moving thing."],
                            ["Toxin Binders", "Clinic", "2 (1d6/2)", "100eb (Premium)", "1 of 7", "+2 Resist Torture/Drugs."],
                            ["Vampyres", "Clinic", "14 (4d6)", "500eb (Expensive)", "1 of 7", "Fangs: Excellent Quality Light Melee Weapon (1d6, ROF 2), concealed. Holds a vial of Poison or Biotoxin to coat them silently, no Action: one vial, 30 minutes."],
                            ["Appetite Controller {pill|IR2} {pill|IR3}", "Hospital", "7 (2d6)", "500eb (Expensive)", "1 of 7 · Biomonitor", "Switch off hunger: no Humanity Loss from starvation stress. Still starving: after 7 days without food, a Death Save each day, +1 cumulative."],
                            ["Bodyweight AutoInjector {pill|IR4}", "Clinic", "3 (1d6)", "100eb (Premium)", "1 of 7", "Load one Street Drug dose (Action); inject it with an Action. With a Biomonitor it can fire automatically on rolling Initiative, taking a Critical Injury or reaching a chosen Wound State."],
                            ["Cyberskull {pill|IR3}", "Hospital", "14 (4d6)", "5,000eb (Luxury)", "3 of 7", "Head is no longer a 2× weak point for Aimed Shots. Immune to Cracked Skull and Broken Jaw. Comes with a Faceplate (more 100eb)."],
                            ["Internal Body Cyberware Hardened Shielding {pill|BC}", "Hospital", "14 (4d6)", "1,000eb (V. Expensive)", "1 of 7", "All your Internal Body cyberware can't be disabled, made inoperable or destroyed by electric shock, Microwaver or EMP, or by Non-Black ICE effects."],
                            ["RacerBracer {pill|BC}", "Hospital", "7 (2d6)", "500eb (Expensive)", "1 of 7", "Rocklin Augmentics cervical spine upgrade: immune to the Whiplash Critical Injury."],
                            ["Firebreather {pill|IR2}", "Hospital", "14 (4d6)", "1,000eb (V. Expensive)", "2 of 7", "Exotic shotgun in the throat, one incendiary shell, no attachments, concealed. Fire it by opening your mouth."],
                            ["NeuTongue {pill|IR2} {pill|IR3}", "Hospital", "7 (2d6)", "100eb (Premium)", "1 of 7", "Cybertongue: add virtual flavour through a linked Agent, or switch taste off freely."],
                            ["Quick Change Faceplate Mount {pill|IR5}", "Hospital", "14 (4d6)", "1,000eb (V. Expensive)", "1 of 7", "Your face becomes a mount: swap Faceplates as an Action. One included; more 100eb."],
                            ["Sycust Cyberspine {pill|IR5}", "Hospital", "7 (2d6)", "1,000eb (V. Expensive)", "3 of 7", "Immune to Spinal Injury. Hardened (EMP, Non-Black ICE). +1 Contortionist. Can be where a Cybersnake comes out."],
                            ["Trauma Response Nanomatrix {pill|IR5} {pill|BC}", "Hospital", "7 (2d6)", "1,000eb (V. Expensive)", "1 of 7 · Skin Weave or Subdermal Armor", "Once a day, Action: your Skin Weave or Subdermal Armor back to full SP. Each extra install: +1 use a day."],
                        ],
                        num: [2],
                    },
                },
            ],
        },
        {
            id: "external",
            title: "External body cyberware",
            source: "Core Rulebook pp. 114, 364; Interface RED vol. 2 p. 72, vol. 3 pp. 46–47, 86–87",
            blocks: [
                { p: "No foundation; up to **7 slots**. Body armour cyberware covers **body and head**: in each location your SP is your highest source, and when armour there ablates, every source there ablates together." },
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ["Hidden Holster", "Clinic", "7 (2d6)", "500eb (Expensive)", "1 of 7", "Stores a concealable weapon concealed without a roll. Draw it without an Action if it's somewhere easy to reach."],
                            ["Skin Weave", "Hospital", "7 (2d6)", "500eb (Expensive)", "1 of 7", "**SP7** body and head. Each day of natural healing repairs 1 SP in each."],
                            ["Subdermal Armor", "Hospital", "14 (4d6)", "1,000eb (V. Expensive)", "1 of 7", "**SP11** body and head. Each day of natural healing repairs 1 SP in each."],
                            ["Subdermal Pocket", "Clinic", "3 (1d6)", "100eb (Premium)", "1 of 7", "5 × 10cm pocket with a Realskinn zipper; contents concealed."],
                            ["Combat Jaw {pill|IR2}", "Hospital", "14 (4d6)", "500eb (Expensive)", "2 of 7", "Hydraulic jaw: Very Heavy Melee Weapon (4d6, ROF 1)."],
                            ["Combat Tail {pill|IR2}", "Hospital", "14 (4d6)", "1,000eb (V. Expensive)", "2 of 7 · Neural Link", "Heavy Melee Weapon (3d6, ROF 2). Other tasks at −4 (GM's call), and then it can't attack."],
                            ["External Vidscreen {pill|IR3}", "Hospital", "7 (2d6)", "100eb (Premium)", "1 of 7", "Book-sized touchscreen under the skin, for a linked Agent or a Memory Chip in a Chipware Socket."],
                            ["Kiroshi OptiShield {pill|IR3}", "Clinic", "7 (2d6)", "500eb (Expensive)", "1 of 7", "Mirrorshades from the brow, out or in as an Action. While out: immune to effects of bright flashes."],
                            ["Sycust FleshWeave {pill|IR3}", "Hospital", "7 (2d6)", "1,000eb (V. Expensive)", "1 of 7", "Skin Weave, **SP7** body and head, back to full after 10 minutes without strenuous activity."],
                        ],
                        num: [2],
                    },
                },
                { p: "Heavy Subdermal Plating and Dragoon Plating are borgware ([Borgware](#borgware)); FBC coatings are under [Full-body conversions](#fbc).", muted: true },
            ],
        },
        {
            id: "cyberlimbs",
            title: "Cyberlimbs",
            source: "Core Rulebook pp. 115–116, 364–367; Interface RED vol. 1 pp. 38–39, vol. 2 p. 73, vol. 3 pp. 46–48, 85–87, 105–108, vol. 4 pp. 7, 66–67, vol. 5 pp. 82, 99–100; Black Chrome pp. 9, 18–26, 37, 99; Edgerunners Mission Kit Rule Book pp. 35–36, 40",
            blocks: [
                {
                    cards: [
                        {
                            title: "Cyberarm",
                            blocks: [{ p: "**4 slots**, with a Standard Hand that costs no slot or HL. Doesn't need a pair. An Artificial Shoulder Mount takes two more." }],
                        },
                        {
                            title: "Cyberleg",
                            blocks: [{ p: "**3 slots**, with a Standard Foot that costs no slot or HL. Doesn't need a pair, but most leg options are **paired**: one in each cyberleg." }],
                        },
                        {
                            title: "Popups",
                            blocks: [{ p: "Popup weapons and shields draw and stow without an Action and are concealed. While popped up (or while a cyberweapon is wielded), that arm's hand holds nothing else." }],
                        },
                    ],
                },
                { h3: "Cyberarms and arm options" },
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ["Cyberarm", "Hospital", "7 (2d6)", "500eb (Expensive)", "Foundation: **4 slots**", "Replacement arm with a Standard Hand."],
                            ["Neo-Soviet Cyberarm {pill|BC}", "Hospital", "7 (2d6)", "100eb (Premium)", "Foundation: **3 slots**", "Cheap old Cyberarm with a Standard Hand (no slot, no HL). Under BODY 8: −1 to all rolls that need this arm. Its options always show when it's uncovered, so built-in weapons aren't concealed; always recognisable as a cyberarm, even under Realskinn."],
                            ["Standard Hand", "Clinic", "2 (1d6/2)", "100eb (Premium)", "No slot · meat arm OK", "Normal-looking cyberhand. Doesn't count as the meat arm's one piece."],
                            ["Big Knucks", "Clinic", "3 (1d6)", "100eb (Premium)", "1 · meat arm OK", "Armoured knuckles: Medium Melee Weapon (2d6, ROF 2), concealed."],
                            ["Cyberdeck", "Clinic", "3 (1d6)", "500eb (Expensive)", "3", "Your Cyberdeck built into the arm, with **+1 slot** for a Program or Hardware. Removing it destroys the deck (its contents survive). Still needs Interface Plugs and Neural Link."],
                            ["Grapple Hand", "Clinic", "3 (1d6)", "100eb (Premium)", "1", "Action: rocket grapple to Thick cover up to 30m/yds. Line holds 2× your weight, 10 HP. Climbing it has no movement penalty; reel in freely. Not a weapon, no Grab."],
                            ["Medscanner", "Clinic", "7 (2d6)", "500eb (Expensive)", "2", "+2 First Aid and Paramedic."],
                            ["Popup Grenade Launcher", "Clinic", "7 (2d6)", "500eb (Expensive)", "2", "One-Handed Grenade Launcher, 1 grenade, only a Smartgun Link attachment."],
                            ["Popup Melee Weapon", "Clinic", "7 (2d6)", "500eb (Expensive)", "2", "Any one-handed Light, Medium or Heavy Melee Weapon, concealable or not."],
                            ["Popup Ranged Weapon", "Clinic", "7 (2d6)", "500eb (Expensive)", "2", "Any One-Handed Ranged Weapon you provide (with its attachments), built in for good."],
                            ["Popup Shield", "Clinic", "7 (2d6)", "500eb (Expensive)", "3", "Folding Bulletproof Shield; pops out while above 0 HP; swap in a new shield easily. While out, the arm only shields."],
                            ["Quick Change Mount", "Clinic", "7 (2d6)", "100eb (Premium)", "1", "Attach or detach a Cyberarm as an Action. Only a brand-new arm costs HL; reattaching one you've used doesn't."],
                            ["Rippers", "Clinic", "3 (1d6)", "500eb (Expensive)", "1 · meat arm OK", "Carbo-glass claws: Medium Melee Weapon (2d6, ROF 2), concealed."],
                            ["Scratchers", "Mall", "2 (1d6/2)", "100eb (Premium)", "1 · meat arm OK", "Carbo-glass nails: Light Melee Weapon (1d6, ROF 2), concealed."],
                            ["Shoulder Cam", "Clinic", "7 (2d6)", "500eb (Expensive)", "2", "Popup shoulder camera that tracks on its own; video and audio to a chip or Agent; concealed."],
                            ["Slice 'N Dice", "Clinic", "3 (1d6)", "500eb (Expensive)", "1 · meat arm OK", "Monofilament whip in the thumb: Medium Melee Weapon (2d6, ROF 2), concealed."],
                            ["Subdermal Grip", "Clinic", "3 (1d6)", "100eb (Premium)", "1 Neuralware slot · Neural Link · meat arm OK", "Use Smartguns without Interface Plugs."],
                            ["Techscanner", "Clinic", "7 (2d6)", "500eb (Expensive)", "2", "+2 Basic Tech, Cybertech, Land/Sea/Air Vehicle Tech, Electronics/Security Tech and Weaponstech."],
                            ["Tool Hand", "Clinic", "3 (1d6)", "100eb (Premium)", "1 · meat arm OK", "Screwdriver, wrench, drill and more in the fingers: never without your Techtool."],
                            ["Wolvers", "Clinic", "7 (2d6)", "500eb (Expensive)", "1 · meat arm OK", "Knuckle claws: Heavy Melee Weapon (3d6, ROF 2), concealed."],
                            ["Gorilla Arm {warn|Mission Kit}", "Hospital", "14 (4d6)", "1,000eb (V. Expensive)", "2", "Reinforced fist: Excellent Quality Heavy Melee Weapon (3d6, ROF 2, +1 to hit). Wield weapons in this hand as if BODY 11 (two-handed weapons one-handed). In two Cyberarms: also move Thick cover, pry doors, Choke and Throw (the box set's Slam) as if BODY 11."],
                            ["Mantis Blade {warn|Mission Kit}", "Hospital", "14 (4d6)", "500eb (Expensive)", "2", "Arm blade: one-handed Excellent Quality Heavy Melee Weapon (3d6, ROF 2, +1 to hit), concealed, draw and stow without an Action. Popped up, that hand holds nothing else. Both out in two Cyberarms: no movement penalty for climbing."],
                            ["Monowire {warn|Mission Kit}", "Clinic", "7 (2d6)", "1,000eb (V. Expensive)", "1", "Monofilament whip: one-handed Exotic Heavy Melee Weapon (3d6, ROF 2), concealed. Melee attacks from up to **6 m/yds** away. When it causes a Critical Injury, roll twice on the table and pick."],
                            ["Projectile Launch System {warn|Mission Kit}", "Clinic", "14 (4d6)", "1,000eb (V. Expensive)", "2 · **Borgware**", "One-Handed Rocket Launcher or Grenade Launcher holding 1 rocket or grenade, working as whichever is loaded. Only a Smart attachment. Concealed, draw and stow without an Action; popped up, that hand holds nothing else."],
                            ["Popup Net Launcher {pill|BC}", "Clinic", "7 (2d6)", "500eb (Expensive)", "3", "Pursuit Security Exotic one-handed net launcher: 1 net, ROF 1, Shoulder Arms on the Shotgun Slug range table, max 25 m/yds. Concealed, draw and stow without an Action. On a hit the net grapples the target (one net per target): no Move Action, no two-handed weapons, −2 to physical Actions. Net 15 HP; shots into it from outside hurt net and target alike. Out: DV13 Contortionist (target only) or DV13 Brawling (anyone), which destroys it. Nets 50eb."],
                            ["Popup Shotgun {pill|BC}", "Clinic", "7 (2d6)", "1,000eb (V. Expensive)", "3", "Shotgun with a 2-shot magazine, only a Smartgun Link attachment. Concealed, draw and stow without an Action; popped up, that hand holds nothing else."],
                            ["Modular Finger Cyberhand {pill|BC}", "Hospital", "3 (1d6)", "100eb (Premium)", "1 · meat arm OK", "Hand with room for **5 Cyberfingers**; comes with 5 Standard Cyberfingers. Cyberfingers are in their own table below."],
                            ["Dynalar Modular Finger Enthusiast Cyberhand {pill|BC}", "Hospital", "14 (4d6)", "500eb (Expensive)", "2 · **Borgware**", "Hand with room for **8 Cyberfingers**; comes with 8 Standard Cyberfingers."],
                            ["Radline Blitzkrieg Arc-Thrower {pill|IR3}", "Hospital", "14 (4d6)", "1,000eb (V. Expensive)", "A Cyberarm itself: **0 slots**, no hand", "One-Handed Exotic Poor Quality Shotgun on Heavy Weapons: shell mode only, 4d6. 32 charges a BatteryBrick (100eb, recharges in 1 hour; swap as an Action, no hand needed). No Critical Injuries, no ablation; a target taken below 1 HP is Unconscious at 1 HP instead."],
                            ["ChainRipp {pill|IR3}", "Hospital", "14 (4d6)", "500eb (Expensive)", "4", "Wrist chainsaw: one-handed Very Heavy Melee Weapon. Rev it up (Action) and it's Excellent Quality Exotic until stowed or revved down."],
                            ["Cybermatrix Gang Jazzler {pill|IR3}", "Clinic", "7 (2d6)", "500eb (Expensive)", "1 · meat arm OK", "When you Choke in a grapple, instead of damage spend its 50eb battery (recharge 1 hour): target DV13 Resist Torture/Drugs or Unconscious for a minute. Concealed."],
                            ["Psiberstuff Watch-Man {pill|IR3}", "Mall", "3 (1d6)", "100eb (Premium)", "1", "Agent with a flip-up screen in the arm."],
                            ["Integrated Cyberdeck Upgrade {pill|IR3} {pill|BC}", "Clinic", "7 (2d6)", "500eb (Expensive)", "1 · arm-integrated Cyberdeck", "+1 Program or Hardware slot for the Cyberdeck in the same arm. Can be installed more than once."],
                            ["Cyberpillow {pill|IR3}", "Clinic", "0", "100eb (Premium)", "1", "Popout pillow. Nap anywhere; nothing else."],
                            ["Holo Projector Palm {pill|IR3}", "Clinic", "2 (1d6/2)", "100eb (Premium)", "1 · meat arm OK", "Soda-can-sized hologram from your Agent."],
                            ["PersonalPak KibbleWarmer {pill|IR3}", "Clinic", "3 (1d6)", "100eb (Premium)", "1", "Forearm oven for a Kibble cylinder."],
                            ["Pursuit Security Inc. Personal Shredder {pill|IR3}", "Clinic", "3 (1d6)", "100eb (Premium)", "1", "Concealed cross-cut shredder."],
                            ["Pursuit Security Inc. Gas Jet {pill|IR4}", "Clinic", "7 (2d6)", "500eb (Expensive)", "2", "Holds 3 doses of a Street Drug or 3 vials of Poison/Biotoxin; each shot needs all 3 and empties it. One Handed Exotic Shotgun, shell mode only: applies the substance instead of damage. Nasal Filters stop it. Concealed."],
                            ["Integrated Cyberscanner {pill|IR4}", "Clinic", "7 (2d6)", "500eb (Expensive)", "2", "1 minute, target within 2m/yds holding still: readout of their cyberware. Any hardened, Tech-Upgraded or unique piece gives an error."],
                            ["Flashbulb {pill|IR5} {pill|BC}", "Clinic", "7 (2d6)", "500eb (Expensive)", "2", "Action: a target with eyes within 25m/yds makes DV15 Resist Torture/Drugs or has Damaged Eye for 1 minute. Anti-Dazzle protects."],
                            ["Rocklin Augmentics Quick Digits {pill|IR5}", "Clinic", "3 (1d6)", "250eb (Premium)", "Cyberhand · meat arm OK", "With two or more: +1 to Conceal/Reveal Object, hand Contortionist, First Aid, Forgery, Language (Sign), Paramedic, Pick Lock, Pick Pocket. Doesn't stack with other complementary bonuses."],
                        ],
                        num: [2],
                    },
                },
                { h3: "Cyberlegs and leg options" },
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ["Cyberleg", "Hospital", "3 (1d6)", "100eb (Premium)", "Foundation: **3 slots**", "Replacement leg with a Standard Foot."],
                            ["Standard Foot", "Clinic", "2 (1d6/2)", "100eb (Premium)", "No slot · meat leg OK", "Normal-looking cyberfoot. Doesn't count as the meat leg's one piece."],
                            ["Grip Foot", "Clinic", "3 (1d6)", "500eb (Expensive)", "1 · paired", "No movement penalty for climbing."],
                            ["Jump Booster", "Clinic", "3 (1d6)", "500eb (Expensive)", "2 · paired", "No movement penalty for jumping."],
                            ["Skate Foot", "Clinic", "3 (1d6)", "500eb (Expensive)", "1 · paired", "Built-in inline skates, concealed. +6m/yds when you Run."],
                            ["Talon Foot", "Clinic", "3 (1d6)", "500eb (Expensive)", "1 · meat leg OK", "Foot blade: Light Melee Weapon (1d6, ROF 2), concealed."],
                            ["Web Foot", "Clinic", "3 (1d6)", "500eb (Expensive)", "1 · paired", "No movement penalty for swimming."],
                            ["Wyzard Romanova Cyberlegs {pill|IR3}", "Hospital", "14 (4d6)", "1,000eb (V. Expensive) the pair", "Paired legs, **3 slots** each", "Installed together; one item for cost and HL (not for Critical Injuries or repair). Each has a built-in Talon Foot (no slot, no HL) that can't be removed without wrecking the leg."],
                            ["Rocklin Augmentics Skydrivers {pill|IR5}", "Hospital", "14 (4d6)", "1,000eb (V. Expensive) the pair", "Paired legs, **2 slots** each", "As Romanova, with built-in Jump Boosters instead. Moved 4m/yds+ this Turn: kicks (Brawling or Martial Arts) against cover deal +3d6."],
                            ["PerfectFit Cyberfoot {pill|IR3}", "Clinic", "2 (1d6/2)", "100eb (Premium)", "1 · meat leg OK", "Action: resize the foot to fit any shoe. Paired: no penalty for unsuitable footwear."],
                            ["Prehensile Cyberfoot {pill|IR3}", "Clinic", "3 (1d6)", "1,000eb (V. Expensive)", "1", "Action: the cyberleg works as a cyberarm and the foot as a hand (Action to switch back). −4 MOVE (min 1) while switched, except in zero-g."],
                            ["Zero Gravity Thrusters {pill|IR3}", "Clinic", "3 (1d6)", "1,000eb (V. Expensive)", "2 · paired", "No movement penalties in zero gravity. Fuel tanks 100eb, 24 hours each."],
                        ],
                        num: [2],
                    },
                },
                { h3: "Any cyberlimb" },
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ["Hardened Shielding", "Clinic", "3 (1d6)", "1,000eb (V. Expensive)", "1", "The limb and its options can't be made inoperable by EMP (Microwavers…) or Non-Black ICE."],
                            ["Plastic Covering", "Mall", "0", "100eb (Premium)", "No slot", "Coloured or patterned plastic coat."],
                            ["Realskinn Covering", "Mall", "0", "500eb (Expensive)", "No slot", "Artificial skin coat."],
                            ["Superchrome Covering", "Mall", "0", "1,000eb (V. Expensive)", "No slot", "Shiny metal coat: +2 Wardrobe & Style (once)."],
                            ["Extra-Jointed Cyberlimb Upgrade {pill|IR2} {pill|BC}", "Clinic", "3 (1d6)", "500eb (Expensive)", "1; one per limb", "+2 Contortionist per limb, up to four limbs (+8)."],
                            ["Reinforced Cyberlimb Upgrade {pill|IR3} {pill|BC}", "Clinic", "3 (1d6)", "1,000eb (V. Expensive)", "1", "Immune to Broken Arm (cyberarm) or Broken Leg (cyberleg). The GM picks which limb a Critical Injury hits unless it says otherwise."],
                            ["Sponsored Covering {pill|IR3}", "Mall", "0", "50eb (Costly)", "No slot", "Lit advert on the limb. Keep the sponsor happy (show it daily, behave) and get 20eb on the 1st of each month; break the deal and they may repossess the arm."],
                        ],
                        num: [2],
                    },
                },
                { h3: "Cyberfingers {pill|BC}" },
                {
                    cards: [
                        {
                            title: "Modular hands",
                            blocks: [
                                { p: "A **Cyberfinger** is cyberware shaped like a finger, and it needs a modular hand: the **Modular Finger Cyberhand** (Cyberarm option, 5 fingers, can be the one piece in a meat arm) or the **Dynalar Modular Finger Enthusiast Cyberhand** (borgware, 2 slots, 8 fingers). Each comes full of Standard Cyberfingers; swap them for the ones below." },
                                { p: "The Dynalar Xtra-Dex Smart Glove {pill|IR4} counts as a Modular Finger Cyberhand for up to 5 Cyberfingers." },
                            ],
                        },
                        {
                            title: "Buying fingers",
                            blocks: [
                                { list: ["Every finger is its own piece of cyberware: pay its cost and HL, and each with HL above 0 costs 2 maximum Humanity.", "All are **Mall** installs, so you can fit them yourself.", "For 1d6/2, Black Chrome says always **round down** (Core rounds up). The fixed HL is 2 either way.", "Wirecutter/Scissor fingers are a pair: two fingers, one cost and one HL."] },
                            ],
                        },
                        {
                            title: "Hidden guns",
                            tone: "note",
                            blocks: [
                                { p: "The Dartgun and One Shot Special fingers need no Check to stay concealed if you wear a glove over them." },
                            ],
                        },
                    ],
                },
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ["Airhypo Cyberfinger {pill|BC}", "Mall", "3 (1d6)", "100eb (Premium)", "Modular hand", "An Airhypo concealed in the finger."],
                            ["Ballpoint Cyberfinger {pill|BC}", "Mall", "0", "100eb (Premium)", "Modular hand", "A ballpoint pen in the finger."],
                            ["Bullet Storage Cyberfinger {pill|BC}", "Mall", "3 (1d6)", "100eb (Premium)", "Modular hand", "Holds 2 rounds of any bullet-type ammunition, concealed without a Check."],
                            ["Dartgun Cyberfinger {pill|BC}", "Mall", "7 (2d6)", "500eb (Expensive)", "Modular hand", "Dartgun Exotic Weapon, one shot in the clip, concealed in the finger."],
                            ["Flashlight Cyberfinger {pill|BC}", "Mall", "3 (1d6)", "100eb (Premium)", "Modular hand", "A flashlight in the finger."],
                            ["Homing Tracer Cyberfinger {pill|BC}", "Mall", "3 (1d6)", "500eb (Expensive)", "Modular hand", "Points toward its linked tracer up to 1 mile (1.6 km) away. Comes with a removable fingernail tracer; spares 50eb (Costly)."],
                            ["Laser Pointer Cyberfinger {pill|BC}", "Mall", "3 (1d6)", "100eb (Premium)", "Modular hand", "With **four or more**: Action, a target within 25 m/yds makes DV13 Resist Torture/Drugs or has Damaged Eye for 1 minute. With **eight**: Damaged Eye until Treated."],
                            ["Lighter Cyberfinger {pill|BC}", "Mall", "3 (1d6)", "100eb (Premium)", "Modular hand", "A lighter in the fingertip."],
                            ["Lockpick Cyberfinger {pill|BC}", "Mall", "2 (1d6/2)", "100eb (Premium)", "Modular hand", "Lockpick and tension tool: all you need to pick non-electronic locks with Pick Lock."],
                            ["Microphone Cyberfinger {pill|BC}", "Mall", "2 (1d6/2)", "100eb (Premium)", "Modular hand", "Microphone feeding a linked Agent or other recorder."],
                            ["Mini Air Supply Cyberfinger {pill|BC}", "Mall", "2 (1d6/2)", "500eb (Expensive)", "Modular hand", "10 minutes of air; refills from the air around you in 1 hour."],
                            ["One Shot Special Cyberfinger {pill|BC}", "Mall", "7 (2d6)", "100eb (Premium)", "Modular hand", "Exotic Heavy Pistol, one shot in the clip. Can still fire Non-Basic Ammunition."],
                            ["Spray Paint Cyberfinger {pill|BC}", "Mall", "3 (1d6)", "100eb (Premium)", "Modular hand", "Mini-canister of one colour of spray paint with a nozzle."],
                            ["Squirt Cyberfinger {pill|BC}", "Mall", "3 (1d6)", "100eb (Premium)", "Modular hand", "Sprays a liquid you load (sanitiser, perfume, BBQ Kibble dressing). Acid destroys the finger."],
                            ["Standard Cyberfinger {pill|BC}", "Mall", "0", "20eb (Everyday)", "Modular hand", "Just a finger."],
                            ["Wirecutter/Scissor Cyberfingers {pill|BC}", "Mall", "3 (1d6)", "100eb (Premium)", "Modular hand, **2 fingers**", "Retractable blades along two fingers make wirecutters or scissors. In a pinch, a Poor Quality Light Melee Weapon. One cost and HL for the pair."],
                        ],
                        num: [2],
                    },
                },
                { h3: "Worn gear that takes limb options" },
                {
                    table: {
                        head: ["Gear", "Cost", "Takes", "Effect"],
                        rows: [
                            ["Mercurius Cyberchair {pill|IR1}", "100eb (Premium)", "No options", "Rocklin wheelchair: MOVE 5 (minus Armor Penalties), every movement option, stairs at no penalty. Steer with Interface Plugs or a hand. Attacks on it hit the pilot; MOVE Critical Injuries hit the chair (Cybertech fixes). EMP-proof."],
                            ["Spider Cyberchair {pill|IR1}", "1,000eb (V. Expensive)", "**4 slots** for Cyberarm, Cyberleg or Cyberlimb options, always count as paired", "As Mercurius, on four hydraulic legs. Options cost the same as in a cyberlimb. Chair and options EMP-proof."],
                            ["CyberDude Smart Glove {pill|IR5}", "750eb (Expensive)", "Subdermal Grip + **2 slots** for Cyberarm or Cyberlimb options", "Options work while worn; on or off is an Action. Hides the non-finger options of the hand under it. Not concealable."],
                            ["Dynalar Xtra-Dex Smart Glove {pill|IR4}", "1,000eb (V. Expensive)", "**2 slots** for Cyberarm or Cyberlimb options, plus up to 5 Cyberfingers", "Works while connected by Interface Plugs; on or off is an Action. Hides the options of the arm under it. Not concealable. Counts as a Modular Finger Cyberhand for the Cyberfingers above."],
                            ["MechaMan Smart Glove {pill|BC}", "500eb (Expensive)", "Subdermal Grip + **1 slot** for a Cyberarm or Cyberlimb option", "Tokyo Dynamics biking glove. Options cost the same as in a Cyberarm and work while worn; on or off is an Action. Options in the hand under it, cyber or meat, are blocked. The Subdermal Grip still needs a Neural Link. Not concealable."],
                            ["SlamDance Tasmanskiy Klô {pill|BC}", "5,000eb (Luxury)", "**1 slot** for a Cyberarm or Cyberlimb option", "Battleglove with a triple-bladed Excellent Quality Exotic Very Heavy Melee Weapon (4d6, ROF 1): draw and stow without an Action, that hand does nothing else while out. +2 Interrogation when you threaten someone with it. Options cost the same as in a Cyberarm; options in the arm under it are blocked. On or off is an Action."],
                        ],
                    },
                },
            ],
        },
        {
            id: "borgware",
            title: "Borgware",
            source: "Core Rulebook pp. 116, 367; Interface RED vol. 3 pp. 85–86, 105–108, vol. 4 pp. 20–22; Black Chrome pp. 9, 17, 51–55, 161",
            blocks: [
                { p: "Borgware replaces most of the body or adds to it beyond the human plan. Each piece lowers maximum Humanity by **4**, not 2." },
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ["Artificial Shoulder Mount", "Hospital", "14 (4d6)", "1,000eb (V. Expensive)", "Max 1", "Mount 2 more Cyberarms under the first pair."],
                            ["Borgware Hardened Shielding {pill|BC}", "Hospital", "14 (4d6)", "1,000eb (V. Expensive)", "One piece of borgware you already have", "That piece and the shielding can't be disabled, made inoperable or destroyed by electric shock, Microwaver or EMP, or by Non-Black ICE effects. Keeps a Linear Frame running."],
                            ["Implanted Linear Frame Sigma", "Hospital", "14 (4d6)", "1,000eb (V. Expensive)", "Needs BODY 6 and Grafted Muscle and Bone Lace", "**BODY becomes 12** (not above 12). HP and Death Save change."],
                            ["Implanted Linear Frame Beta", "Hospital", "14 (4d6)", "5,000eb (Luxury)", "Needs BODY 8 and 2 Grafted Muscle and Bone Lace", "**BODY becomes 14** (not above 14). HP and Death Save change."],
                            ["MultiOptic Mount", "Hospital", "14 (4d6)", "1,000eb (V. Expensive)", "Max 1", "Mount up to 5 more Cybereyes (bought separately)."],
                            ["Sensor Array", "Clinic", "14 (4d6)", "1,000eb (V. Expensive)", "Max 1 · Cyberaudio Suite (no slot)", "Rabbit-ear antennae: **+5 Cyberaudio option slots**."],
                            ["Internal Linear Frame Omega {pill|IR3}", "Hospital", "28 (8d6)", "10,000eb (Super Luxury)", "Needs BODY 10 and 3 Grafted Muscle and Bone Lace", "**BODY becomes 16** (not above 16). HP and Death Save change. Counts as **2 borgware** for maximum Humanity."],
                            ["Cyclops International Bug Eye {pill|IR3}", "Hospital", "14 (4d6)", "500eb (Expensive)", "—", "Oversized insect-style cybereye with **5 Cybereye option slots**."],
                            ["Kiroshi MonoVision {pill|IR3}", "Hospital", "14 (4d6)", "500eb (Expensive)", "Not in a MultiOptic Mount", "Visor replacing both eyes: **3 Cybereye option slots**, options always count as paired. If it's your only sight, Lost Eye's effects (Death Save penalty too) are doubled."],
                            ["Heavy Subdermal Plating {pill|IR3}", "Hospital", "14 (4d6)", "5,000eb (Luxury)", "External body · needs BODY 10 (FBCs exempt)", "Subdermal Armor at **SP13** body and head. −2 REF, DEX and MOVE unless BODY 14+ or an FBC. 1 SP back in each per day of natural healing."],
                            ["Dragoon Plating {pill|IR3}", "Hospital", "14 (4d6)", "5,000eb (Luxury)", "External body · needs BODY 16 (FBCs exempt)", "**SP15** body and head, −2 REF, DEX and MOVE. Jettison as an Action; call a loose set within 6m/yds back as an Action. 1 SP back per day without SP loss. Spare sets 1,000eb."],
                            ["Dragoon Plating, Metalgear {pill|IR3}", "Hospital", "14 (4d6)", "15,000eb (Super Luxury)", "External body · needs BODY 16 (FBCs exempt)", "As Dragoon Plating, at **SP18** and −3. Spare sets 5,000eb."],
                        ],
                        num: [2],
                    },
                },
                {
                    p: "Spotting a frame {pill|IR4}: an Internal Sigma shows through tight clothes or bare skin to a DV13 Cybertech Check, a Beta to DV9 (and is hard to hide at all), and an Omega is obvious to anyone.",
                    muted: true,
                },
                {
                    p: "Also borgware, in their own tables: David's Experimental Sandevistan {warn|Mission Kit} ([Neuralware](#neuralware)); Projectile Launch System {warn|Mission Kit} and Dynalar Modular Finger Enthusiast Cyberhand {pill|BC} ([Cyberlimbs](#cyberlimbs)); the Biosystem and Zetatech CyberConductor ([FBC](#fbc)).",
                    muted: true,
                },
                { h3: "Linear frames {pill|BC}" },
                {
                    cards: [
                        {
                            title: "Internal or external",
                            blocks: [
                                { p: "Most Black Chrome frames come in two forms. **Internal**: installed in the body as cyberware, Hospital, needs BODY 8 and two Grafted Muscle and Bone Lace, 14 (4d6) HL, borgware. **External**: worn and piloted, no Humanity Loss." },
                            ],
                        },
                        {
                            title: "Wearing one",
                            tone: "threat",
                            blocks: [
                                { p: "An external frame needs **two installations of Interface Plugs** (except the EL-F4-NT) and goes on or off with an Action. Its BODY doesn't raise your HP or change your Death Save." },
                            ],
                        },
                        {
                            title: "Every frame",
                            blocks: [
                                { p: "While properly connected, **BODY becomes 12**. None of these can take BODY to 13 or higher." },
                            ],
                        },
                    ],
                },
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ["Fūma Kotarō Linear Frame {pill|BC}", "Hospital (internal) or worn", "14 (4d6) internal", "5,000eb (Luxury)", "Internal: BODY 8, 2 Grafted Muscle and Bone Lace · external: 2 Interface Plugs", "Silent Yakuza stealth frame. BODY 12, **+2 Stealth**. Draw or sheathe without an Action either its two Excellent Quality Exotic Heavy Melee Weapons (3d6, ROF 2) or its Excellent Quality Exotic Light (1d6, ROF 2) and Very Heavy (4d6, ROF 1) blades; all concealed when sheathed. A drawn blade fills that hand."],
                            ["LF-001 SWAT Linear Frame {pill|BC}", "Hospital (internal) or worn", "14 (4d6) internal", "5,000eb (Luxury)", "Internal: BODY 8, 2 Grafted Muscle and Bone Lace · external: 2 Interface Plugs", "Polska CyberTechnologies tactical frame. BODY 12; no movement penalty for climbing or swimming."],
                            ["Vermilion Linear Frame {pill|BC}", "Hospital (internal) or worn", "14 (4d6) internal", "5,000eb (Luxury)", "Internal: BODY 8, 2 Grafted Muscle and Bone Lace · external: 2 Interface Plugs", "Wyzard Technologies spine-mounted frame. BODY 12; no movement penalty for jumping; works as paired Skate Feet."],
                            ["EL-F4-NT Linear Frame {pill|BC}", "Worn (external only)", "—", "5,000eb (Luxury)", "No Interface Plugs: manual controls", "Zhirafa dockworker's frame. BODY 12 (no HP or Death Save change); a pair of Techtools always to hand. On or off is an Action."],
                        ],
                        num: [2],
                    },
                },
            ],
        },
        {
            id: "fbc",
            title: "Full-body conversions {pill|IR3}",
            source: "Interface RED vol. 3 pp. 93–111 (Going Metal); vol. 5 p. 101",
            blocks: [
                {
                    p: "Your brain moves into a **Biosystem** (10,000eb, 4d6 Humanity), which is then installed in an FBC body. It's permanent: the meat body is gone. Surgeons usually make you remove your old cyberware and go through therapy first; old cyberware moved across without that keeps its Humanity Loss, otherwise it's a fresh install.",
                },
                {
                    cards: [
                        {
                            title: "What you keep",
                            blocks: [
                                { p: "Your Skills and INT, COOL, TECH, WILL, LUCK and EMP. **BODY, HP and Death Save** come from the body (its Linear Frame). REF, DEX and MOVE can change with its cyberware (Internal Hydraulics)." },
                            ],
                        },
                        {
                            title: "Chrome rules",
                            tone: "ok",
                            blocks: [
                                { list: ["No HL and no maximum-Humanity cost for the body's Cyberarms, Cyberlegs, Cybereyes, Cyberaudio Suite, Cyberskull, Internal Linear Frame and Neural Link.", "Option slots from foundations, and the Internal and External 7s, are **doubled**.", "You count as having any Grafted Muscle and Bone Lace a piece requires.", "Take the average HL instead of rolling, for the body and anything new."] },
                            ],
                        },
                        {
                            title: "Living in metal",
                            tone: "ok",
                            blocks: [
                                { list: ["Damage hits the body, not you. Immune to Wound State penalties (Death Saves still apply).", "Immune to Broken Jaw, Collapsed Lung, Concussion, Cracked Skull, Crushed Windpipe, Lost Ear, Spinal Injury, Torn Muscle and Whiplash: ignore them, no reroll.", "Immune to disease, poison, drugs and pharmaceuticals unless injected into the Biosystem's port. Immune to radiation; no breathing, food or water.", "Sleep needed, but no penalty for bad beds or crammed housing. Touch, smell and taste are simulated and can be switched off."] },
                            ],
                        },
                        {
                            title: "Upkeep",
                            tone: "threat",
                            blocks: [
                                { list: ["**Good Prepak lifestyle** (600eb/month) or better: regain HP equal to BODY each day of natural healing, and a DV15 Cybertech Check (4 hours) restores full HP (failure: half). You can repair yourself.", "Glucose-Rich Brain Solution (100eb) into the Biosystem monthly, free with Good Prepak. Skip a month: −2 to all Checks. Skip two: you die.", "Cryobags, cryotanks and Speedheal don't work on you."] },
                            ],
                        },
                        {
                            title: "The Biosystem",
                            blocks: [
                                { p: "Borgware, hardened against EMP, immune to radiation. Out of a body it can only watch and talk (therapy by braindance still works) and is Cover with 25 HP; a direct hit on the brain kills. In a body it can't be targeted. Violent removal, or over a minute outside it after surgery, is death. No cyberware goes into the Biosystem itself." },
                            ],
                        },
                        {
                            title: "Building one",
                            blocks: [
                                { p: "A Tech can assemble a body from parts: 2 Cyberarms, Cyberaudio Suite, 2 Cybereyes (or a MonoVision), 2 Cyberlegs, Cyberskull, Internal Linear Frame, Neural Link. DV29 Cybertech, 1 hour, parts survive failure. Medical-grade cyberware can't be used." },
                            ],
                        },
                    ],
                },
                { h3: "FBC bodies" },
                {
                    table: {
                        head: ["Body", "Cost", "Package HL", "Frame", "Its Humanity-costing cyberware"],
                        rows: [
                            ["Rocklin Augmentics Alpha Class", "9,900eb (Expensive)", "21 (6d6)", "Sigma", "Interface Plugs, Subdermal Armor. The entry-level classic."],
                            ["Raven Microcybernetics Gemini", "10,200eb (Expensive)", "14 (4d6)", "Sigma", "Sexual implant, Skin Weave. Gemini Sculpt, Techhair and Shift Tacts free of HL: passes for human."],
                            ["Trauma Team Kildare", "12,200eb (V. Expensive)", "39 (3d6/2 + 10d6)", "Sigma, MonoVision", "Amplified Hearing, Chyron, Image Enhance, LL/IR/UV, Medscanner, MicroOptics, MicroWaldo, Radio Communicator, Techscanner, Tool Hand with Airhypo."],
                            ["Dynalar Aquarius", "13,000eb (V. Expensive)", "37 (2d6/2 + 10d6)", "Sigma", "LL/IR/UV ×2, Radar Detector, Radar/Sonar, Radio Communicator, Subdermal Armor, Web Foot ×2."],
                            ["Militech Enforcer", "16,800eb (V. Expensive)", "53 (3d6/2 + 13d6)", "Sigma, MonoVision", "Anti-Dazzle, Audio Recorder, Heavy Subdermal Plating, Hidden Holster, LL/IR/UV, Popup Grenade Launcher, Popup Melee (Stun Baton), Radio Communicator, Subdermal Grip, Targeting Scope, Voice Stress Analyzer."],
                            ["Cybermatrix Inc. Copernicus", "17,300eb (V. Expensive)", "52 (2d6/2 + 15d6)", "Sigma, MonoVision", "Anti-Dazzle, EMP Coating ×2, Grapple Hand ×2, Internal Hydraulics, Prehensile Cyberfoot ×2, Radar/Sonar, Radio Communicator, Tool Hand ×2, Zero Gravity Thrusters ×2."],
                            ["Dynalar Brimstone", "17,600eb (V. Expensive)", "53 (1d6/2 + 15d6)", "Sigma", "Amplified Hearing, Brimstone Coating, Heavy Subdermal Plating, LL/IR/UV ×2, Radar/Sonar, Radio Communicator, 2 Tech-Upgraded (+1 capacity) Popup Grenade Launchers."],
                            ["Moore Technologies Sheol", "19,600eb (V. Expensive)", "32 (1d6/2 + 9d6)", "Beta", "Chemical Analyzer, Chipware Socket, Chyron, Heavy Subdermal Plating, Internal Agent, Radiation Detector."],
                            ["NovelTech Samson", "20,500eb (Luxury)", "39 (3d6/2 + 10d6)", "Omega", "Anti-Dazzle ×2, Chyron, Internal Agent, Radiation Detector, Subdermal Armor, Techscanner, Tool Hand ×2."],
                            ["Militech Spyder 2.0", "24,900eb (Luxury)", "73 (1d6/2 + 22d6)", "Beta, MonoVision, 4 Cyberarms", "Amplified Hearing, Artificial Shoulder Mount, Chameleon Coating, Chipware Socket, Grapple Hand ×4, Grip Foot ×2, Image Enhance, Internal Agent, LL/IR/UV, MicroVideo, Tactile Boost, TeleOptics, Tuned Hydraulics."],
                            ["Raven Microcybernetics Wiseman", "27,480eb (Luxury)", "70 (3d6/2 + 19d6)", "Sigma", "Netrunner body: Chyron, Cyberdeck ×4 in the arms (decks and programs included), Integrated Bodyweight Coating ×3, Integrated Cyberdeck Upgrade ×4, Internal Agent, Virtuality ×2."],
                            ["Militech Eclipse", "29,200eb (Luxury)", "67 (2d6/2 + 19d6)", "Beta, MonoVision", "Amplified Hearing, Chameleon Coating ×3, Grip Foot ×2, LL/IR/UV, Radio Communicator, Scrambler, Subdermal Armor, Subdermal Pocket ×2, Tech-Upgraded Popup Melee (Kendachi Mono-Three), Tuned Hydraulics."],
                            ["Militech Dragoon Revised War Platform", "35,000eb (Super Luxury)", "64 (3d6/2 + 18d6)", "Omega", "Anti-Dazzle ×2, Chyron, Dragoon Plating, EMP Coating ×2, Internal Agent, LL/IR/UV ×2, Reinforced Cyberlimb ×4, Subdermal Grip ×2, Tuned Hydraulics."],
                        ],
                        num: [2],
                    },
                },
                {
                    p: "Every body: Hospital install, needs a Biosystem, and comes with its Cyberarms, Cyberaudio Suite, eyes, Cyberlegs, Cyberskull, frame and Neural Link at no HL. Frames give BODY 12 (Sigma), 14 (Beta) or 16 (Omega). Package HL dice: the halved die rounds up. The listed price category is for availability.",
                    muted: true,
                },
                { h3: "FBC-only cyberware" },
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ["Biosystem", "Hospital", "14 (4d6)", "10,000eb (Super Luxury)", "Borgware", "Holds your brain; required for any FBC body. All your old cyberware comes out when it goes in."],
                            ["FBC Brimstone Coating", "Hospital", "7 (2d6)", "1,000eb (V. Expensive)", "External", "Immune to fire damage (incendiaries, flamethrowers) and can't be set on fire."],
                            ["FBC Chameleon Coating", "Hospital", "7 (2d6)", "1,000eb (V. Expensive)", "External", "Hold still 1 minute, then cloak freely: hidden from all sight, LL/IR/UV too, unless DV17 Perception. Moving over 2m/yds in a round ends it. 2nd install: 30 seconds; 3rd: 3 rounds."],
                            ["FBC EMP Coating", "Hospital", "7 (2d6)", "1,000eb (V. Expensive)", "External", "When an EMP effect would disable your cyberware, one EMP Coating goes inoperable instead. More installs, more layers."],
                            ["FBC Gemini Sculpt", "Hospital", "0", "1,000eb (V. Expensive)", "External", "Human shape in a Realskinn shell: passes for human except to infrared. Not with an Omega frame or BODY 16+."],
                            ["FBC Integrated Bodyweight Coating", "Hospital", "7 (2d6)", "1,000eb (V. Expensive)", "External", "2 hardware-only slots shared by all your cyberware-integrated Cyberdecks (+2 per extra install), which connect without Interface Plugs. Still one deck at a time; no Bodyweight Suit."],
                            ["Internal Hydraulics Upgrade", "Hospital", "3 (1d6)", "1,000eb (V. Expensive)", "Internal · Internal Linear Frame", "REF, DEX and MOVE become **4** unless already higher. Armor Penalties and Critical Injuries still lower them."],
                            ["Internal Hydraulics Upgrade, Tuned", "Hospital", "3 (1d6)", "5,000eb (Luxury)", "Internal · Internal Linear Frame", "As above, at **6**."],
                            ["Internal Hydraulics Upgrade, Perfected", "Hospital", "3 (1d6)", "20,000eb (Super Luxury)", "Internal · Internal Linear Frame", "As above, at **8**."],
                            ["Zetatech CyberConductor, Integrated {pill|IR5}", "Hospital", "14 (4d6)", "1,000eb (V. Expensive)", "Borgware · Internal, 3 slots · max 1", "Holds up to 3 Cyberdecks and links your cyberware decks. Switch decks as a Meat Action while Jacked In (active programs derezz) with no damage."],
                        ],
                        num: [2],
                    },
                },
            ],
        },
        {
            id: "exotics",
            title: "Bioexotics {pill|IR2}",
            source: "Core Rulebook pp. 226–227; Interface RED vol. 2 pp. 66–74 (Exotics of 2045)",
            blocks: [
                {
                    table: {
                        head: ["Bodysculpting", "Install", "HL", "Cost", "Effect"],
                        rows: [
                            ["Standard Bodysculpting", "Clinic", "0", "500eb (Expensive)", "Any human look, cosmetic or therapeutic. Medtech DV15, materials 100eb."],
                            ["Exotic Bodysculpting", "Hospital", "4d6", "1,000eb (V. Expensive)", "Whiskers, fur, tails, hooves, fins: all style, no function (that takes chrome). Medtech DV17, materials 500eb."],
                        ],
                        num: [2],
                    },
                },
                {
                    p: "You can't Bodysculpt yourself. A Medtech's surgery takes 4 hours; failure wastes the materials and 2 hours.",
                    muted: true,
                },
                { h3: "Biotechnica packages at The Zoo" },
                {
                    list: [
                        "A month at The Zoo: Exotic Bodysculpting plus every piece of cyberware listed, lifestyle included. Therapy there fixes the package's HL at the listed number.",
                        "Already have some of it: −2 HL per piece you already have (−4 per borgware). No duplicates unless they stack; they'll rip out whatever's in the way, so free up slots.",
                        "Leave early and you roll the HL for the Exotic Bodysculpting and every new piece as if all installed at once.",
                        "The price category is for availability only. At character generation you can pool the 1,500eb sell-your-soul money ([How it works](#basics)) with any non-fashion money for a package.",
                    ],
                },
                {
                    table: {
                        head: ["Package", "Cost", "HL", "Chrome (besides Exotic Bodysculpting)"],
                        rows: [
                            ["Demonique", "2,100eb (V. Expensive)", "14", "Combat Tail, Cyberaudio Suite + Voice Stress Analyzer, 2 Cyberlegs, Neural Link, Subdermal Armor."],
                            ["Embrace Rodentia", "2,100eb (V. Expensive)", "16", "Cyberaudio + Amplified Hearing, 2 Cybereyes + LL/IR/UV ×2, Sensor Array."],
                            ["KatNip", "2,200eb (V. Expensive)", "18", "2 Cybereyes + LL/IR/UV ×2, 2 Cyberlegs, Grafted Muscle and Bone Lace, Scratchers ×2."],
                            ["LagoForm", "2,100eb (V. Expensive)", "16", "Cyberaudio + Amplified Hearing, 2 Cyberlegs + Jump Booster ×2, Sensor Array."],
                            ["LupaForm", "2,200eb (V. Expensive)", "20", "Chipware Socket + Olfactory Boost (fixed), Combat Jaw, Cyberaudio + Amplified Hearing, 2 Cybereyes + LL/IR/UV ×2, Neural Link."],
                            ["Serpentize Yourself", "2,100eb (V. Expensive)", "16", "Chipware Socket + Olfactory Boost (fixed), 2 Cybereyes + LL/IR/UV ×2, Neural Link, Vampyres."],
                            ["AquaForm", "4,500eb (V. Expensive)", "22", "Combat Jaw, 2 Cybereyes + LL/IR/UV ×2, 2 Cyberlegs + Web Foot ×2, Gills, Radar/Sonar Implant."],
                            ["BigKatt", "7,000eb (Luxury)", "36", "Combat Jaw, 2 Cybereyes + LL/IR/UV, 2 Cyberlegs + Grip Foot ×2 and Jump Booster ×2, Grafted Muscle and Bone Lace ×2, Neural Link + Reflex Co-Processor and Sandevistan, Wolvers ×2."],
                            ["Bughouse", "6,600eb (Luxury)", "48", "Combat Jaw, 2 Cyberarms + Extra-Jointed ×2, 6 Cybereyes + Image Enhance ×2, LL/IR/UV ×2 and MicroOptics, 2 Cyberlegs + Extra-Jointed ×2 and Jump Booster ×2, MultiOptic Mount."],
                            ["NeuHuman", "4,000eb (V. Expensive)", "32", "Standard Bodysculpting instead. Appetite Controller, Biomonitor, Chipware Socket + Pain Editor (fixed), 2 Cybereyes + Anti-Dazzle ×2 and Chyron, Cyberaudio + Level Damper and Internal Agent, Enhanced Antibodies, Heuristic Health Monitor, Nasal Filters, Neural Link + Reflex Co-Processor, NeuTongue, Toxin Binders."],
                            ["UrsaForm", "8,200eb (Luxury)", "52", "Two Chipware Sockets + Pain Editor and Olfactory Boost (fixed), Combat Jaw, 2 Cyberarms + Wolvers ×2, Cyberaudio + Amplified Hearing, 2 Cybereyes + LL/IR/UV ×2, 2 Cyberlegs + Grip Foot ×2, Grafted Muscle and Bone Lace, Linear Frame Sigma, Neural Link."],
                            ["Draconic FantaForm", "11,000eb (Super Luxury)", "34", "Combat Jaw, Combat Tail, 2 Cyberarms, 2 Cybereyes, 2 Cyberlegs, Firebreather, Grafted Muscle and Bone Lace ×2, Linear Frame Beta, Neural Link, Subdermal Armor, Wolvers ×2."],
                            ["Dwarvish FantaForm", "2,100eb (V. Expensive)", "12", "2 Cybereyes + LL/IR/UV ×2, Grafted Muscle and Bone Lace, Toxin Binders."],
                            ["Elvish FantaForm", "2,100eb (V. Expensive)", "16", "Cyberaudio + Amplified Hearing, 2 Cybereyes + Image Enhance ×2 and LL/IR/UV ×2."],
                            ["Merish FantaForm", "3,600eb (V. Expensive)", "24", "Chipware Socket + Tactile Boost (fixed), 2 Cybereyes + LL/IR/UV ×2, 2 Cyberlegs + Web Foot ×2, Gills, Neural Link."],
                            ["Ogrish FantaForm", "4,000eb (V. Expensive)", "12", "Chipware Socket + Pain Editor (fixed), Enhanced Antibodies, Grafted Muscle and Bone Lace, Neural Link, Subdermal Armor."],
                            ["Orcish FantaForm", "2,500eb (V. Expensive)", "12", "2 Cybereyes + LL/IR/UV ×2, Grafted Muscle and Bone Lace, Skin Weave."],
                        ],
                        num: [2],
                    },
                },
                {
                    p: "The new chrome these packages use (Appetite Controller, Combat Jaw, Combat Tail, Extra-Jointed Cyberlimb Upgrade, Firebreather, Heuristic Health Monitor, NeuTongue, Reflex Co-Processor) is in the tables above under its type.",
                    muted: true,
                },
            ],
        },
    ],
    sources: [
        "Cyberpunk RED Core Rulebook, pp. 108–118 (cyberware chapter), 148 (Upgrade Expertise), 223–232 (cyberware Critical Injuries, surgery, Medical-grade cyberware, Bodysculpting, therapy, cyberpsychosis), 338 (Night Market installs), 345 and 348 (EMP), 358–367 (Night Market cyberware listings)",
        "Cyberpunk RED FAQ v1.3 (option slots per type, reinstalling, cyberweapon quality, EMP and linear frames)",
        "Cyberpunk: Edgerunners Mission Kit, Rule Book pp. 25–27 (The 2070s: Neuroports, quickhacking cyberware), 34–36 (cyberware), 40 (rules reference); Edgerunner's Handbook pp. 8–10",
        "Black Chrome, pp. 9 (keywords), 15–26 (Cyberware and Cyberfingers), 37 (MechaMan Smart Glove), 51–55 (Linear Frames), 99 (Tasmanskiy Klô), 157–161 (Black Chrome Lists)",
        "Interface RED vol. 1 pp. 37–39 and the Cyberchairs DLC v1.1",
        "Interface RED vol. 2 pp. 65–74 (Exotics of 2045)",
        "Interface RED vol. 3 pp. 45–49 (Must Have Cyberware Deals), 83–90 (12 Days of Cybermas), 91–111 (Going Metal)",
        "Interface RED vol. 4 p. 7 (Hornet's Pharmacy), pp. 20–22 (Black Chrome+), p. 66 (12 Days of Gearmas)",
        "Interface RED vol. 5 p. 31 (All About Agents), p. 82 (Your New Best Friend), pp. 99–104 (12 Days of REDmas)",
    ],
};
