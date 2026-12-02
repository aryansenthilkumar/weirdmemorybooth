# Rubric compliance report: The Memory Booth website

Internal document for the team. It is not linked from the public site.

Rubric: "Website Requirements / Grading Rubric (100 points) + Challenge Extension (bonus +10)".
The site is a single scrolling page. Every required "page" is a full-height section with its own navigation tab and anchor link (`#about`, `#products`, …).

> **Status at a glance:** every requirement is built except **Meet the Team**, the **Brand Journey Blog**, and **contact email + social links**. Those need content from the team; nothing was invented. Their sections and nav tabs appear automatically once the content is added to `src/config/content.ts` / `src/config/site.ts`.

---

## 1. Required pages / tabs

| Rubric item | Where | What's there | Verified by | Status |
|---|---|---|---|---|
| **Home** – company logo | Hero `#home`, nav, intro booth, footer, final CTA | Original transparent logo, never redrawn | e2e: sub-path test checks the logo loads | ✅ |
| Home – brand name | Hero (`<h1>` with logo, alt "The Memory Booth") | | a11y test | ✅ |
| Home – tagline/slogan | Hero "Carry the moment." (also final CTA, footer, prints) | | visual QA | ✅ |
| Home – hero image/banner | 3D hero: five personalized keychains orbiting the logo (CSS fallback without WebGL) | | e2e #13/#14, WebGL-fallback test | ✅ |
| Home – brief introduction | "Your favorite memories. Everywhere you go. Personalized photo keychains, made on the spot. Just $5." + Our Story section | | visual QA | ✅ |
| Home – call to action | "Make it yours" (→ studio), "Learn more" (→ About Us), nav CTA | | nav test | ✅ |
| **About Us** – company overview | `#about` "By students, for students." | | nav test | ✅ |
| About – vision statement | `#about` "Our vision" (Brand Identity Sheet wording) | | visual QA | ✅ |
| About – mission statement | `#about` "Our mission" (pitch deck) | | visual QA | ✅ |
| About – products/services | `#products` Products & Services (linked from About and nav) | | nav test | ✅ |
| About – what makes the brand unique | `#about` "What makes us unique" (traditional booth vs. The Memory Booth, from Ideate) + "What we stand for" values | | visual QA | ✅ |
| **Meet the Team** – names, headshots/avatars, roles, bios, fun facts | `#team` component is built and renders automatically from `team` in `src/config/content.ts` | – | **⏳ Needs team content** (deferred by request) |
| **Brand Journey Blog** – ≥5 posts (idea, challenges, lessons + future), title, date, image, reflection | `#blog` component is built and renders from `blog` in `src/config/content.ts` | – | **⏳ Needs team content** (deferred by request) |
| Products/Services – descriptions | `#products`: Personalized Photo Keychain (product) + The Memory Booth Experience (service) | | nav test | ✅ |
| Products – images | Keychain illustration with the visitor's photo; 3D product throughout the page | | visual QA | ✅ |
| Products – pricing | $5 each (pitch deck): product card, hero, studio, final CTA, FAQ | | FAQ/chat tests | ✅ |
| Products – benefits | "Why students love it" (Ideate "Why someone would buy it") | | visual QA | ✅ |
| Portfolio/Gallery – images, captions, organized layout | `#memories` memories wall: 8 original illustrated prints with captions, plus a private preview of the visitor's photo | | e2e #20/21 | ✅ |
| Contact Us – contact form | `#contact` postcard form with validation (clearly labeled demo) | | e2e "Contact postcard" | ✅ |
| Contact – location | `#contact` "Northview High School · school events and the planned 3DE Market Day launch" | | visual QA | ✅ |
| Contact – email address | Renders when `contact.email` is set in `src/config/site.ts` | – | **⏳ Needs a real (or team-approved) address** |
| Contact – social media links | Real share links (X, Facebook, Pinterest, email, copy link) work now. Official profile links render when `social` is set | e2e "Sharing" | **⚠️ Share links done; profile URLs needed** |

