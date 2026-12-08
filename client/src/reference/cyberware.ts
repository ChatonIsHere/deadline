import type { Cyberware } from '@shared/compendium';
import { itemBlock, itemTable, type ItemTableOptions } from './from-compendium';
import type { RefBlock, RefContent } from './types';

// Item tables come from the compendium (src/shared/compendium/cyberware.ts), so both always agree.

const cat =
    (...c: string[]) =>
    (e: Cyberware) =>
        c.includes(e.category);
const ids =
    (...i: string[]) =>
    (e: Cyberware) =>
        i.includes(e.id);

/** A cyberware table with the sentences every row repeats cut from its Notes (the section says them once) */
function trimmed(opts: ItemTableOptions<'cyberware'>, ...cut: RegExp[]): RefBlock {
    const t = itemTable('cyberware', opts);
    const last = t.head.length - 1;
    return { table: { ...t, rows: t.rows.map((r) => r.map((c, i) => (i === last ? cut.reduce((s, x) => s.replace(x, ''), c).trim() : c))) } };
}

export const cyberware: RefContent = {
    eyebrow: "Cyberpunk RED · Chrome",
    blurb: "Every piece of cyberware you can buy, by type: install, Humanity Loss, slots, cost and what it does, straight from the compendium. Plus option slots, installation, Humanity and maximum Humanity, EMP and damage, removing chrome, Cyberware Enhancements, borgware and linear frames, full-body conversions, Bodysculpting and Bioexotics. Core Rulebook, the Edgerunners Mission Kit (Neuroport, 2070s chrome and its Enhancements), Black Chrome, Interface RED, Danger Gal Dossier and the DLCs.",
    sections: [
        {
            id: "basics",
            title: "How cyberware works",
            source: "Core Rulebook pp. 110–111, 220, 226, 338, 358; FAQ v1.3 p. 6",
            blocks: [
                { p: "Names in the tables open the full entry; [every piece of cyberware in the compendium](/compendium/cyberware) is one list to search and sort." },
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
                                { list: ["While you have a Critical Injury related to it: get it Treated first.", "On yourself, unless its typical installation is **Mall**.", "Without its foundation or required piece (each row's Needs column).", "Without a [Neuroport](#neuroport), if it isn't Medical-grade {warn|Mission Kit}."] },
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
                        "**Slots** is the option slots it takes in its foundation (or of the 7, for Fashionware and Internal and External Body); *holds N* marks a foundation with N slots of its own. **Needs** is the foundation or piece it requires.",
                        "The tag after a name says which book it's from: {pill|Mission Kit} the Edgerunners Mission Kit (the table's rules), {pill|BC} Black Chrome, {pill|IR1} … {pill|IR5} Interface RED volumes 1–5, and so on; no book tag means Core Rulebook. Other tags are keywords: {pill|Paired}, {pill|Meat arm OK}, {pill|Borgware}, {pill|Speedware}, {pill|Weapon}, {pill|Worn} (no surgery, no Humanity Loss).",
                        "{pill|Non-canon} marks the VA-11 HALL-A DLC's chrome, which the Night Market Index calls non-canon: the GM's call.",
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
                                { p: "The eyes glow while it works: blue for data, money transfers or getting into a computer, gold on a call. Most people get theirs as children." },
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
                    p: "The Neuroport, Neuroport Cyberdeck Port, Self-ICE, Ex-Disk, Berserk Implant and David's Experimental Sandevistan are rows under [Neuralware](#neuralware); Gorilla Arm, Mantis Blade, Monowire and Projectile Launch System under [Cyberlimbs](#cyberlimbs), with the [Enhancements](#enhancements) for the first three. In 2045 play the GM can still allow them: someone had to invent them.",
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
                                { list: ["Each piece of cyberware: **−2** maximum Humanity", "Each piece of borgware: **−4**", "Cyberware with 0 Humanity Loss: no effect", "Internal Linear Frame Omega counts as 2 borgware: **−8** {pill|IR3}", "Cyberfingers in a Dynalar Enthusiast hand: no effect {pill|BC}", "In a full-body conversion, only the Biosystem and the body you're in count ([FBC](#fbc)) {pill|IR3}"] },
                                { p: "Removing the cyberware is the only way to raise the maximum back. Therapy: [Medtech](/reference/medtech#therapy)." },
                                { p: "The board keeps this count for runners who track Humanity: [How the board handles it](/reference/house-rules#board)." },
                            ],
                        },
                        {
                            title: "No Humanity Loss",
                            tone: "ok",
                            blocks: [
                                { list: ["A cloned replacement or [Medical-grade](/compendium/cyberware/medical-grade-cyberware) cyberware for a lost or missing part: full function, no option slots, no Humanity Loss. Included with a hospital visit, or 50eb on its own.", "Medical implants with a therapeutic use.", "A [Neuroport](#neuroport) taken at character generation, which doesn't lower maximum Humanity either {warn|Mission Kit}.", "[Standard Bodysculpting](/compendium/cyberware/standard-bodysculpting) (therapeutic or cosmetic). [Exotic Bodysculpting](/compendium/cyberware/exotic-bodysculpting) costs 4d6 Humanity ([Bioexotics](#exotics)).", "Worn alternatives (Smart Lens, Smart Ears, smart gloves, Cyberchairs, external linear frames): no surgery and no Humanity Loss for the item itself."] },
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
                itemBlock("cyberware", { filter: cat("Fashionware"), columns: ["Install", "HL", "Slots"] }),
            ],
        },
        {
            id: "neuralware",
            title: "Neuralware and chipware",
            source: "Core Rulebook pp. 112, 359–360; Interface RED vol. 2 p. 73, vol. 3 pp. 85–86; Black Chrome pp. 17–18, 21; Edgerunners Mission Kit Rule Book pp. 34–36; Hope Reborn+ p. 22; Going Quiet p. 7; Mixing Drinks, Changing Lives p. 15",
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
                itemBlock("cyberware", { filter: (e) => e.category === "Neuralware" || e.id === "subdermal-grip" }),
                { h3: "Chips" },
                itemBlock("cyberware", { filter: cat("Chipware"), columns: ["HL", "Needs"] }),
            ],
        },
        {
            id: "cyberoptics",
            title: "Cyberoptics",
            source: "Core Rulebook pp. 112–113, 360–361; Interface RED vol. 3 pp. 85–86, vol. 5 p. 82; Black Chrome pp. 19, 22; Micro Chrome p. 1; Danger Gal Dossier p. 148; The 12 Days of Cutiemas pp. 6–7; Mixing Drinks, Changing Lives p. 16",
            blocks: [
                { p: "Each Cybereye replaces a meat eye and has **3 slots**. Paired options need two cybereyes, one in each, and you pay cost and HL for both. Bigger eye mounts are under [Borgware](#borgware). A worn [Smart Lens](/compendium/cyberware/smart-lens) gives an eye one Cybereye option slot without surgery: the option still costs its own HL, and paired options can't go in." },
                itemBlock("cyberware", { filter: (e) => e.category === "Cyberoptics" || e.id === "smart-lens" }),
            ],
        },
        {
            id: "cyberaudio",
            title: "Cyberaudio",
            source: "Core Rulebook pp. 113, 361–362; Interface RED vol. 5 pp. 31, 101; Black Chrome p. 17; Mixing Drinks, Changing Lives p. 16",
            blocks: [
                { p: "One Cyberaudio Suite only, hidden in the inner skull, with **3 slots**. A Sensor Array ([Borgware](#borgware)) adds 5 more. Worn [Smart Ears](/compendium/cyberware/smart-ears) hold 2 options while you wear them." },
                itemBlock("cyberware", { filter: (e) => e.category === "Cyberaudio" || e.id === "smart-ears" }),
            ],
        },
        {
            id: "internal",
            title: "Internal body cyberware",
            source: "Core Rulebook pp. 114, 362–363; Interface RED vol. 2 pp. 72–73, vol. 3 pp. 46–48, 105, vol. 4 p. 7, vol. 5 pp. 82, 101; Black Chrome pp. 20, 22; Mixing Drinks, Changing Lives pp. 15–16",
            blocks: [
                { p: "No foundation; up to **7 slots**. Full-body conversions double that ([FBC](#fbc))." },
                itemBlock("cyberware", { filter: cat("Internal Body") }),
            ],
        },
        {
            id: "external",
            title: "External body cyberware",
            source: "Core Rulebook pp. 114, 364; Interface RED vol. 2 p. 72, vol. 3 pp. 46–47, 86–87; Danger Gal Dossier p. 145",
            blocks: [
                { p: "No foundation; up to **7 slots**. Body armour cyberware covers **body and head**: in each location your SP is your highest source, and when armour there ablates, every source there ablates together." },
                itemBlock("cyberware", { filter: cat("External Body") }),
                { p: "Heavy Subdermal Plating and Dragoon Plating are borgware ([Borgware](#borgware)); FBC coatings are under [Full-body conversions](#fbc).", muted: true },
            ],
        },
        {
            id: "cyberlimbs",
            title: "Cyberlimbs",
            source: "Core Rulebook pp. 115–116, 364–367; Interface RED vol. 1 pp. 38–39, vol. 2 p. 73, vol. 3 pp. 46–48, 85–87, 105–108, vol. 4 pp. 7, 66–67, vol. 5 pp. 82, 99–100; Black Chrome pp. 9, 18–26, 37, 99 and v1.5 changelog; Edgerunners Mission Kit Rule Book pp. 35–36, 40; The 12 Days of Cutiemas pp. 6–7; Going Quiet p. 5; Mixing Drinks, Changing Lives pp. 15–16",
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
                        {
                            title: "Hiding a limb {pill|Going Quiet}",
                            tone: "note",
                            blocks: [{ p: "A [Concealment Sleeve](/compendium/gear/concealment-sleeve) (gear, 500eb), custom-fitted to one cyberlimb, makes that limb read as biological to cyberware scanners." }],
                        },
                    ],
                },
                { h3: "Cyberarms and arm options" },
                itemBlock("cyberware", { filter: cat("Cyberarm") }),
                { h3: "Cyberlegs and leg options" },
                itemBlock("cyberware", { filter: cat("Cyberleg") }),
                { h3: "Any cyberlimb" },
                itemBlock("cyberware", { filter: cat("Cyberlimb"), columns: ["Install", "HL", "Slots"] }),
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
                                { list: ["Every finger is its own piece of cyberware: pay its cost and HL, and each with HL above 0 costs 2 maximum Humanity, except fingers in a [Dynalar Enthusiast hand](/compendium/cyberware/dynalar-modular-finger-enthusiast-cyberhand): they cost HL as usual but don't lower your maximum (Black Chrome v1.5).", "All are **Mall** installs, so you can fit them yourself.", "For 1d6/2, Black Chrome says always **round down** (Core rounds up). The fixed HL is 2 either way.", "Wirecutter/Scissor fingers are a pair: two fingers, one cost and one HL."] },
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
                itemBlock("cyberware", { filter: cat("Cyberfinger"), columns: ["HL"] }),
                { h3: "Worn gear that takes limb options" },
                itemBlock("cyberware", { filter: ids("mercurius-cyberchair", "spider-cyberchair", "cyberdude-smart-glove", "dynalar-xtra-dex-smart-glove", "mechaman-smart-glove"), columns: ["Slots", "Needs"] }),
                itemBlock("weapons", { filter: (e) => e.id === "slamdance-tasmanskiy-klo", columns: ["DMG", "ROF"] }),
                { h3: "Corgo 77 worn chrome {pill|Corgo 77}" },
                { p: "The homebrew add-on's worn alternatives: gloves, smart optics and an exo. Its cyberdeck operating systems: [Corgo's 77](/reference/corgo77#cyberware).", muted: true },
                itemBlock("cyberware", { filter: (e) => e.category === "Cyberware Alternative" && e.sources[0].book === "corgo77", columns: ["Install", "Slots"] }),
            ],
        },
        {
            id: "enhancements",
            title: "Cyberware Enhancements {warn|Mission Kit}",
            source: "Cyberware Enhancements (Edgerunners Mission Kit DLC) pp. 2–3",
            blocks: [
                {
                    list: [
                        "An off-the-rack Tech Upgrade for one kind of cyberweapon: Gorilla Arm, Mantis Blade or Monowire ([Cyberarms](#cyberlimbs)).",
                        "**One** Enhancement per piece of cyberware, and only in its own type (a Gorilla Arm's won't fit a Mantis Blade).",
                        "Only in cyberware implanted (or about to be) in a body, never in chrome on an external device such as Smart Glasses or a Battleglove.",
                        "A Tech fits or removes one in **1 hour, no Check**. It isn't a Maker Upgrade and doesn't use up the item's Upgrade.",
                    ],
                },
                trimmed({ filter: cat("Cyberware Enhancement"), columns: ["Needs"] }, / One Enhancement per piece.*$/),
            ],
        },
        {
            id: "borgware",
            title: "Borgware",
            source: "Core Rulebook pp. 116, 367; Interface RED vol. 3 pp. 85–86, 105–108, vol. 4 pp. 20–22, vol. 5 pp. 122–123; Black Chrome pp. 9, 17, 51–55, 161",
            blocks: [
                { p: "Borgware replaces most of the body or adds to it beyond the human plan. Each piece lowers maximum Humanity by **4**, not 2." },
                itemBlock("cyberware", { filter: (e) => e.category === "Borgware" || ["implanted-linear-frame-sigma", "implanted-linear-frame-beta", "internal-linear-frame-omega"].includes(e.id) }),
                {
                    p: "Spotting a frame {pill|IR4}: an Internal Sigma hides under full, bulky clothing, and shows through tight clothes or bare skin to a DV13 Cybertech Check; a Beta needs thick, oversized clothes even to try (unless Tech Upgraded) and is recognised at DV9; an Omega can't be hidden even with a Tech Upgrade and is obvious to anyone. Other internal frames that raise BODY the same way (Black Chrome's) use the Sigma and Beta DVs. External frames: a Sigma is worn over clothes and armour (bracers and a backpack power unit) and only a huge, tailored overcoat could hide it; a Beta or Omega can't be hidden at all.",
                    muted: true,
                },
                {
                    p: "Also borgware, in their own tables: David's Experimental Sandevistan {warn|Mission Kit} ([Neuralware](#neuralware)); Projectile Launch System {warn|Mission Kit} and Dynalar Modular Finger Enthusiast Cyberhand {pill|BC} ([Cyberlimbs](#cyberlimbs)); the Biosystem and Zetatech CyberConductor ([FBC](#fbc)); Black Chrome's internal frames (below).",
                    muted: true,
                },
                { h3: "Internal Linear Frame Omega: Hit Points {pill|IR3}" },
                {
                    table: {
                        head: ["BODY \\ WILL", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
                        rows: [
                            ["16", "55", "60", "60", "65", "65", "70", "70", "75", "75"],
                            ["17", "60", "60", "65", "65", "70", "70", "75", "75", "80"],
                        ],
                        num: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
                    },
                },
                { p: "HP = 10 + 5 × (BODY + WILL) ÷ 2, rounded up; Death Save = BODY. The same sum works for any frame that changes your HP.", muted: true },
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
                itemBlock("cyberware", { filter: (e) => e.category === "Linear Frame" && e.sources[0].book === "bc", columns: ["Install", "HL", "Needs"] }),
                {
                    p: "Core's external frames are worn gear: [Linear Frame Sigma](/compendium/gear/linear-frame-sigma) (BODY 12, one Interface Plugs installation), [Beta](/compendium/gear/linear-frame-beta) (BODY 14, two) and Interface RED's [Omega](/compendium/gear/linear-frame-omega) (BODY 16, three); none changes HP or Death Save. An [Authorization Handshake Port](/compendium/gear/authorization-handshake-port) {pill|IR5 SoF} {warn|Check with GM} locks an ACPA or any external frame that uses Interface Plugs to pilots with current credentials.",
                    muted: true,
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
                                { list: ["No HL and no maximum-Humanity cost for the body's Cyberarms, Cyberlegs, Cybereyes, Cyberaudio Suite, Cyberskull, Internal Linear Frame and Neural Link.", "Option slots from foundations, and the Internal and External 7s, are **doubled**.", "You count as having any Grafted Muscle and Bone Lace a piece requires.", "Take the average HL instead of rolling, for the body and anything new.", "Subdermal Armor in an FBC is its skin, with touch."] },
                            ],
                        },
                        {
                            title: "Maximum Humanity in an FBC",
                            tone: "threat",
                            blocks: [
                                { p: "Only the Biosystem and the cyberware in the body you're in now count against your maximum. Moving back into a body you've used before: if your Humanity is above that body's maximum it drops to it, then take HL for anything installed in that body since you last wore it." },
                            ],
                        },
                        {
                            title: "Living in metal",
                            tone: "ok",
                            blocks: [
                                { list: ["Damage hits the body, not you. Immune to Wound State penalties (Death Saves still apply).", "Immune to Broken Jaw, Collapsed Lung, Concussion, Cracked Skull, Crushed Windpipe, Lost Ear, Spinal Injury, Torn Muscle and Whiplash: ignore them, no reroll.", "Immune to disease, poison, drugs and pharmaceuticals unless injected into the Biosystem's port. Immune to radiation; no breathing, food or water.", "Sleep needed, but no penalty for bad beds or crammed housing. Touch, smell and taste are simulated and can be switched off.", "EMP shuts down single pieces of the body's cyberware, never the whole body."] },
                            ],
                        },
                        {
                            title: "Upkeep",
                            tone: "threat",
                            blocks: [
                                { list: ["**Good Prepak lifestyle** (600eb/month) or better: regain HP equal to BODY each day of natural healing, and a DV15 Cybertech Check (4 hours) restores full HP (failure: half). You can repair yourself.", "Glucose-Rich Brain Solution (100eb) into the Biosystem monthly, free with Good Prepak. Skip a month: −2 to all Checks. Skip two: you die.", "Cryobags, cryotanks and Speedheal don't work on you.", "An empty body still regains HP each day equal to the BODY its user would have in it. Moving into a different body puts you at that body's full HP."] },
                            ],
                        },
                        {
                            title: "The Biosystem",
                            blocks: [
                                { p: "Borgware, hardened against EMP, immune to radiation. Out of a body it can only watch and talk (therapy by braindance still works) and is Cover with 25 HP; a direct hit on the brain kills. In a body it can't be targeted. Violent removal, or over a minute outside it after surgery, is death. No cyberware goes into the Biosystem itself." },
                                { p: "Medication and the monthly brain solution go in through a closed port on the back of the neck or chest; nothing can be injected against your will unless you're fully immobilised or incapacitated. At the Biosystem surgery your old cyberware is taken out, cleaned, bagged and handed back with your meat body, which rots unless it's cryo-stored." },
                            ],
                        },
                        {
                            title: "Building one",
                            blocks: [
                                { p: "A Tech can assemble a body from parts: 2 Cyberarms, Cyberaudio Suite, 2 Cybereyes (or a MonoVision), 2 Cyberlegs, Cyberskull, Internal Linear Frame, Neural Link. DV29 Cybertech, 1 hour, parts survive failure. Medical-grade cyberware can't be used." },
                                { p: "Sensible substitutions are fine (a Kiroshi MonoVision for the two Cybereyes). Tech Upgrades go on single parts, not the body as a whole." },
                            ],
                        },
                    ],
                },
                { h3: "FBC bodies" },
                trimmed({ filter: cat("FBC Body"), columns: ["HL"] }, / Its Cyberarms, Cyberaudio Suite.*$/),
                {
                    p: "Every body: Hospital install, needs a Biosystem, and comes with its Cyberarms, Cyberaudio Suite, eyes, Cyberlegs, Cyberskull, frame and Neural Link at no HL. Frames give BODY 12 (Sigma), 14 (Beta) or 16 (Omega). Package HL dice: the halved die rounds up. The listed price category is for availability.",
                    muted: true,
                },
                { h3: "FBC-only cyberware" },
                itemBlock("cyberware", { filter: cat("FBC Cyberware") }),
            ],
        },
        {
            id: "exotics",
            title: "Bioexotics {pill|IR2}",
            source: "Core Rulebook pp. 226–227; Interface RED vol. 2 pp. 66–74 (Exotics of 2045); Mixing Drinks, Changing Lives p. 15; Tales of the RED: Street Stories p. 138",
            blocks: [
                itemBlock("cyberware", { filter: cat("Bodysculpting"), columns: ["Install", "HL"] }),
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
                        "Packages are **Minor**, **Major** or **FantaForm** (the tag on each row). Every FantaForm stay includes a LARP at The Zoo.",
                        "Biotechnica won't fit a Linear Frame (UrsaForm's Sigma, the Draconic FantaForm's Beta) to anyone with BODY under 4. UrsaForm comes with a psychological evaluation, and a warning about brief episodes of cyberpsychosis.",
                        "The price category is for availability only: AquaForm costs 4,500eb but a Fixer finds it as a Very Expensive item ([Fixer](/reference/fixer#ability)). At character generation you can pool the 1,500eb sell-your-soul money ([How it works](#basics)) with any non-fashion money for a package.",
                        "Your home while you're away is your problem: unguarded stuff may be stolen or sold.",
                        "The Zoo is a month-long camp in Southern Washington, running since 2035; slots are hard to get without contacts or a Fixer. Street ripperdocs sell knock-off Exotics, but a home-made one tends to get MAX-TAC called.",
                    ],
                },
                trimmed({ filter: cat("Bioexotics Package"), columns: ["HL"] }, /^.*?A month at Biotechnica's Zoo: /, / Lifestyle included;.*$/),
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
        "Cyberware Enhancements (Edgerunners Mission Kit DLC) pp. 2–3",
        "Black Chrome, pp. 9 (keywords), 15–26 (Cyberware and Cyberfingers), 37 (MechaMan Smart Glove), 51–55 (Linear Frames), 99 (Tasmanskiy Klô), 157–161 (Black Chrome Lists); v1.5 changelog p. 18",
        "Interface RED vol. 1 pp. 37–39 and the Cyberchairs DLC v1.1",
        "Interface RED vol. 2 pp. 65–74 (Exotics of 2045)",
        "Interface RED vol. 3 pp. 45–49 (Must Have Cyberware Deals), 83–90 (12 Days of Cybermas), 91–111 (Going Metal)",
        "Interface RED vol. 4 p. 7 (Hornet's Pharmacy), pp. 20–22 (Black Chrome+), p. 66 (12 Days of Gearmas)",
        "Interface RED vol. 5 p. 31 (All About Agents), p. 82 (Your New Best Friend), pp. 99–104 (12 Days of REDmas), pp. 122–123 (Solo of Fortune)",
        "Danger Gal Dossier pp. 145–148; Micro Chrome p. 1 (Smart Lens, Chipware Compartment)",
        "Tales of the RED: Hope Reborn+ p. 22 (Drone Remote); Tales of the RED: Street Stories p. 138 (Megabite)",
        "Going Quiet pp. 5, 7 (Concealment Sleeve, Translation Chip); The 12 Days of Cutiemas pp. 6–7 (Hello Cutie chrome)",
        "Mixing Drinks, Changing Lives (VA-11 HALL-A DLC) pp. 15–16: called non-canon by the Night Market Index",
        "Night Market Index (every piece's listing)",
    ],
};
