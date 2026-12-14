# Deadline

Gig board for a Cyberpunk RED campaign. Fixers and admins post gigs on the web, each approved gig gets its own Discord forum post, and players sign their runners up from there or the web.

## Stack

- NestJS 11 + Necord 6 (discord.js 14) on Node 24
- Postgres through Prisma (schema in `prisma/schema.prisma`)
- Redis for sessions and short-lived caches, S3 for pictures
- Records are keyed by UUID
- Web UI: React 19, Vite, Tailwind 4, shadcn-style components, served by the same Nest app

## Admin

The **Admin** page (`/admin`) has seven tabs: **Settings** (`/admin/settings`), **Image library** (`/admin/library`), **Player availability** (`/admin/availability`), **Living costs** (`/admin/costs`, discounts: see Downtime), **Downtime activities** (`/admin/downtime`), **All chats** (`/admin/chats`) and **All files** (`/admin/files`). The old `/settings`, `/settings/library`, `/library` and `/availability` addresses send you on to them, keeping any filter.

## Roles

| Role | Can |
| --- | --- |
| Admin | Everything. Approves gigs and runs them (status, session time, runners, debrief), edits any unfinished gig, crew or runner. |
| Fixer | Drafts and submits gigs from one of their fixer characters, and edits them until an admin approves. After that the gig is a session and admins (the GMs) run it. |
| Edgerunner | Signs their runners up for gigs, founds crews. |

People with none of these roles can't log in. Admins are people with the admin role, anyone with Manage Server, and the app's owner. Only the owner can change the server. The owner can turn on **player view** on the Me page to use the board and bot as a normal player with their real Discord roles. It only shows, and only turns off, on the Me page.

## Runners and fixers

