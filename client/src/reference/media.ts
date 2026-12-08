import type { RefContent } from './types';

export const media: RefContent = {
    eyebrow: "Cyberpunk RED · Credibility",
    blurb: "Credibility by rank, the passive and active rumour rolls, publishing a story and whether anyone believes it, where the news goes out in the Time of the Red, the optional investigation rules, the Media hustle, your lifepath and starting package.",
    sections: [
        {
            id: "ability",
            title: "Credibility",
            blocks: [
                {
                    p: "The more credible you are, the bigger your audience, the more they believe you, and the higher your sources go. You also pick up rumours without trying. Characters start at Rank 4.",
                },
                {
                    table: {
                        head: ["Rank", "Access / sources", "Audience", "Believability", "Impact of a story"],
                        rows: [
                            ["1–2", "Local honcho, gang lord, neighbourhood leadership", "Your immediate neighbourhood", "2 in 10", "Small, incremental. Small-time bad guys get scared and may change their ways a little."],
                            ["3–4", "City gang honcho, minor politician, Corp Exec, well-known local", "A known contributor on the local screamsheet or Data Pool", "3 in 10", "A direct effect: local small-time bad guys arrested or thrown out of power; justice gets served."],
                            ["5–6", "Major City player, City politico, local celebrity", "Citywide: a regular columnist or contributor to local screamsheets or TV", "4 in 10", "Changes things all over the City. Higher-level bad guys jailed or ousted; local laws may get passed."],
                            ["7–8", "Local Corp president, mayor or City manager, City celebrity", "Statewide. You're a minor celeb in your own right", "5 in 10", "Changes things across several cities. Mid-level Corps or governments may fall; laws across several cities."],
                            ["9", "Divisional Corp head, State politico, well-known celebrity", "Known by many across the country, mostly from national newsfeeds", "6 in 10", "Changes a whole nation. Large Corps or local governments toppled; national laws."],
                            ["10", "Major world leader, major Corporation head, world-famous celebrity", "Worldwide. People stop you for autographs; people in high places leak to you", "7 in 10", "Changes the world. Megacorps and powerful governments may fall; international laws; millions affected."],
                        ],
                        num: [0, 3],
                    },
                },
                {
                    p: "Access: who you can reasonably reach, interview or get information from. Audience: how many people your stories reach. Believability: how well a story goes over. Impact: how much one story changes things; the GM handles it.",
                    muted: true,
                },
            ],
            source: "Core Rulebook pp. 35, 151–153",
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
                                { p: "From **Credibility Rank 4** you can source **Expensive** (500eb) items piece by piece, even when they're otherwise unavailable." },
                            ],
                        },
                    ],
                },
                { p: "Core: only a Fixer's Operator Reach sources items that are otherwise unavailable. In the 2070s anyone can also buy straight from a manufacturer or licensed dealer at **double** the price, unless the item is custom, one of a kind, or the GM says no; nobody will buy it off you at that price. [Mission Kit rules](/reference/general#missionkit)", muted: true },
            ],
            source: "Edgerunners Mission Kit p. 25 (2070s Role Tweaks), p. 26 (expanded availability)",
        },
        {
            id: "rumors",
            title: "Rumours",
            blocks: [
                {
                    cards: [
                        {
                            title: "Passive",
                            tone: "ok",
                            blocks: [
                                {
                                    p: "Unless you're entirely off-grid, at least **twice a week** the GM secretly rolls `Credibility + 1d10`. Beat any Passive DV and the GM tells you the rumour with the highest DV you beat.",
                                },
                            ],
                        },
                        {
                            title: "Active",
                            blocks: [
                                {
                                    p: "Hitting The Street for the same rumours: `STAT + Skill + 1d10` with a fitting information skill (Library Search, Conversation, Interrogation…) vs the Active DV the GM sets by how detailed the rumour is.",
                                },
                            ],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Rumour", "What it gives you", "Passive DV", "Active DV"],
                        rows: [
                            ["Vague", "Hazy. The bare minimum to start hunting the truth behind it.", "7", "13"],
                            ["Typical", "Enough to know where to go next; a passing glimpse of the truth behind it.", "9", "15"],
                            ["Substantial", "As Typical, plus concrete leads: names, places, times.", "11", "17"],
                            ["Detailed", "As Substantial, plus something that, once verified, could be evidence in a published story.", "13", "21"],
                        ],
                        num: [2, 3],
                    },
                },
                {
                    callout: "Rumours are often untrue and never the full story. Finding that is your job. Some threads are dangerous to pull.",
                    tone: "ice",
                },
            ],
            source: "Core Rulebook p. 151",
        },
        {
            id: "publishing",
            title: "Publishing a story",
            blocks: [
                {
                    steps: [
                        "Publish it. Your [Audience](#ability) is who it reaches.",
                        "Roll `1d10` for Believability: your Rank gives the chance, 2 in 10 at Rank 1–2 up to 7 in 10 at Rank 10, and they believe it on that number or under. Evidence raises it (below). **No LUCK on Believability.**",
                        "Make the same roll any time you want to know whether a particular person or group believes the story.",
                        "The GM decides what changes, scaled by your Rank's Impact.",
                        "You can't publish another story on the exact same topic unless you have new information to add.",
                    ],
                },
                {
                    table: {
                        head: ["Evidence in the story", "Chance"],
                        rows: [
                            ["At least one piece of verifiable evidence the masses can easily understand", "+1"],
                            ["More than 4 distinct verifiable pieces of hard evidence", "+2"],
                            ["Both", "+3 (they stack)"],
                        ],
                        num: [1],
                    },
                },
                {
                    p: "Core p.151–152 gives Believability as an \"N out of 10 chance the audience buys it\", rolled on `1d10`: roll **N or under** and they believe it. Evidence raises N (\"the chance … is 1 higher\"), so at Rank 3–4 with one easy piece of evidence, 4 or under works.",
                    muted: true,
                },
                {
                    cards: [
                        {
                            title: "Why it matters",
                            tone: "note",
                            blocks: [
                                {
                                    p: "Guards are easily replaced; a story at high Credibility hurts a Corporation for real. If they can't discredit you, silence you or deal with you, and you won't go away, you can make real change.",
                                },
                            ],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 151–152",
        },
        {
            id: "outlets",
            title: "Getting the word out",
            blocks: [
                {
                    cards: [
                        {
                            title: "Screamsheets",
                            blocks: [
                                {
                                    p: "Digital newspapers printed on the spot by newsboxes, 0.1eb per page, only the sections you dial. Most update at 6:00, 12:00, 17:00 and 22:00; also downloadable to an Agent.",
                                },
                            ],
                        },
                        {
                            title: "The Data Pool",
                            blocks: [
                                {
                                    p: "Each City's LAN, usually run by Ziggurat. Anyone can drop PopMedia into it; it tracks how often a show is accessed, and popular shows grow to take more bandwidth. Medias are one of PopMedia's five main sources.",
                                },
                            ],
                        },
                        {
                            title: "Data Terms",
                            blocks: [
                                {
                                    p: "Armoured street-corner terminals: maps, news, numbers, shopping, and a way to jack into the Data Pool. About 10eb (Cheap) a minute.",
                                },
                            ],
                        },
                        {
                            title: "Broadcast",
                            blocks: [
                                {
                                    p: "Fewer channels than before the War, mostly cable and subscriber channels for one city or a few nearby. Pirate TV and radio carry news free of Corporate or government filters.",
                                },
                            ],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 326–327, 329–330",
        },
        {
            id: "investigation",
            title: "Chasing the story {pill|IR5}",
            blocks: [
                {
                    p: "With the optional investigation system, digging into a rumour becomes a **Mystery**: Evidence Checks on Clues knock down its Complexity, and failures cost **Focus** (10 + 5 × INT and WILL averaged, round up). Full rules: [Investigations](/reference/general#investigation).",
                },
                {
                    table: {
                        head: ["Clue", "Skills a Media brings", "Damage"],
                        rows: [
                            ["Gossip", "Conversation, Persuasion, Streetwise", "2d6"],
                            ["Interrogation", "Human Perception, Interrogation", "3d6"],
                            ["Observation", "Human Perception, Perception", "2d6"],
                            ["Research", "Education, Library Search", "2d6"],
                            ["Tailing", "Stealth", "3d6"],
                            ["Auditing", "Accounting, Bureaucracy", "3d6"],
                        ],
                        num: [2],
                    },
                },
                {
                    p: "The article doesn't tie the system to Credibility: your Rank doesn't add to Evidence Checks.",
                    muted: true,
                },
            ],
            source: "Interface RED vol. 5 pp. 63–66 (Did Someone Say Murder?)",
        },
        {
            id: "hustle",
            title: "Money and crew",
            blocks: [
                { p: "With a full seven days free, hustle: roll `1d6` and take the pay for your Rank." },
                {
                    table: {
                        head: ["1d6", "That week", "Rank 1–4", "Rank 5–7", "Rank 8–10"],
                        rows: [
                            ["1", "Wrote an exposé on a major topic; made a big sale.", "300eb", "500eb", "800eb"],
                            ["2", "A popular puff piece got you some notice and cash.", "200eb", "300eb", "600eb"],
                            ["3", "Boring ad writing to pay the bills.", "200eb", "300eb", "600eb"],
                            ["4", "Exposed a big story: a few enemies and some cash.", "200eb", "300eb", "600eb"],
                            ["5", "No good stories or leads this week.", "0eb", "100eb", "300eb"],
                            ["6", "An exposé that blew the lid off a major topic.", "300eb", "500eb", "800eb"],
                        ],
                        num: [0, 2, 3, 4],
                    },
                },
                { h3: "A Media team" },
                {
                    p: "Works out of a TV or radio station, a newspaper office or a network news bureau: two or three Medias as reporters, a Netrunner on comms and snooping, a Tech for the equipment, a couple of Solos or Nomads for muscle, and a harried Exec covering for the team with the bosses upstairs.",
                },
            ],
            source: "Core Rulebook pp. 383, 392",
        },
        {
            id: "lifepath",
            title: "Media lifepath",
            blocks: [
                { p: "Roll `1d6` on each, or choose." },
                {
                    table: {
                        head: ["Question", "1", "2", "3", "4", "5", "6"],
                        rows: [
                            ["Kind of Media", "Blogger", "Writer (books)", "Videographer", "Documentarian", "Investigative Reporter", "Street Scribe"],
                            ["How your work reaches the public", "Monthly magazine", "Blog", "Mainstream vid feed", "News channel", "\"Book\" sales", "Screamsheets"],
                            ["How ethical are you", "Fair and honest; you only report the verifiable truth", "Fair and honest, but you'll go on hearsay and rumour if you must", "Rarely slips; you have some standards", "Bends any rule to get the bad guys, but only the bad guys", "Ruthless muckraker; will break the law to make it big", "Totally corrupt: your pen is for hire to the highest bidder"],
                            ["Stories you want to tell", "Political intrigue", "Ecological impact", "Celebrity news", "Corporate takedowns", "Editorials", "Propaganda"],
                        ],
                    },
                },
            ],
            source: "Core Rulebook p. 62",
        },
        {
            id: "starting",
            title: "Starting out {pill|Streetrat · Edgerunner}",
            blocks: [
                {
                    p: "**Streetrat**: roll `1d10` and copy that row of STATs as written (no moving them round), and take the Skill levels below. **Edgerunner**: roll `1d10` separately for each STAT and take that STAT from the row rolled; take the same 20 Skills, but you spread **86 points** among them yourself, each Skill 2 to 6. Both start at Credibility 4 with your Cultural Origin language at 4, and get the kit below plus **500eb**.",
                },
                {
                    table: {
                        head: ["1d10", "INT", "REF", "DEX", "TECH", "COOL", "WILL", "LUCK", "MOVE", "BODY", "EMP"],
                        rows: [
                            ["1", "6", "6", "5", "5", "8", "7", "5", "7", "5", "7"],
                            ["2", "8", "7", "7", "3", "6", "6", "6", "5", "6", "8"],
                            ["3", "6", "7", "7", "5", "6", "8", "5", "5", "5", "7"],
                            ["4", "6", "5", "7", "5", "6", "7", "5", "5", "6", "6"],
                            ["5", "6", "6", "7", "4", "8", "7", "6", "7", "5", "8"],
                            ["6", "7", "5", "5", "4", "8", "7", "6", "7", "5", "8"],
                            ["7", "8", "5", "6", "3", "7", "6", "6", "5", "6", "7"],
                            ["8", "6", "5", "6", "5", "6", "8", "6", "6", "7", "8"],
                            ["9", "7", "7", "5", "4", "6", "7", "6", "5", "6", "7"],
                            ["10", "7", "6", "6", "3", "7", "6", "7", "6", "7", "6"],
                        ],
                        num: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                    },
                },
                {
                    list: [
                        "**Skills, Streetrat levels**. **6**: Bribery, Composition, Conversation, Deduction, Evasion, Handgun, Human Perception, Local Expert (Your Home), Perception, Persuasion. **4**: Library Search, Lip Reading, Photography/Film. **2**: Athletics, Brawling, Concentration, Education, First Aid, Language (Streetslang), Stealth.",
                        "**Weapons and armour**: a [Heavy Pistol](/compendium/weapons/heavy-pistol) with 50 [Basic](/compendium/ammo/basic-ammunition) H Pistol rounds or a [Very Heavy Pistol](/compendium/weapons/very-heavy-pistol) with 50 Basic VH Pistol rounds, [Light Armorjack](/compendium/armor/light-armorjack) body and head (SP11).",
                        "**Cyberware**: [Amplified Hearing](/compendium/cyberware/amplified-hearing) or [Voice Stress Analyzer](/compendium/cyberware/voice-stress-analyzer), [Cyberaudio Suite](/compendium/cyberware/cyberaudio-suite), [Light Tattoo](/compendium/cyberware/light-tattoo). **10 Humanity Loss** already worked out: −1 EMP from the row you rolled.",
                        "**Outfit**: [starting gear and fashion](/reference/gear#outfit). **Housing**: a Cargo Container on Kibble, first month free ([Living](/reference/living#month)).",
                    ],
                },
                { p: "Complete Package instead: buy your STATs, put 86 Skill points anywhere (Basic Skills at least 2, none over 6) and buy everything from 2,550eb, plus 800eb for fashion. Items: [weapons](/compendium/weapons), [cyberware](/compendium/cyberware).", muted: true },
            ],
            source: "Core Rulebook pp. 41–42, 75, 86–88, 98, 117",
        },
        {
            id: "pointers",
            title: "Pointers",
            blocks: [
                {
                    list: [
                        "**Information skills** for active rumour hunting: Library Search, Conversation, Interrogation; Human Perception to tell if a source is lying. [Skills](/reference/general#skills)",
                        "**Reputation** is separate from Credibility: it's whether people have heard of you, and feeds Facedowns. [Reputation and Facedown](/reference/general#social)",
                        "Credibility is a Role Ability, Rank 1–10; it's what the GM adds on the passive rumour roll.",
                        "{pill|IR5} With the optional [maintenance rules](/reference/general#maintenance), your Lifestyle counts one level higher for maintaining cameras, microphones and other kit for capturing and producing a story.",
                    ],
                },
            ],
            source: "Core Rulebook pp. 193–194; Interface RED vol. 5 p. 6",
        },
    ],
    sources: [
        "Cyberpunk RED Core Rulebook, p. 35 (the Role), pp. 151–153 (Credibility, rumours, publishing)",
        "Core Rulebook pp. 326–327, 329–330 (screamsheets, Data Pool, PopMedia)",
        "Core Rulebook p. 62 (Media lifepath), pp. 41–42, 75, 86–88, 98, 117 (Streetrat and Edgerunner templates)",
        "Core Rulebook p. 383 (the Hustle), p. 392 (Media teams), pp. 193–194 (Reputation)",
        "Interface RED vol. 5 p. 6 (Breaking Your Stuff), pp. 63–66 (Did Someone Say Murder?)",
        "Edgerunners Mission Kit pp. 25–26 (2070s Role Tweaks, expanded availability)",
    ],
};