## 2. Brand identity requirements

| Item | Implementation | Status |
|---|---|---|
| Logo used consistently | Intro, nav, hero, studio preview export, camera model badge, back of every print, final CTA, footer | ✅ |
| Tagline | Hero, final CTA, footer, handwritten on every print | ✅ |
| Color palette | Primary: buttercream #FFF3D4, vintage pink #EF728F, warm black #1E1A17. Secondary: blush, ivory, butter, muted gold. Applied as CSS tokens in `global.css` | ✅ |
| Vision statement | About Us, plus the Brand Identity Sheet text | ✅ |
| Brand imagery | Instant prints, acrylic keychains, retro camera, film strip, line icons in the pitch-deck style. All original | ✅ |
| Typography ≤ 3 families | Fredoka (brand font), Fraunces (display), Caveat (handwritten captions only) = 3 | ✅ |
| Brand voice | Casual, fun, friendly, nostalgic, personal (Brand Identity Sheet) | ✅ |

## 3. Design expectations

| Item | Evidence | Status |
|---|---|---|
| Visually appealing, organized, consistent spacing | Screenshot QA on desktop and mobile for every section | ✅ |
| Quality images/graphics | Procedural 3D models, original illustrations, the real logo | ✅ |
| Easy to navigate | Sticky nav with 7 tabs, mobile menu, footer sitemap, skip-intro, skip-link | ✅ |
| Working links | e2e: every nav and footer anchor resolves; external share links checked | ✅ |
| Spelling/grammar | Copy reviewed. Re-read after the team adds its own content | ✅ |
| Digital citizenship | No student photos published, no licensed characters, no stock images. The camera photo never leaves the device. Fonts are OFL-licensed | ✅ |

## 4. Challenge extension (bonus +10)

| Feature | Where | Verified by | Status |
|---|---|---|---|
| Interactive photo gallery | `#memories`: prints lift on hover/focus and open on tap, plus the visitor's private print | e2e #20/21 | ✅ |
| FAQ section | `#faq`: 14 questions as "photo sleeves", keyboard accessible | e2e "FAQ" | ✅ |
| Newsletter signup form | `#newsletter` "Good memories. Good mail.": validation, consent, loading state, envelope animation, duplicate prevention, labeled demo | e2e "Newsletter" | ✅ |
| Live chatbot mockup | "Memory Mate" (camera button, bottom-right): suggested questions, typing indicator, 20+ intents, admits unknowns, in-chat navigation | 25 unit phrasings + e2e "Memory Mate" | ✅ |
| Interactive timeline of brand journey | `#journey` "Our Journey · company timeline": scroll-driven filmstrip, clickable frames with a detail dialog, dot navigation, completed vs. planned labels | e2e "Our Journey" | ✅ |

Extra features beyond the rubric: a personalized camera intro, 3D keychain assembly, a 3D product customizer with preview download, a scroll-driven 3D story, WebGL and reduced-motion fallbacks, and 31 automated browser tests plus 39 unit tests.

## 5. Score estimate (honest)

| Category | Max | Estimate now | What's missing |
|---|---|---|---|
| Website Structure | 25 | **~15–18** | Meet the Team and Blog are required pages with no content yet. Contact email + social profiles are missing |
| Brand Identity Integration | 25 | **25** | — |
| Design & Creativity | 25 | **25** | — |
| Content Quality | 25 | **~18–20** | "Meaningful blog reflections" can't be scored until the blog exists |
| Bonus | 10 | **10** | — |
| **Total** | **110** | **≈ 93–98** | |

**To reach 110/110:**
1. Add the 5 team members (name, avatar/photo, role, bio, fun fact) to `team` in `src/config/content.ts`.
2. Add ≥5 blog posts (idea, challenges, lessons + future goals; title, date, image, reflection paragraph) to `blog`.
3. Add a contact email (`contact.email`) and social profile URLs (`social`) in `src/config/site.ts`. The rubric allows fictional ones if the team prefers.

Each section and its nav tab appear automatically once its data is filled in.
