import type { RefPage } from './types';

export const rockerboy: RefPage = {
    slug: "rockerboy",
    title: "Rockerboy",
    eyebrow: "Cyberpunk RED · Charismatic Impact",
    blurb: "Charismatic Impact by rank, the rolls for making fans and calling in favours, gigs and the Rockerboy hustle, and the kit and crew that go with the Role.",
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
                            title: "Facedowns",
                            blocks: [
                                { p: "The Mission Kit's Facedown is `COOL + 1d10` each, with no Reputation (Core: `COOL + Reputation + 1d10`). Your fame still decides who's heard of you, but it no longer adds to a Facedown. [Facedowns](/reference/general#social)" },
                            ],
                        },
                        {
                            title: "Stunning with a song",
                            tone: "note",
                            blocks: [
                                { p: "The Mission Kit's example of the Rule of Cool: a Rocker sings mid-fight to stun an enemy. A Performance check (the book names no Skill; Play Instrument covers singing) against the enemy's Concentration; win, and they idle through their next Turn, watching. A GM's call, not a rule." },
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
                            ["Electric Guitar or other instrument", "500eb (Expensive)", "Anything electric needs an amp to be heard."],
                            ["Pocket Amplifier", "50eb (Costly)", "Book-sized, rechargeable. Carries sound 100 m/yds for up to 6 hours; two instruments."],
                            ["AudioVox {pill|internal cyberware}", "500eb (Expensive)", "Voice synthesizer: +2 to Acting and Play Instrument when singing. Clinic install, Humanity Loss 3 (1d6)."],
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
            id: "pointers",
            title: "Pointers",
            blocks: [
                {
                    list: [
                        "**Facedown** {warn|Mission Kit}: `COOL + 1d10` each (Core adds Reputation); the loser backs down or takes −2 against that opponent until they beat them once. A Rockerboy's Reputation can come from a killer show. [Reputation and Facedown](/reference/general#social)",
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
        "Cyberpunk RED Core Rulebook FAQ v1.3, p. 2 (which rules apply to Charismatic Impact checks)",
        "Interface RED vol. 5 p. 6 (Breaking Your Stuff)",
        "Edgerunners Mission Kit p. 5 (Rule of Cool), p. 15 (Facedowns), pp. 25–26 (2070s Role Tweaks, expanded availability)",
    ],
};
