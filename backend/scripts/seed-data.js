'use strict';

/**
 * Original demo content for the Inkora seed script.
 * Authors, articles and comments are fictional and written for this project.
 * The demo password is generated/documented for local development only.
 */

const DEMO_PASSWORD = process.env.SEED_PASSWORD || 'InkoraDemo#2026';

const authors = [
  {
    key: 'maya',
    username: 'maya_iyer',
    email: 'maya@inkora.demo',
    profilePicture: '/images/avatars/maya-iyer.svg',
    bio: 'Maya Iyer writes about artificial intelligence, clean technology and the science that shapes everyday life.',
  },
  {
    key: 'arjun',
    username: 'arjun_mehta',
    email: 'arjun@inkora.demo',
    profilePicture: '/images/avatars/arjun-mehta.svg',
    bio: 'Arjun Mehta is a web engineer writing about the open web, developer tools and practical security.',
  },
  {
    key: 'lena',
    username: 'lena_fischer',
    email: 'lena@inkora.demo',
    profilePicture: '/images/avatars/lena-fischer.svg',
    bio: 'Lena Fischer writes about design, typography and the quieter side of modern life.',
  },
  {
    key: 'kofi',
    username: 'kofi_mensah',
    email: 'kofi@inkora.demo',
    profilePicture: '/images/avatars/kofi-mensah.svg',
    bio: 'Kofi Mensah reports on connected devices, urban infrastructure and applied science.',
  },
];

