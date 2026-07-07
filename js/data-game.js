window.DATA = Object.assign(window.DATA || {}, {

  /* ================================================================
     DAILY_CHALLENGES — 72 one-day missions, 12 per category.
     Every one is concrete, completable today, and worth 25 XP.
     ================================================================ */
  DAILY_CHALLENGES: [

    /* ---------- social (12) ---------- */
    { id: 'compliment-stranger', text: 'Give a genuine compliment to a stranger. Specific beats generic — "great jacket" over "you look nice".', category: 'social', xp: 25 },
    { id: 'reconnect-text', text: 'Text someone you have been meaning to reconnect with. Two sentences is enough to reopen the channel.', category: 'social', xp: 25 },
    { id: 'learn-a-name', text: 'Learn one new person\'s name today — and use it when you say goodbye.', category: 'social', xp: 25 },
    { id: 'story-question', text: 'Ask someone a question that gets them telling a story. Then actually listen — no planning your reply.', category: 'social', xp: 25 },
    { id: 'call-family', text: 'Call a parent, sibling, or old friend just to talk. Ten minutes minimum, no agenda.', category: 'social', xp: 25 },
    { id: 'eye-contact-day', text: 'Make friendly eye contact and be the first to smile with everyone you pass today.', category: 'social', xp: 25 },
    { id: 'invite-someone', text: 'Invite someone to coffee, lunch, or a workout — with a day and time, not "sometime".', category: 'social', xp: 25 },
    { id: 'beyond-the-transaction', text: 'Have a real 30-second exchange with a cashier or barista — something beyond the transaction.', category: 'social', xp: 25 },
    { id: 'public-praise', text: 'Praise someone publicly today — in a meeting, a group chat, or in front of their friends.', category: 'social', xp: 25 },
    { id: 'phone-away-social', text: 'Phone stays in your pocket during every conversation today. Full attention is rare — be the guy who gives it.', category: 'social', xp: 25 },
    { id: 'introduce-two-people', text: 'Introduce two people who should know each other. Connectors run the room.', category: 'social', xp: 25 },
    { id: 'voice-note-day', text: 'Send a voice note instead of a text to three people today. Your voice carries what emojis can\'t.', category: 'social', xp: 25 },

    /* ---------- discipline (12) ---------- */
    { id: 'no-phone-first-hour', text: 'No phone for the first hour after waking. Own the morning before the world gets a vote.', category: 'discipline', xp: 25 },
    { id: 'cold-finish', text: 'End your shower with 60 seconds of cold water. Count it out loud if you have to.', category: 'discipline', xp: 25 },
    { id: 'first-alarm', text: 'Up on the first alarm. Feet on the floor before the snooze thought finishes forming.', category: 'discipline', xp: 25 },
    { id: 'zero-complaints', text: 'Zero complaints today. Catch each one mid-sentence and reframe it into a next move.', category: 'discipline', xp: 25 },
    { id: 'eat-the-frog', text: 'Do your hardest task first — before email, before messages, before anything easy.', category: 'discipline', xp: 25 },
    { id: 'no-sugar-day', text: 'No added sugar today. Read the labels — it hides everywhere.', category: 'discipline', xp: 25 },
    { id: 'room-reset', text: 'Make your bed and fully reset your room before you leave it. Squared away space, squared away head.', category: 'discipline', xp: 25 },
    { id: 'screen-sunset', text: 'All screens off 60 minutes before bed. Read, stretch, or think instead.', category: 'discipline', xp: 25 },
    { id: 'deep-work-blocks', text: 'Three focused 45-minute work blocks — one task, one tab, phone in another room.', category: 'discipline', xp: 25 },
    { id: 'no-alcohol-day', text: 'Zero alcohol today. Notice how much sharper the evening is.', category: 'discipline', xp: 25 },
    { id: 'kill-the-task', text: 'Finish one task you have been avoiding for over a week. Today it dies.', category: 'discipline', xp: 25 },
    { id: 'plan-tomorrow-tonight', text: 'Write tomorrow\'s top 3 priorities before bed tonight. Wake up with orders already cut.', category: 'discipline', xp: 25 },

    /* ---------- body (12) ---------- */
    { id: 'hundred-pushups', text: 'Do 100 push-ups spread across the day. Sets of 10 count. Sets of 5 count. Just get to 100.', category: 'body', xp: 25 },
    { id: 'walk-10k', text: 'Walk 10,000 steps. Take the calls walking, park far, loop the block after dinner.', category: 'body', xp: 25 },
    { id: 'three-liters', text: 'Drink 3 liters of water today. Fill the bottle in the morning and keep it in sight.', category: 'body', xp: 25 },
    { id: 'mobility-15', text: 'Do 15 minutes of stretching or mobility work. Hips, hamstrings, shoulders — the desk damage.', category: 'body', xp: 25 },
    { id: 'take-the-stairs', text: 'Take the stairs every single time today. No elevators, no escalators, no exceptions.', category: 'body', xp: 25 },
    { id: 'protein-every-meal', text: 'Get a palm-sized portion of protein at every meal today.', category: 'body', xp: 25 },
    { id: 'train-45', text: 'Train hard for at least 45 minutes — lift, run, swim, spar. Your pick, but leave nothing.', category: 'body', xp: 25 },
    { id: 'no-delivery-day', text: 'Nothing from a drive-thru or delivery app today. If you eat it, you made it or chose it standing up.', category: 'body', xp: 25 },
    { id: 'morning-sunlight', text: 'Get 20 minutes of direct sunlight before noon. Your sleep tonight starts this morning.', category: 'body', xp: 25 },
    { id: 'plank-five', text: 'Accumulate 5 total minutes of planking today. Break it up however you need.', category: 'body', xp: 25 },
    { id: 'sprint-eight', text: 'Do 8 all-out sprints of 20 seconds each, full recovery between. Fastest workout you\'ll skip-proof.', category: 'body', xp: 25 },
    { id: 'lights-out-early', text: 'Lights out by 10:30 tonight. Sleep is training too — the part most guys skip.', category: 'body', xp: 25 },

    /* ---------- mind (12) ---------- */
    { id: 'meditate-10', text: 'Meditate for 10 minutes. Timer on, phone across the room, just the breath.', category: 'mind', xp: 25 },
    { id: 'read-20-pages', text: 'Read 20 pages of a real book. Paper or e-reader — not a feed.', category: 'mind', xp: 25 },
    { id: 'brain-dump-page', text: 'Write one full page, stream of consciousness. No editing, no judging — just drain the tank.', category: 'mind', xp: 25 },
    { id: 'no-news-day', text: 'No news and no feeds today. Get your inputs from books and actual humans.', category: 'mind', xp: 25 },
    { id: 'learn-30', text: 'Spend 30 minutes learning a skill — language, code, chords, anything that compounds.', category: 'mind', xp: 25 },
    { id: 'gratitude-three', text: 'Write down 3 things you\'re grateful for — specific ones, not "family and health".', category: 'mind', xp: 25 },
    { id: 'memorize-quote', text: 'Memorize one quote that hits, word for word. Carry it into your next hard moment.', category: 'mind', xp: 25 },
    { id: 'silent-walk', text: 'Take a 20-minute walk with no headphones. Let your brain talk — it\'s been on hold.', category: 'mind', xp: 25 },
    { id: 'letter-to-future', text: 'Write a short letter to yourself one year from now. Tell him what you\'re building for him.', category: 'mind', xp: 25 },
    { id: 'digital-declutter', text: 'Delete 5 apps you don\'t need and unfollow 10 accounts that add nothing. Guard the gates.', category: 'mind', xp: 25 },
    { id: 'teach-something', text: 'Teach someone something you know today — a tip, a skill, a shortcut. Teaching locks it in.', category: 'mind', xp: 25 },
    { id: 'box-breathing', text: 'When stress hits today, do 5 minutes of box breathing: 4 in, 4 hold, 4 out, 4 hold.', category: 'mind', xp: 25 },

    /* ---------- style (12) ---------- */
    { id: 'dress-sharper', text: 'Dress one level sharper than the occasion requires today. Notice how people respond.', category: 'style', xp: 25 },
    { id: 'grooming-audit', text: 'Full grooming audit: nails, brows, ears, neckline. Fix what needs fixing tonight.', category: 'style', xp: 25 },
    { id: 'shoe-shine', text: 'Clean or polish every pair of shoes you actually wear. People check the shoes.', category: 'style', xp: 25 },
    { id: 'closet-cull', text: 'Pull 5 items you never wear out of your closet and bag them for donation. Less noise, more signal.', category: 'style', xp: 25 },
    { id: 'posture-check', text: 'Shoulders back, chin level, all day. Set 3 phone reminders to catch yourself slouching.', category: 'style', xp: 25 },
    { id: 'lay-out-tomorrow', text: 'Lay out tomorrow\'s full outfit tonight — down to the socks. Decide once, dress sharp on autopilot.', category: 'style', xp: 25 },
    { id: 'fragrance-two-sprays', text: 'Wear fragrance today — two sprays, chest and neck. Enough to be discovered, not announced.', category: 'style', xp: 25 },
    { id: 'skincare-both-ends', text: 'Wash your face morning and night, then moisturize. Yes, both times. Yes, today.', category: 'style', xp: 25 },
    { id: 'fit-audit', text: 'Try on your 3 most-worn outfits and be honest about fit. List what needs tailoring or replacing.', category: 'style', xp: 25 },
    { id: 'outfit-photos', text: 'Take mirror photos of 3 go-to outfits that work. Build your own lookbook.', category: 'style', xp: 25 },
    { id: 'book-the-cut', text: 'Book your next haircut before the current one grows out. Sharp is scheduled, not accidental.', category: 'style', xp: 25 },
    { id: 'fresh-sheets', text: 'Wash your sheets and towels today. Clean base camp — you\'ll feel it the second you lie down.', category: 'style', xp: 25 },

    /* ---------- finance (12) ---------- */
    { id: 'zero-spend', text: 'Spend $0 today. Coffee from home, lunch from the kitchen, entertainment you already own.', category: 'finance', xp: 25 },
    { id: 'track-every-dollar', text: 'Write down every dollar you spend today, down to the cent. Awareness is step one.', category: 'finance', xp: 25 },
    { id: 'cancel-subscription', text: 'Find and cancel one subscription you don\'t really use. Five minutes, money back every month.', category: 'finance', xp: 25 },
    { id: 'face-the-number', text: 'Log into every account and write down your exact net worth. You can\'t fix a number you won\'t face.', category: 'finance', xp: 25 },
    { id: 'cook-every-meal', text: 'Cook every meal yourself today. Cheaper, cleaner, and a skill that impresses.', category: 'finance', xp: 25 },
    { id: 'automate-savings', text: 'Set up or increase an automatic transfer to savings — even $10. Pay the future guy first.', category: 'finance', xp: 25 },
    { id: 'sell-something', text: 'List one thing you don\'t use for sale today. Clutter into capital.', category: 'finance', xp: 25 },
    { id: 'impulse-embargo', text: 'Buy nothing on impulse today. Add to cart, walk away, and see if you still want it tomorrow.', category: 'finance', xp: 25 },
    { id: 'money-minutes', text: 'Read or listen to 15 minutes of personal finance content. Small deposits of knowledge compound too.', category: 'finance', xp: 25 },
    { id: 'negotiate-bill', text: 'Call one provider — phone, internet, insurance — and ask for a better rate. Worst case, they say no.', category: 'finance', xp: 25 },
    { id: 'pack-your-lunch', text: 'Pack your lunch instead of buying it. Run the math on what that saves in a year.', category: 'finance', xp: 25 },
    { id: 'statement-autopsy', text: 'Read last month\'s card statement line by line. Highlight everything that surprised you.', category: 'finance', xp: 25 }
  ],

  /* ================================================================
     PROGRAMS — multi-day campaigns. 30 XP per completed day.
     ================================================================ */
  PROGRAMS: [
    {
      id: 'discipline-30',
      name: '30-Day Discipline Protocol',
      tagline: 'Four weeks from foundations to hard mode. Build the man who keeps his word to himself.',
      xpPerDay: 30,
      badge: '🛡️',
      days: [
        /* --- Week 1: Foundations --- */
        { title: 'Day 1 — Draw the Line', tasks: [
          'Pick your wake time for the next 30 days and write it down',
          'Make your bed within 5 minutes of getting up',
          'Walk 20 minutes, no headphones',
          'Write down the one habit that is costing you the most'
        ]},
        { title: 'Day 2 — Zero Snooze', tasks: [
          'Up at your wake time — first alarm, no snooze',
          'Make your bed',
          'Drink a full glass of water before coffee',
          '10 push-ups, right after the water'
        ]},
        { title: 'Day 3 — Fuel Check', tasks: [
          'Up on time, bed made',
          'No junk food today — nothing from a wrapper',
          'Walk 20 minutes',
          'Write tomorrow\'s top 3 before bed'
        ]},
        { title: 'Day 4 — First Cold', tasks: [
          'Up on time, bed made',
          'End your shower with 30 seconds of cold',
          '20 push-ups spread across the day',
          'No junk food'
        ]},
        { title: 'Day 5 — Phone Down', tasks: [
          'Up on time, bed made',
          'No phone for the first 30 minutes awake',
          'Cold finish: 30 seconds',
          'Walk 20 minutes',
          'Top 3 for tomorrow before bed'
        ]},
        { title: 'Day 6 — Train', tasks: [
          'Up on time, bed made',
          'Train 30 minutes — lift, run, or bodyweight',
          'No junk food',
          'Cold finish: 45 seconds'
        ]},
        { title: 'Day 7 — Week One Debrief', tasks: [
          'Up on time — yes, even today',
          'Review the week in writing: what slipped, what held',
          'Reset your room and workspace completely',
          'Put next week\'s training days on the calendar'
        ]},
        /* --- Week 2: Raise the Floor --- */
        { title: 'Day 8 — Raise the Floor', tasks: [
          'Up on time, bed made, water first',
          'No phone for the first 45 minutes',
          'Train 30 minutes',
          'Cold finish: 60 seconds'
        ]},
        { title: 'Day 9 — Clean Fuel', tasks: [
          'Up on time, bed made',
          'No junk food and no sugary drinks',
          'Walk 30 minutes or train',
          'Read 10 pages'
        ]},
        { title: 'Day 10 — Deep Work', tasks: [
          'Up on time, bed made',
          'One 45-minute deep work block — phone in another room',
          'Cold finish: 60 seconds',
          'Top 3 for tomorrow'
        ]},
        { title: 'Day 11 — Double Down', tasks: [
          'Up on time, bed made, water first',
          'Train 40 minutes',
          'No junk food',
          'Screens off 30 minutes before bed'
        ]},
        { title: 'Day 12 — Silence', tasks: [
          'Up on time, bed made',
          'No music or podcasts on your commute or walk — think instead',
          'One 45-minute deep work block',
          'Cold finish: 60 seconds'
        ]},
        { title: 'Day 13 — Say No', tasks: [
          'Up on time, bed made',
          'Say no to one thing that does not serve the mission',
          'Train 40 minutes',
          'No junk food',
          'Read 10 pages'
        ]},
        { title: 'Day 14 — Halfway Inspection', tasks: [
          'Up on time — that\'s 14 straight',
          'Full debrief: score each habit 1–10 in writing',
          'Meal prep or plan every meal for the next 3 days',
          'Screens off 45 minutes before bed'
        ]},
        /* --- Week 3: Turn the Screw --- */
        { title: 'Day 15 — Turn the Screw', tasks: [
          'Wake 15 minutes earlier than your set time',
          'No phone for the first hour',
          'Train 45 minutes',
          'Cold finish: 90 seconds'
        ]},
        { title: 'Day 16 — No Complaints', tasks: [
          'Up early, bed made, water first',
          'Zero complaints all day — reframe every one out loud',
          'Two 45-minute deep work blocks',
          'No junk food'
        ]},
        { title: 'Day 17 — Hard Body', tasks: [
          'Up early, bed made',
          '100 push-ups spread across the day',
          'Walk 30 minutes on top of anything else',
          'Screens off 45 minutes before bed'
        ]},
        { title: 'Day 18 — Dry Run', tasks: [
          'Up early, bed made, water first',
          'No alcohol, no sugar, no junk — clean fuel only',
          'Train 45 minutes',
          'Read 15 pages'
        ]},
        { title: 'Day 19 — Own the Morning', tasks: [
          'Full morning protocol: up early, water, movement, plan — no phone',
          'Two 45-minute deep work blocks',
          'Cold finish: 90 seconds',
          'Top 3 for tomorrow'
        ]},
        { title: 'Day 20 — Overdeliver', tasks: [
          'Up early, bed made',
          'Do one task today to a standard nobody asked for',
          'Train 45 minutes',
          'No junk food',
          'Screens off 60 minutes before bed'
        ]},
        { title: 'Day 21 — Three Weeks Deep', tasks: [
          'Up early — 21 straight days',
          'Debrief week three in writing',
          'Reset room, inbox, and workspace',
          'Plan hard mode: pick your week-four extras and commit'
        ]},
        /* --- Week 4: Hard Mode --- */
        { title: 'Day 22 — Hard Mode: Engage', tasks: [
          'Up early, no snooze, no phone for the first hour',
          'Full cold shower — no warm finish',
          'Train 45 minutes',
          'No junk, no alcohol, no sugar'
        ]},
        { title: 'Day 23 — The Grinder', tasks: [
          'Full morning protocol',
          'Three 45-minute deep work blocks',
          'Full cold shower',
          'Read 15 pages',
          'Top 3 for tomorrow'
        ]},
        { title: 'Day 24 — Silent Professional', tasks: [
          'Full morning protocol',
          'No social media all day',
          'Train 45 minutes',
          'Clean fuel only'
        ]},
        { title: 'Day 25 — Volume Day', tasks: [
          'Full morning protocol',
          'Two-a-day: train in the AM, walk 30 minutes in the PM',
          'Full cold shower',
          'Clean fuel only'
        ]},
        { title: 'Day 26 — Mind Like Water', tasks: [
          'Full morning protocol',
          '10 minutes of meditation or box breathing',
          'Three 45-minute deep work blocks',
          'Screens off 60 minutes before bed'
        ]},
        { title: 'Day 27 — No Escape', tasks: [
          'Full morning protocol',
          'No social media, no news, no junk content',
          'Train 45 minutes',
          'Full cold shower',
          'Read 15 pages'
        ]},
        { title: 'Day 28 — Finish Strong', tasks: [
          'Full morning protocol',
          'Finish one project you have dragged for weeks',
          'Two-a-day: training session plus a 30-minute walk',
          'Clean fuel only'
        ]},
        { title: 'Day 29 — Full Kit', tasks: [
          'Full morning protocol',
          'Run every hard-mode standard today: cold, clean fuel, deep work, no feeds',
          'Train 45 minutes',
          'Write one page on what changed in 30 days'
        ]},
        { title: 'Day 30 — Graduation', tasks: [
          'Up early one more time — because it\'s who you are now',
          'Full protocol: cold shower, training, clean fuel, deep work',
          'Write your next 30-day standard: what stays, what escalates',
          'Tell one person what you just finished'
        ]}
      ]
    },

    {
      id: 'social-14',
      name: '14-Day Social Momentum',
      tagline: 'Two weeks of daily social courage — from eye contact to hosting the room.',
      xpPerDay: 30,
      badge: '🗣️',
      days: [
        { title: 'Day 1 — Eyes Up', tasks: [
          'Make eye contact and nod or smile at 5 strangers',
          'Phone stays in your pocket while walking anywhere',
          'Notice one thing you genuinely like about 3 different people'
        ]},
        { title: 'Day 2 — Warm Opener', tasks: [
          'Say good morning to 3 people before 10am',
          'Have a 30-second exchange with a cashier or barista',
          'Shoulders back, chin level, all day'
        ]},
        { title: 'Day 3 — The Compliment', tasks: [
          'Give one genuine compliment to a stranger',
          'Give one genuine compliment to someone you know',
          'Note how each one landed — write one line about it'
        ]},
        { title: 'Day 4 — Names', tasks: [
          'Learn 2 new names today and use each one once',
          'Ask one person a question that goes past small talk',
          'Text a friend something that made you think of them'
        ]},
        { title: 'Day 5 — The Storyteller', tasks: [
          'Ask someone a question that gets them telling a story',
          'Listen without planning your reply',
          'Share one short story of your own'
        ]},
        { title: 'Day 6 — Reconnect', tasks: [
          'Text 2 people you have lost touch with',
          'Call one of them if they reply',
          'Leave a real comment (not an emoji) on a friend\'s post'
        ]},
        { title: 'Day 7 — Group Voice', tasks: [
          'Speak up first once in a meeting or group setting',
          'Give public praise to one person',
          'Debrief in writing: what felt hardest this week?'
        ]},
        { title: 'Day 8 — Small Talk to Real Talk', tasks: [
          'Turn one small-talk exchange into a 5-minute conversation',
          'Ask a follow-up question instead of changing the subject',
          'Hold relaxed eye contact through it'
        ]},
        { title: 'Day 9 — The Ask', tasks: [
          'Ask a stranger for something small — directions, a recommendation, a spot',
          'Ask a friend for a genuine favor or their honest opinion',
          'Say thank you like you mean it, both times'
        ]},
        { title: 'Day 10 — Make the Plan', tasks: [
          'Invite someone to coffee, lunch, or a workout — set the day',
          'Follow up on any pending plan and lock it in',
          'No "we should hang out sometime" — dates and times only'
        ]},
        { title: 'Day 11 — The Connector', tasks: [
          'Introduce two people who should know each other',
          'In any group today, pull the quietest person into the conversation',
          'Learn one new name'
        ]},
        { title: 'Day 12 — Cool Under Pressure', tasks: [
          'Start a conversation with someone you find intimidating',
          'Give a sincere compliment to someone in that same league',
          'When nerves hit, slow your pace — don\'t speed up'
        ]},
        { title: 'Day 13 — Host Mode', tasks: [
          'Plan a small gathering — dinner, game night, gym session, anything',
          'Invite at least 3 people personally: call or voice note, not a group blast',
          'Handle the logistics like a pro: time, place, one detail that makes it great'
        ]},
        { title: 'Day 14 — Squadron Leader', tasks: [
          'Confirm your gathering — or host it today',
          'Reach out to one new person you met during these 14 days',
          'Write down your 3 biggest social wins from the two weeks',
          'Pick the one habit from this program you\'ll keep flying daily'
        ]}
      ]
    },

    {
      id: 'reset-7',
      name: '7-Day Reset',
      tagline: 'Fell off? Happens to everyone. Seven days to clean the slate and get back in formation.',
      xpPerDay: 30,
      badge: '🔄',
      days: [
        { title: 'Day 1 — Sleep First', tasks: [
          'Set a hard bedtime and fixed wake time for the next 7 days',
          'Screens off 60 minutes before bed',
          'No caffeine after noon',
          'Charge your phone outside the bedroom tonight'
        ]},
        { title: 'Day 2 — Digital Detox', tasks: [
          'Delete or log out of the 3 apps that eat your time',
          'Turn off every notification that isn\'t a human being',
          'Replace one scroll session with a 20-minute walk'
        ]},
        { title: 'Day 3 — Clean Base Camp', tasks: [
          'Full room reset: surfaces cleared, laundry done, trash out',
          'Make the bed like it\'s for inspection',
          'Wash your sheets and towels',
          'Remove everything from your room that doesn\'t belong there'
        ]},
        { title: 'Day 4 — Fuel Depot', tasks: [
          'Grocery run with a written list',
          'Meal prep 3 days of lunches',
          'Protein and water front and center',
          'Trash or give away the junk food in the house'
        ]},
        { title: 'Day 5 — Money Audit', tasks: [
          'Read last month\'s statements line by line',
          'Cancel one thing you don\'t use',
          'Write your net worth number down — face it, whatever it is',
          'Set one automatic transfer to savings'
        ]},
        { title: 'Day 6 — Flight Plan', tasks: [
          'Write your top 3 priorities for the next 30 days',
          'Calendar next week: training, work blocks, sleep',
          'Pick one habit to rebuild and schedule it daily',
          'Text someone your plan — accountability is fuel'
        ]},
        { title: 'Day 7 — Sweat It Out', tasks: [
          'One hard training session — leave nothing in the tank',
          'Long walk or full stretch to finish',
          'Cold shower after',
          'Early night. Tomorrow you fly clean.'
        ]}
      ]
    },

    {
      id: 'morning-21',
      name: '21-Day Morning Routine',
      tagline: 'Win the first hour, win the day. Three weeks to a bulletproof morning.',
      xpPerDay: 30,
      badge: '🌅',
      days: [
        /* --- Week 1: the anchor --- */
        { title: 'Day 1 — Set the Anchor', tasks: [
          'Pick your wake time for the next 21 days — write it down',
          'Set one alarm and put it across the room',
          'Lay out tonight what tomorrow needs: clothes, water, plan'
        ]},
        { title: 'Day 2 — Feet on Floor', tasks: [
          'Up at your anchor time, first alarm',
          'Make the bed immediately',
          'Drink a full glass of water before anything else'
        ]},
        { title: 'Day 3 — Hydrate Protocol', tasks: [
          'Up on time, bed made',
          '500ml of water before coffee',
          'Open the blinds the moment you\'re up — light tells your body it\'s go time'
        ]},
        { title: 'Day 4 — First Movement', tasks: [
          'Up on time, water first',
          '2 minutes of movement: push-ups, squats, or stretching',
          'Bed made before you leave the room'
        ]},
        { title: 'Day 5 — Daylight', tasks: [
          'Up on time, water, movement',
          'Get outside for 5 minutes of morning light',
          'No phone until after the light'
        ]},
        { title: 'Day 6 — The Quiet 15', tasks: [
          'Full stack: wake, water, movement, light',
          'No phone for the first 15 minutes',
          'Notice how the morning feels without the feed'
        ]},
        { title: 'Day 7 — One Week Airborne', tasks: [
          'Full stack, day 7',
          'Write your morning order of operations on paper',
          'Score the week honestly: which step is weakest?'
        ]},
        /* --- Week 2: extend and protect --- */
        { title: 'Day 8 — Extend the Silence', tasks: [
          'Full stack',
          'No phone for the first 30 minutes',
          '5 minutes of movement now, not 2'
        ]},
        { title: 'Day 9 — Plan on Paper', tasks: [
          'Full stack, phone-free 30',
          'Write your top 3 for the day before touching the phone',
          'Real breakfast or a clean fast — no pastry drive-by'
        ]},
        { title: 'Day 10 — Sunlight Upgrade', tasks: [
          'Full stack',
          '10 minutes outside — walk the block',
          'Top 3 written before the phone comes on'
        ]},
        { title: 'Day 11 — Cold Boost', tasks: [
          'Full stack, phone-free 30',
          'End your shower with 30 seconds of cold',
          'Top 3 on paper'
        ]},
        { title: 'Day 12 — The Read', tasks: [
          'Full stack',
          'Read 5 pages with your coffee instead of the feed',
          '10 minutes of light and movement combined'
        ]},
        { title: 'Day 13 — Tight Turnaround', tasks: [
          'Full stack',
          'Alarm to out-the-door (or at-desk) in 60 focused minutes',
          'No snooze, no drift, no feed'
        ]},
        { title: 'Day 14 — Two Weeks Strong', tasks: [
          'Full stack, day 14',
          'Debrief in writing: which steps are automatic now?',
          'Prep tomorrow tonight: clothes, water, plan'
        ]},
        /* --- Week 3: make it bulletproof --- */
        { title: 'Day 15 — Phone-Free Hour', tasks: [
          'Full stack',
          'No phone for the first 60 minutes',
          'Fill the hour: water, movement, light, reading, plan'
        ]},
        { title: 'Day 16 — Train AM', tasks: [
          'Full stack, phone-free 60',
          'Move for 15+ minutes: walk, lift, or mobility',
          'Protein at breakfast'
        ]},
        { title: 'Day 17 — The Craftsman\'s Start', tasks: [
          'Full stack',
          'Start your most important task within 90 minutes of waking',
          'No email or messages before it'
        ]},
        { title: 'Day 18 — Weatherproof', tasks: [
          'Full stack — even if you slept badly',
          'Tired? Water, light, movement anyway',
          'Note it: the routine matters most on the bad days'
        ]},
        { title: 'Day 19 — Off-Day Rules', tasks: [
          'Full stack — days off count too, wake within 30 minutes of your anchor',
          'Phone-free 60',
          '10 minutes outside'
        ]},
        { title: 'Day 20 — Dial It In', tasks: [
          'Full stack, phone-free 60',
          'Run your exact order of operations without checking the list',
          'Time it — know your morning to the minute'
        ]},
        { title: 'Day 21 — Bulletproof', tasks: [
          'Full stack, day 21 — this is yours now',
          'Write the final routine on paper and post it where you\'ll see it',
          'Pick the next upgrade: earlier wake, AM training, or deeper reading'
        ]}
      ]
    }
  ],

  /* ================================================================
     ACHIEVEMENTS — full registry. 43 definitions, ids exact.
     xp: 50 typical · 100 for 30-day-streak tier · 250 for monsters.
     ================================================================ */
  ACHIEVEMENTS: [
    /* --- core --- */
    { id: 'xp-1k',            name: 'Cleared for Takeoff', desc: 'Earn 1,000 lifetime XP.',                          icon: '🛫', xp: 50 },
    { id: 'xp-5k',            name: 'Cruising Altitude',   desc: 'Earn 5,000 lifetime XP.',                          icon: '✈️', xp: 100 },
    { id: 'xp-25k',           name: 'Mach One',            desc: 'Earn 25,000 lifetime XP.',                         icon: '🚀', xp: 250 },
    { id: 'rank-wingman',     name: 'Earned Your Wings',   desc: 'Reach the rank of Wingman.',                       icon: '🪽', xp: 100 },
    { id: 'rank-ace',         name: 'Ace of the Base',     desc: 'Reach the rank of Ace.',                           icon: '🌟', xp: 250 },

    /* --- habits --- */
    { id: 'habit-first',      name: 'First Solo',          desc: 'Check off your first habit.',                      icon: '✅', xp: 50 },
    { id: 'habit-perfect-day',name: 'Clean Sweep',         desc: 'Complete every scheduled habit in a single day.',  icon: '🧹', xp: 50 },
    { id: 'habit-streak-7',   name: 'Contrails',           desc: 'Hold a 7-day habit streak.',                       icon: '🛩️', xp: 50 },
    { id: 'habit-streak-30',  name: 'Long Haul',           desc: 'Hold a 30-day habit streak.',                      icon: '🌐', xp: 100 },
    { id: 'habit-streak-100', name: 'Century Flight',      desc: 'Hold a 100-day habit streak. Untouchable.',        icon: '💯', xp: 250 },
    { id: 'habit-500',        name: 'Ace of Habits',       desc: 'Check off 500 habits, lifetime.',                  icon: '♠️', xp: 100 },

    /* --- missions --- */
    { id: 'mission-first',    name: 'First Sortie',        desc: 'Complete your first daily mission.',               icon: '🎯', xp: 50 },
    { id: 'mission-25',       name: 'Combat Ready',        desc: 'Complete 25 daily missions.',                      icon: '🎖️', xp: 50 },
    { id: 'mission-100',      name: 'Centurion',           desc: 'Complete 100 daily missions.',                     icon: '🏆', xp: 100 },
    { id: 'program-first',    name: 'Tour of Duty',        desc: 'Finish a full program, first day to last.',        icon: '📋', xp: 100 },
    { id: 'program-3',        name: 'Campaign Veteran',    desc: 'Finish three full programs.',                      icon: '🎗️', xp: 250 },

    /* --- journal --- */
    { id: 'journal-first',    name: 'Logbook Open',        desc: 'Write your first journal entry.',                  icon: '📓', xp: 50 },
    { id: 'journal-streak-7', name: 'Steady Hand',         desc: 'Journal 7 days straight.',                         icon: '✍️', xp: 50 },
    { id: 'journal-streak-30',name: 'Black Box',           desc: 'Journal 30 days straight. Every flight recorded.', icon: '📼', xp: 100 },
    { id: 'journal-50',       name: 'Chronicler',          desc: 'Write 50 journal entries, lifetime.',              icon: '📚', xp: 100 },

    /* --- goals --- */
    { id: 'goal-first-complete', name: 'Target Down',      desc: 'Complete your first goal.',                        icon: '🏁', xp: 50 },
    { id: 'goal-5-complete',  name: 'Serial Finisher',     desc: 'Complete five goals.',                             icon: '🗂️', xp: 100 },
    { id: 'milestone-25',     name: 'Waypoint Master',     desc: 'Hit 25 goal milestones.',                          icon: '📍', xp: 100 },

    /* --- social --- */
    { id: 'social-first',     name: 'Radio Check',         desc: 'Log your first social interaction.',               icon: '📻', xp: 50 },
    { id: 'social-50',        name: 'People\'s Pilot',     desc: 'Log 50 social interactions.',                      icon: '🤝', xp: 100 },
    { id: 'ladder-half',      name: 'Halfway Up',          desc: 'Complete half the steps on the social ladder.',    icon: '🪜', xp: 50 },
    { id: 'ladder-complete',  name: 'Top of the Ladder',   desc: 'Complete every step on the social ladder.',        icon: '🏔️', xp: 100 },

    /* --- fitness --- */
    { id: 'weight-10',        name: 'Flight Recorder',     desc: 'Log your weight 10 times.',                        icon: '⚖️', xp: 50 },
    { id: 'pr-first',         name: 'New Ceiling',         desc: 'Set your first personal record.',                  icon: '🏋️', xp: 50 },
    { id: 'pr-10',            name: 'Record Breaker',      desc: 'Set 10 personal records.',                         icon: '📈', xp: 100 },

    /* --- mind --- */
    { id: 'med-first',        name: 'First Breath',        desc: 'Complete your first meditation session.',          icon: '🧘', xp: 50 },
    { id: 'med-300',          name: 'Calm Altitude',       desc: 'Meditate for 300 total minutes.',                  icon: '⏳', xp: 100 },
    { id: 'med-streak-7',     name: 'Calm Under Fire',     desc: 'Meditate 7 days straight.',                        icon: '🌊', xp: 50 },
    { id: 'book-first',       name: 'Wheels-Up Reader',    desc: 'Finish your first book.',                          icon: '📖', xp: 50 },
    { id: 'book-10',          name: 'Flying Library',      desc: 'Finish 10 books.',                                 icon: '🎓', xp: 100 },

    /* --- style --- */
    { id: 'routine-streak-14',name: 'Squared Away',        desc: 'Complete your AM and PM routines 14 days straight.', icon: '🪒', xp: 100 },
    { id: 'wardrobe-half',    name: 'Dress Blues',         desc: 'Check off half the wardrobe essentials.',          icon: '🧥', xp: 50 },

    /* --- finance --- */
    { id: 'nospend-streak-7', name: 'Tight Ship',          desc: 'Seven no-spend days in a row.',                    icon: '🔒', xp: 50 },
    { id: 'nospend-30',       name: 'Iron Budget',         desc: 'Thirty no-spend days, lifetime.',                  icon: '🛡️', xp: 100 },
    { id: 'savings-first',    name: 'War Chest',           desc: 'Complete your first savings goal.',                icon: '💰', xp: 100 },

    /* --- debrief --- */
    { id: 'debrief-first',    name: 'After Action',        desc: 'Complete your first weekly debrief.',              icon: '🛬', xp: 50 },
    { id: 'debrief-streak-4', name: 'Four-Week Formation', desc: 'Debrief four weeks in a row.',                     icon: '🗓️', xp: 100 },
    { id: 'debrief-12',       name: 'Season Veteran',      desc: 'Complete 12 weekly debriefs.',                     icon: '🧭', xp: 100 }
  ]
});