- Players make **runners** (characters): a handle, a tagline, their roles (at least one, each once, in the order their player drags them into, each with a rank from 1 to 10, and a star on the main one, shown as their profession), a bio, a square picture and a gallery of up to 12 pictures (any shape, 15 MB each, scaled to 2000px and compressed). The roles come from a list in Settings, starting with RED's core ten. Admins can make runners for any player (or hand one over) from the runner form on the web.
- Gigs, crews and Discord posts show runners, not Discord names. A player puts one runner on a gig. If they have several, the post's button asks which (a private menu), and so does the web.
- **Their player's view**: a runner's player (and admins) get tabs across the top of its pages: **Public profile**, **Lifestyle** (with the DT left), **Banking** (with what's in its accounts) and **Edit public profile**. A blue count on a tab says how much is waiting on you there (hover it for what): living costs due, shared accounts to answer, Humanity to apply or a crew roll to record, loan requests, counter-offers and payment plans to answer, a called-off plan's deposit to decide on, and overdue loan and plan payments. The public profile shows only what everyone sees, gigs still to come under **Up next**, soonest first, above the rest. Cards only they and admins see have a lock. The Lifestyle page holds Downtime (with its three latest log lines, whatever the month, and **Month by month** for the whole log in a window), Humanity, IP, what their crews' HQs give them and where they live (**Living**); Edit public profile fits on one screen: **Save changes** by the name, then in fifths the picture (with **Gallery**, in a window) and the danger zone, then the bio over the runner, then any fixer profile; with no fixer profile, the bio and runner take both columns.
- **Ranks**: each of a runner's roles has a rank, 1 to 10, set on the edit form by the role. Role tags show it ("Solo 6"), and downtime activities for a role go by it.
- A runner with the Fixer role is a **fixer** once their player has the Discord fixer role. Fixers show on the Fixers tab with an office, specialties, how to reach them, their gigs and their rating. Admins can add NPC fixers that have no player.
- A fixer's gigs come from one of their fixer characters. Admins can pick any fixer or type a name for a one-off.

## Crews

A crew is a group of runners with ranks and an optional square logo. A gig can hold slots for a crew, and only its runners can take them until an admin opens them to anyone. Deleting a crew opens its slots.

- **Ranks** are just names, highest first. New crews get Founder and Member; founders can add more. The top rank (Founder unless renamed) runs the crew: edits it, sets ranks, invites, removes runners and keeps the allies list. Admins can do all of that too.
- A crew always has at least one Founder. A Founder can't step down or leave on their own: another Founder or an admin has to do it. Anyone else's player takes their runner out with **Leave** on the crew's **Membership** tab (it asks first). If the last Founder's runner is deleted, the highest ranked runner left takes over.
- **Invites**: Founders invite a player's runner. The player gets a DM with Join and Decline, and the invite also shows on their **Me** page. New members start at the bottom rank. Admins can also add a runner straight in.
- **Allies** are runners (or NPC fixers) the crew knows and trusts without them being members. Founders can invite an ally to join from the list.
- Renaming a rank keeps its runners. Runners in a removed rank drop to the bottom one.
- **Gigs**: the crew's gigs are the ones at least one of its current members went on (or is signed up for), in any slot, crew slot or not. Cancelled gigs don't count. The number on the crew's card and page counts the completed ones; the crew page lists upcoming ones too. Membership isn't kept over time, so a member's gigs from before they joined count, and someone who's left takes theirs with them.
- **HQ** (the button on the crew page) has the crew's HQ IP and, for the crew's players only, the headquarters (see **Crew HQ**) and the crew's **Inventory**.

## Crew HQ

Base building from R. Talsorian's *No Place Like Home*, with the campaign's own rent and accommodation. The rules data is `src/shared/hq.ts`. Everyone can see a crew's HQ IP; only its players and admins see the rest, on the crew page's tabs. For the crew's players (and admins) the crew page has tabs pinned to the top, like a runner's: **Members** (`/crews/<crew>`: the name, tagline and crew chat at the top of the left column, then the runners by rank three to a row and your HQ bonuses, with the emblem, gigs and allies on the right), **Membership** (`/crews/<crew>/membership`: founders edit the crew's name, logo and ranks and disband it on the left, and set ranks, take runners out, invite and keep the allies list on the right; anyone else leaves there), **Headquarters** (`/crews/<crew>/headquarters`), **Banking** (`/crews/<crew>/bank`, showing what's in the crew's accounts and a blue count for founders while rent is due) and the HQ's other pages (`/crews/<crew>/improvements`, `/living` and so on), each with the small header under the tabs. Everyone else sees just the members page, with the HQ IP card in its side column.

- **The HQ**: a name, location, description and picture, and a place, which sets the rent, beds and parking. The place is on the living table, one of the listed properties (Studio apartment to Luxury penthouse, with their HQ potential and features; the Cargo Container is Low class for one), or its own rent and beds. The listings don't give beds or parking, so founders enter a listed property's beds themselves. Founders edit it.
- **Only what the crew can use**: an Improvement shows (and sells) only if someone in the crew can use one of its benefits, its Upgrade only if someone can use what the Upgrade adds, and benefits for roles nobody has aren't listed. A Server Room without a Netrunner has no Upgrade; an Evidence Wall without a Lawman or Media doesn't show. Morale Boost and Rent Reduction always do, and what the crew already has stays.
- **Improvements**: the twelve from the book, each 40 HQ IP to buy and 40 to Upgrade. Morale Boost Upgrades up to 10 times; Rent Reduction once per bed the place started with. Founders and admins buy, with a confirmation that shows what's left. The HQ IP comes off the crew's balance and shows in its history, and the purchase is posted in the crew chat as the founder's runner.
- **Rent Reduction** makes the rent one category cheaper: down the living table, or down the listings for a listed property (a Cube Hotel drops to 100eb). Only the cost changes, not what the place gives.
- **Crew accounts**: money the crew keeps together, on the crew page's **Banking** tab, laid out like a runner's bank page: the accounts down the side with founders' **Manage accounts** under them, the history in the middle, and the money card and rent on the right. Every crew has at least one account (its first is "Crew fund"); founders open more (up to 10), rename them, give them a goal, and close empty ones (the crew always keeps one; admins close any, writing off what's in it). One is the **primary**, where money sent to the crew lands, and one pays the **rent** (tagged on each). Any player with an active runner in the crew puts money in as that runner, into the account they pick, posted in the crew chat as them. Only founders (and admins) take money out, saying what for, and only what's in it, or move it between the crew's accounts. The history says whether the rent account covers the rent. Founders' **Manage accounts** window renames, sets goals, closes and opens accounts, with two pickers at its bottom for the primary and the rent account. **Put in**, **Move** and **Take out** are tabs of one card, like the bank page's money card. Rent DMs link to the Banking tab.
- **Rent**: at noon on the 1st, Night City time, the rent comes out of the crew's rent account if that covers it (never out of the others), and founders get a DM saying so (Notifications: Crew HQ rent). If it doesn't, they get a DM that it's due, with what's in it. Until the month is paid, the crew page shows a big red warning above its tabs, for the crew's players; a founder pays it there from any crew account that covers it, from one of their own bank accounts, or marks it paid. Nothing is locked. An admin's discount for the crew (or everyone's) comes off after Rent Reduction.
- **Crew accommodation**: founders install a place from the living table for its price less 5,000eb, and can upgrade it later for the difference in price (no discount again). Crew members claim a bed under Living on their runner's Lifestyle page, up to its occupants. It counts as owned: the place's DT and humanity, no rent. Leaving the crew, retiring or dying gives the bed back.
- **Inventory** (`/crews/<crew>/inventory`, `src/inventory`): what the crew keeps, in containers (shelves, a workbench, a medical fridge), in rooms. The rooms are the main one, the HQ Improvements that are rooms (Garage, Medbay, Workshop...), each of the crew's vehicles, and any they name. Nothing's lost with a room: its containers go to the main one. Founders add rooms and containers, and can pick one more rank to (**Set up by**, which also looks after the vehicles and the lockup).
  - **Who can use a container** is set on it, for everyone in the crew, a rank, a role or one runner: **See** what's in it, **Store** things, **Take** them out, and **Manage** it (all of that, its details and its permissions). What someone gets from each adds up (`src/shared/access.ts`). Store without See is a drop box. Founders and admins can always do everything; anyone who gets nothing isn't told the container is there, nor a room with nothing in it for them. Permissions follow a renamed rank, and go with a removed one or a runner who leaves.
  - **Items** have a name, how many and an optional note. Typing a name suggests what's kept already, then Cyberpunk RED's items, with their kind and price; anything else can be typed in too. Storing a name and note that's already in there adds to it. Some or all of something can be moved to another container, and between the crew's and one of your runners'.
  - **Runners** have an **Inventory** tab of their own, for their player alone: rooms and containers where they live, and in their vehicles. Living in an HQ, it's their bedroom and vehicles. A vehicle that changes hands takes its containers along, but for any the giver can't take from.
- **Garage** (`/crews/<crew>/garage`, `src/garage`): the crew's own vehicles, with Vehicle Upgrades, a type (land, sea or air), SDP, SP, combat speed (MOVE), narrative speed (stored in mph, shown with kph) and up to six pictures. Picking a book model (core, Interface RED or Black Chrome, in `src/shared/vehicle-models.ts`) fills in its stats, which can still be changed. The Garage comes with a Compact Groundcar that can't be removed; if it's destroyed beyond repair, the Garage and its Upgrade go with it, without a refund. Runners have a **Garage** tab too when where they live has parking (a custom place says how much), or they've a vehicle anyway. A runner living in the HQ, in a room or crew accommodation, parks in its spaces: theirs count towards the HQ's parking (its place's, and what its accommodation brings) and the crew sees them in its garage, without their notes. Too many is only shown, never stopped. A vehicle can be given to one of the crew's runners, or by a runner to a crew they're in, with the files on its onboard Agent and NET Architecture (which becomes the player's own).
- **Automated benefits**:
  - A Morale Boost takes 50eb off each member's Lifestyle in the monthly DT DM, and from Upgrade 1 tells them what to roll for the Humanity they restore (1d6/2, then 1d6 at 4, best of two at 9). The board never rolls dice itself: players roll and it records. LUCK from Upgrades 3 and 7 shows on their profile. A runner in two crews gets the better one.
  - Training Area: a member spends a week (7 DT) to Practice a skill (two for a Solo once Upgraded). It shows on their profile and clears when the crew next earns HQ IP at a debrief.
  - Studio (Upgraded): Rockerboys run projects, +2 for each week (7 DT) spent, until finished, abandoned or a 1 is rolled.
  - Garage (Upgraded): Nomads spend a week to re-spec their Moto choices.
  - Lockup: one prisoner, three once Upgraded, with days held (Lawmen get +2 to Interrogation after a day).
  - Server Room: shows the 20,000eb budget against the HQ's NET Architecture (see **NET Architectures**).
  - Workstation: records the Exec's Team Member. While an Upgraded Workstation is marked lost, nothing else can be bought.
- **Each tab has its own address**: /crews/<crew>/headquarters for the HQ (/hq still opens it), then /crews/<crew>/improvements, /inventory, /garage, /net, /lockup, /training and /studio (the old /crews/<crew>/hq/<tab> addresses still open them). The HQ IP history shows 10 a page.
- **Tabs of their own** appear on the crew page once the crew has what they track: Lockup (prisoners) and Training (practice) for everyone in the crew, and Studio (projects, once Upgraded) only for players with a Rockerboy in the crew, and admins.
- **The crew page** shows each of the crew's players the HQ bonuses for their own runners' roles, and nobody else's.
- **Runner Lifestyle pages** (their player and admins) list what their crews' HQs do for them: benefits for everyone and for their roles (only the ones that apply to the runner; things about the HQ itself, like rent reductions, the garage and the lockup, stay on the crew page), LUCK, Practice and Studio projects.

## NET Architectures

A NET Architecture designer, on its own at **/net** (in the command palette, not the channel list). Every player keeps their own there: they start, save, change and delete as many as they like (50 at most), one for a vehicle if they tick it. Each is theirs alone until they share a **view-only link**: anyone signed in can open it and save a copy into their own. A new link stops the old one working, and so does turning sharing off. Admins can look at anyone's.

A crew's are kept with the crew, on the crew page's **NET** tab: one for the HQ and one for each vehicle that needs one. The crew's players can copy one into their own. The rules are `src/shared/net.ts`: Cyberpunk RED's (core pp.209-217) with the table's house rules, which every design follows: each floor at its own tier's rate, floors added later, two Control Nodes on an upgraded floor, Passwords between floors, Black ICE sharing a floor, floor 0 and the 6-floor cap for vehicles, and materials one category lower.

- **Design**: floors down the main branch, side branches from floor 3, and for a vehicle floor 0 (its quickhack node and up to 3 Drive-ICE). Each floor takes a Control Node or a File (two of them, in any mix, with the shared-floor upgrade), Black ICE (up to 3, doubled or tripled in price when bought) and a Demon, together; Passwords sit between floors, or before floor 1. The layout beside it follows the book's: a Floor tile, what's there and its DV on each row.
- **Checks**: the spec's nine, from floor counts (3-18, 6 for a vehicle) and Control Node limits to branches and Passwords. A design that fails still saves, but can't be marked bought.
- **Costs and crafting**: every line priced (each floor at its own tier's rate), crafted items at their materials, with each one's DV and time. The total downtime shows against the crafter's DT for their player and admins.
- **Unsaved changes**: the Save button shows what they add to the cost, What changed lists them line by line (cost and crafting time), and so does the prompt for leaving without saving.
- **A crew HQ's first setup** comes out of the Server Room's 20,000eb budget: Finish initial setup records it, anything over is the crew's and anything left is lost. After that, changes are priced as normal.
- **Image**: Save image downloads the layout as a PNG with what it costs; Copy image puts it on the clipboard to paste into Discord.
- **Bought**: marked bought and posted in the crew chat. What's added later is priced on its own.
- A crew's: whoever keeps the hideout and the crew's Netrunners design; the crew's players can look. The HQ's shows against the Server Room's 20,000eb budget, and marking one bought posts in the crew chat. The crafter is picked from the crew, or from the player's own runners for their own.

## Quick reference

Rules quick reference pages, at **/reference** (in the command palette, not the channel list), each at its own URL (**/reference/netrunner**), in five groups: **Rules** (General, House rules, Running the game, Random tables), **Roles** (one per role), **Kit** (Cyberware, Weapons & armour, Gear, Vehicles & drones), **World** (Night City, Districts & places, NPCs & threats) and **Your crew** (Living in Night City, Crew HQ & downtime). The content comes from every Cyberpunk RED book and DLC the table uses: the Core Rulebook with the official FAQ and errata, the Edgerunners Mission Kit (the table plays with its 2070s rules, shown as the rules in play with the Core rule beside them), Black Chrome, Interface RED vols 1–5, Night City 2045, Danger Gal Dossier, Tales of the RED, the Data Pack and the free DLCs. **House rules** lists the table's own decisions. Everything is visible to players; anything outside the Core Rulebook is tagged with its source. **/reference** searches every page at once as you type, by words in any order; each page has its sections down the side and its own search.

The content is data in `client/src/reference/`, one file a page, with a little inline markup for rolls, tags and links between pages (see `types.ts`). `list.ts` names the pages for the command palette, which is always loaded; the pages themselves load only when one is opened. **Crew HQ & downtime** is built from the board's own rules data (`src/shared/hq.ts`, `downtime.ts`, `net.ts`), so it always matches the HQ and Lifestyle pages.

## Compendium

Every item, program, vehicle and NPC stat block in the books, as data, at **/compendium**: one sortable, filterable table per kind (**/compendium/cyberware**; weapons, ammo, attachments, armour, cyberware, gear, drugs and drinks, vehicles, drones, vehicle upgrades, programs and Black ICE, cyberdecks and hardware, NPCs), each entry at its own URL (**/compendium/cyberware/neural-link**), searchable all at once on the index. It shows the books the table uses (`inPlay` in `books.ts`); **Every book** adds the rest. The data is `src/shared/compendium/`, one file a kind, typed in `types.ts`, with the kinds and their columns in `index.ts`. It's the one source for items: the quick reference builds its item tables from it (`client/src/reference/from-compendium.ts`), and the board's name boxes (inventories, vehicles, a Humanity change's cause) suggest from it, as suggestions only: any name can still be typed, since Techs invent things.

## Links

Every gig, runner (and so fixer) and crew is keyed by a UUID, and `/gigs/<uuid>`, `/runners/<uuid>`, `/fixers/<uuid>` and `/crews/<uuid>` always work. Every link the site and the bot hand out is the readable one:

- Gigs: the first part of the UUID and the name, `/gigs/3f2a9c1b-overzealous-squanch`. The deadline:// bar shows it in capitals. Only the UUID part is matched, so links from before a rename still work.
- Runners: the handle, `/runners/vex`. Fixers: their fixer alias, or the handle without one, `/fixers/mr-hands`. Crews: the name, `/crews/static-wolves`. These follow renames.

Runners can retire (a break, they can come back) or flatline (dead, with an obituary on their profile). Either takes them off live gigs, and they move to the Runners page's Retired tab. Their player or an admin does it from the Danger zone at the bottom of the edit page, with Delete; only admins can bring back the dead.

Handles, fixer aliases and crew names are one of a kind, compared as they appear in links: "Mr. B" and "Mr B" can't both exist, as handles or aliases. They need a letter, and can't be `new`, `edit`, `mine` or `invites`.

**Link previews:** pasted into Discord, a link shows an embed made when the page is served (`src/link-preview/`). The site and its other pages show the logo and a description. Gigs show their card, status, fixer, location and the start of the brief; runners, fixers and crews their picture, roles or size, and tagline. Previewers aren't signed in, so that much is readable without an account. Hidden objectives, downtime and players never are, and draft, pending and turned-down gigs get the site's own preview. Discord keeps a preview for a while, so an edit may take time to show on a link already posted.

## Pictures

Uploads are 15 MB at most. Each person's uploads can take up `MAX_USER_STORAGE_MB` of storage (100 if it isn't set). Library pictures don't count. Pictures nothing uses any more count until they're deleted, 30 days on.

## Drafts and pay

- Fixers and admins can save a gig as a **draft**. Only a name is needed. Its author and admins can see it, and nothing is posted or sent. Sending checks it's complete: a fixer's goes to Pending for approval, an admin's posts.
- Pay is **per head** (everyone gets that much) or **overall** (one pot). A pot is the primary pay plus any bonuses earned, divided between the runners on the gig when it's completed. Odd eddies go 1 each to the oldest characters.

## Downtime

Each character picks a living situation and a lifestyle (when they're made, then under **Living** on their Lifestyle page), or Custom for a shared or owned place. The two add together, from the tables in `src/shared/downtime.ts`.

- **Starting out**: a new runner (or one with nowhere to live yet) picks a cube hotel room, the first month free, or somewhere they pay for, whose first month's rent (less any discount) is due when it's saved: out of the account they pay bills from if they bank and it covers it, owed on the bank page if not. Lifestyle and the monthly DT start from the next month either way.
- Finishing a gig pays DT per gig, shown on the payout DM.
- At noon on the 1st, on the player's own clock (Night City time if they haven't set one), DT resets and that month's comes in. A DM lists each character's DT, what's due and their humanity change. For a runner who banks, what's due comes out of their bank (see Banking); for anyone else the board only reports it. Humanity is kept once their player sets it (below).
- **Discounts**: on the Admin page's **Living costs** tab, admins set a percent off living costs for everyone, for one player (all their runners) or for one crew (its members, and its HQ rent). One percent covers rent and lifestyle together; "separate rent and lifestyle" sets each. A player's own beats their crews' (the best of them if they're in several), which beats everyone's. It comes off at the month start, rounded so it never comes to more than its percent, and the Lifestyle page says what a runner gets.
- At noon the day before (the last of the month, same clock), a DM lists each active character with DT left, since it doesn't carry over.
- A character with no finished gig last month can skip the month, for no DT and nothing due, until they've spent any of it.
- **Humanity**: on the Lifestyle page, their player sets it up once from the character sheet: original Humanity (before chrome, ten times their starting EMP), pieces of cyberware with Humanity Loss, and Humanity now (the maximum unless they say otherwise). The maximum is original Humanity less 2 for each piece of cyberware. The card shows it in thirds: Humanity now out of its maximum, the cyberware count with − and +, and EMP, worked out from Humanity now (a tenth, rounded down) and never typed in. − and + change the numbers on screen at once and save behind (anything refused puts back what's saved). Pieces going in and out aren't kept in the history, only the count; the Humanity Loss rolled for a new piece is recorded as a change. **Edit** sets all three again. At the month start, living and lifestyle's Humanity change is applied, never past the maximum, and the DM shows where it ended up. A crew Morale Boost's roll shows there as a reminder until the player records what they rolled (once a month, within its dice, up to the maximum). Players record other changes with a note (trauma, therapy, a new piece's Humanity Loss) under **Record a change**; it and Edit open in a window. The card lists the latest three changes, with **History** for all of them in a window. A runner whose Humanity is set after their month started gets an Apply button for that month's living change, once, or Dismiss if the Humanity they set already counts it (a line of 0 in the history says it was left out). Skipping a month undoes its change and any crew roll. Only the player and admins see it.
- **Improvement Points**: on the Lifestyle page, a runner's player sets what they have to spend to start tracking it, once. From then on a completed gig's IP (the crew's and the runner's own) goes onto it, and onto what they've earned in all. They spend it there: on a skill up to any level (20 × that level alone, double for a ×2 skill, filled in), on a role up to any rank (60 × that rank alone; the rank goes up with it: any rank above theirs, or any of the ten for a role with no rank set yet), or on a new role at any rank, the same way (one of the board's roles, not Fixer, which comes with a fixer profile on the edit page), or on anything else with a note. Never more than they have. Once it's set, only admins correct it, what they have and what they've earned.
- **Cyberware**: counted, not listed (the character sheet has the list). Each piece takes 2 off the maximum: the maximum is original Humanity less 2 a piece. The count is set with Humanity and moved with the card's − and +; a piece coming out puts the 2 back on the maximum (the Humanity it cost doesn't come back). Medical-grade chrome and a starting Neuroport don't count. **Borgware**: with **Character has borgware** ticked under Edit (or when setting Humanity up), it's counted apart, 4 off the maximum a piece, with its own − and + on the card (the card's numbers go two by two when it's narrow). Unticking clears the count. A piece only goes in while the maximum has room for it (it never goes below 0), on the card's + and in Edit's counts.
- **Found resources**: under **More** on the Lifestyle page, a player can pick a lifestyle the runner came by for a month (crashing with a contact, a job that came with a place). At the next month start that lifestyle's DT and Humanity apply and no lifestyle is charged (rent is charged as usual); then it's used up and their own lifestyle is back. Gig DT that month goes by it. Skipping the month gives it back. While it waits, the bills account's goal leaves the lifestyle out.
- **Activities**: **Spend DT** on the Lifestyle page also lists things to spend DT on, each with its DT and the log's note filled in (the player can change the note): therapy, a day of rest, and a hustle for each role, with what the runner's rank in it pays. Admins change, order, delete and add them on the Admin page's **Downtime activities** tab, each for everyone, the players in some crews, or some players, and optionally only for runners with a role. A role activity with pay by rank asks for the rank to be set first.
- **Roll with Quinn**: the board doesn't roll dice: it says what to roll and players record what they got. A player can switch on **Roll with Quinn** (Me page, **Dice**) and have Quinn, the Dox Box dice bot, roll instead, in their name: the crew Morale Boost roll (**Roll with Quinn** beside the box to type it in), a piece of chrome's Humanity Loss (the card's + asks for the dice: 1d6/2 to 4d6, or none), and an activity's roll from the downtime log once DT is spent on it (**Roll 1d6** on the log line, once). An activity's roll gives Humanity back (therapy, up to the maximum) or picks the pay from the band for the runner's rank (a hustle; a crew Morale Boost at 6 rolls twice and takes the better, at 8 gets both), which **Bank** puts in their primary account, once. Admins set an activity's dice and what the roll does on the **Downtime activities** tab; the built-in hustles and therapy have them. On the quick reference, dice in `rolls` become chips to roll. Only a runner's own player can roll for them (Quinn posts in their name); typing in a result still works for everyone. Switching on needs a Dox Box account that has accepted the Dox Box terms (the card links there); the board tells Dox Box, which keeps the yes and only rolls for people who gave it. Dox Box files the rolls under the campaign an admin picks under Settings (**Roll with Quinn**) and Quinn posts them to its channels with notifications on, for players who are in that campaign; anyone else's are rolled but not posted, and the Dice card says so. The board sends Dox Box the player's Discord ID, the dice and what they're for; each player can roll 10 times a minute. It needs `DOXBOX_DEADLINE_SECRET` (below); without it, none of this shows. If Dox Box can't roll, the player is told to roll themselves.
- Players record spending with **Spend DT** on the Lifestyle page. Skipping a month (when there was no game the month before) is under **More**. Admins can also spend for them, and add DT (under More). Only the player and admins can see any of it.

## Sessions

Each gig is one session.

- Before an admin sets a session time, signing up marks a runner **interested** and takes a slot. When the slots are full, runners go on the **reserves**, first come first served. Setting a row of slots to 0 makes that row unlimited, so it never fills.
- **Start gig** (on the gig's web page) skips scheduling: the session starts now, everyone in a slot counts as confirmed, and nobody is asked or reminded.
- Setting the time (on the gig's web page) DMs everyone in a slot to **confirm** or pull out. If someone's DMs are closed they get pinged in the gig's thread instead. Changing the time asks everyone again.
- Once a time is set, new sign-ups are confirmed straight away.
- When a slot frees up, the oldest reserve who can take it moves up, and gets a DM to confirm if there's a time. A crew member in an open slot moves over to a freed slot of their crew, so the open slot goes to a reserve. Not once the session has happened: removing a no-show doesn't pull a reserve in.
- Settings can limit how many live gigs a player can be on, slots and reserves together, across all their runners. Admins adding someone can go over it.
- Admins can add runners from the gig page, even after sign-ups lock. It works like signing up, except they're asked to confirm a set time.
- Runners can pull out after sign-ups lock. Only completing or cancelling the gig stops that.
- Runners asked to confirm have 48 hours (Settings), ending an hour before the session if that's sooner, and at least an hour. They get one nudge with 12 hours left. If they still haven't answered they're dropped, told by DM, and the next reserve is asked.
- Confirmed runners get a reminder DM 8 hours before (Settings) and 30 minutes before. They can turn reminders off from the DM, with `/reminders`, or on the **Me** page. The thread gets a note too, without pings.

## Notifications

Gig news always goes in the gig's thread. People can get copies by DM of what's about them, each switched on or off on the **Me** page:

- Gigs you're on: session reminders, your place on a gig (moved up from the reserves, put on or taken off by an admin, dropped for not confirming, the gig pulled or its time cleared) and payouts.
- New gigs: none (the default), every gig, gigs with slots for your crews, or gigs from fixers you pick.
- Crews: invites, and changes (someone joins or leaves, your rank changes, an invite you sent is turned down).
- Bank: money landing in your runners' accounts, and invites to share one.
- Loans: requests to lend from your accounts, the answers to yours, payment plans offered, accepted, delivered and called off, reminders the day before each payment and on the day, and late payments (both sides). Each also comes as a message from DEADLINE.
- Fixers: their gig approved or turned down, sign-ups and pull-outs, ratings (sent a minute after rating, so the stars and note come together).
- Admins: gigs sent in for approval.

Requests to confirm a session time always come, since the slot depends on them. Nobody hears about what they did themselves.

## Chats

Characters talk to each other in chats, on the web (**Messages**) and in Discord.

- **Direct**: two characters. Messaging someone again as the same character opens the same chat. **Message** on a runner's or fixer's page starts one.
- **Group**: any number of characters, with an optional name. Each new group is new, even with the same people. Anyone in it can rename it and bring others in, and anyone can leave.
- **Crew**: one per crew, following its roster. It uses the crew's name and logo. Nobody is added or leaves by hand. If the crew is deleted the chat stays, read-only.
- **Gig**: one per gig once it starts (its session time comes, or an admin presses **Start gig**): the runners in its slots and its fixer (when the fixer has a profile). Runners who sign up and back out before then never see it. Completing or cancelling the gig archives it, read-only, for those who were on it then.

Players speak as their active characters. A player with more than one character in a chat picks who's speaking under the message box. Retired and flatlined characters' chats become read-only. Admins (the GMs) speak as NPC fixers in any chat, and as a gig's fixer in its chat even when a player plays them. Admins see every gig chat and every chat with an NPC in Messages. **All chats** on the Admin page (`/admin/chats`) lists every chat, players' own too, to read and delete messages in; reading one there doesn't add it to the admin's Messages, count as unread or show to the players.

Desktop has a tab on the right with the chat for the page you're on (the crew's, the gig's, or yours with that character) pinned at the top, then the last 10 chats for each of your characters under their first name ("// RECENT CASS"), the character with the newest first; a chat several of yours are in shows under each. Clicking one there slides it out in a panel beside the tab, so the page stays up: one chat at a time, closing on a click anywhere else, Escape, another page, or clicking it in the tab again (ctrl or middle click goes to the Messages page instead). While it's open it counts as reading the chat, so it's marked read and there's no notification or blip for it. What you've typed and not sent stays in the box for the rest of the browser session, so clicking away doesn't lose it. The Messages page groups chats the same way, under each of your characters' first names (every chat, not just 10). A dropdown above them picks which: all, direct, groups, crews, gigs, watching (admins), archived or closed. Each chat has a readable address: `/messages/crew/static-wolves`, `/messages/gig/3f2a9c1b-overzealous-squanch`, `/messages/group/1a2b3c4d-night-shift` (the start of its ID, so renaming doesn't break links), `/messages/cass/gato` for a direct chat (yours first) and `/messages/deadline`. `/messages/<id>` links (push notifications, Discord) still work and switch to the readable one. In a chat's header, on its page or in the panel, "as Sho" says which of yours you're speaking as there, for a player with more than one character; where you can speak as more than one character (crew and gig chats with several of yours in, or an admin's NPCs) it's a dropdown, and the box under it follows it. Push notifications for direct and group chats say it too ("Gato → Sho"). With a keyboard, Enter sends and Shift+Enter starts a new line; on a phone or tablet's on-screen keyboard Enter starts a new line and the send button sends (editing a message too). Phones get a pop-up for new messages. Each chat's bell turns on push notifications for it, on every device that has them on. On phones the header keeps Who's here, and the bell, OOC, Discord and closing are in its ⋮ menu. The **Me** page lists those chats.

**In Discord**, each chat gets a private thread in the DM channel picked on **Settings**. Crews and started gigs have theirs from the start; direct and group chats get theirs with their first message. The bot posts web messages through a webhook as the character (name and picture). When a player types in a thread, the bot deletes it and posts it as their character. Pictures come across; a message with other files stays as typed, so the files aren't lost. The first time a player with more than one character types in a thread, the bot asks which character it is and remembers. Right-click a message, **Apps**, for **Edit message** and **Delete message**. Thread names start with their kind: 💬 direct, 👥 group, 🛡️ crew, 📋 gig.

**Emoji, stickers, mentions and links** work both ways (`src/shared/chat-text.ts`):

- **Custom emoji**: the server's emoji, typed in Discord, show as pictures on the web (other servers' too). On the web, the smiley button or typing `:name:` puts them in.
- **Stickers**: from Discord, they show on the web. On the web, the smiley button's Stickers tab sends one of the server's. Webhooks can't send real stickers, so in the thread a sticker shows as its picture. Discord's own animated (Lottie) stickers show by name on the web.
- **Mentions**: typing `@` on the web suggests the chat's characters. In the thread, a mention of a character pings their player; characters who aren't in the chat are only named, so nobody is pulled into a private thread. A Discord ping of a player shows on the web as their character in that chat (the one they speak as, if they have several there), or their only active character if none of theirs is in it.
- **Links**: links in messages can be clicked on the web. Typing `#` suggests runners, fixers, crews and gigs to link. Links to their pages get a card under the message on the web and in the thread (the same as the link's preview), up to three per message.

**Cards**: the link button under the message box (**Attach record**; on phones, in the + menu) attaches a gig, runner, fixer or published Night City Today story (up to three). A story shows its headline, desk, the line under it and its picture; on Discord, a red embed. Links to a story pasted in a message get the same card, and so do its links shared anywhere on Discord. They show as cards on the web and as embeds in the thread, always as they are now: a gig as its `/gig` embed, a runner or fixer as what the web card shows (picture, name and a line or two, with the name linking to their page), not the whole profile. Running `/gig`, `/runner` or `/fixer` inside a chat's thread posts the card into the chat as the character you speak as there, so it's on the web too.

**Files**: every runner and crew has a **Files** tab, for memos, documents, pictures, credentials and the like, in folders. The paperclip by the message box sends one (a new one, a copy, or a link to where it's kept). What others send lands in the **Inbox**.

- **Documents** are markdown, in a rich text editor with headings, lists, tables and code. What's pasted from Word, Google Docs or a web page becomes markdown (`client/src/lib/paste.ts`): its structure and links stay, its colours, sizes and pictures don't. Several lines of plain text are read as markdown.
- **Content or description**: a document, image, recording, message log, system log, blueprint or ledger holds the thing itself (its text, picture, transcript...) or a description of it, picked when it's written and changed by editing it. It's one or the other: saving drops what the other side said. A description can't be empty.
- **Storages**: a runner keeps files on a primary storage, a Holophone until its player changes it: any name, and one of three types (Holophone, Agent or Internal Agent). It can't be deleted or be a shard, and files written in a chat are kept on it. **New storage** adds more of any type, shards too (30 at most). The File nodes of the player's own NET Architectures are drives too. Crews keep files on the File nodes of their HQ's and vehicles' NET Architectures, on vehicles' onboard Agents, and on shards.
- **The Inbox** is a folder that can't be moved or deleted, always first on the primary storage. A crew's primary storage is the first drive it has that isn't a shard; those who design its NET can pick another (**Make primary** in the drive's menu). A crew with none has no Inbox: what it's sent waits under **Unsorted**, and is in the Inbox once there is one.
- **Onboard Agents**: a crew vehicle with the Communications Center upgrade has an Agent for files, with nothing to set up. It goes when the upgrade or the vehicle does, and what was on it is left under Unsorted.
- **Giving a shard**: **Give the shard** in its menu hands it to another player's character or a crew, with every folder and file on it, and it leaves the giver's files. They're told in their DEADLINE chat (a crew in its own). Only shards change hands, not the primary storage. In a crew, whoever added a shard and those who design its NET can give it away, if nobody else's files are on it.
- **Copying**: **Copy** puts another of a file or a folder (with everything in it) anywhere among the same files, and **Send a copy** puts one in someone else's Inbox. A whole storage (a primary one with its Inbox, as a folder), the Inbox or a File node copies onto a new shard, yours (**Copy**) or someone else's (**Give a copy**).

- **NPCs** can be sent files and given shards like anyone, and get a copy of what's attached in their chats. They have no player, so only admins see what they have, from **Files** on the NPC's fixer page or from **All files**. What a GM writes for a message as an NPC isn't kept by the NPC; a copy of something the NPC was given can be attached too.
- **All files** (admins): every file and shard on the board, newest first, with who has it, who it's from and where it's kept. Filtered by who it was sent to, by NPCs, runners or crews, by type, and by name or sender. Each opens among its holder's files.

**Mentions outside chat**: anywhere on the board that takes free-form text (gig briefs, objectives and debriefs, bios, obituaries, will notes, news stories, reviews, files, inventories, headquarters, vehicles and downtime activities), typing `@` and three letters suggests gigs, runners, fixers, crews and news stories; the @ button does the same. A mention is kept as a link to the record by its ID (`src/shared/mentions.ts`), so it still works after a rename, though the name in the text stays as it was written. On a line of its own it shows as the record's card (not in the paper, objectives or downtime activities). On Discord it's a link to the board. A mention counts towards a text's limit as its name.

**GIFs**: a player who turns on **GIF keyboard** (Me page, Display) gets a **GIF** button by the message box (on phones, in the + menu): what's trending on GIPHY, or a search once three characters are typed. A picked GIF sits above the box, like a sticker, and goes with the next message; on Discord it goes as its link, which Discord shows as the GIF. It needs an admin to add a GIPHY API key under Settings (**GIFs**): it's checked with GIPHY before it's saved and never shown again. Searches go through the board (cached for ten minutes, kept to PG-13), so the key stays on the server and only the pictures load from GIPHY; a GIF in a message is looked up again by its ID, so only GIPHY's own can be sent.

**OOC**: the **OOC** button by the message box sends the next message as the player, out of character (typing `((like this))` or `/ooc like this` does too; in Discord, `/ooc` or `((like this))` in the thread). It shows under the player (their Discord name and picture, not the character's), marked OOC and in grey italics, in chat previews and push notifications too ("Sam (OOC): brb"); on Discord the relay posts it under the player's name with "(OOC)" and their picture. It can't carry money. On the web, OOC messages over a day old are tucked away behind a line saying how many there are; that line, or the speech-bubble button in the chat's header (or the side panel's), shows them again, on that device, for every chat. Discord's copies stay as they are.

**Money**: in a direct chat, the banknote button (or `/dm pay` in the thread) sends eb with a note saying what it's for. See Banking. Money messages can't be deleted, and their amount can't change; the note can.

**Closing**: a direct or group chat can be closed (the box icon in its header, or the X on its row). It's off that player's list until anyone says something there, or they reopen it from **Closed**. The thread is untouched.

The bot pins a post in the DM channel explaining it. With Manage Channels and Manage Roles there, it also sets the channel's permissions itself: the edgerunner, fixer and admin roles can see it and talk in their threads but not post in the channel or make threads, and nobody else sees it. After time offline it catches up both ways: what players typed in threads meanwhile comes across, and web messages that didn't reach Discord are posted.

## Banking

Optional, per runner: a runner opts in by opening its first bank account, from the **Bank** tab on its page (its player and admins see it). The bank page spells out what opting in means before the first account opens. Runners who don't bank have nothing about money on their profile.

- **The page**: accounts down the left (the primary one first, then each account of the runner's crews; two to a row on phones), the history in the middle, and Transfer, Send and Spend as tabs of one card on the right. Clicking an account narrows the history to it; clicking it again shows everything. An account with a goal shows how far it is ("of 5,000eb" and a thin bar going from red to green). Each account has its own colour (a swatch on its tile); crew accounts' are striped. **Manage accounts** under them opens, renames, sets goals, closes, leaves and shares accounts, sets an account lending, and has admins' corrections; at its bottom, two pickers choose the primary and the bills account. The yellow **Pay split** button beside it sets how gig pay splits, and a thin bar under them shows it. A runner holds 7 accounts at most.
- **History** is every entry across the runner's accounts (closed ones too), newest first, 10 to 20 to a page depending on the window's height. It narrows by account or crew account, by who or what the money was with (a runner or fixer, a crew, or a kind like gig pay or living costs), by dates (those under **Filter**, a popover by the search), and by words in what it was for or who did it.
- Only the first account opens with money in it: what the runner has on their sheet, set once. Later ones open empty. After that money only comes in from gig pay, money sent to the runner, crew accounts and admin corrections.
- **Transfer** moves money between the runner's own accounts, into any account of a crew they're in, and (founders) out of one or between that crew's accounts, with an optional reference.
- **Send** pays another runner, a fixer or any crew from one of the runner's accounts, with a payment reference both sides see. To a runner or fixer it's a money message in the direct chat between them, exactly as if sent from the chat (below). To a crew it goes into its primary account, with the reference on the crew accounts' record (and a line in the crew chat when the sender is a member).
- **Spend** records money out with what it was for. The box suggests what the account paid for before, then the books' items (picking one fills in its price). Anything can be typed.
- **Sharing**: a holder asks another runner to share an account; that runner's player accepts or declines. Every holder has the same say, including taking another holder off it. An account always has a holder: the only one closes it rather than leaving. Players close only an empty account nobody else holds (its history stays).
- **A runner always keeps one account**: players can't close, leave or be taken off a runner's last one. Admins can close any account, writing off what's in it; closing a runner's last account takes them out of banking.
- **Primary**: each runner has one primary account (tagged on the page). Gig pay goes into it when a gig is completed, and so does money sent to them.
- **Splitting gig pay** (the Pay split button): accounts in **Fill first** (their own or their crews', each with a goal) get gig pay in the player's order, each up to what its goal still needs. Then the **shares** take a whole percent each of what's left (up to 100% between them), none past its goal; what a full account can't take is shared out over the other shares and the primary. Each part is rounded down to the eddy and the primary gets the rest, so it always adds up to exactly the pay. The window previews a job of any size. Goals only stop gig pay: money moved in by hand can go past them. A split for an account that closes, or a crew they leave, stays in the primary.
- **Bills account**: one account can be picked to pay the runner's living costs (tagged BILLS); with none picked, the primary pays them. Its goal follows a month of living costs (rent and lifestyle, less discounts and Morale Boost), changing with where and how they live; its own goal comes back when it stops paying them.
- **Loans**: any holder can set an account lending (in Manage accounts): a fee up front (a percent of the loan, owed on top from the start, even if it's paid back the next day, and due with the first payment), interest (a whole percent a week, compounding or simple), weeks to pay back (up to 104), weekly instalments or all at the end, the most a loan can be, and optionally a limit under which loans go through without asking (borrowers aren't shown it). Another runner's player picks it under **Ask for a loan** on the **Ask or offer** card on the bank page; borrowers never see more than what's in the account. A request is always sent: under the limit, with the money in the account, it goes through at once; otherwise it waits for the lender. The lender's holders approve (the money moves from that account into the borrower's primary), send back new terms for the borrower to accept or say no to, or decline. Nobody can approve, offer or take more than the account holds: a short account has to be topped up first (a borrower taking terms the account can no longer cover is turned away, and the lender hears). Loans and plans run in weeks. Interest goes on each week at noon on the borrower's clock, on the day of the week the loan started (none while the runner is retired or dead; weeks missed while the board was down are all added when it's back): compounding, a percent of everything still owed; simple, a percent of what's left of the loan itself, since payments clear the fee and interest first. New terms can change all of it. Payments fall due at the same time, a week apart. Weekly: equal parts of the loan plus the interest so far, so paying early lowers later ones. The borrower pays back by hand from any of their accounts, into the lending account (or, if it's closed, the primary of the holder who agreed the loan). Any amount, any time, up to what's owed, all-at-the-end loans and plans included: paying ahead means interest is worked out on less from then on, and the payments it covers are done (no reminders, nothing overdue); interest added after counts towards the next payment. Money a borrower sends the lender in a chat can count too: the lender's player gets **Put towards their loan** (or plan) on the money card, which takes it off what's owed (no more than that; the rest stays theirs) and moves it from their primary into the lending account if that's another. Once per payment, and the card then says it counted. A payment more than a day late shows red to both sides. Lenders can forgive what's left. Stopping lending, or closing the account, declines requests still waiting.
- **Payment plans** are loans with no money handed over: paying for something over time, like gear bought through a fixer or work a tech is making. Anyone with an account offers one (**Offer a payment plan** on the Ask or offer card): who pays it off (one runner, **Paid off by**), what it's for, the price, an optional deposit, interest, weeks, weekly or all at the end, and which of their accounts it's paid into. **Interest from the start** makes a week's interest owed as soon as it starts (when it's accepted, or on delivery), as well as each week after; it's stored as the plan's fee at the interest rate, and shows as "interest from the start" in its terms. Nothing on a plan moves money on its own: the deposit moves when the buyer accepts, payments when they pay, a deposit back when the seller says; interest and the fee only add to what's owed. The buyer accepts (the deposit moves then, out of the price) or declines; the seller can take it back until then. Most start at once. With **Starts on delivery**, nothing is due and no interest added until the seller marks it **Delivered**, the first payment a week after; until then either side can **Call off**, saying why, and nothing more is owed. A seller calling it off says how much of the deposit goes back; when the buyer does, the seller decides afterwards (blue until they do) and until then keeps it. Once delivered it's owed like any loan: due dates, interest, reminders, paying back, overdue, and the seller can forgive the rest. Closing the account takes back plans still offered from it.
- **Ask or offer**, under the money card, also holds **Request money**: like asking for money in a chat, from a runner or fixer (in your chat with them) or one of your crews (in its chat).
- **Sending money** in a direct chat takes it out of the account the sender picks, and puts it in the recipient's primary account. On a side that doesn't bank, nothing moves: the message just says it was sent. Admins speaking as an NPC fixer send money from nowhere (a way to give runners eb); money sent to an NPC fixer is kept on their fixer profile for admins (**Money received**), with a link to the chat.
- **Asking for money** (the coin button by Send eb) works in a direct chat, of the other character, and in a crew chat, of the crew. It shows as a request with what it's for. Whoever was asked answers it: the character's player (admins for NPC fixers) pays it from one of their accounts, as if they'd sent it, or declines; for a crew, any founder pays it out of one of the crew's accounts into the asker's primary. The asker can take it back while it's open. Only the first answer counts, and a request that's been paid can't be deleted. It shows on Discord too, and updates when it's answered.
- **Crew accounts**: a runner who banks puts money into any of their crews' accounts from one of their accounts. Founders can take money out to a member, into their primary account, or into one of their own accounts with Transfer. A founder can pay the HQ's rent from their own account. The bank page lists every account of the runner's crews.
- **Living costs**: at the month start, what a runner who banks owes for rent and lifestyle (after any admin discount and crew Morale Boost) comes out of their bills account (the primary unless another is picked), and the DM says so. If that account is short, nothing comes out of it or any other: the month is due, shown in blue (waiting on you) on the Banking and Lifestyle pages and as a blue count on their tabs, and the DM says so. Their player pays it from any of the runner's accounts. An unpaid month stays due when the next starts. Skipping a month owes nothing, and what it already paid goes back (to the account it came from, or the primary one if that's closed). A runner who opens an account mid-month starts paying the next month; runners who don't bank carry on as before.
- **Will**: the **Will** button on the bank page says who gets the runner's money when they flatline. Each part goes to a player runner (into their primary account) or a crew (into whichever of its accounts they pick, for crews the runner is in, or its main account; if the picked account has closed by then, the main one), as a fixed sum or a percentage: fixed sums first, in the order listed, as far as the money goes, then the percentages of what's left. The window shows what each would get with what's in the accounts now. It's the money in the accounts they hold alone; they come off accounts they share, which stay with the others. Anything not left to anyone, or left to someone who can't take it (retired, dead, or not banking), stays in their accounts. A notes box covers everything else (gear, vehicles, the place). It's read once, when they're flatlined: the money moves, DEADLINE tells their player, every heir and the heir crews' members, and the profile shows the will (who got what, and the notes) to everyone. If an admin brings them back, the will can be changed again, but money that went out stays out.
- Admins can correct any account's balance, with a reason. Notifications: **Bank** on the Me page (money in, and share invites).

## News

**Night City Today** (**News** in the channels, `/news`) is the campaign's news site. On desktop it opens as a window inside the board, filling the space between the channel tab, the chats tab and the prompt bar. On phones it fills the page between the prompt bar and the channel bar. Its section bar stays pinned to the top as it scrolls. Everyone signed in reads it; admins write the stories (**New story** in its address bar, or `/news/new`).

- A story has a headline, subheadline, an optional tagline strip (parts split by `|`), a section (it lights up in the paper's nav and the site's sections filter by it), a desk shown as the kicker, a byline, a markdown body, a picture with a caption, and up to six boxes: a panel, a red panel or a quote, each with an optional picture.
- Stories are drafts (admins only) until published. Publishing keeps the first date it went out; unpublishing makes it a draft again. Breaking stories scroll in the red ticker for 24 hours after they're published (**Settings**, 0 for until they're unticked), and stay marked breaking on the tabloid.
- Dates show as in-game dates on Night City's clock. Most of the site's nav, the search and the footer links are set dressing.
- **Export tabloid** (on a story, or in the editor) saves a printed front page as a PNG, 1024px wide at 2x. It's drawn in the browser, so pictures for it come from this server (`/api/news/pictures/<id>`, public like the pictures themselves) rather than the bucket.
- Fonts: Anton, Oswald and Roboto Condensed (SIL Open Font License), from Fontsource.

## Timezones and availability

- Times are stored as instants. The web shows them in each person's chosen timezone (their browser's until they pick one). Discord shows them in each reader's own zone.
- The in-game date is Night City's date plus 51 years. Night City keeps Pacific time (`America/Los_Angeles`): the books never name a zone, but it's on the California coast.
- Everyone's first visit runs setup: at least one runner (admins can skip), a timezone, and reminders on or off. Their usual week comes last and can wait.
- Players mark the hours they can usually play on the **Me** page, on their own clock. It's stored as hours of the week (0 is Monday 00:00) with their timezone.
- Admins get a **Player availability** tab on the **Admin** page: a heatmap of everyone's usual week on the admin's clock, with no dates shown. Each hour is the next time it comes round, and each player's hours are read on their own clock at that moment, so clock changes coming up in the week land right for every country. In a half-hour zone both halves of an hour have to be free.
- The filter takes any mix of crews, live gigs (everyone signed up or interested, reserves too) and players. Nothing picked shows everyone. The gig page's session card links to it with that gig picked.

## Completing a gig

Admins complete a gig with a debrief: a summary, rewards for the whole crew (eb, IP, HQ IP, other) and extras for single runners (eb, IP, HQ IP, other). Each runner's player gets a DM with their payout and, if the fixer is a character, a menu to rate them from one to five stars. Picking stars saves them and opens a box for an optional note (300 characters). They can also rate, and change it, on the gig page. Anyone who had a runner on the gig can rate, including the fixer's own player if they went as a runner. The fixer's profile shows the average and the latest five ratings with their notes. Finished gigs can't be edited.

A player fixer gets a cut of their completed gigs: a percent of everything the crew was paid (pay each times the runners, or the whole pot), on top, so nobody's pay comes down. Per-runner extras don't count. The debrief starts the box at the fixer's usual cut, 10% unless an admin set another on their fixer profile. It goes into their bank like gig pay. They get a DM with only their cut and that the job's done, and a message from DEADLINE naming the fixer. Notices from DEADLINE itself come in one chat per player, like their Discord DMs, that nobody can reply to, on the web only. The gig page shows the cut to admins and the fixer's player.

## The app: install, boot screen and offline

The board installs as an app (Chrome, Edge and Android offer it; on iPhone it's Share, then Add to Home Screen). The **Me** page has the button, or the iPhone steps, and shows how much this device has saved, with a button to clear it. Long-pressing the installed icon offers Gigs, Messages and Runners.

A full load opens on a boot screen, a fake terminal jacking in, for at least 2 seconds. Behind it the app signs in and loads every channel's list, so the first pages open with their data there. It shows the signed-in name and how many channels have synced. Once the app is ready, a tap or key skips the rest. The app's own reloads (for an update, or logging out) skip the screen.

Offline, the board opens from what this device saved: the app itself, and every page opened before. The prompt bar goes red with NO CARRIER. A page never opened before waits for the link and says so. Chat messages sent offline queue under the chat and go out in order when the link is back (one the server turns down stays, marked, to try again or drop). Every other change is refused with a message, and forms keep what was typed. Logging out wipes the saved pages and any queued messages.

Chat messages show the moment they're sent, dimmed until the server has them; one it turns down stays in the chat with why, to retry or drop.

**Layout**: on desktop a page sits in the middle of the space; a page with tabs (a gig, a runner's pages, Settings) keeps its tab bar pinned to the top and centres what's under it. Pages with cards in two columns split them when the page loads so the columns end level (`client/src/components/balanced-columns.tsx`), and never move a card across because another grows. Editing that would change a card's shape (editing Humanity, IP or an HQ, recording a Humanity change, opening another bank account) opens in a window, tabs inside a card keep the tallest tab's height, and Living is always the picker, with Undo and Save in place.

**Buttons** mean the same everywhere (`client/src/components/ui/button.tsx`): yellow is the main thing to do there (save, send, spend; one a card or window); blue answers something waiting on you (confirm a slot, accept an invite or terms, approve, join, pay what's due), and so do blue boxes, counts and frames for things waiting on you; grey opens things or is a second choice, and plain grey backs out; red loses something (delete, close, leave, decline, flatline), asks first, and confirms in solid red. Things done now and then go under **More**. A card's own buttons (spend DT, record a change, edit) sit at the right of its title, in the same place on every card; a form's Save or Spend sits at its bottom right. Fixing a record is **Edit**.

Small things: keys 1 to 9 jump to the channels and ? lists the keys (not while typing). Back returns to where a page was scrolled. Gigs and news stories this device hasn't shown you yet are marked NEW, and the Gigs and News channels count them; the boot screen sums it up with unread messages. The installed app's icon shows the unread count. Gigs and runners have a Share button that drops them into one of your recent chats as a card (copying the link and the phone's own share sheet are there too). Bank balances count up or down to a new amount. Finished gigs carry a PAID or VOID stamp. Flatlining a runner plays a heart monitor. Desktop shows Night City's date and time in the prompt bar. Sound is off until turned on, per device: the first visit asks, and the Me page has the switch (boot clicks, a blip for new messages, stamps, the heart monitor).

How it works: the service worker (`client/sw.js`) is built by `client/sw-plugin.ts` with the list of files to save. Pages and `/api` reads go to the network first and fall back to the saved copy if it's down or slow (4s for pages, 6s for data); saved answers are marked `X-Deadline-Offline: saved`, and the page treats them as the link being down (`client/src/lib/offline.ts`). While it's down the page asks `/api/config` every few seconds, past the saved copies. In local dev the worker only handles push, and caches nothing.

## Discord setup

1. Create an app at https://discord.com/developers/applications.
2. **Bot**: copy the token. Turn on **Server Members Intent** and **Message Content Intent** (for chats' threads).
3. **OAuth2**: copy the client secret. Add redirects:
   - `http://localhost:3003/auth/callback`
   - `https://deadline.doxbox.org/auth/callback`
4. Start Deadline and sign in as the app's owner. Until a server is set up, only the owner (or the owning team) can sign in.
5. On **Settings**, use the invite link to add the bot to a server, then pick the server, the gig forum and the admin, fixer and edgerunner roles.

The bot needs these in the forum: View Channel, Create Posts, Send Messages in Posts, Read Message History, Manage Posts and Embed Links. It also needs Manage Channels to add its tags (Open, Full, Closed, Completed, Cancelled), switch the forum to gallery view and set the archive time. The invite link asks for all of these. Players get DMs, so they need DMs from server members turned on.

For chats, the bot needs View Channel, Send Messages, Send Messages in Threads, Create Private Threads, Manage Threads, Manage Webhooks, Manage Messages and Attach Files in the DM channel, plus Manage Roles to set the channel's permissions for players. The invite link asks for these too; re-invite the bot if it joined before chats.

Any other forum tags work as gig types. If a gig's type matches a tag, the post gets that tag.

**Bot profile:** **Settings** sets the bot's Discord banner (a library picture with the board's frame) and About me. Its status shows how many gigs are open.

## Getting started

```bash
npm install
docker compose up -d       # Postgres on 5433, Redis on 6380 (plus the test database)
cp .env.example .env       # add the Discord token and secret
npx prisma migrate deploy  # sets up the database
npm run start:dev          # http://localhost:3003
```

Without S3 settings, pictures are kept in `./data/objects`. Without `REDIS_URL`, caching (and sessions) happen in memory.

## Env

| Name | What |
| --- | --- |
| `NODE_ENV` | `production` serves the built client from `dist/client`, with secure cookies and a CSP. Otherwise Vite runs inside the server |
| `PORT` | HTTP port, default 3003 |
| `PUBLIC_URL` | Where the web UI lives. Used for OAuth and links in posts |
| `DATABASE_URL` | Postgres |
| `REDIS_URL` | Redis, for sessions (30 days), signed-in users' roles (a minute) and Discord lookups. Optional |
| `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_BUCKET` | Where pictures are stored. Objects are public and linked directly. Optional |
| `DISCORD_TOKEN` | Bot token |
| `DISCORD_CLIENT_SECRET` | OAuth secret. The client ID is the bot's application ID |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Push notifications for chats. Make a pair with `npx web-push generate-vapid-keys`. Push is off without them |
| `VAPID_SUBJECT` | A `mailto:` or `https:` address push services can reach. `PUBLIC_URL` if left out |
| `DOXBOX_API_URL` | The Dox Box API, for Roll with Quinn. Default `http://api:3000/v2` (the Docker network it shares with Deadline) |
| `DOXBOX_DEADLINE_SECRET` | The secret the Dox Box API holds as `DEADLINE_INTERNAL_SECRET`. Roll with Quinn is hidden without it |

Server, forum and roles live in the database and are set on **Settings**.

## Commands

| Command | What |
| --- | --- |
| `/board` | Link to the web board (private) |
| `/gig gig` | A live gig, compact, with links to its post and the board. Suggests gigs as you type. In a chat's thread it's posted into the chat |
| `/runner [handle]` | A runner's card. Leave out the handle to see your own |
| `/fixer handle` | A fixer's profile, rating and latest notes |
| `/crew name` | A crew, one field per rank with its runners, then its allies |
| `/newrunner handle role` | Makes a runner. Add a picture and extra roles on the web (private) |
| `/mygigs` | Live gigs your runners are on, and what you still need to confirm (private) |
| `/reminders set` | Session reminder DMs on or off (private) |
| `/dm new to [as] [and...] [name]` | Opens your chat with a character, or starts a group, and links its thread (private) |
| `/dm as as` | In a chat's thread: which of your characters speaks when you type there |
| `/dm say as text` | In a chat's thread: one message as a different character |
| `/ooc text` | In a chat's thread: one message as yourself, out of character (typing `((like this))` there does the same) |
| `/dm add who`, `/dm leave [as]` | In a group chat's thread: bring someone in, or take one of your characters out |
| `/dm pay amount for [account]` | In a direct chat's thread: send eb to the other character, from one of your character's accounts if they bank |

## Gig posts

- Buttons: **I'm interested** (**Take the job** once a time is set), **Confirm**, **Pull out**, and a link to the board.
- The forum is switched to gallery view and posts auto-archive after a week, the longest Discord allows. Live gigs (open or with sign-ups locked) get reopened if Discord or anyone archives or locks them. The bot also checks every 6 hours and on startup.
- The thread only gets gig-wide news: status changes, the session time being set or cleared, crew slots opening up and the session reminders. Runners signing up, confirming or pulling out get a private reply, and the post's crew list updates.
- Completing a gig posts a debrief as the thread's last message (the summary, the rewards and who went), then locks and archives the post. Cancelling locks and archives it too.
- The line above the title links to the board. Discord doesn't allow links in footers, so the footer just shows the status.
- Each post gets tags for its status, its fixer ("Fixer: Name", added while the forum has room under Discord's 20-tag limit) and its type if a tag matches.
- The brief is the post's description (up to 4,000 characters): everything about the job. The primary objective is what the crew must do to get paid: one or more parts, with one payout. A secondary objective pays its bonus once on completion, or for each time it is done. One can be hidden: players see it as [ NOT DISCLOSED ], with no bonus, until sign-ups lock (or the gig completes). The server leaves its details out for them; admins and the gig's fixer still see them on the web. Pay then stops at what players know and gets a +. Pay shows as a range, from the primary objective alone up to that plus every bonus (per-each ones counted once), with a + on the end when a per-each bonus can take it higher. The post is two embeds: the job (brief, details, objectives, picture), then Sign-ups (session time, one field per crew plus Freelance for anyone, reserves) with the status underneath.
- Nothing gets cut. Long fields split into "(cont.)" fields, and whatever doesn't fit Discord's limits (6,000 characters a message) goes in follow-up messages in the thread, which are kept up to date.
- The brief and objectives support the markdown Discord embeds render: bold, italic, strikethrough, code, links, lists and quotes.

## Pictures

Every gig has a picture, framed in the board's colours. There are six frame variants (`src/library/frame.ts`), the same shape with the colours and lengths moved around; each picture always gets the same one. Outside the frame's cut edge the picture is transparent, so it sits on any Discord theme. On the web, what a picture sits in is cut by the same share of its width as the frame (`client/src/components/picture.tsx`), so the corners line up at any size; a wide picture cropped square is zoomed past its frame. Each picture is stored as WebP in a few versions: plain, framed with a margin for Discord, framed to the edge for the web, and a small thumb (pickers, grids, avatars) and medium copy (gig cards) of the web one. They're built on upload, and on startup for anything missing. A fixer can upload one (a crop tool opens first: drag and zoom to pick the part to keep, or use it as is and the middle is taken), or it's picked from the library: the location's region first, then its district, then the general pool.

Admins manage the library under **Admin > Image library**. Night City's 2077 districts are seeded on first start. The general pool starts with the photos in `assets/pool` (see its `CREDITS.md`).

Pictures are stored under `images/<id>/` and linked straight from the bucket (`<endpoint>/<bucket>/images/...`), like the api's avatars: they're only character art and location shots, so the objects are public. They go up with one-year cache headers; a changed picture always gets a new file name, since names carry the frame version or a hash. The web app reads the bucket's address from `/api/config` when it loads. Locally, without S3, they're kept in `./data/objects` and served at `/images/`; with S3 that route only redirects to the bucket.

**Cleanup:** a picture nothing uses any more (no gig, finished ones included, no runner, not in the library) is deleted 30 days later. So are files left behind by a replaced gig card or an older frame version. It runs daily at 04:30 (`src/library/cleanup.service.ts`).

Gig posts use a **gig card** made for each gig (`src/library/gig-card.ts`): its picture cut to 1070x720 (the shape Discord's forum gallery previews use, about 1.485:1), framed with a margin so desktop and mobile both show the whole frame, and the operation's name on the left, centred top to bottom so it clears the forum's tags, one word per line, each on a dark bar so it reads on bright pictures, as big as fits. Cards are PNG: Discord marks WebP pictures as GIFs in the forum gallery. It's rebuilt when the gig's name or picture changes. The font is Chakra Petch Bold (`assets/fonts`, SIL Open Font License).

## Emoji

`assets/emoji/*.svg` are the bot's application emojis, also used on the web. They're original drawings in one style, made by `scripts/draw-emoji.js`: change a shape there and run `npm run emoji`. On startup each one is uploaded as `name_hash` (the hash comes from the SVG), so a changed drawing goes up as a new emoji and old messages keep the old one.

Types get an emoji when one is named `type_<type>`, e.g. `type_heist`. Runner roles use `role_<role>`: RED's core ten have one, roles added in Settings show without.

## Scripts

| Script | What |
| --- | --- |
| `npm run start:dev` | Server and web UI with reload |
| `npm run build` | Builds to `dist/` |
| `npm run start:prod` | Runs the build. Set `NODE_ENV=production` |
| `npm test` | Tests. Needs `docker compose up -d`: they use the `deadline_test` database, emptied before each test |
| `npm run typecheck` | Server and client |
| `npm run emoji` | Redraws `assets/emoji` from `scripts/draw-emoji.js` |
| `scripts/test-data.js` | Demo runners, crews, gigs, news, pictures, banking and chats: `check`, `seed`, `extras` (pictures, banking, crew accounts, goals, bills accounts, gig pay shares and chats for a site already seeded) or `remove`. How to run it is at the top of the file |
| `scripts/cpr-items.mjs` | Remakes `client/src/lib/cpr-items.json` from the Foundry VTT system's item lists (names, kinds, prices and books only). Name boxes suggest the compendium (`src/shared/compendium`) first, then any of these names it doesn't have. How to run it is at the top of the file |
| `npx prisma migrate dev --name <what>` | New migration after changing `prisma/schema.prisma`. The container applies migrations on start (`prisma migrate deploy`). |