const posts = [
  {
    key: 'small-language-models',
    author: 'maya',
    title: 'The Quiet Revolution Inside Small Language Models',
    photo: '/images/covers/small-language-models.svg',
    categories: ['Artificial Intelligence', 'Technology'],
    publishedAt: '2026-12-26T09:15:00.000Z',
    desc: `Most conversations about artificial intelligence begin with size: bigger models, bigger datasets, bigger electricity bills. Yet some of the most useful progress of the past two years has happened in the opposite direction. Small language models — compact systems that can run on a laptop or a phone — are quietly changing who gets to build with AI and where it can live.

## Why smaller can be smarter
A small model is not simply a shrunken version of a large one. Engineers train it on carefully filtered material, tune it for a narrow set of tasks, and compress it so it fits inside modest hardware. The result is a tool that knows less about the world in general but often performs just as well on a specific job: summarising a support ticket, labelling a photo, or translating a paragraph on a device with no internet connection.

## The privacy dividend
When a model runs locally, the text you type never leaves your computer. For clinics, law offices and schools, that is not a convenience — it is the difference between using the technology at all and walking away. Smaller models also cost less to operate, which makes experimentation possible for independent developers and small businesses rather than only for a handful of well-funded labs.

## What to watch next
The open question is evaluation. A compact model that sounds fluent can still be confidently wrong, and we need better ways to measure reliability on real tasks. Until then, the wisest approach is to treat small models as capable assistants, not oracles — and to keep a human in the loop wherever the stakes are high. The quiet revolution will not make headlines. It will simply make useful AI ordinary.`,
    comments: [
      { author: 'arjun', hoursAfter: 4, text: 'The privacy point resonates with me. We started running a small local model for summarising internal tickets, and the conversation stopped being about cost and started being about what never leaves the building.' },
      { author: 'lena', hoursAfter: 9, text: "I'd add that small models also change the interface — when a response is instant and offline, you design the interaction differently. Curious how you would evaluate tone, not just accuracy." },
      { author: 'kofi', hoursAfter: 26, text: 'Running on-device makes so much sense for field tools. A sensor dashboard that works in a valley without signal is a very different product.' },
    ],
  },
  {
    key: 'web-boring-technology',
    author: 'arjun',
    title: 'Why the Web Still Runs on Boring Technology',
    photo: '/images/covers/web-boring-technology.svg',
    categories: ['Web Development', 'Technology'],
    publishedAt: '2026-12-23T08:40:00.000Z',
    desc: `Every few months a framework is announced as the end of the old way of building websites. Yet when you inspect the most visited sites on the internet, you find the same unglamorous ingredients: HTML, CSS, HTTP and a server that does exactly what it is told. The web's staying power comes not from novelty but from a long chain of boring, reliable decisions.

## Boring means predictable
A database that has been in production for fifteen years has had every edge case discovered by someone else. A protocol implemented in every browser since the 1990s behaves the way you expect in places you have never tested. When a payments page fails at three in the morning, predictability is worth more than elegance. Boring tools fail in well-documented ways, and the community has already written the playbook for recovery.

## New is not the same as better
This is not an argument against learning or adopting new tools. It is an argument for spending innovation carefully. Choose the one or two parts of your system where novelty genuinely pays — a search feature, a real-time collaboration surface — and let the rest of the stack stay dull. Most users cannot tell which framework rendered a button. They can tell, immediately, when the page is fast and the form works.

## What actually lasts
The projects that survive in my bookmarks share three habits: they render content that works without JavaScript, they depend on standards rather than a single vendor, and they are comfortable being unremarkable. Boring technology is not a lack of ambition. It is what ambition looks like after it has been tested in daylight.`,
    comments: [
      { author: 'maya', hoursAfter: 5, text: 'Spending innovation tokens carefully is the most practical advice in software. I have seen more projects hurt by novelty than by dull databases.' },
      { author: 'lena', hoursAfter: 13, text: 'There is a design parallel here: the best interface choices are often the ones users never notice. Boring works in visual systems too.' },
      { author: 'kofi', hoursAfter: 31, text: 'The point about standards over vendors is especially true for public infrastructure, where systems have to stay useful for decades.' },
    ],
  },
  {
    key: 'well-made-book',
    author: 'lena',
    title: 'The Return of the Well-Made Book',
    photo: '/images/covers/well-made-book.svg',
    categories: ['Design', 'Lifestyle'],
    publishedAt: '2026-12-20T10:05:00.000Z',
    desc: `For a decade, the future of reading was described as a glass rectangle: lighter, searchable, infinite. Yet walk into any bookshop that knows its trade and you will notice something unexpected. Illustrated essays, carefully printed paperbacks and small-run hardbacks are thriving. The book, it turns out, was never broken.

## Looking, not just reading
A well-made book is designed for the hand and the eye. Paper is chosen for its weight and warmth; margins leave room to breathe; the type is set with attention to rhythm and spacing. None of this improves the speed of reading. It improves the experience of thinking, which was the point all along.

## Small presses lead the way
The revival is being driven less by conglomerates than by small presses and independent design studios that treat each title as an object. They print locally, use unusual finishes sparingly, and work closely with authors. The results are imperfect, personal and often more memorable than a glossy bestseller.

## Keep what deserves to be kept
Digital reading will continue to expand. But the printed page has found its role: it is where we go when we want to dwell. A shelf of well-made books is not nostalgia. It is a record of attention, a public sign that some things deserve to be made slowly. In every generation, someone rediscovers this truth and puts it on paper.`,
    comments: [
      { author: 'maya', hoursAfter: 6, text: "Paper chosen for weight and warmth is not nostalgia, it's craft. I've started buying small-press editions again precisely for this." },
      { author: 'arjun', hoursAfter: 18, text: 'Small presses investing in typography and binding while everyone else chases speed is a good reminder that not every product should optimise for convenience.' },
      { author: 'kofi', hoursAfter: 40, text: "This made me look at the shelf in my study differently. 'A record of attention' is a beautiful way to put it." },
    ],
  },
  {
    key: 'sensors-water',
    author: 'kofi',
    title: 'The Sensor Networks Watching Over Our Water',
    photo: '/images/covers/sensors-water.svg',
    categories: ['IoT', 'Science'],
    publishedAt: '2026-12-17T07:50:00.000Z',
    desc: `On a bend of the river thirty kilometres from the city, a plastic buoy the size of a kettle bobs in the current. Every fifteen minutes it measures temperature, acidity, oxygen and cloudiness, then sends a short packet to a server that engineers, farmers and fishermen can check before breakfast. It is one of thousands of small sentinels slowly giving rivers, pipes and reservoirs a nervous system.

## From samples to streams
Traditional water monitoring means someone with a cooler visits a site once a month. Those snapshots are useful, but they miss the bursts that matter most: a fertiliser spill after heavy rain, a sudden dip in oxygen, the first hours of an algal bloom. Continuous sensors turn isolated samples into a picture of trends and early warnings. A rise in turbidity at dawn can now trigger a phone call before the water reaches a treatment plant.

## Keeping the instruments honest
Sensors drift. Lenses grow algae, electrodes need cleaning, and a cheap probe can be trusted only if it is checked against a known sample. The programmes that succeed budget more for maintenance than for hardware. They also publish raw readings and flag gaps instead of filling them with guesses, because a missing week is far less dangerous than an invented one.

## Watching responsibly
A creek is not just an engineering problem. A farmer has a different question from a regulator, and a village that draws its drinking water downstream has a third. Putting the data on open dashboards turns arguments about blame into discussions about measurements. The buoy on the river is only a thermometer. What it changes is the conversation.`,
    comments: [
      { author: 'arjun', hoursAfter: 4, text: 'Flagging gaps instead of filling them with guesses should be a rule for every data pipeline. Also, maintenance budget over hardware budget is so true.' },
      { author: 'lena', hoursAfter: 12, text: 'The buoy as a thermometer and the conversation as the real change — a great way to end it.' },
      { author: 'maya', hoursAfter: 29, text: 'Early warnings from turbidity spikes sound genuinely life-saving. I would be curious how often the sensors are calibrated.' },
    ],
  },
  {
    key: 'field-biologist-data',
    author: 'maya',
    title: 'What a Field Biologist Taught Me About Data',
    photo: '/images/covers/field-biologist-data.svg',
    categories: ['Science', 'Technology'],
    publishedAt: '2026-12-14T09:30:00.000Z',
    desc: `Last spring I spent a week shadowing a field biologist who has monitored a single wetland for nineteen years. She carries two things everywhere: a battered notebook and a pencil. No dashboards, no automated pipeline, no real-time alerts. Watching her work changed how I think about data.

## Record first, interpret later
Every morning she writes down what she sees before she opens any spreadsheet: water level, bird counts, oddities that do not fit last year's pattern. Only in the evening does she type the numbers into a database. The delay is deliberate. If she began analysing immediately, she would start noticing what she expected and miss what she did not. Her notebook is not a backup for the database; the database is a backup for the notebook.

## Mess is a feature
Years of handwritten observations contain inconsistencies — a changed abbreviation, a missed Sunday, a note about a storm that explains an anomaly three weeks later. When she finally digitised the archive, those imperfections became the most valuable part of the dataset. They recorded the conditions under which the data was collected, which is precisely what clean spreadsheets usually throw away.

## Three lessons for anyone collecting data
First, write down the context while you still remember it. Second, keep raw observations even after you correct them. Third, be suspicious of any dataset that looks tidier than the world it came from. Good data practice, it turns out, looks a lot like good field notes: patient, specific and honest about what was missed.`,
    comments: [
      { author: 'kofi', hoursAfter: 3, text: 'The notebook as primary and the database as backup is exactly the right way round. I see the opposite in sensor projects and the context is always the first thing lost.' },
      { author: 'arjun', hoursAfter: 11, text: 'Good reminder that messy data often carries the conditions of its collection. Saving this for our next data review.' },
      { author: 'lena', hoursAfter: 22, text: "This reads like a piece about writing in general. 'Suspicious of any dataset that looks tidier than the world it came from' is going on my wall." },
    ],
  },
  {
    key: 'passkeys-real-life',
    author: 'arjun',
    title: 'Passkeys Are Finally Ready for Real Life',
    photo: '/images/covers/passkeys-real-life.svg',
    categories: ['Cybersecurity', 'Technology'],
    publishedAt: '2026-12-11T08:25:00.000Z',
    desc: `Passwords have had a long run. They are also the weakest link in most account security: reused, guessed, phished and stored in enormous databases that make attractive targets. Passkeys, the consumer-friendly name for cryptographic sign-in credentials stored on your devices, have been promised for years. This time, the supporting pieces are finally in place.

## How a passkey actually works
When you create a passkey for a website, your device generates a pair of mathematically linked keys. The private key never leaves your phone or computer; it is unlocked by your fingerprint, face or screen lock. The website receives only the public half. Logging in means signing a one-time challenge, which proves you hold the private key without sending anything reusable over the network.

## Why phishing stops working
The login is tied to the website's domain. If a convincing copy of your bank's sign-in page appears at a different address, the browser simply will not offer the passkey. There is no code to read aloud to a caller and no password to paste into a fake form. That single property removes the most common entry point for account takeovers.

## The awkward middle years
Adoption still requires patience. Some older devices only support passkeys through QR codes or security keys; account recovery works differently on every platform; and businesses must decide what to do when a customer loses a phone. None of these problems is unsolved, but each requires care. The reasonable path is to offer passkeys alongside existing methods, push users toward them with clear language, and keep recovery safe. The password will not vanish overnight, but for the first time it has a genuinely better successor.`,
    comments: [
      { author: 'maya', hoursAfter: 5, text: "Cleared up how passkeys actually work. The domain binding is the part I hadn't appreciated — it makes phishing feel almost quaint." },
      { author: 'lena', hoursAfter: 15, text: 'Account recovery is the unglamorous design problem here. I hope more services treat it as a first-class flow rather than an error page.' },
      { author: 'kofi', hoursAfter: 34, text: 'Offering passkeys alongside passwords with good recovery seems like the only sane migration path. The awkward middle years are real.' },
    ],
  },
  {
    key: 'slow-interfaces',
    author: 'lena',
    title: 'Slow Interfaces: Designing for Attention, Not Addiction',
    photo: '/images/covers/slow-interfaces.svg',
    categories: ['Design', 'Technology'],
    publishedAt: '2026-12-08T09:40:00.000Z',
    desc: `Most digital products are engineered to keep you scrolling: infinite feeds, autoplay, streaks, red notification badges. None of these features is neutral. Each is a decision about how the product relates to your time. A growing number of designers are making the opposite decision — building interfaces that are genuinely engaging and then let you leave.

## Respect the exit
A slow interface makes finishing easy. It shows a clear end to a list, a sensible place to stop, and a summary of what you have done. It does not nudge you to click one more card. Saving progress is automatic so you can return without anxiety, and there are no artificial streaks that punish a week off.

## Calm defaults
Notifications are off unless you switch them on for something you truly care about. Visual intensity is saved for the moments that matter, so a routine page does not shout in colours borrowed from an emergency. Default settings are where most users live, and they deserve to be the most humane version of the product.

## The business case
Skeptics ask whether calm products can survive. Makers of subscription tools, reading apps and meditation services have shown that trust is a business advantage. People who do not feel used spend more time with a product — and pay for it rather than merely being counted by it. Designing with restraint is not a rejection of engagement. It is a more honest definition of it: loyalty earned in minutes, not hours.`,
    comments: [
      { author: 'arjun', hoursAfter: 4, text: 'Clear ends to lists are so rare online. A product that lets you finish and feel good about it is more trustworthy by default.' },
      { author: 'maya', hoursAfter: 14, text: 'Calm defaults matter most — the second notification opt-in is hidden away, the product behaves like a slot machine. Strong case here.' },
      { author: 'kofi', hoursAfter: 30, text: "I would love to see how these ideas work in public services, where people often don't have the option to walk away. Still, the principles carry." },
    ],
  },
  {
    key: 'physics-city-street',
    author: 'kofi',
    title: 'The Hidden Physics of a City Street',
    photo: '/images/covers/physics-city-street.svg',
    categories: ['Science', 'IoT'],
    publishedAt: '2026-12-05T08:55:00.000Z',
    desc: `Stand at any busy corner and you are surrounded by forces that engineers can measure. Heat rises off dark asphalt, buses push air aside as they pass, rainwater traces hidden slopes toward drains, and the wind is funnelled between tall buildings into gusts that surprise pedestrians. City streets are physics laboratories that almost nobody signed up for.

## The urban heat island
Concrete and asphalt absorb sunlight all day and release it slowly after dusk. Streets lined with mature trees and pale pavements can be noticeably cooler at night than bare junctions nearby, because shade and evaporation replace stored heat. Planting is often described as beautification. In the language of physics it is cooling infrastructure.

## Listening to sensors
Cheap temperature, humidity and air-quality sensors installed on lamp posts are turning these abstractions into local maps. Sometimes they confirm what residents already knew — one street entrance catches the wind, one crossing bakes in the afternoon. Sometimes they reveal something new: a bus route that consistently reroutes pollution onto a residential side street. Either way, the measurements give planners evidence instead of intuition.

## A street is a system
The lesson is not that every crossing needs an engineer with a laptop, but that small changes interact. A wider pavement slows traffic and lowers noise; a tree pit improves drainage and offers shade; a sensor can tell the city whether either decision worked. The street was never merely a space between buildings. It is a machine for living, and it runs best when someone reads its physics before rewriting its rules.`,
    comments: [
      { author: 'lena', hoursAfter: 5, text: 'Planting as cooling infrastructure is a good reframing. It should be in every pavement budget conversation.' },
      { author: 'arjun', hoursAfter: 17, text: "Reading the street as a system is a nice corrective to all the dashboards that don't change anything." },
      { author: 'maya', hoursAfter: 28, text: 'The detail about sensors revealing pollution rerouted onto side streets is the kind of thing that needs local maps rather than city averages.' },
    ],
  },
  {
    key: 'ai-knows-when-to-say-no',
    author: 'maya',
    title: 'Designing AI That Knows When to Say No',
    photo: '/images/covers/ai-knows-when-to-say-no.svg',
    categories: ['Artificial Intelligence', 'Design'],
    publishedAt: '2026-12-02T09:10:00.000Z',
    desc: `An assistant that answers every question feels impressive for about five minutes. After that, the unanswered question becomes more troubling: what did it invent to sound helpful? As AI systems move into customer support, healthcare and education, the most valuable design skill is no longer making them sound confident. It is teaching them to decline gracefully.

## Refusal is a feature
A well-designed refusal is specific. It explains what the system cannot do, why, and what the person can try next. Compare two responses to a request for medical dosage advice: a vague apology that encourages the user to rephrase, and a clear statement that dosage decisions require a clinician, followed by a link to approved guidance. The second response respects the user instead of frustrating them.

## Designing the edges
Teams that do this well treat limitations as part of the product. They write explicit policies for high-stakes topics, test for the cases where the model should stop, and review transcripts of refusals just as carefully as they review successful answers. They also measure escalation: how quickly a person can reach a human when the system steps back.

## Trust grows at the boundary
Users rarely remember a model's clever answer. They remember the moment it admitted uncertainty instead of guessing. That honesty is not a technical afterthought; it is the design decision that makes every other capability trustworthy. The next leap in useful AI may come from systems that are confident about exactly one thing: when to say no.`,
    comments: [
      { author: 'arjun', hoursAfter: 4, text: 'Refusal tests belong in CI like any other test. We keep a small suite of prompts that must be declined and it catches regressions surprisingly often.' },
      { author: 'kofi', hoursAfter: 16, text: 'The comparison between vague apologies and specific refusals is sharp. Escalation paths are the part most teams forget until launch week.' },
      { author: 'lena', hoursAfter: 27, text: 'Agree on measuring escalation. Speed to a human is the metric I care most about when the system steps back.' },
    ],
  },
  {
    key: 'debugging-production',
    author: 'arjun',
    title: 'A Field Guide to Debugging in Production',
    photo: '/images/covers/debugging-production.svg',
    categories: ['Web Development'],
    publishedAt: '2026-11-28T08:35:00.000Z',
    desc: `Staging environments are polite. Production is where your assumptions meet real users, stale caches, unusual fonts, flaky networks and clock skew. Few skills separate an experienced engineer faster than the ability to investigate a live system calmly. The good news is that production debugging is less about brilliance than about a repeatable routine.

## Stabilise before you investigate
The first instinct is to find the bug. The better first move is to stop the bleeding: roll back the last release, disable the new feature flag, or route traffic away from the unhealthy instance. You cannot study a system that is still getting worse. Once users are safe, time becomes an ally instead of an adversary.

## Follow the evidence, not the theory
Write down what you actually observe: timestamps, request identifiers, status codes, latency by endpoint. Resist the story that explains the symptom before you have evidence. A surprising number of incidents are solved by comparing a broken request with a working one that passes through the same code. The difference — a header, a payload field, a single stale record — is usually smaller than anyone expects.

## Leave a trail
After the fix, record the timeline, the false leads and the missing information that cost the most time. Add logging where the investigation went blind, write a test for the exact failure, and check whether the same pattern exists elsewhere. A good debugging session leaves the system easier to understand than it found it. That habit matters more than any individual heroic fix.`,
    comments: [
      { author: 'maya', hoursAfter: 5, text: "Stabilise before you investigate. I've lost count of the incidents where people kept debugging while the system kept burning." },
      { author: 'kofi', hoursAfter: 19, text: 'Comparing a working request to a failing one has solved more problems for me than any other technique. Small differences are usually the answer.' },
      { author: 'lena', hoursAfter: 33, text: 'The section on leaving a trail is underrated. A good write-up is a gift to the next person on call.' },
    ],
  },
  {
    key: 'weekend-without-notifications',
    author: 'lena',
    title: 'A Weekend Without Notifications',
    photo: '/images/covers/weekend-without-notifications.svg',
    categories: ['Lifestyle'],
    publishedAt: '2026-11-25T10:20:00.000Z',
    desc: `I did not delete any accounts. I did not throw my phone into a drawer. At six o'clock on Friday I opened the settings on my phone and turned off every notification except phone calls and messages from two family contacts. Then I closed the settings app and made dinner. The next forty-eight hours were not dramatic. They were, in a way that surprised me, restful.

## The first evening
The phone stayed silent all night, so I kept picking it up to check that it was working. Each time I saw the same quiet lock screen, and each time I put it down slightly embarrassed. The tug was not really about information — nothing urgent was waiting for me. It was a reflex built over years of tiny rewards.

## Saturday
By mid-morning I had stopped checking. I read a chapter in a chair with no screen in sight, then spent an hour trying a recipe without photographing it. In the afternoon I walked to the market and realised I had not thought about my inbox once. The world did not become quieter. I became quieter enough to notice it.

## What I kept
The experiment did not turn me into a technophobe, and on Monday some notifications came back — messages and calendar reminders, nothing more. What I did not restore was the endless stream of banners: likes, breaking news, new arrivals, product tips. A weekend is too short to change a habit forever, but it is long enough to show how much of one was not yours to begin with.`,
    comments: [
      { author: 'kofi', hoursAfter: 6, text: "I did something similar last month and had the exact same embarrassed reaction to checking a silent phone. It fades faster than you'd think." },
      { author: 'maya', hoursAfter: 15, text: 'Nothing urgent was waiting for me either — that line hit home. Saving this for the next time I feel glued to the lock screen.' },
      { author: 'arjun', hoursAfter: 29, text: "Keeping only messages and calendar reminders is the sweet spot. Everything else is someone else's to-do list for your attention." },
    ],
  },
  {
    key: 'smart-cities-dumb-pipes',
    author: 'kofi',
    title: 'Smart Cities Need Dumb Pipes',
    photo: '/images/covers/smart-cities-dumb-pipes.svg',
    categories: ['IoT', 'Design'],
    publishedAt: '2026-11-21T08:45:00.000Z',
    desc: `Whenever a city announces that it will become smart, the slide deck fills with sensors, dashboards and automated promises. Streets that report potholes, bins that ask to be emptied. These systems can be useful, but a growing number of cities are discovering a humbler truth: before anything can be smart, its basic services must be reliable, accessible and open.

## The case for boring infrastructure
Traffic lights that work in a storm, buses that arrive when promised and a reliable public Wi-Fi network do more for most residents than a dashboard of live statistics. Smart technology pays for itself only when it plugs into capable maintenance crews, clear data standards and staff who are paid to keep it running after the pilot project ends. Otherwise the sensors become expensive litter.

## Standards, not silos
A useful design principle is to keep the pipes dumb. A sensor embedded in a water main should report one simple, documented measurement over a common protocol, not depend on a single vendor's cloud. When every system speaks its own language, upgrades become hostage negotiations. When data is shared through open interfaces, cities can change suppliers and residents can build their own alerts.

## Ask who benefits
Every clever installation distributes power: who has access to the data, and who is invisible in it? A footpath counter that guides investment in cycling lanes is a public good; the same camera pointed at faces is a surveillance question that requires consent and law. The wisest smart city is not the one with the most gadgets. It is the one that uses modest technology to make ordinary life fairer and easier.`,
    comments: [
      { author: 'arjun', hoursAfter: 4, text: "Simple documented protocols over one vendor's cloud is the whole ball game for public IoT. Otherwise you're renting your own infrastructure." },
      { author: 'lena', hoursAfter: 14, text: 'The footpath counter versus face camera distinction is exactly the kind of question procurement processes should ask.' },
      { author: 'maya', hoursAfter: 32, text: "Boring infrastructure first, then cleverness. I wish more 'smart city' decks opened with that slide." },
    ],
  },
  {
    key: 'batteries-cleaner-grid',
    author: 'maya',
    title: 'The Batteries Behind a Cleaner Grid',
    photo: '/images/covers/batteries-cleaner-grid.svg',
    categories: ['Science', 'Technology'],
    publishedAt: '2026-11-18T09:25:00.000Z',
    desc: `Renewable electricity has a timing problem. The sun does not shine at midnight, and the wind often blows strongest when demand is lowest. Solar and wind farms are now cheap to build, but a grid that runs mostly on them needs a way to move energy from the hours of plenty to the hours of need. That is where the unglamorous science of storage is quietly reshaping the power system.

## Beyond the lithium-ion spotlight
Lithium-ion batteries dominate electric cars and consumer electronics, and they are being installed in vast arrays by utilities. But grid storage has different priorities: cost per kilowatt-hour, safety, and a service life measured in decades matter more than weight or size. That has revived old ideas such as sodium-ion cells, whose raw materials are abundant and inexpensive, and long-duration systems that store energy by pumping water uphill, compressing air, or heating blocks of carbon.

## A natural gas plant in reverse
One of the more elegant approaches is thermal storage: surplus electricity heats refractory bricks to well over a thousand degrees Celsius, and the heat is later converted back to electricity. Sceptics rightly note that converting heat back to power loses energy, yet the round-trip efficiency is good enough if the starting electricity would otherwise be curtailed. In effect, the installation behaves like a conventional power plant — except that its fuel is yesterday afternoon's sunshine.

## The grid as a living system
Batteries alone will not decarbonise the grid. They must be paired with transmission lines, smarter demand shifting and honest market rules that reward flexibility. Still, the direction is clear: cities that once measured energy in fuel burned are learning to measure it in hours of stored sunlight. The technology is mature, the chemistry is improving, and the hardest work now is planning rather than invention.`,
    comments: [
      { author: 'arjun', hoursAfter: 5, text: 'Thermal storage always sounds like science fiction until you see the efficiency numbers for curtailed solar. Good explanation of why round-trip losses can still make sense.' },
      { author: 'lena', hoursAfter: 12, text: 'The closing image of a city measuring energy in hours of stored sunlight is lovely. Planning really is the unglamorous bottleneck.' },
      { author: 'kofi', hoursAfter: 25, text: 'Would love a follow-up on the supply chain for sodium-ion. That feels like the next piece of the puzzle.' },
    ],
  },
  {
    key: 'own-your-website',
    author: 'arjun',
    title: 'The Case for Owning Your Own Website',
    photo: '/images/covers/own-your-website.svg',
    categories: ['Web Development', 'Lifestyle'],
    publishedAt: '2026-11-14T08:15:00.000Z',
    desc: `Your posts live on platforms that are convenient, free and temporary. The terms change, the algorithm changes, and one day a service simply goes away along with the photos and essays you entrusted to it. Owning a small corner of the web — a personal website with your own domain and exported files — is an old idea that has become quietly radical again.

## A home, not a storefront
A personal website does not need to chase an audience. It might hold long-form writing, reading notes, projects, a monthly letter or simply an honest introduction. Its value is not reach; it is permanence and context. On a platform, your last ten posts appear in reversed order next to advertisements. On your own site, you decide what is featured, how it looks, and how long it stays.

## What it takes
The technical bar is lower than ever. A domain costs roughly the price of two coffees a year, and static sites can be hosted for nothing. You can write in Markdown and publish with a handful of commands — or use one of many tools that generate a site for you. The hard part is not the hosting; it is choosing what to keep.

## Start small
Begin with three pages: a home page explaining who you are, an archive of your writing, and a way to get in touch. Keep copies of everything you publish elsewhere. Link generously. Treat the site as a garden rather than a performance, and it will outlast every feed. The web was designed to be a network of places, not only a parade of posts. Having one place of your own is still the best way to be found.`,
    comments: [
      { author: 'lena', hoursAfter: 5, text: "A garden rather than a performance — that's exactly how personal sites should feel. I've kept my own archive since university and it's still my favourite corner of the internet." },
      { author: 'maya', hoursAfter: 13, text: 'Exports and a domain you control are the two things I tell everyone to set up. Everything else is replaceable.' },
      { author: 'kofi', hoursAfter: 30, text: 'The web as a network of places rather than a feed is a reminder I needed. Restarting my own site this winter.' },
    ],
  },
  {
    key: 'read-a-typeface',
    author: 'lena',
    title: 'How to Read a Typeface',
    photo: '/images/covers/read-a-typeface.svg',
    categories: ['Design'],
    publishedAt: '2026-11-11T10:00:00.000Z',
    desc: `Ask someone what a font is called and they may recall a name from a word processor. Ask them how it made them feel and their answer becomes specific: the label looked expensive, the book felt old, the poster seemed shouted rather than spoken. Typefaces are tiny arguments about tone, and you do not need a design degree to notice them.

## Look at the skeleton
Begin with structure rather than ornament. Are the letters narrow or wide? Do the strokes have thick-and-thin contrast, or do they stay almost uniform? High-contrast, flared serifs tend to feel classical and formal; even, open shapes feel contemporary and functional. The skeleton tells you what kind of voice a typeface has before you read a single word.

## Then look at the edges
Serifs, terminals and the curves of letters like e, g and a carry the personality. A rounded terminal can make a serious typeface feel friendly; a sharp, angled one adds energy. Fit the typeface to the subject rather than to your mood. A legal contract does not benefit from a whimsical display face; a children's menu rarely needs six weights of a compressed sans.

## Use fewer, better
Most projects need two families at most: one with character for headlines, one quiet workhorse for text. Learn its weights and spacing, set it larger than feels safe, and give lines room to breathe. The best typography is not noticed as decoration; it is noticed as clarity.`,
    comments: [
      { author: 'maya', hoursAfter: 4, text: 'The skeleton versus edges distinction finally gives me words for why I like half the fonts I like. Great read.' },
      { author: 'kofi', hoursAfter: 17, text: "Two families, larger than feels safe, lines with room to breathe — I'm auditing the company slide deck tomorrow." },
      { author: 'arjun', hoursAfter: 28, text: "As an engineer who picks default system fonts every time, this is the nudge I needed. Never thought about the terminal of an 'e' before." },
    ],
  },
  {
    key: 'coffee-machine-botnet',
    author: 'kofi',
    title: 'When Your Coffee Machine Joins the Botnet',
    photo: '/images/covers/coffee-machine-botnet.svg',
    categories: ['Cybersecurity', 'IoT'],
    publishedAt: '2026-11-07T08:30:00.000Z',
    desc: `Your kettle probably cannot hack anything. Your smart speaker, however, is a small computer with an outdated operating system, a permanent internet connection and a password that has never been changed. Billions of such devices now sit in homes and offices. Together they make an attractive workforce for anyone who wants to knock a website offline.

## How the machines get recruited
The recipe is old and effective. Automated scanners roam the internet looking for devices with default credentials or known unpatched flaws. Once one is found, malicious software plants itself and waits. When the attacker wants to overwhelm a target with traffic, thousands of fridges, cameras and games consoles begin sending requests at the same instant. The owner notices nothing except a slightly warmer router.

## Why it is hard to fix
Personal computing had decades to develop update habits. Connected devices have none: a light bulb has no screen to nag you, and many manufacturers stop shipping patches as soon as a model is discontinued. Cheap devices also mean thin profit margins, so security is often treated as a feature of next year's model instead of a foundation.

## What actually helps
Regulation is beginning to require basic security standards for devices sold to consumers. In the meantime, owners can do simple things: change default passwords, isolate smart devices on a separate network, turn off features that need not be online, and install updates. Those measures do not make a kettle secure. They do make it a less effortless recruit — and enough effort goes a long way.`,
    comments: [
      { author: 'arjun', hoursAfter: 5, text: "Turning off features that don't need to be online is the simplest fix nobody uses. My smart plug is now a regular plug." },
      { author: 'lena', hoursAfter: 14, text: 'The line about the owner noticing nothing except a slightly warmer router is unfortunately very funny.' },
      { author: 'maya', hoursAfter: 27, text: "Regulation on basic device security can't arrive fast enough. Isolating devices on a separate network is my weekend project now." },
    ],
  },
];

module.exports = { DEMO_PASSWORD, authors, posts };
