export const cityPages = [
  {
    "slug": "seattle",
    "name": "Seattle",
    "county": "King County",
    "description": "Plan your Seattle rental listing, showings and tenant move-in with EEE Property Management.",
    "intro": "Turning a Seattle home into a rental, or getting ready to list again after a tenant moves out? Start with what a renter will actually notice: the layout, parking, access, condition, and which utilities are included.",
    "heading": "Plan the listing around the home",
    "body": [
      "A condo in Ballard and a house in West Seattle don’t call for the same pricing comparisons or showing plan. Share the address and what makes the home different so we can start with relevant rentals, not a citywide average.",
      "Before photos and showings, decide what to repair, what to clean, and how people will get in. If it’s a condo, gather the association’s move-in and access instructions so those details don’t get missed."
    ],
    "question": "What if the home is still occupied?",
    "answer": "Tell us when the tenant expects to leave and what access is available. We can talk through what can be prepared now and which steps should wait until the home is vacant.",
    "related": [
      "/rental-estimate",
      "See what goes into a rental estimate"
    ]
  },
  {
    "slug": "tacoma",
    "name": "Tacoma",
    "county": "Pierce County",
    "description": "Help preparing a Tacoma rental, deciding what to fix before listing, and planning ongoing maintenance.",
    "intro": "If a Tacoma rental needs work before its next tenant, the first decision isn’t always the rent. It may be which repairs to do now, which improvements can wait, and when the home will actually be ready to show.",
    "heading": "Separate rental readiness from upgrades",
    "body": [
      "For an older North End house or a home elsewhere in Tacoma, make a short list of what affects everyday use, what affects presentation, and what can wait. Set your spending priorities before you commit to a listing date.",
      "EEE can coordinate the steps from preparation and showings through move-in. Once it’s rented, agree on how you want maintenance updates handled and when you want to be brought into a decision."
    ],
    "question": "Do I have to renovate the whole home before listing?",
    "answer": "Not necessarily. Start by discussing the property’s condition, the work already planned and the rental comparisons. That gives you a better basis for deciding which optional updates are worth doing.",
    "related": [
      "/resources/bellevue-landlord-checklist",
      "Use the rental readiness checklist"
    ]
  },
  {
    "slug": "kent",
    "name": "Kent",
    "county": "King County",
    "description": "Get help planning a Kent rental listing, including price, parking, utilities and showings.",
    "intro": "Getting a Kent rental ready to list? Gather the details a prospective tenant will ask about on the first visit: where they can park, what storage is included, who handles yard care, and which utilities are separate.",
    "heading": "Make the listing clear before showings begin",
    "body": [
      "Share photos or a description of the actual parking, access and storage. A comparison is more useful when it matches the home’s layout and features, not just the same ZIP code.",
      "EEE can help review the asking rent, prepare the listing, coordinate showings, and handle application and lease steps. Decide which details belong in the listing so renters can tell whether the home fits before they visit."
    ],
    "question": "What details should I bring for an estimate?",
    "answer": "The address is enough to start. If you know the bedroom count, parking arrangement, recent updates, and when the property will be available, those details help narrow the comparisons.",
    "related": [
      "/rental-estimate",
      "Request an estimate"
    ]
  },
  {
    "slug": "federal-way",
    "name": "Federal Way",
    "county": "King County",
    "description": "Get a plan for renting out a former home or inherited property in Federal Way.",
    "intro": "If you’re moving out of a Federal Way home and keeping it as a rental, there’s a practical handoff to plan. Decide when personal belongings will be out, when keys are available, and what repairs should be finished before showings.",
    "heading": "Plan the transition from your home to a rental",
    "body": [
      "Start with the date you can hand over access, not just the date you hope rent begins. Prioritize work that affects move-in and give yourself room for cleaning, photos, and showings.",
      "Once the home is leased, decide how much day-to-day involvement you want. EEE can handle tenant communication, coordinate maintenance, and provide owner reporting, while keeping you involved when a decision is needed."
    ],
    "question": "Can we talk before I’ve decided when to move?",
    "answer": "Yes. A conversation about the likely rent and the steps before listing can help you decide what timing works for you.",
    "related": [
      "/resources/bellevue-landlord-checklist",
      "Read the first-time landlord checklist"
    ]
  },
  {
    "slug": "redmond",
    "name": "Redmond",
    "county": "King County",
    "description": "Get a Redmond rental estimate and plan condo or townhome access, parking and move-in.",
    "intro": "Renting out a Redmond condo or townhome from a distance? Gather the details the manager can’t infer from an address: parking assignments, building access, association contacts, and instructions for scheduling move-in.",
    "heading": "Get building details sorted out early",
    "body": [
      "Downtown and Overlake listings can differ in layout, building access, and included features. Share what comes with the home so we can discuss relevant comparisons and present the listing accurately.",
      "If you won’t be in town for showings or move-in, decide how keys and access devices will be transferred and who can answer building questions. EEE can discuss how leasing, updates, and maintenance coordination would work while you’re away."
    ],
    "question": "Can I manage decisions without being on site?",
    "answer": "We can discuss which decisions you want to approve, who should receive updates, and how to handle access and maintenance when you are away.",
    "related": [
      "/owner-faq",
      "Read the owner FAQ"
    ]
  },
  {
    "slug": "everett",
    "name": "Everett",
    "county": "Snohomish County",
    "description": "Talk through an occupied Everett rental takeover, including lease records and pending repairs.",
    "intro": "If a tenant already lives in your Everett rental, switching managers is a handoff, not a new listing. Gather the lease, deposit records, recent communications, and any unresolved maintenance requests before deciding when to transfer management.",
    "heading": "Give the tenant a clear handoff",
    "body": [
      "Make one list of what is still open and who is responsible for each item. That helps the incoming manager understand which commitments already exist instead of asking the tenant to start over.",
      "EEE can discuss the transition sequence, how the tenant will be told who to contact, and how the owner will receive updates. If the home is in Riverside, Silver Lake, or elsewhere in Everett, start by telling us what the current arrangement looks like."
    ],
    "question": "What if I don’t have every record yet?",
    "answer": "You can start the conversation with the records you have. Identify what’s missing and what needs immediate attention so we can discuss a practical handoff.",
    "related": [
      "/switching-property-managers",
      "See how a management takeover works"
    ]
  }
] as const;

export const citySlugs = cityPages.map((city) => city.slug);
