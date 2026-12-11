import { entriesOf, summary, worldBlock } from './compendium-world';
import type { RefContent } from './types';

export const rockerboy: RefContent = {
    eyebrow: "Cyberpunk RED · Charismatic Impact",
    blurb: "Charismatic Impact by rank, the rolls for making fans and calling in favours, crowd mood at a big show, gigs and the Rockerboy hustle, the kit and crew that go with the Role, the music of the Dark Future, your lifepath and starting package.",
    sections: [
        {
            id: "ability",
            title: "Charismatic Impact",
            blocks: [
                {
                    p: "You move people by sheer presence: music, poetry, art, dance, or just being in the room. A rocker or a cult leader. **It only works on Fans.** Characters start at Rank 4.",
                },
                {
                    table: {
                        head: ["Rank", "Venues you can play", "One fan `DV8`", "Small group, up to 6 `DV10`", "Huge group `DV12`"],
                        rows: [
                            ["1–2", "Small local clubs", "A small favour: buy you a drink or a meal, give you a lift.", "Ask you for autographs and keepsakes; stop you in the street to befriend you.", "Nothing. You don't have huge groups of fans yet."],
                            ["3–4", "Well-known clubs", "A major favour: go to bed with you, put in a good word for you.", "Regularly hang out with you; supply booze, drugs or other party favours.", "A strong local following: they buy your recordings and merch."],
                            ["5–6", "Large, important clubs", "A minor crime: shoplift, help out in a fight.", "Your personal posse: always around, doing you favours, seeing to your needs.", "Fans all over the City and often nearby cities. Strongly loyal; often do major favours in exchange for attention."],
                            ["7–8", "Small concert halls, local video feed", "Risk their life for you without question.", "A minor crime: shoplift, help in a fight.", "Rabidly loyal: fight rival fan groups, run fan information networks, band together to help you."],
                            ["9", "Large concert halls, national video feed", "A major crime: steal something expensive, beat someone up for you.", "A major crime: steal something expensive, beat someone up.", "A brainwashed, cult-like following: they'll riot, destroy property, even kill for you."],
                            ["10", "Huge stadiums or international video", "Sacrifice themselves for you without question.", "Risk their lives for you; act as your personal protection.", "A worldwide, cult-like following that will do almost anything you ask: a private army."],
                        ],
                        num: [0],
                    },
                },
                {
                    p: "Venues: the best type of venue you can hope to play under most circumstances. The other columns: the most your Rank lets you ask of fans in a group that size.",
                    muted: true,
                },
            ],
            source: "Core Rulebook pp. 30, 144–145",
        },
        {
            id: "missionkit",
            title: "2070s Role Tweak {warn|Mission Kit}",
            blocks: [
                {
                    cards: [
                        {
                            title: "Reach from Rank 4",
                            tone: "ok",
                            blocks: [
                                { p: "From **Charismatic Impact Rank 4** you can source **Expensive** (500eb) items piece by piece, even when they're otherwise unavailable." },
                            ],
                        },
                        {
                            title: "Stunning with a song {pill|Mission Kit box set}",
                            tone: "note",
                            blocks: [
                                { p: "The box set's example of the Rule of Cool, not a rule: a Rocker sings mid-fight to stun an enemy. A Performance check (the book names no Skill; Play Instrument covers singing) against the enemy's Concentration; win, and they idle through their next Turn, watching. The GM's call.", muted: true },
                            ],
                        },
                    ],
                },
                { p: "Core: only a Fixer's Operator Reach sources items that are otherwise unavailable. In the 2070s anyone can also buy straight from a manufacturer or licensed dealer at **double** the price, unless the item is custom, one of a kind, or the GM says no; nobody will buy it off you at that price. [Mission Kit rules](/reference/general#missionkit)", muted: true },
            ],
            source: "Edgerunners Mission Kit p. 25 (2070s Role Tweaks), p. 26 (expanded availability)",
        },
        {
            id: "using",
            title: "At the table",
            blocks: [
                { h3: "Making fans" },
                {
                    table: {
                        head: ["Target", "Roll"],
                        rows: [
                            ["One person", "`Charismatic Impact + 1d10` vs DV8"],
                            ["Small group, up to 6", "`Charismatic Impact + 1d10` vs DV10"],
                            ["Huge group", "`Charismatic Impact + 1d10` vs DV12"],
                        ],
                    },
                },
                {
                    p: "Only out of combat, and not on anyone who actively dislikes you. The GM decides whether someone you meet is already a fan.",
                },
                { h3: "Calling in a favour" },
                {
                    steps: [
                        "Ask your fan, or group of fans, for something.",
                        "The GM checks the [rank table](#ability): is that favour within your Rank for a group that size? If not, you **automatically fail**.",
                        "If it is, roll `Charismatic Impact + 1d10` vs DV8 (one fan), DV10 (up to 6) or DV12 (huge group).",
                        "Success: they put their best effort into the favour.",
                        "Failure: you can't ask those fans for the same favour again for **a week**.",
                    ],
                },
                {
                    cards: [
                        {
                            title: "In play",
                            tone: "note",
                            blocks: [
                                {
                                    p: "Rico Rico (Rank 4) meets a bachelorette party in a Combat Zone bar: `4 + 1d10` vs DV10 makes them fans. The bartender is already a fan, so Rico asks him for a major favour (the good tequila from behind the bar): `4 + 1d10` vs DV8, burning some LUCK to be sure.",
                                },
                            ],
                        },
                        {
                            title: "Limits",
                            tone: "threat",
                            blocks: [
                                {
                                    list: ["Fans only: win them over first.", "No making fans in combat.", "A favour above your Rank fails without a roll.", "A failed ask locks that favour, from those fans, for a week."],
                                },
                            ],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 144–145",
        },
        {
            id: "crowd-mood",
            title: "Crowd mood at a big show {pill|Street Stories}",
            blocks: [
                {
                    p: "An optional tracker for a public concert. The crowd starts at **0**. Before the show, the Crew moves it with crowd control, sound work or special effects; during it, with whatever else they think of. The GM rules each effort +1 or −1. It **can't go above +2**, but there's no floor below −2: crowds are fickle.",
                },
                {
                    table: {
                        head: ["Rating", "The crowd"],
                        rows: [
                            ["−2 or lower", "**Riot**: they rush the stage. Anyone caught in it makes `DV13` Endurance or Evasion or takes **4d6** damage."],
                            ["−1", "Bored and leaving. Moving through the crowd takes `DV15` Athletics."],
                            ["0", "Neutral, a minor obstacle. Moving through takes `DV13` Athletics."],
                            ["+1", "Responds as if the band's Rockerboy had succeeded at a [Charismatic Impact](#ability) Check at their own Rank."],
                            ["+2", "Super hyped: responds as if the Rockerboy had succeeded at Charismatic Impact at **Rank 9**."],
                        ],
                        num: [0],
                    },
                },
                { p: "A secured buffer of 20 m/yds round a small stage keeps fans from rushing it if things turn ugly.", muted: true },
            ],
            source: "Tales of the RED: Street Stories pp. 158–159",
        },
        {
            id: "gigs",
            title: "Gigs and money",
            blocks: [
                {
                    p: "The venue you can book is in the [rank table](#ability). Between jobs, a full seven days free lets you hustle: roll `1d6` and take the pay for your Rank.",
                },
                {
                    table: {
                        head: ["1d6", "That week", "Rank 1–4", "Rank 5–7", "Rank 8–10"],
                        rows: [
                            ["1", "Played a small local gig.", "200eb", "300eb", "600eb"],
                            ["2", "No gigs or jobs to be had.", "0eb", "100eb", "300eb"],
                            ["3", "Played a big gig for a rich Corporate or Local Personality.", "300eb", "500eb", "800eb"],
                            ["4", "Royalties came in for your latest Data Pool download.", "300eb", "500eb", "800eb"],
                            ["5", "Opening act for a Big-Name group.", "300eb", "500eb", "800eb"],
                            ["6", "A personal appearance netted a large fee.", "200eb", "300eb", "600eb"],
                        ],
                        num: [0, 2, 3, 4],
                    },
                },
                {
                    p: "Hustle pay is meant to be low; the real money is crew Jobs. A Fixer's own hustle table has them getting a Rocker a good gig for a **12% fee**.",
                    muted: true,
                },
                { h3: "Kit" },
                {
                    table: {
                        head: ["Item", "Cost", "Notes"],
                        rows: [
                            ["[Electric Guitar or other instrument](/compendium/gear/electric-guitar-or-instrument)", "500eb (Expensive)", "Anything electric needs an amp to be heard."],
                            ["[Pocket Amplifier](/compendium/gear/pocket-amplifier)", "50eb (Costly)", "Book-sized, rechargeable. Carries sound 100 m/yds for up to 6 hours; two instruments."],
                            ["[AudioVox](/compendium/cyberware/audiovox) {pill|internal cyberware}", "500eb (Expensive)", "Voice synthesizer: +2 to Acting and Play Instrument when singing. Clinic install, Humanity Loss 3 (1d6)."],
                        ],
                    },
                },
            ],
            source: "Core Rulebook pp. 114, 351, 353–354, 381–382, 384",
        },
        {
            id: "band",
            title: "Running a band",
            blocks: [
                {
                    p: "The book's suggested crew for a Rockerboy game. The band tours from gig to gig, getting into trouble at each one, based out of a practice hall, a club or a road bus.",
                },
                {
                    table: {
                        head: ["Who", "Does what"],
                        rows: [
                            ["Rockerboys", "The band. Any number; three or four is best."],
                            ["Fixer", "At least one, as manager."],
                            ["Tech", "Possibly, for the equipment."],
                            ["Solos", "Several: bodyguards and roadies."],
                            ["Others", "Groupies and tour crew: Nomads, Execs (record execs), Medias (rock reporters, reviewers)."],
                        ],
                    },
                },
            ],
            source: "Core Rulebook p. 390",
        },
        {
            id: "music",
            title: "The music of Cyberpunk {pill|Rockerboy Index}",
            blocks: [
                {
                    p: "For naming a ringtone, the song on a bar's speakers or who's playing tonight: the acts of the canon up to 2045. Not a complete list; invent your own freely.",
                },
                { h3: "Genres of the Dark Future" },
                worldBlock(
                    entriesOf("music", (e) => e.category === "Genre"),
                    "Genre",
                    [{ head: "What it is", cell: summary }],
                ),
                { h3: "Artists and bands, to 2045" },
                worldBlock(
                    entriesOf("music", (e) => e.category === "Artist" && e.sources.some((s) => s.book === "rockerboy-index")),
                    "Artist",
                    [
                        { head: "Genre", cell: (e) => e.genre },
                        { head: "Active", cell: (e) => e.active },
                        { head: "In brief", cell: summary },
                        { head: "Tracks to name-drop", cell: (e) => e.tracks },
                    ],
                ),
                { p: "Active: the years of their releases in the book. Fuller entries, band members and discographies are in the Rockerboy Index.", muted: true },
            ],
            source: "Rockerboy Index pp. 2–24",
        },
        {
            id: "lifepath",
            title: "Rockerboy lifepath",
            blocks: [
                { p: "Roll or choose on each." },
                { h3: "What kind of Rockerboy (`1d10`)" },
                {
                    table: {
                        head: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
                        rows: [["Musician", "Slam Poet", "Street Artist", "Performance Artist", "Comedian", "Orator", "Politico", "Rap Artist", "DJ", "Idoru"]],
                    },
                },
                { h3: "In a group or a solo act? (choose)" },
                { p: "**Solo act**: choose whether you were once in a group. If you were, roll why you left. Then, group or solo, roll where you perform and who's gunning for you." },
                {
                    table: {
                        head: ["Question (`1d6`)", "1", "2", "3", "4", "5", "6"],
                        rows: [
                            ["Why did you leave the group?", "You were a jerk; the group voted you out", "Caught sleeping with another member's mainline", "The rest of the group died in a tragic \"accident\"", "The rest were murdered or broken up by outside enemies", "Broke up over \"creative differences\"", "You decided to go solo"],
                            ["Where do you perform?", "Alternative cafes", "Private clubs", "Seedy dive bars", "Guerrilla performances", "Nightclubs around the City", "On the Data Pool"],
                            ["Who's gunning for you or your group?", "An old group member who thinks you did them dirty", "A rival group or artist after your market share", "Corporate enemies who don't like your message", "A critic or other \"influencer\" trying to bring you down", "An older media star threatened by your rise", "A romantic interest or media figure wanting revenge for personal reasons"],
                        ],
                    },
                },
            ],
            source: "Core Rulebook p. 54",
        },
        {
            id: "starting",
            title: "Starting out {pill|Streetrat · Edgerunner}",
            blocks: [
                {
                    p: "**Streetrat**: roll `1d10` and copy that row of STATs as written (no moving them round), and take the Skill levels below. **Edgerunner**: roll `1d10` separately for each STAT and take that STAT from the row rolled; take the same 20 Skills, but you spread **86 points** among them yourself, each Skill 2 to 6. Both start at Charismatic Impact 4 with your Cultural Origin language at 4, and get the kit below plus **500eb**.",
                },
                {
                    table: {
                        head: ["1d10", "INT", "REF", "DEX", "TECH", "COOL", "WILL", "LUCK", "MOVE", "BODY", "EMP"],
                        rows: [
                            ["1", "7", "6", "6", "5", "6", "8", "7", "7", "3", "8"],
                            ["2", "3", "7", "7", "7", "7", "6", "7", "7", "5", "8"],
                            ["3", "4", "5", "7", "7", "6", "6", "7", "7", "5", "8"],
                            ["4", "4", "5", "7", "7", "6", "8", "7", "6", "3", "8"],
                            ["5", "3", "7", "7", "7", "6", "8", "6", "5", "4", "7"],
                            ["6", "5", "6", "7", "5", "7", "8", "5", "7", "3", "7"],
                            ["7", "5", "6", "6", "7", "7", "8", "7", "6", "3", "6"],
                            ["8", "5", "7", "7", "5", "6", "6", "6", "6", "4", "8"],
                            ["9", "3", "5", "5", "6", "7", "8", "7", "5", "5", "7"],
                            ["10", "4", "5", "6", "5", "8", "8", "7", "6", "4", "7"],
                        ],
                        num: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                    },
                },
                {
                    list: [
                        "**Skills, Streetrat levels**. **6**: Brawling, Composition, Evasion, First Aid, Handgun, Human Perception, Melee Weapon, Persuasion, Play Instrument (choose 1), Streetwise. **4**: Local Expert (Your Home), Personal Grooming, Wardrobe & Style. **2**: Athletics, Concentration, Conversation, Education, Language (Streetslang), Perception, Stealth.",
                        "**Weapons and armour**: [Very Heavy Pistol](/compendium/weapons/very-heavy-pistol), 50 [Basic](/compendium/ammo/basic-ammunition) VH Pistol rounds, a [Heavy Melee Weapon](/compendium/weapons/heavy-melee-weapon) or a [Flashbang Grenade](/compendium/ammo/flashbang-grenade), 2 [Teargas Grenades](/compendium/ammo/teargas-grenade), [Light Armorjack](/compendium/armor/light-armorjack) body and head (SP11).",
                        "**Cyberware**: [Audio Recorder](/compendium/cyberware/audio-recorder), [Chemskin](/compendium/cyberware/chemskin), [Cyberaudio Suite](/compendium/cyberware/cyberaudio-suite), [Techhair](/compendium/cyberware/techhair). **9 Humanity Loss** already worked out: −1 EMP from the row you rolled.",
                        "**Outfit**: [starting gear and fashion](/reference/gear#outfit). **Housing**: a Cargo Container on Kibble, first month free ([Living](/reference/living#month)).",
                    ],
                },
                { p: "Complete Package instead: buy your STATs, put 86 Skill points anywhere (Basic Skills at least 2, none over 6) and buy everything from 2,550eb, plus 800eb for fashion. Items: [weapons](/compendium/weapons), [cyberware](/compendium/cyberware).", muted: true },
            ],
            source: "Core Rulebook pp. 41–42, 73–74, 86–88, 98, 117",
        },
        {
            id: "pointers",
            title: "Pointers",
            blocks: [
                {
                    list: [
                        "**Facedown**: `COOL + Reputation + 1d10` each; the loser backs down or takes −2 against that opponent until they beat them once. A Rockerboy's Reputation can come from a killer show. [Reputation and Facedown](/reference/general#social)",
                        "**Social skills** that pair with Charismatic Impact: Persuasion, Acting, Wardrobe & Style, Composition (INT), Play Instrument (TECH). [Skills](/reference/general#skills)",
                        "Charismatic Impact is a Role Ability, not a Skill: it's what you add to the roll, at Rank 1–10. Its checks still work like Skill Checks: crits, LUCK, Complementary Skills and extra time, situational modifiers, wound penalties and Critical Injuries all apply (Core FAQ v1.3).",
                        "{pill|IR5} With the optional [maintenance rules](/reference/general#maintenance), your Lifestyle counts one level higher for maintaining instruments, microphones, amps and other performance kit.",
                    ],
                },
            ],
            source: "Core Rulebook pp. 193–194; Core FAQ v1.3 p. 2; Interface RED vol. 5 p. 6",
        },
    ],
    sources: [
        "Cyberpunk RED Core Rulebook, p. 30 (the Role), pp. 144–145 (Charismatic Impact)",
        "Core Rulebook pp. 381–382, 384 (the Hustle), p. 390 (Bands)",
        "Core Rulebook p. 114 (AudioVox), pp. 351, 353–354 (instruments, amplifier), pp. 193–194 (Reputation, Facedown)",
        "Core Rulebook p. 54 (Rockerboy lifepath), pp. 41–42, 73–74, 86–88, 98, 117 (Streetrat and Edgerunner templates)",
        "Cyberpunk RED Core Rulebook FAQ v1.3, p. 2 (which rules apply to Charismatic Impact checks)",
        "Tales of the RED: Street Stories pp. 158–159 (crowd mood)",
        "The Rockerboy Index pp. 2–24 (genres, artists and bands)",
        "Interface RED vol. 5 p. 6 (Breaking Your Stuff)",
        "Edgerunners Mission Kit p. 5 (Rule of Cool, box set), pp. 25–26 (2070s Role Tweaks, expanded availability)",
    ],
};
