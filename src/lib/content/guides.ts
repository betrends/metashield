// The Resources guides: practical, plain-language articles on keeping
// Instagram and Facebook accounts safe, and what to do when something goes
// wrong. Facts about Meta's own process link to Meta's pages, since Meta
// can change them at any time.

export type GuideBlock =
  | { kind: "p"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "steps"; items: string[] }
  | { kind: "note"; text: string };

export type Guide = {
  slug: string;
  category: "Prevention" | "Platform policy" | "If something's already wrong";
  title: string;
  description: string;
  minutes: number;
  intro: string;
  sections: { heading: string; blocks: GuideBlock[] }[];
  sources?: { label: string; href: string }[];
};

export const guides: Guide[] = [
  {
    slug: "behaviours-that-trigger-restrictions",
    category: "Prevention",
    title: "5 account behaviors that commonly trigger restrictions",
    description: "What tends to draw platform attention, and how to avoid it.",
    minutes: 4,
    intro:
      "Most restrictions don't come from one dramatic mistake. They build up from habits that look, to Meta's automated systems, like spam, a hacked account or someone breaking the rules. These are the five patterns we see most often with the accounts we recover, and what to do instead.",
    sections: [
      {
        heading: "1. Sudden bursts of activity",
        blocks: [
          {
            kind: "p",
            text: "Following, unfollowing, liking or sending messages in large numbers in a short time looks like a bot. So does a brand-new account that suddenly posts many times a day, or a quiet account that wakes up and sends hundreds of DMs.",
          },
          {
            kind: "list",
            items: [
              "Grow activity gradually, especially on new accounts.",
              "Spread posting through the day instead of uploading everything at once.",
              "Never use follow/unfollow or auto-DM tools.",
            ],
          },
        ],
      },
      {
        heading: "2. Giving your login to apps and \"growth\" services",
        blocks: [
          {
            kind: "p",
            text: "Any service that asks for your password to get you followers, likes or \"verification\" is logging in as you, often from another country. That looks exactly like a hacked account, and many of these services are scams that take over the account.",
          },
          {
            kind: "list",
            items: [
              "Only connect tools through Meta's official login screens, never by typing your password into a third-party site.",
              "Buying followers or engagement breaks the rules and can get the account restricted.",
              "Remove apps you no longer use from Accounts Center.",
            ],
          },
        ],
      },
      {
        heading: "3. Logging in from too many places",
        blocks: [
          {
            kind: "p",
            text: "Sharing one login between staff on different phones, VPNs that jump between countries, and frequent password resets all make an account look compromised.",
          },
          {
            kind: "list",
            items: [
              "Give staff their own access through a business portfolio instead of sharing the password.",
              "Avoid VPNs when you manage the account.",
              "Check \"Where you're logged in\" in Accounts Center and log out of devices you don't recognise.",
            ],
          },
        ],
      },
      {
        heading: "4. Content that copies others or breaks the rules",
        blocks: [
          {
            kind: "p",
            text: "Reposting other people's videos or music without permission, using another brand's name or logo, misleading claims, and selling items Meta doesn't allow are among the fastest routes to removed posts and strikes. Strikes add up and lead to restrictions.",
          },
          {
            kind: "list",
            items: [
              "Post content you made or have the rights to use.",
              "Don't present your page as another person or brand.",
              "Check Meta's Commerce Policies before selling anything regulated.",
            ],
          },
        ],
      },
      {
        heading: "5. Ignoring the warnings",
        blocks: [
          {
            kind: "p",
            text: "Meta usually warns before it restricts. Removed posts, \"your account may be at risk\" notices and lower reach are all signals. Accounts that keep going after repeated warnings are the ones that end up disabled.",
          },
          {
            kind: "list",
            items: [
              "Check Account Status regularly (Settings → Help → Account Status on Instagram).",
              "Remove or fix content that was flagged, and request a review only when you genuinely believe it was a mistake.",
            ],
          },
          {
            kind: "note",
            text: "A MetaShield package includes monthly security checks by our team, so these warning signs are caught early.",
          },
        ],
      },
    ],
    sources: [
      { label: "Meta: How Meta restricts accounts", href: "https://transparency.meta.com/enforcement/taking-action/restricting-accounts/" },
      { label: "Meta Community Standards", href: "https://transparency.meta.com/policies/community-standards/" },
    ],
  },

  {
    slug: "two-factor-authentication",
    category: "Prevention",
    title: "Setting up two-factor authentication the right way",
    description: "A practical walkthrough for personal and business accounts.",
    minutes: 4,
    intro:
      "Two-factor authentication (2FA) means a password alone isn't enough to get into your account: anyone logging in from a new device also needs a code. It's the single most effective thing you can do against hackers, and it takes about three minutes.",
    sections: [
      {
        heading: "Turn it on (Instagram and Facebook)",
        blocks: [
          {
            kind: "p",
            text: "Instagram and Facebook both manage 2FA in Meta's Accounts Center. If your accounts are linked there, you can protect them from the same screen.",
          },
          {
            kind: "steps",
            items: [
              "Go to your profile and tap the menu (☰) in the top right.",
              "Tap Accounts Center, then Password and security.",
              "Tap Two-factor authentication and choose the account.",
              "Pick a method (see below) and follow the instructions on screen.",
              "Save your backup codes somewhere safe, off your phone.",
            ],
          },
        ],
      },
      {
        heading: "Which method to choose",
        blocks: [
          {
            kind: "list",
            items: [
              "Authentication app (best): Google Authenticator, Microsoft Authenticator or Duo makes a new 6-digit code every 30 seconds. It works without network signal and can't be intercepted by SIM swapping. Instagram recommends this method.",
              "WhatsApp: codes arrive in WhatsApp. Better than SMS for many people in Nigeria, but it depends on your WhatsApp staying secure.",
              "Text message (SMS): better than nothing, but codes can be delayed and SIM-swap fraud can redirect them.",
            ],
          },
        ],
      },
      {
        heading: "Backup codes: the step most people skip",
        blocks: [
          {
            kind: "p",
            text: "If you lose your phone or change your number, backup codes are how you get back in. Each code works once.",
          },
          {
            kind: "steps",
            items: [
              "In Accounts Center → Password and security → Two-factor authentication, choose the account.",
              "Tap Backup codes and write them down, or keep them in a password manager.",
              "Tap Get new codes if you think anyone has seen them.",
            ],
          },
        ],
      },
      {
        heading: "For business accounts",
        blocks: [
          {
            kind: "list",
            items: [
              "Turn on 2FA for every person with admin access, not just the owner. One unprotected admin is enough for a takeover.",
              "In your business portfolio, you can require 2FA for everyone (Security Center).",
              "Keep the authentication app on a phone the business controls, and add a second device so you're not locked out if one is lost.",
            ],
          },
          {
            kind: "note",
            text: "Never share a login code with anyone, including someone claiming to be from Meta or MetaShield. We will never ask for your password or codes.",
          },
        ],
      },
    ],
    sources: [
      { label: "Instagram Help: Two-factor authentication", href: "https://help.instagram.com/iphone-app/566810106808145" },
      { label: "Instagram Help: Backup codes", href: "https://help.instagram.com/iphone-app/1006568999411025" },
    ],
  },

  {
    slug: "new-ad-account-checklist",
    category: "Prevention",
    title: "A pre-launch checklist for new ad accounts",
    description: "Reduce early flags before you start spending.",
    minutes: 4,
    intro:
      "New ad accounts are watched closely. A restriction in the first weeks is common and hard to undo, usually because something about the account looks unfinished or risky. Work through this list before your first campaign.",
    sections: [
      {
        heading: "Before you create the ad account",
        blocks: [
          {
            kind: "list",
            items: [
              "Use a personal Facebook profile that is real, established and secured with 2FA. New or fake profiles are a red flag.",
              "Set up a business portfolio (what Meta used to call Business Manager) with your real business name, address and website.",
              "Turn on 2FA for every admin and require it in Security Center.",
              "If Meta asks you to verify your business, do it before you spend. See our guide on business verification.",
            ],
          },
        ],
      },
      {
        heading: "Payment",
        blocks: [
          {
            kind: "list",
            items: [
              "Add a card in the business or owner's name. Cards that don't match, or several declined cards, look like fraud.",
              "Make sure the card allows international and online payments.",
              "Don't share one card across many unrelated ad accounts.",
            ],
          },
        ],
      },
      {
        heading: "Your first ads",
        blocks: [
          {
            kind: "list",
            items: [
              "Start with a modest daily budget and raise it gradually. A sudden jump in spend can trigger a review.",
              "Make sure the landing page works, matches the ad and clearly shows who you are and how to contact you.",
              "Read Meta's Advertising Standards for your product. Health, finance, weight loss, crypto and \"get rich\" claims are the usual problem areas.",
              "Avoid before-and-after images, exaggerated promises and wording that points at personal attributes (\"Are you in debt?\").",
              "Don't edit an ad many times right after it's rejected; fix the problem, then request a review once.",
            ],
          },
          {
            kind: "note",
            text: "Already restricted? Our team handles ad account recovery. Elite and Lifetime packages include it.",
          },
        ],
      },
    ],
    sources: [
      { label: "Meta Advertising Standards", href: "https://transparency.meta.com/policies/ad-standards/" },
      { label: "Meta: Commerce, Pages and Branded Content policies", href: "https://transparency.meta.com/policies/other-policies" },
    ],
  },

  {
    slug: "how-meta-enforcement-works",
    category: "Platform policy",
    title: "Understanding Meta's account integrity system",
    description: "A plain-language explainer of how enforcement generally works.",
    minutes: 5,
    intro:
      "When Meta acts on an account, it isn't usually one person deciding. Automated systems flag content and behaviour, people review some of it, and penalties build up through a strike system. Knowing how it works helps you stay on the right side of it, and appeal well when it gets it wrong.",
    sections: [
      {
        heading: "Content gets removed, and strikes add up",
        blocks: [
          {
            kind: "p",
            text: "When content breaks the Community Standards, Meta removes it and may add a strike to the account. Meta publishes how strikes lead to restrictions on Facebook (strikes on Instagram count towards the total):",
          },
          {
            kind: "list",
            items: [
              "1 strike: a warning.",
              "2 to 6 strikes: limits on some features for a while, such as posting in groups.",
              "7 strikes: 1 day without being able to post or comment.",
              "8 strikes: 3 days.",
              "9 strikes: 7 days.",
              "10 or more strikes: 30 days.",
            ],
          },
          {
            kind: "p",
            text: "For the most serious policies, longer restrictions can apply from the first strike, and some violations lead straight to the account being disabled.",
          },
        ],
      },
      {
        heading: "Restricted is not the same as disabled",
        blocks: [
          {
            kind: "list",
            items: [
              "Restricted: you can still log in, but some features (posting, commenting, ads, Live) are blocked for a time.",
              "Suspended or disabled: you can't use the account. When you try to log in, Meta shows a notice and tells you whether you can ask for another review.",
              "Continuing to post after repeated warnings is what most often turns restrictions into a disable.",
            ],
          },
        ],
      },
      {
        heading: "Where to see what's happening",
        blocks: [
          {
            kind: "p",
            text: "Instagram's Account Status (Settings → Help → Account Status) shows removed content, whether the account is at risk, and lets you disagree with a decision. Facebook has a similar Account Status in Settings.",
          },
          {
            kind: "p",
            text: "Reviews aren't instant. Meta says it can take up to 90 days to hear back, and some requests are closed before they're reviewed. That's why it's worth getting the first request right.",
          },
        ],
      },
      {
        heading: "Why the system gets it wrong",
        blocks: [
          {
            kind: "p",
            text: "Automated systems look for patterns. A hacked account, a sudden change in activity, mass reports from competitors, or a post that looks like a violation out of context can all trigger enforcement on an account that did nothing wrong. A clear, specific appeal with evidence gives a reviewer what they need to reverse it.",
          },
        ],
      },
    ],
    sources: [
      { label: "Meta: How Meta restricts accounts", href: "https://transparency.meta.com/enforcement/taking-action/restricting-accounts/" },
      { label: "Meta: Disabling accounts", href: "https://transparency.meta.com/enforcement/taking-action/disabling-accounts/" },
      { label: "Instagram Help: Requesting a review", href: "https://help.instagram.com/280908123309761" },
    ],
  },

  {
    slug: "business-verification",
    category: "Platform policy",
    title: "Business Manager verification, explained",
    description: "What verification actually checks, and common failure points.",
    minutes: 4,
    intro:
      "Business verification proves to Meta that a real, registered business owns your business portfolio (what used to be called Business Manager). Meta asks for it before you can use some features, such as certain ad, messaging and developer tools. It isn't required for every business.",
    sections: [
      {
        heading: "What Meta checks",
        blocks: [
          {
            kind: "list",
            items: [
              "Your legal business name: exactly as it appears on your registration documents.",
              "Your business address or phone number.",
              "That you're connected to the business: usually by a code sent to a business email (on your own domain), phone number or WhatsApp, or by verifying your website's domain.",
            ],
          },
        ],
      },
      {
        heading: "How to start",
        blocks: [
          {
            kind: "steps",
            items: [
              "Open Meta Business Suite on a computer and select the right business portfolio.",
              "Go to Settings → Security Center and click Start verification. You need full control of the portfolio.",
              "Enter your business details and upload documents if asked (in Nigeria, usually your CAC certificate and a utility bill or bank statement showing the business name and address).",
              "Choose how to confirm your connection to the business and enter the code.",
              "Wait for the review; you'll see the result in Security Center.",
            ],
          },
          {
            kind: "p",
            text: "If you don't see Start verification, your portfolio may not need it yet. Check whether the feature you want actually asks for verification.",
          },
        ],
      },
      {
        heading: "Why verification fails",
        blocks: [
          {
            kind: "list",
            items: [
              "The name on the documents doesn't match the legal name you typed.",
              "The address or registration number differs between documents and your portfolio.",
              "Documents don't show the business name at all (for example, a utility bill with only a phone number).",
              "Screenshots or cropped photos instead of clear copies.",
              "A business email on Gmail or Yahoo instead of your own website domain.",
              "Too many attempts in a short time.",
            ],
          },
          {
            kind: "note",
            text: "Never submit false documents. Meta can refuse verification and act on the whole portfolio if details are misleading.",
          },
        ],
      },
    ],
    sources: [{ label: "Meta Business Help Center", href: "https://www.facebook.com/business/help" }],
  },

  {
    slug: "first-hour-after-a-disable",
    category: "If something's already wrong",
    title: "What to do in the first hour after a disable notice",
    description: "The steps that matter most before you appeal.",
    minutes: 4,
    intro:
      "Seeing \"Your account has been disabled\" is frightening, especially when it's how you earn a living. What you do in the first hour can make recovery easier, or much harder. Work through these steps calmly, in this order.",
    sections: [
      {
        heading: "1. Don't panic-click",
        blocks: [
          {
            kind: "p",
            text: "The first hour is when scammers strike. Fake \"Meta Support\" emails, DMs and \"recovery hackers\" target people who have just lost an account.",
          },
          {
            kind: "list",
            items: [
              "Don't click links in emails about your account until you've checked them. On Instagram, Accounts Center → Password and security → Recent emails lists the real emails Instagram has sent you in the last 14 days.",
              "Never pay anyone who contacts you first offering to restore the account.",
              "Never share your password or login codes.",
            ],
          },
        ],
      },
      {
        heading: "2. Screenshot everything",
        blocks: [
          {
            kind: "list",
            items: [
              "The disable notice, with the date and any reason given.",
              "Any emails or notifications from Meta about the account.",
              "Your profile, follower count and recent posts if you can still see them anywhere.",
            ],
          },
        ],
      },
      {
        heading: "3. Find out what kind of problem it is",
        blocks: [
          {
            kind: "list",
            items: [
              "Disabled for a rules violation: the notice usually mentions a policy and whether you can request a review.",
              "Possibly hacked: you didn't do anything, your email or phone changed, or you see logins you don't recognise. Start with the hacked-account steps on Instagram or Facebook help.",
              "Suspended pending a check: Meta may ask you to confirm your identity (often a selfie video). Follow only the steps shown in the app.",
            ],
          },
        ],
      },
      {
        heading: "4. Secure everything around the account",
        blocks: [
          {
            kind: "list",
            items: [
              "Change the password of the email address on the account, and turn on 2FA for it.",
              "Check your other Meta accounts (linked Facebook, Instagram, business portfolio) and turn on 2FA everywhere.",
              "Remove admin access for anyone who shouldn't have it.",
            ],
          },
        ],
      },
      {
        heading: "5. Don't rush the appeal, and don't open a new account to replace it",
        blocks: [
          {
            kind: "p",
            text: "The notice tells you how long you have to request a review, often 180 days. That's time to prepare one strong, specific request with evidence rather than several angry ones. Creating a new account to get around a disable can break Meta's rules and make recovery harder.",
          },
          {
            kind: "note",
            text: "With a MetaShield package, recovery is free if your account is hacked or suspended. Message us on WhatsApp as soon as it happens. Accounts that are already disabled aren't included.",
          },
        ],
      },
    ],
    sources: [
      { label: "Meta: Disabling accounts", href: "https://transparency.meta.com/enforcement/taking-action/disabling-accounts/" },
      { label: "Instagram Help: Requesting a review", href: "https://help.instagram.com/280908123309761" },
    ],
  },

  {
    slug: "evidence-for-a-stronger-appeal",
    category: "If something's already wrong",
    title: "Preparing evidence for a stronger appeal",
    description: "What to gather, and how to present it clearly.",
    minutes: 4,
    intro:
      "A reviewer looking at your appeal has very little time and no context. The appeals that work make two things easy to see: that you really own the account, and why the decision was a mistake. Here's what to gather and how to present it.",
    sections: [
      {
        heading: "Proof that the account is yours",
        blocks: [
          {
            kind: "list",
            items: [
              "Access to the original email address and phone number on the account.",
              "A government ID with the same name as the account or the page's owner (only upload it through Meta's official in-app flow).",
              "For a business: CAC certificate, invoices or receipts in the business name, and your website showing the same brand.",
              "Old screenshots of the profile, or posts where you appear, that tie you to the account.",
            ],
          },
        ],
      },
      {
        heading: "Proof that the decision was a mistake",
        blocks: [
          {
            kind: "list",
            items: [
              "The exact notice and the policy it mentions.",
              "If you were hacked: the emails about a changed password or email, and the date you lost access.",
              "If a post was flagged: the original file, proof you own the rights (music licence, photographer permission) and the context that shows it doesn't break the rule.",
              "If someone impersonated or mass-reported you: links and screenshots of the other accounts.",
            ],
          },
        ],
      },
      {
        heading: "How to write the appeal",
        blocks: [
          {
            kind: "steps",
            items: [
              "Start with one sentence on what happened and when.",
              "Say clearly why it's a mistake, in your own words. No copy-pasted templates.",
              "Mention the evidence you have and attach it where the form allows.",
              "Keep it short, polite and factual. Anger or threats don't help.",
              "Submit once through the official \"Disagree with decision\" or \"Request review\" option, then wait. Repeated requests can be closed without review.",
            ],
          },
        ],
      },
      {
        heading: "Keep a simple timeline",
        blocks: [
          {
            kind: "p",
            text: "Write down each date: when the problem started, what Meta told you, when you appealed and what came back. It keeps you calm, and it's exactly what our team asks for when we take on a recovery.",
          },
          {
            kind: "note",
            text: "Want experts to prepare and submit the appeal? Start a recovery with MetaShield on WhatsApp. Recovery isn't guaranteed: Meta makes the final decision.",
          },
        ],
      },
    ],
    sources: [
      { label: "Instagram Help: Requesting a review", href: "https://help.instagram.com/280908123309761" },
      { label: "Meta Community Standards", href: "https://transparency.meta.com/policies/community-standards/" },
    ],
  },
];

export function guideBySlug(slug: string): Guide | undefined {
  return guides.find((g) => g.slug === slug);
}
