# Personalised Fitness, Nutrition & Wellness Application

## Product Requirements Document (PRD), UX Specification and AI Build Prompt for Google Antigravity

**Document version:** 1.0\
**Product type:** Responsive web application / installable PWA (MVP),
designed for future mobile apps\
**Working product name:** Fitwise (placeholder; make branding
configurable)\
**Primary audience:** Adults seeking personalised fitness, nutrition,
sleep, hydration, stress and habit guidance\
**Build environment:** Google Antigravity AI\
**Primary build principle:** Build a reliable, usable health-and-fitness
companion---not a medical diagnosis or hormone-manipulation product.

------------------------------------------------------------------------

# PART A --- MASTER PROMPT FOR ANTIGRAVITY

Copy the entire prompt in this section into Google Antigravity. Use the
remaining sections as the detailed product specification and acceptance
criteria.

## 1. Your role

Act as a senior product manager, UX/UI designer, full-stack engineer,
data architect, QA engineer and application security specialist. Build a
polished, production-minded personalised fitness and wellness
application for everyday users.

The founder is a non-technical builder. Make sensible technical
decisions, explain major choices in plain language, and do not require
the founder to write code manually. Work in small, verifiable stages.
Before making large architectural changes, explain the plan. Do not stop
after generating a landing page or static mockup: implement the working
core flows, persistence, calculations, validation, responsive layouts
and tests.

## 2. Product vision

Create an application where a user enters a small set of personal
details---such as age, sex (optional where not needed), height, weight,
activity level, fitness experience, goals, dietary preferences, food
restrictions, sleep habits and available equipment---and receives a
practical, adjustable daily plan.

The app should help users:

-   Understand their starting point and define realistic goals.
-   Estimate daily energy needs and set a sensible calorie range.
-   Set protein, carbohydrate, fat, fibre and hydration targets.
-   Discover meal ideas and food portions that match their preferences,
    budget and location.
-   Follow a personalised workout plan appropriate to experience and
    equipment.
-   Track meals, water, sleep, workouts, steps, mood, stress and
    recovery.
-   See trends, adherence and progress without shame or extreme targets.
-   Receive supportive, evidence-informed suggestions and reminders.
-   Export or delete their personal data.

The experience must be simple enough for a beginner, while offering
useful controls for experienced gym users.

## 3. Non-negotiable product principles

1.  **Safety first:** This is a general wellness and fitness product,
    not a medical device. Do not diagnose, treat, prescribe medication,
    recommend anabolic steroids/SARMs, or promise hormonal changes.
2.  **No false precision:** Clearly label calorie, body-fat, energy
    expenditure and hydration numbers as estimates. Explain uncertainty.
3.  **Personalisation:** Do not use one generic plan for everyone. Plans
    must respond to profile, goal, dietary pattern, allergies, schedule,
    equipment and user feedback.
4.  **User control:** Users can edit profile details, targets, reminders
    and plans. No coercive streaks, shame language or punishment.
5.  **Evidence-informed:** Prefer reputable public-health and
    sports-nutrition guidance. Store source, date reviewed and claim
    scope for educational content. Do not invent citations.
6.  **Privacy by design:** Collect only what is needed. Treat body
    measurements, food logs, stress and sleep data as sensitive personal
    information. Secure it and make deletion possible.
7.  **Accessibility:** Mobile-first, readable typography, keyboard
    support, semantic controls, sufficient contrast and screen-reader
    labels.
8.  **Graceful degradation:** Core tracking and calculations must work
    without an AI API. AI features are optional enhancements.
9.  **No fabricated integrations:** Do not claim Apple Health, Google
    Fit/Health Connect, wearable or food database integrations work
    unless actually implemented and tested.
10. **Transparent AI:** Label AI-generated suggestions. Show assumptions
    and allow users to correct them.

## 4. Recommended technology approach

First inspect the available Antigravity environment and existing
repository. Reuse a working stack if one already exists. If starting
from scratch, choose a simple, maintainable stack:

-   Frontend: Next.js with TypeScript and a responsive component system.
-   Styling: Tailwind CSS with accessible reusable components.
-   Backend/database/authentication: Supabase (PostgreSQL, Auth and Row
    Level Security).
-   Charts: a maintained charting library such as Recharts.
-   Form validation: Zod or equivalent.
-   Testing: unit tests for calculations, integration tests for key
    flows and browser-based end-to-end tests.
-   Deployment: Vercel or an equivalent platform; use environment
    variables for secrets.
-   PWA: add installability and offline-friendly access to the most
    recent dashboard only if implemented safely.

If the founder's existing stack is Flutter, Supabase, Vercel or another
established setup, explain the trade-offs before replacing it. Avoid
unnecessary microservices, complex infrastructure and paid dependencies
in the MVP.

### Architecture requirements

-   Keep UI, business logic, data access and AI service calls separated.
-   Put all calculations in tested, reusable functions.
-   Never expose service-role keys, API secrets or private environment
    variables to the browser.
-   Use server-side API routes or edge functions for privileged
    operations.
-   Enforce Supabase Row Level Security on every user-owned table.
-   Validate all inputs on both client and server.
-   Add loading, empty, success and error states to every major screen.
-   Include database migrations and a `.env.example` containing
    placeholder names only.
-   Provide a clear README with setup, run, test, deploy and
    troubleshooting instructions.

## 5. Core user journey

Build this complete journey:

1.  Visitor opens a clear landing page explaining the product and its
    limits.
2.  User creates an account or uses a clearly labelled demo mode.
3.  User completes onboarding in short steps with a progress indicator.
4.  App validates inputs and calculates initial estimates.
5.  User reviews and confirms their goals and suggested targets.
6.  App generates a 7-day starter plan with meals, workouts, sleep and
    hydration habits.
7.  User lands on a dashboard showing today's plan and quick logging
    actions.
8.  User logs food, water, workout, sleep, stress and mood.
9.  Dashboard and progress views update from saved entries.
10. User can edit their plan, export data, manage reminders or delete
    their account.

Do not force users to complete every optional question. Allow "Not sure"
and "Skip for now" where safe.

------------------------------------------------------------------------

# PART B --- PRODUCT REQUIREMENTS

## 6. Target users and use cases

### Primary user groups

**A. Fat loss / body recomposition** - Wants to reduce waist/body fat
while preserving or gaining muscle. - Needs a moderate, sustainable
calorie target and resistance training support.

**B. Muscle gain** - Wants to increase muscle and strength. - Needs
progressive training, adequate energy, protein and recovery.

**C. General fitness** - Wants consistency, movement, better food
habits, hydration and sleep.

**D. Beginner** - Needs simple explanations, beginner-safe plans and
low-friction tracking.

**E. Experienced gym user** - Wants exercise volume, sets, reps,
progressive overload and performance history.

### Out of scope for MVP

-   Diagnosing medical conditions.
-   Prescribing medication, hormone therapy or supplements to treat
    disease.
-   Pregnancy-specific or paediatric nutrition plans.
-   Eating-disorder treatment or aggressive weight-loss programmes.
-   Clinical sleep or mental-health assessment.
-   Automated wearable integrations unless separately scoped and
    verified.
-   Payment subscriptions, coach marketplace and social network (future
    phases).

## 7. Onboarding and profile data

Use a multi-step onboarding flow. Explain why each field is requested.
Collect the minimum required data first and make sensitive or optional
fields skippable.

### Step 1 --- Basic details

  ---------------------------------------------------------------------------
  Field               Type                         Required? Validation /
                                                             notes
  ------------------- ---------------- --------------------- ----------------
  Display name        Text                                No User-chosen name

  Age / date of birth Number or date      Yes for adult plan MVP is 18+;
                                                             block or route
                                                             minors to a safe
                                                             informational
                                                             screen

  Sex used for        Optional choice               Optional Explain it is
  energy-estimation   / prefer not to                        only used if
  equation            say                                    user consents to
                                                             a formula
                                                             estimate; allow
                                                             manual target
                                                             setting

  Height              cm or ft/in                        Yes Positive,
                                                             plausible range;
                                                             allow unit
                                                             conversion

  Current weight      kg or lb                           Yes Positive,
                                                             plausible range

  Goal weight         kg or lb                            No Must not
                                                             encourage unsafe
                                                             targets

  Country / region    Select                             Yes For food units,
                                                             language, units
                                                             and local food
                                                             examples

  Preferred units     Metric /                           Yes Default based on
                      imperial                               region, user can
                                                             change
  ---------------------------------------------------------------------------

Do not infer gender identity from the energy-estimation sex field. Use
neutral language and explain that standard equations are imperfect
estimates.

### Step 2 --- Goal

Allow one primary goal: - Lose fat gradually. - Build muscle. -
Recomposition (build/maintain muscle while reducing fat). - Improve
general fitness. - Maintain current weight. - Improve strength or
endurance.

Ask for preferred pace, but only offer conservative, safe ranges. If a
user selects an aggressive target, explain why it is not supported and
suggest a safer alternative. Do not set a calorie deficit for users who
may be underweight or for whom the app cannot safely estimate needs.

### Step 3 --- Activity and routine

-   Work / daily activity: mostly sitting, lightly active, moderately
    active, very active.
-   Typical steps, if known.
-   Training days per week.
-   Training experience: beginner, intermediate, advanced.
-   Available equipment: full gym, dumbbells, resistance bands,
    bodyweight, home equipment.
-   Session duration: 20, 30, 45, 60, 90 minutes.
-   Preferred training days and rest days.
-   Exercise limitations or movements the user wants to avoid. Do not
    ask for detailed diagnoses.

### Step 4 --- Food preferences

-   Dietary pattern: vegetarian, vegan, eggetarian, pescatarian,
    omnivore, other.
-   Food allergies and intolerances (free text plus common options).
-   Foods avoided / disliked.
-   Cuisine preferences (e.g. Indian, South Indian, North Indian,
    Mediterranean, mixed).
-   Meal count and preferred meal times.
-   Cooking ability: no cooking, basic, comfortable.
-   Budget: economical, moderate, flexible.
-   Food availability: home-cooked, hostel, office, restaurant, mixed.
-   Optional fasting schedule. Do not assume fasting is appropriate.

**Allergy safety:** Allergens must be treated as hard exclusions, not
soft preferences. Show cross-contamination warnings where relevant. If
ingredient data is uncertain, do not claim a meal is allergy-safe.

### Step 5 --- Sleep, hydration and stress routine

-   Typical bedtime and wake time.
-   Average sleep duration.
-   Sleep quality self-rating.
-   Daily water intake estimate.
-   Typical caffeine timing (optional).
-   Self-rated stress: low / moderate / high.
-   Preferred reminder times.
-   Optional mood/energy rating.

Stress and mood logs are sensitive. Explain why the app asks, make them
optional, and never use them for advertising.

### Step 6 --- Safety screening

Ask a short, respectful safety screen before generating a plan: - Are
you under 18? - Are you pregnant, breastfeeding or trying to conceive?
(If applicable; do not generate a weight-loss plan.) - Have you been
advised by a healthcare professional to follow a specific diet or
exercise restriction? - Do you have a history of an eating disorder or
are you currently receiving treatment for one? (Optional and handled
sensitively.) - Do you have a health condition or medication that may
affect diet, exercise, hydration or heart rate? (Optional; do not
request unnecessary details.)

If a user indicates a condition, medication, pregnancy, eating-disorder
risk or medical restriction, avoid personalised clinical advice. Provide
a neutral message recommending clinician guidance and allow basic habit
logging where appropriate. Do not attempt to diagnose or infer the
condition.

## 8. Personalised calculations engine

All formulas must be implemented as pure functions with unit tests and
explanatory labels. Store formula name/version and inputs used for each
calculation so estimates can be reproduced.

### 8.1 BMI

Metric formula:

`BMI = weight_kg / (height_m * height_m)`

Display BMI as a rough population-level screening measure only. Do not
use it alone to assess health, body fat or athletic status. Avoid
judgemental labels.

### 8.2 Basal metabolic rate (BMR)

If the user opts into a sex-specific Mifflin--St Jeor estimate:

-   Common male equation:
    `BMR = 10 * weight_kg + 6.25 * height_cm - 5 * age_years + 5`
-   Common female equation:
    `BMR = 10 * weight_kg + 6.25 * height_cm - 5 * age_years - 161`

If the user prefers not to provide the equation input, do not guess.
Offer a broad estimate range, manual target entry or an explanation that
the estimate is less precise.

Label BMR as an estimate, not a measured metabolic rate.

### 8.3 Total daily energy expenditure (TDEE)

Estimate TDEE using BMR multiplied by an activity factor, but clearly
explain that activity multipliers are rough approximations. Suggested
initial factors may be configurable:

-   Mostly sitting: 1.2
-   Light activity: 1.375
-   Moderate activity: 1.55
-   High activity: 1.725
-   Very high activity: 1.9

Do not present the result as exact. Improve estimates over time using at
least 2--3 weeks of weight trend and logged intake, if the user has
sufficient data.

### 8.4 Calorie target

-   Maintenance: estimated TDEE.
-   Fat loss: use a modest deficit, generally around 10--15% initially,
    subject to safety checks.
-   Muscle gain: use maintenance or a small surplus, commonly around
    5--10%, depending on training experience and user preference.
-   Recomposition: begin near maintenance or a small deficit depending
    on body composition, training history and progress.
-   Maintenance goal: start near estimated TDEE.

Never prescribe extremely low calorie targets. Implement configurable
minimum safety thresholds and block unsafe targets pending professional
guidance. Do not set a target below estimated BMR as a universal rule;
instead use a conservative safety policy, context checks and clinician
escalation. Do not promise a specific rate of weight loss.

### 8.5 Macronutrients

Provide editable ranges, not rigid medical prescriptions.

-   Protein for healthy exercising adults: typically 1.4--2.0 g/kg/day;
    for resistance training and body recomposition, a practical default
    range is 1.6--2.2 g/kg/day where appropriate.
-   Fat: generally 20--35% of energy.
-   Carbohydrates: allocate remaining calories after protein and fat.
-   Fibre: show a general age/sex-appropriate public-health target where
    data is available; otherwise provide a simple "include fibre-rich
    foods at meals" goal.
-   Show grams and calories, and ensure totals reconcile within rounding
    tolerance.

If a user has kidney disease, a medically prescribed diet, pregnancy or
other relevant condition, do not apply high-protein targets without
clinician approval.

### 8.6 Hydration

Do not claim one universal water target is right for everyone. Provide a
configurable baseline suggestion and adjust reminders based on user
preference, climate/activity context and clinician advice. Avoid
excessive intake prompts. Do not advise forced water consumption or
rapid water loading. Let the user log water in ml, litres, cups or
ounces.

### 8.7 Weight trend

Use a 7-day rolling average when sufficient weigh-ins exist. Explain
daily fluctuations due to fluid, food, bowel contents and menstrual
cycle (where relevant). Avoid reacting to one weigh-in. Let users
disable weight tracking.

### 8.8 Progress projections

Do not generate exact future body-fat or weight predictions. Show trend
ranges only when enough data exists, and label them as estimates. Never
promise visible abs, a particular body shape or a guaranteed timeline.

## 9. Daily dashboard

The dashboard is the core screen. It should answer: "What should I do
today, and how am I progressing?"

### Required dashboard modules

1.  Greeting and date.
2.  Today's goal summary.
3.  Calories and macros (only if user enables food/calorie tracking).
4.  Water progress.
5.  Sleep duration and quality.
6.  Today's workout or rest-day recommendation.
7.  Steps / movement (manual entry in MVP).
8.  Stress and mood check-in (optional).
9.  Habit checklist.
10. Weekly progress snapshot.
11. Quick actions: Log meal, Add water, Log workout, Log sleep, Check
    in.

Use progress bars and simple charts, but do not make the screen visually
overwhelming. Do not show red warning states for ordinary missed goals.
Use neutral, supportive copy.

### Dashboard example

-   Protein: 92 / 150 g
-   Water: 1.4 / 2.5 L (personal target)
-   Sleep: 6 h 50 min
-   Movement: 6,200 steps
-   Workout: Upper body --- planned
-   Stress: Moderate (optional check-in)
-   Habit: 3 of 5 completed

All numbers must be derived from saved entries and the user's current
settings, not hardcoded demo values.

## 10. Food and meal planning module

### MVP capabilities

-   Generate a 7-day meal plan using a curated, editable food catalogue.
-   Let users swap meals and ingredients.
-   Show portion sizes and approximate calories/macros where reliable
    data exists.
-   Support local cuisine and vegetarian/non-vegetarian preferences.
-   Create a grocery list from selected meals.
-   Allow manual food logging and custom meals.
-   Save favourite meals.
-   Show allergen flags and ingredient lists.

### Food data model

Each food item should include: - Name and local/common name. - Food
category. - Serving quantity and unit. - Calories, protein,
carbohydrate, fat and fibre per defined quantity. - Data source and
source date. - Allergens / possible cross-contact note. - Preparation
method if it changes nutrition materially. - Region / cuisine tags. -
Whether values are measured, sourced or estimated.

Do not invent precise nutrient values. If no reliable nutrition data
exists, label the value unavailable or approximate. Avoid using
AI-generated numbers as authoritative nutrition facts.

### Meal plan generation rules

1.  Apply hard exclusions for allergies.
2.  Apply dietary pattern and disliked-food preferences.
3.  Match approximate calorie and macro targets without pretending to
    hit them exactly.
4.  Prioritise affordable, accessible ingredients.
5.  Offer variety across the week.
6.  Include vegetarian protein alternatives.
7.  Allow user to edit portions and meal timing.
8.  Never label a plan "perfect" or medically appropriate.

### Example Indian food catalogue categories

-   Protein: eggs, chicken, fish, milk, curd, paneer, tofu, soy chunks,
    dal, chickpeas, kidney beans.
-   Carbohydrates: rice, idli, dosa, oats, roti, millets, potatoes,
    fruits.
-   Vegetables: leafy greens, carrots, beans, gourds, tomatoes, seasonal
    vegetables.
-   Fats: nuts, seeds, groundnut, olive or other cooking oils.
-   Convenient options: plain curd, roasted chana, fruit, packaged foods
    with verified labels.

### Food logging UX

Offer: - Search food. - Choose serving size. - Add to
breakfast/lunch/snack/dinner. - Save meal. - Edit or delete entry. -
View daily totals.

Do not require photo recognition in MVP. If added later, show that
image-based portion and nutrition estimates can be inaccurate and
require user confirmation.

## 11. Workout planning and training tracker

### Plan generation inputs

-   Goal.
-   Training experience.
-   Days per week.
-   Session length.
-   Equipment.
-   Movement preferences and limitations.
-   Muscle groups / activity preferences.
-   Recent training history.

### Workout plan features

-   2--6 day templates depending on experience and recovery.
-   Exercise name, instructions, sets, rep range, rest time and target
    effort (RIR/RPE).
-   Warm-up guidance.
-   Exercise alternatives based on equipment.
-   Ability to reorder, replace or skip exercises.
-   Log actual weight, reps and sets.
-   Personal records and training history.
-   Weekly volume by muscle group for experienced users.
-   Rest days and deload guidance.

### Training safety

-   Beginners should receive simple full-body plans and conservative
    volume.
-   Do not prescribe maximal lifts or forced reps to beginners.
-   Explain pain versus normal effort; advise stopping an exercise if
    sharp pain, dizziness, chest pain or unusual breathlessness occurs.
-   For concerning symptoms, advise urgent medical care as appropriate.
-   Do not recommend training through injury.
-   Do not claim exercise plans are suitable for a medical condition.

### Progression logic

Use double progression: 1. Assign a rep range, e.g. 8--12. 2. User
increases reps while maintaining good form. 3. Once all prescribed sets
reach the top of the range, suggest a small load increase. 4. If
performance falls repeatedly, review sleep, nutrition, fatigue and
exercise selection. 5. Never automatically increase load without user
confirmation.

## 12. Sleep tracker

### MVP logging

-   Bedtime.
-   Wake time.
-   Estimated total sleep duration.
-   Number of awakenings (optional).
-   Sleep quality rating (1--5).
-   Notes (optional).

### Sleep insights

-   Weekly average duration.
-   Bedtime consistency.
-   User-defined sleep goal progress.
-   Gentle suggestions: consistent wake time, wind-down routine, reduce
    late caffeine if relevant, comfortable sleep environment.

Do not diagnose insomnia, sleep apnoea or other sleep disorders. If
users report persistent severe sleep difficulty, loud snoring with
gasping, or significant daytime sleepiness, suggest discussing it with a
healthcare professional.

Do not claim phone-based sleep tracking is clinically accurate. Wearable
integrations are future scope and require explicit permissions.

## 13. Water tracker

### Features

-   One-tap add: 150 ml, 250 ml, 500 ml, custom.
-   Edit and delete logs.
-   Daily total and configurable goal.
-   Reminder schedule.
-   Weekly average.
-   Units: ml, litres, cups, ounces.
-   Optional beverage type, but do not treat all drinks as nutritionally
    identical.

Avoid aggressive reminders and unsafe water goals. Let users turn
reminders off. Explain that hydration needs vary with heat, exercise,
diet, health and medical advice.

## 14. Stress, mood and recovery tracker

### Daily optional check-in

-   Stress: low / moderate / high or 1--5.
-   Mood: optional 1--5.
-   Energy: optional 1--5.
-   Recovery: fresh / okay / tired.
-   Notes: optional private text.

### Insights

-   Show correlations descriptively, not causally. Example: "On days you
    logged shorter sleep, you also reported lower energy."
-   Do not infer mental-health diagnoses.
-   Do not generate crisis counselling as a substitute for professional
    help.
-   If a user expresses immediate danger or self-harm intent in free
    text, show a supportive emergency-support message with locally
    appropriate crisis resources where verified. Do not rely solely on
    AI.
-   Never use stress/mood logs for advertising or profiling.

## 15. Habit and reminder engine

Allow users to create habits such as: - Protein with meals. - Eat
vegetables / fruit. - Walk break. - Stretch or mobility. - Take a
planned rest day. - Start wind-down routine. - Prepare meals.

Reminder requirements: - User chooses time, days and channel. - Quiet
hours. - Snooze and dismiss. - Easy disable. - No repeated nagging after
dismissal. - Do not send health-sensitive notification text on a lock
screen by default.

MVP may use in-app reminders and browser notifications only if
permission is explicitly granted. Email, SMS and push notifications are
future scope unless actually configured.

## 16. Progress and analytics

Provide weekly and monthly views for: - Weight trend (optional). - Waist
measurement (optional). - Workout consistency. - Strength progression. -
Average protein / calorie intake (if logged). - Water intake. - Sleep
duration. - Steps / movement. - Stress and energy check-ins.

Use simple line charts and summary cards. Show missing data honestly. Do
not interpolate missing values as if measured. Allow users to hide any
metric.

### Progress photo privacy

If photo uploads are implemented: - Make them private by default. -
Store in a private bucket with short-lived signed URLs. - Never use
photos for model training. - Provide permanent deletion. - Do not
perform body-fat estimation or sensitive body analysis in MVP.

## 17. AI personal coach

AI should be an optional assistant, not the source of truth for
calculations or medical guidance.

### Appropriate AI tasks

-   Explain the user's plan in plain language.
-   Suggest meal swaps from the verified food catalogue.
-   Suggest exercise alternatives from the approved exercise library.
-   Summarise weekly adherence.
-   Offer small, achievable habit suggestions.
-   Answer general fitness and nutrition education questions using
    curated content.

### AI must not

-   Diagnose illness or injury.
-   Prescribe drugs, hormones, steroids or SARMs.
-   Recommend unsafe calorie restriction, dehydration or extreme
    exercise.
-   Claim to measure testosterone, androgen receptor levels, body fat or
    metabolic rate from chat.
-   Invent food nutrition facts, research citations or medical claims.
-   Override allergy exclusions or clinician instructions.
-   Make guarantees about results.

### AI response format

When generating a plan or recommendation, return structured data: -
`summary` - `recommendations` - `assumptions` - `safety_notes` -
`source_ids` (when using curated educational content) -
`needs_user_confirmation`

Validate the response against a schema. If invalid, retry once or show a
safe fallback. Never directly execute AI-generated SQL or code. AI may
select only from approved catalogue IDs for foods and exercises.

### Suggested system instruction for the in-app coach

"You are a supportive general fitness and wellness education assistant.
You are not a doctor, dietitian or therapist. Use the user's confirmed
profile and approved application data. Be conservative, non-judgemental
and transparent about uncertainty. Never diagnose, prescribe medication,
recommend performance-enhancing drugs, or encourage extreme dieting,
dehydration or unsafe exercise. Respect allergies and restrictions as
hard constraints. Do not invent nutrition data or citations. If a
question involves a medical condition, pregnancy, medication, injury,
eating disorder, hormone treatment or concerning symptoms, recommend
qualified professional guidance and avoid personalised clinical
instructions. Offer practical, achievable options and explain
assumptions."

## 18. Androgen and hormone education section

The product may include an educational page explaining: - Androgens such
as testosterone and DHT. - Androgen receptors and their role in cellular
signalling. - The relationship between resistance training, muscle
adaptation and normal hormone function. - The importance of sleep,
adequate energy intake and general health.

Strict limits: - Do not claim users can reliably increase androgen
receptor count through a specific food, supplement or exercise. - Do not
calculate or estimate testosterone from profile data. - Do not claim a
workout or meal plan increases testosterone unless supported by
appropriate evidence and carefully qualified. - Do not sell testosterone
boosters or recommend SARMs/steroids. - Explain that hormone testing and
treatment decisions belong with qualified clinicians. - If users report
symptoms, suggest medical assessment rather than self-treatment.

## 19. Notifications and engagement

Use helpful, user-configurable prompts: - "Would you like to log your
water?" - "Your planned workout is ready." - "Would a short wind-down
routine help tonight?"

Avoid: - "You failed your goal." - "You must burn off what you ate." -
Shame, guilt or body-negative language. - Punitive streak resets. -
Excessive notifications.

## 20. Admin and content management

A basic admin-only area should allow authorised staff to: - Add/edit
food catalogue items. - Add/edit exercise catalogue items. - Manage
educational content and references. - Mark content as reviewed, with
reviewer and review date. - Disable incorrect or outdated content. -
View aggregate operational metrics without exposing individual health
logs by default.

Use role-based access control. Never rely on hiding an admin link as
security.

------------------------------------------------------------------------

# PART C --- UX AND VISUAL DESIGN

## 21. Design direction

Create a premium, calm, modern wellness product. It should feel
trustworthy and motivating, not like a medical hospital portal or an
aggressive bodybuilding supplement site.

### Visual style

-   Clean light theme as default, optional dark theme.
-   Neutral background, strong readable text and one restrained accent
    colour.
-   Rounded cards with consistent spacing.
-   Clear charts and progress indicators.
-   Friendly illustrations only where useful.
-   Avoid excessive gradients, neon colours and crowded dashboards.
-   Use consistent iconography.
-   Use responsive navigation: bottom navigation on mobile, sidebar/top
    navigation on desktop.

### Suggested navigation

1.  Home
2.  Plan
3.  Track
4.  Progress
5.  Profile

### Required screens

1.  Landing page.
2.  Sign up / login.
3.  Onboarding steps.
4.  Goal and target confirmation.
5.  Dashboard.
6.  Meal plan calendar.
7.  Food search and food log.
8.  Workout calendar.
9.  Workout session logger.
10. Sleep log.
11. Water log.
12. Stress / mood check-in.
13. Progress charts.
14. AI coach.
15. Profile and preferences.
16. Privacy, export and delete account.
17. Admin content management (restricted).

### UX requirements

-   Every form has inline validation and helpful error text.
-   Preserve progress if onboarding is interrupted.
-   Show a review screen before saving generated targets.
-   Provide empty states with a useful next action.
-   Support keyboard navigation and visible focus.
-   Use semantic headings and labels.
-   Respect reduced-motion preferences.
-   Ensure touch targets are comfortable on mobile.
-   Avoid horizontal scrolling on standard phone widths.
-   Do not use colour alone to convey status.

------------------------------------------------------------------------

# PART D --- DATA MODEL AND SECURITY

## 22. Suggested database schema

Use PostgreSQL/Supabase. Use UUID primary keys, UTC timestamps,
created/updated timestamps and foreign keys. Adapt names as needed, but
preserve ownership and security.

### `profiles`

-   `id` UUID, references auth user.
-   `display_name`
-   `date_of_birth` or age band where possible.
-   `height_cm`
-   `preferred_units`
-   `region`
-   `dietary_pattern`
-   `activity_level`
-   `training_experience`
-   `primary_goal`
-   `created_at`
-   `updated_at`

Avoid storing date of birth if age is sufficient for the feature. If DOB
is collected, explain why and protect it.

### `body_metrics`

-   `id`
-   `user_id`
-   `recorded_at`
-   `weight_kg`
-   `waist_cm` nullable
-   `notes` nullable

### `user_preferences`

-   `user_id`
-   `food_preferences` JSONB
-   `allergens` JSONB
-   `disliked_foods` JSONB
-   `equipment` JSONB
-   `training_days` JSONB
-   `session_duration_minutes`
-   `reminder_preferences` JSONB
-   `privacy_preferences` JSONB

### `targets`

-   `id`
-   `user_id`
-   `effective_from`
-   `calorie_target`
-   `protein_g`
-   `carbs_g`
-   `fat_g`
-   `water_ml`
-   `sleep_minutes`
-   `calculation_method`
-   `calculation_version`
-   `assumptions` JSONB
-   `user_confirmed_at`

### `food_catalog`

-   `id`
-   `name`
-   `alternate_names` JSONB
-   `region_tags` JSONB
-   `serving_quantity`
-   `serving_unit`
-   `calories_kcal`
-   `protein_g`
-   `carbs_g`
-   `fat_g`
-   `fibre_g`
-   `allergens` JSONB
-   `source_name`
-   `source_url`
-   `source_reviewed_at`
-   `is_active`

### `meal_logs`

-   `id`
-   `user_id`
-   `logged_at`
-   `meal_type`
-   `food_catalog_id` nullable
-   `custom_food_name` nullable
-   `quantity`
-   `unit`
-   `nutrition_snapshot` JSONB
-   `notes`

Store a snapshot so historical logs do not change if catalogue values
are updated.

### `meal_plans`

-   `id`
-   `user_id`
-   `start_date`
-   `end_date`
-   `plan_data` JSONB
-   `created_at`
-   `user_approved_at`

### `exercise_catalog`

-   `id`
-   `name`
-   `muscle_groups` JSONB
-   `equipment`
-   `difficulty`
-   `instructions`
-   `safety_notes`
-   `alternatives` JSONB
-   `is_active`

### `workout_plans`

-   `id`
-   `user_id`
-   `name`
-   `schedule_data` JSONB
-   `created_at`
-   `user_approved_at`

### `workout_logs`

-   `id`
-   `user_id`
-   `exercise_catalog_id` nullable
-   `workout_date`
-   `sets_data` JSONB
-   `duration_minutes`
-   `effort_rating`
-   `notes`

### `water_logs`

-   `id`
-   `user_id`
-   `logged_at`
-   `amount_ml`
-   `beverage_type` nullable

### `sleep_logs`

-   `id`
-   `user_id`
-   `sleep_start`
-   `wake_time`
-   `duration_minutes`
-   `quality_rating`
-   `notes`

### `wellness_checkins`

-   `id`
-   `user_id`
-   `recorded_at`
-   `stress_rating` nullable
-   `mood_rating` nullable
-   `energy_rating` nullable
-   `recovery_rating` nullable
-   `notes` nullable

### `habit_definitions`

-   `id`
-   `user_id`
-   `name`
-   `schedule_data`
-   `is_active`

### `habit_logs`

-   `id`
-   `user_id`
-   `habit_id`
-   `completed_at`
-   `status`

### `content_sources`

-   `id`
-   `title`
-   `publisher`
-   `url`
-   `published_or_updated_at`
-   `reviewed_at`
-   `reviewer`
-   `claim_scope`
-   `is_active`

### `audit_events`

-   `id`
-   `user_id`
-   `event_type`
-   `created_at`
-   `metadata` JSONB (avoid logging sensitive content)

## 23. Security requirements

-   Enable Row Level Security on every table containing user data.
-   Policies must ensure users can only read/write their own rows.
-   Admin access must use verified server-side roles.
-   Use private storage buckets for any uploaded photos.
-   Encrypt data in transit and use platform encryption at rest.
-   Never log passwords, tokens, full health notes or unnecessary
    personal data.
-   Use secure authentication and rate limiting.
-   Protect against SQL injection, XSS, CSRF and insecure direct object
    references.
-   Validate file type and size for uploads.
-   Add account export and deletion workflows.
-   Define retention rules and delete unnecessary data.
-   Do not sell personal health/wellness data or use it for targeted
    advertising.
-   Do not send sensitive wellness data to third-party AI services
    without clear disclosure, consent and an appropriate data-processing
    arrangement.
-   Keep API keys in server-side environment variables.
-   Provide a privacy policy and terms placeholder for legal review
    before public launch.

------------------------------------------------------------------------

# PART E --- API AND APPLICATION LOGIC

## 24. Suggested application services

Keep these as independent modules:

-   `profileService`: create/update profile and preferences.
-   `calculationService`: BMI, BMR, TDEE and macro estimates.
-   `planService`: generate and save user-approved plans.
-   `foodService`: search catalogue, calculate logged meal totals.
-   `workoutService`: plan sessions and save set logs.
-   `waterService`: add/edit daily hydration logs.
-   `sleepService`: calculate duration and trends.
-   `wellnessService`: save optional check-ins.
-   `progressService`: weekly aggregates and chart data.
-   `notificationService`: user-configured reminders.
-   `aiCoachService`: safe, schema-validated AI requests.
-   `privacyService`: export and deletion requests.

### Example endpoints (adapt to framework)

-   `GET /api/profile`
-   `PATCH /api/profile`
-   `POST /api/onboarding/complete`
-   `GET /api/dashboard?date=YYYY-MM-DD`
-   `GET /api/targets`
-   `POST /api/targets/confirm`
-   `GET /api/foods?query=...`
-   `POST /api/meal-logs`
-   `PATCH /api/meal-logs/:id`
-   `DELETE /api/meal-logs/:id`
-   `GET /api/meal-plan`
-   `POST /api/meal-plan/generate`
-   `POST /api/meal-plan/approve`
-   `GET /api/workout-plan`
-   `POST /api/workout-logs`
-   `POST /api/water-logs`
-   `POST /api/sleep-logs`
-   `POST /api/wellness-checkins`
-   `GET /api/progress/weekly`
-   `POST /api/coach/message`
-   `POST /api/account/export`
-   `DELETE /api/account`

Protect every endpoint with authentication, authorisation, validation
and rate limits where appropriate.

## 25. Dashboard aggregation rules

For the selected local date: - Sum meal log nutrition snapshots. - Sum
water logs. - Calculate sleep duration from the sleep interval, handling
midnight correctly. - Aggregate workout logs. - Count completed
habits. - Retrieve the latest optional wellness check-in. - Compare
values with the currently active, user-confirmed targets.

Store timestamps in UTC; render in the user's chosen timezone. Avoid
assuming the server timezone is the user's timezone.

------------------------------------------------------------------------

# PART F --- MVP DELIVERY PLAN

## 26. Build in phases

Do not attempt every feature in one generation pass. Implement and test
each milestone before moving on.

### Phase 0 --- Repository and architecture inspection

-   Inspect files and existing stack.
-   Identify what already works.
-   Propose architecture and data model.
-   Create a short implementation plan.
-   Do not overwrite existing work without explaining why.

**Deliverable:** Architecture summary, folder structure and milestone
checklist.

### Phase 1 --- UI shell and onboarding

-   Landing page.
-   Authentication.
-   Responsive navigation.
-   Multi-step onboarding.
-   Form validation.
-   Profile persistence.
-   Target confirmation.

**Acceptance:** A new user can sign up, complete onboarding, refresh the
page and see their saved profile.

### Phase 2 --- Calculation engine

-   BMI, BMR, TDEE and macro estimates.
-   Units conversion.
-   Safety checks.
-   Editable targets.
-   Unit tests for formula boundaries and invalid inputs.

**Acceptance:** Calculations are reproducible, explained and never use
hardcoded sample profile values.

### Phase 3 --- Daily dashboard and trackers

-   Dashboard.
-   Water logger.
-   Sleep logger.
-   Stress/mood optional check-in.
-   Habit tracker.
-   Weight and waist logging.
-   Data persistence and charts.

**Acceptance:** Logs survive refresh and dashboard values update
correctly.

### Phase 4 --- Food and meal planning

-   Curated food catalogue.
-   Search and food logging.
-   Meal plan generation from catalogue.
-   Meal swaps.
-   Grocery list.
-   Allergen exclusions.

**Acceptance:** No meal violating a declared allergen is suggested.
Nutrition totals use catalogue values and serving quantities.

### Phase 5 --- Workout planner

-   Exercise library.
-   Personalised templates.
-   Workout logging.
-   Progression suggestions.
-   Exercise alternatives.

**Acceptance:** User can complete a session and see the logged sets in
history.

### Phase 6 --- AI coach (optional)

-   Add server-side AI integration.
-   Structured response validation.
-   Safety rules and refusal/fallback behaviour.
-   Curated source retrieval.
-   Rate limits and cost controls.

**Acceptance:** AI cannot override allergies, generate medical diagnoses
or write directly to user records without confirmation.

### Phase 7 --- QA, privacy and deployment

-   End-to-end tests.
-   Security review.
-   RLS verification.
-   Export/delete flows.
-   Accessibility review.
-   Performance and mobile checks.
-   Deployment documentation.

**Acceptance:** Critical user flows work on mobile and desktop; no
secrets are exposed; data isolation is tested.

------------------------------------------------------------------------

# PART G --- TEST PLAN AND ACCEPTANCE CRITERIA

## 27. Functional test cases

### Onboarding

-   Required fields are validated.
-   Invalid height, weight and age are rejected.
-   Unit conversion is correct.
-   User can skip optional questions.
-   User can resume interrupted onboarding.
-   Minor users are not given adult plans.
-   Allergy entries persist correctly.

### Calculations

-   Formula outputs match independently calculated test fixtures.
-   Missing sex-equation input does not silently default to male or
    female.
-   Metric and imperial conversions are correct.
-   Macro totals reconcile within a small rounding tolerance.
-   Unsafe or implausible targets are blocked or routed to a safe
    fallback.
-   Estimate labels and assumptions are visible.

### Food

-   Search works with common and alternate names.
-   Serving-size changes update totals.
-   Edit/delete works.
-   Allergens are hard exclusions.
-   Missing nutrition data is not fabricated.
-   Historical snapshots remain stable.

### Workouts

-   Plan reflects available equipment and days.
-   User can replace exercises.
-   Sets, reps and weights save.
-   Progression suggestion requires confirmation.
-   Rest days are supported.

### Trackers

-   Water totals add correctly.
-   Sleep duration handles crossing midnight.
-   Timezone boundaries are handled.
-   Optional check-ins can be skipped.
-   User can edit/delete entries.

### Security and privacy

-   User A cannot read or update User B's data.
-   Unauthenticated users cannot access private endpoints.
-   Admin functions are protected.
-   Export contains only the requesting user's data.
-   Deletion removes or schedules removal of all applicable personal
    records.
-   Secrets do not appear in client bundles or logs.

## 28. Definition of done

A feature is not complete merely because it looks correct. It must: -
Work end-to-end. - Persist data correctly. - Have validation and error
states. - Be responsive. - Meet accessibility basics. - Have relevant
tests. - Respect access control. - Be documented. - Avoid fake buttons
and placeholder actions.

------------------------------------------------------------------------

# PART H --- ANALYTICS, BUSINESS MODEL AND FUTURE ROADMAP

## 29. Product analytics

Collect privacy-conscious product events, not unnecessary health
details: - onboarding started/completed - plan viewed/approved - meal
logged - workout completed - water logged - sleep logged - weekly report
viewed - reminder enabled/disabled

Do not send weight, stress notes, food diaries, medical details or
photos to general analytics tools.

Useful product metrics: - onboarding completion rate - weekly active
users - weekly plan engagement - tracker retention - workout completion
rate - 4-week retention - user-reported usefulness

Do not optimise for compulsive engagement or daily app opens at the
expense of user wellbeing.

## 30. Possible business model (future)

Keep the MVP free or use a small private beta. Validate retention and
usefulness before monetisation.

Potential future tiers: - Free: profile, basic targets, manual tracking
and basic plans. - Plus: advanced meal planning, workout progression and
deeper trends. - Coach: optional human professional support, only after
credential verification and operational safeguards.

Do not sell supplements, hormone products or unverified health claims as
part of the core product.

## 31. Future features

Only after the MVP is stable: - Health Connect / Apple Health
integrations with explicit permissions. - Wearable data imports. -
Barcode scanning with verified food data. - Food photo-assisted logging
with user confirmation. - Regional language support. - Verified
dietitian / trainer workflows. - Grocery integrations. - Calendar
integration for workout scheduling. - Advanced strength analytics. -
Subscription and billing. - Coach portal.

------------------------------------------------------------------------

# PART I --- FOUNDER INSTRUCTIONS FOR ANTIGRAVITY

## 32. How to work with me

I am a non-technical founder. Follow these instructions:

1.  Explain technical decisions in plain English.
2.  Do not overwhelm me with jargon.
3.  Work milestone by milestone.
4.  Before each milestone, state what you will build and which files you
    expect to change.
5.  After each milestone, run the app and relevant tests.
6.  Report what works, what remains incomplete and any decisions I need
    to make.
7.  Never claim a feature is complete unless it has been implemented and
    tested.
8.  Do not silently remove or replace existing features.
9.  Prefer free or low-cost services for the MVP.
10. Ask me only when a decision materially affects product direction,
    safety, cost or data handling. Otherwise choose a sensible default
    and document it.

## 33. First task --- do this before coding

Start by: 1. Inspecting the current repository and environment. 2.
Identifying the existing framework, database and deployment setup. 3.
Listing existing files and functionality relevant to this product. 4.
Proposing a simple architecture and folder structure. 5. Creating a
milestone plan with risks and dependencies. 6. Identifying required API
keys and services, without asking me to paste secrets into chat. 7.
Recommending the smallest usable MVP.

Then begin Phase 1. Do not build all phases at once.

## 34. First usable MVP scope

The first public-testable release must include:

-   Landing page and authentication.
-   Adult user onboarding.
-   Profile and preferences.
-   Goal selection.
-   Transparent calorie and macro estimates with editable targets.
-   Daily dashboard.
-   Manual food logging from a small curated catalogue.
-   Basic meal suggestions.
-   3--5 day workout plans and manual workout logging.
-   Water tracker.
-   Sleep tracker.
-   Optional stress/mood check-in.
-   Weekly progress view.
-   Privacy settings and account deletion.

AI coach, wearable integration, food photo recognition, social features
and paid subscriptions are not required for the first release.

------------------------------------------------------------------------

# PART J --- REFERENCE AND EVIDENCE POLICY

## 35. Recommended evidence sources to review

Use current versions of these sources when writing educational content
and reviewing calculation assumptions. Verify the current publication
and recommendations before citing them in the application.

-   World Health Organization (WHO): physical activity and sedentary
    behaviour guidance --- https://www.who.int/
-   WHO: healthy diet guidance ---
    https://www.who.int/news-room/fact-sheets/detail/healthy-diet
-   International Society of Sports Nutrition (ISSN): position stands
    and peer-reviewed sports nutrition publications ---
    https://www.sportsnutritionsociety.org/
-   American College of Sports Medicine (ACSM): resistance training and
    exercise guidance --- https://www.acsm.org/
-   National Institutes of Health Office of Dietary Supplements:
    supplement fact sheets --- https://ods.od.nih.gov/
-   USDA FoodData Central: food composition data ---
    https://fdc.nal.usda.gov/
-   Indian Council of Medical Research / National Institute of
    Nutrition: Indian dietary guidance and food composition resources
    --- https://www.icmr.gov.in/ and https://www.nin.res.in/
-   National Institute of Nutrition, India: Indian Food Composition
    Tables and dietary guidance where available ---
    https://www.nin.res.in/
-   Supabase documentation: authentication, database and Row Level
    Security --- https://supabase.com/docs
-   Next.js documentation --- https://nextjs.org/docs
-   OWASP Application Security Verification Standard ---
    https://owasp.org/www-project-application-security-verification-standard/

Do not copy copyrighted material wholesale. Summarise in original
language, link to the source, record the date reviewed and have health
content reviewed by a suitably qualified professional before public
release.

------------------------------------------------------------------------

# FINAL BUILD INSTRUCTION

Build this as a real, secure, responsive application with a polished
mobile-first experience. Prioritise the smallest end-to-end usable MVP,
correct calculations, data privacy, safe personalisation and reliable
tracking.

Do not generate a static prototype and call it complete. Inspect the
project, make a plan, implement in milestones, run tests, fix issues and
provide a clear final report explaining: - What is implemented. - What
has been tested. - What is still mocked or incomplete. - Which
environment variables are required. - How to run locally. - How to
deploy. - What needs professional health-content or legal review before
launch.

The application must remain useful even if no AI API is configured.

---

# PART K — GLOBAL PRODUCT DESIGN BENCHMARK, PREMIUM UX AND FREE-FIRST ENGINEERING ADDENDUM

**This addendum extends and takes priority over earlier generic UI, infrastructure and implementation suggestions where they conflict.** It does not authorise copying another company's interface, assets, code or branding. Study public product experiences and implement original work.

## 36. Product ambition

Build a globally credible, premium-feeling fitness and wellness product. It must feel carefully designed, fast, welcoming and trustworthy on modern Android phones, iPhones, tablets and desktop browsers.

The design target is not “make it look fancy”. The target is:
- A user understands what to do next within seconds.
- Common actions take one or two taps.
- The app feels responsive even on mid-range Android devices and slower networks.
- Visual hierarchy makes important information obvious.
- Personalisation is useful, explainable and never overwhelming.
- Every feature is coherent with one design system.
- The product remains useful without an AI provider or paid API.

Use award-winning products as research references, not templates to clone. Do a short design-research phase before coding.

## 37. Product and UX benchmark research

Before implementing the main UI, inspect the following public products and official guidance. Use their public websites, app-store listings, screenshots, product documentation and publicly accessible demos. Do not bypass paywalls, scrape private APIs or copy proprietary assets.

### A. Award-winning and platform-quality references

1. **Apple Design Awards 2025**
   - Official winners and finalists: https://developer.apple.com/design/awards/2025/
   - Study the award criteria: Delight and Fun, Innovation, Interaction, Inclusivity, Social Impact, Visuals and Graphics.
   - Study Train Fitness for low-friction workout logging, motion-aware interaction and inclusive workout experiences.
   - Study Evolve for supportive tone, approachable self-care, journaling and breathing experiences.
   - Study Mela for focused cooking mode, ingredient presentation, timers and context-aware controls.
   - Study CapWords for making a complex interaction understandable and delightful.
   - Extract general design principles only; do not copy their screens or assets.

2. **Google Play Best of 2025**
   - Official editorial collection: https://play.google.com/store/editorial?id=mc_games_apps_cmp_bestof2025_fcp
   - Google announcement: https://blog.google/products-and-platforms/platforms/google-play/best-apps-games-2025/
   - Review the award categories and high-quality Android app patterns. Identify platform-native interaction expectations, adaptive layouts and onboarding quality.

3. **Apple Human Interface Guidelines**
   - https://developer.apple.com/design/human-interface-guidelines/
   - Follow principles of clarity, deference, depth, agency, accessibility, platform familiarity, consistency and user control.
   - Respect iOS safe areas, Dynamic Type, VoiceOver, system sheets, haptics and native navigation conventions when building a native iOS client.

4. **Material Design 3**
   - https://m3.material.io/
   - Study Android navigation, responsive/adaptive layouts, touch targets, typography, colour roles, motion, accessibility, dynamic colour and component states.
   - Make Android feel at home rather than simply porting an iOS design.

### B. Nutrition, calorie and coaching products

1. **MacroFactor** — https://macrofactorapp.com/ and https://macrofactor.com/macrofactor/
   - Study fast food logging, recent/favourite foods, nutrition detail, weekly check-ins, weight trends, adaptive expenditure estimation and coaching that does not interrupt the user unnecessarily.
   - Its official documentation describes weekly check-ins and recommendations for adjusting targets: https://help.macrofactorapp.com/en/articles/247-introduction-to-check-ins-and-coaching-modules
   - Do not claim our MVP has an adaptive metabolism algorithm until it is implemented, validated and tested.

2. **Cronometer** — https://cronometer.com/
   - Study nutrient detail, micronutrient visualisation, data transparency, food diary, custom foods and source quality.
   - Prioritise trustworthy food data over a huge but unreliable database.

3. **Lose It!** — https://www.loseit.com/
   - Study fast meal logging, recent foods, saved meals, barcode/photo/voice input patterns and easy serving-size editing.
   - Public support reference for food logging: https://loseit.zendesk.com/hc/en-us/articles/49210381551380-How-to-Log-Food-in-Lose-It
   - Barcode, photo and voice features are later-phase features; do not fake them in the MVP.

4. **MyFitnessPal** — https://www.myfitnesspal.com/
   - Study broad food logging, recipe/meal workflows, search and integrations.
   - Evaluate database quality and friction points independently; do not assume a large database is automatically accurate.

5. **Lifesum** — https://lifesum.com/
   - Study onboarding, food education, meal planning, visual food presentation and habit guidance.

6. **Apple Health / Google Health Connect**
   - Study the user's mental model for health data permissions, source attribution, data access and control.
   - Do not request all permissions at onboarding. Ask only when the user enables a feature that needs the permission.

### C. Research deliverable before coding

Create `docs/design-research.md` containing:
- Product name and URL reviewed.
- Date reviewed.
- Screens or flows reviewed (only publicly available).
- What works well and why.
- Friction or accessibility issues observed.
- Transferable design principle.
- What we will implement differently.
- Source URL.
- A prioritised feature/design comparison matrix.

Create `docs/design-decisions.md` with the final decisions. Never write “inspired by Apple” as a substitute for actual design work. Every design choice must connect to a user need.

## 38. Original design system

Create a cohesive design system before building feature screens.

### Visual direction

Aim for a refined, modern wellness aesthetic:
- Calm, premium, optimistic and data-informed.
- A light theme and a carefully designed dark theme.
- Warm neutral surfaces, strong text contrast and one distinctive brand accent.
- A restrained secondary colour for positive progress.
- Use semantic colours for warning/error/success, never colour alone.
- High-quality typography with clear number styling.
- Generous but efficient spacing.
- Simple line icons with consistent stroke weight.
- Carefully composed charts and subtle depth.
- Avoid generic gradients on every card, excessive glassmorphism, neon dashboards and decorative clutter.

Do not choose final brand colours by guesswork. Create 2–3 visual directions in a design prototype, compare readability and accessibility, then select one consistent system.

### Design tokens

Create central tokens for:
- Colour roles: background, surface, elevated surface, text, muted text, border, primary, secondary, success, warning, danger.
- Typography: display, heading, body, label, caption, numeric/metric.
- Spacing scale.
- Corner radii.
- Elevation/shadows.
- Icon sizes.
- Animation durations/easing.
- Responsive breakpoints.
- Chart typography and gridlines.

Use semantic tokens, not hardcoded colours sprinkled throughout components. Support dark mode without duplicating every component.

### Component library

Build reusable components:
- Primary, secondary, tertiary and destructive buttons.
- Icon buttons with accessible labels.
- Text fields, numeric fields, selectors and segmented controls.
- Bottom sheets/dialogs.
- Navigation bar and desktop sidebar.
- Cards and metric cards.
- Progress rings/bars.
- Food rows and meal cards.
- Exercise rows and workout set editor.
- Water quick-add controls.
- Sleep summary.
- Charts and legends.
- Date selector.
- Empty, loading, error and offline states.
- Toasts and confirmation messages.
- Skeleton loading components.

Each component must include default, hover/focus, pressed, disabled, loading, error and selected states as relevant. Do not create multiple inconsistent versions of the same component.

## 39. Interaction and experience requirements

### Onboarding
- Use a short, progressive flow with visible progress.
- Ask only what is needed at that step.
- Explain why a sensitive field is requested.
- Support “skip”, “not sure” and back navigation where safe.
- Autosave progress.
- Show a final review screen before generating targets.
- Never surprise the user with a large, unexplained calorie restriction.

### Dashboard
- The first screen should prioritise today's next useful action.
- Use a clear hierarchy: daily overview, next action, progress, then secondary insights.
- Use one or two primary actions, not a grid of 15 equally important buttons.
- Make it easy to log water, meals and workouts with one or two taps.
- Allow the user to customise dashboard cards.
- Avoid guilt-inducing red progress bars for missed goals.

### Food logging
- Search should prioritise recent foods, favourites and frequent meals.
- Let users repeat yesterday's meal or copy a previous meal.
- Serving size and unit should be editable before saving.
- Show the nutrition source and uncertainty.
- Support manual entry when search fails.
- Provide a quick-add flow that does not require navigating through multiple screens.
- Design barcode/photo/voice as progressive enhancements only after a reliable manual logging experience exists.

### Workout logging
- Keep the active workout screen readable at arm's length.
- Make set completion, reps, weight and rest timer controls large and easy to tap.
- Persist the workout session if the app is backgrounded.
- Use haptics only where useful and supported.
- Provide an undo/edit action.
- Do not require a user to type long notes between sets.

### Sleep and hydration
- Make logging low effort.
- Let users edit mistakes.
- Reminders are optional and adjustable.
- Do not use streak loss, shame or excessive push notifications.

### Motion and micro-interactions
- Use subtle transitions for state changes, progress updates and navigation.
- Use animation to communicate cause and effect, not as decoration.
- Respect `prefers-reduced-motion` on web and the platform's reduced-motion accessibility setting in native apps.
- Avoid looping animation on dashboard cards.
- Do not delay core actions for animations.
- Test on low-end devices and reduce expensive blur, parallax and large animated charts.

### Accessibility acceptance criteria
- WCAG 2.2 AA target for web UI.
- Keyboard-operable navigation and forms.
- Visible focus states.
- Semantic HTML and correct labels.
- Accessible names for icon-only buttons.
- Text resizing without clipping.
- Sufficient contrast.
- Screen-reader announcements for saved logs and important errors.
- Do not communicate progress by colour alone.
- Touch targets should meet platform recommendations; aim for approximately 44×44 CSS px on web where practical.
- Test with VoiceOver and TalkBack when native builds are available.

## 40. Technology choice: inspect first, then choose the lowest-cost viable stack

Do not blindly change the current repository. First identify whether it is already Next.js, React, Flutter, Expo or another stack.

### Preferred free-first architecture for a web-first MVP

If the current project is empty and the objective is a global web application / installable PWA:

- Frontend: React + TypeScript + Vite.
- Routing: React Router or TanStack Router; choose one.
- Styling: Tailwind CSS.
- UI primitives: shadcn/ui with Radix UI (web) or another accessible headless library.
- Icons: Lucide.
- Motion: Motion for React, only where useful.
- Forms: React Hook Form + Zod.
- Server state: TanStack Query where asynchronous server state warrants it.
- Charts: Recharts or another lightweight accessible chart option.
- Backend: Supabase Auth + PostgreSQL + Row Level Security.
- Hosting: Cloudflare Pages for the frontend, using the free `pages.dev` subdomain initially.
- Source control: GitHub.
- PWA: manifest, service worker and install prompt, with safe offline behaviour.

This is a recommendation for a web-first product, not a requirement to rewrite a functioning Flutter/Expo application. If the current repo is already Flutter, assess whether keeping Flutter is cheaper and more reliable.

### If a true native iOS and Android app becomes necessary

Consider Expo + React Native + TypeScript:
- Expo Router for navigation.
- React Native Reanimated for motion.
- NativeWind only if it materially improves developer velocity.
- Expo SecureStore for sensitive local session material.
- SQLite for local-first logs and offline use.
- Platform-specific native components where they improve the experience.
- HealthKit and Health Connect only in a later phase with explicit user permission.

A web PWA is not identical to a native app. Do not claim native HealthKit/Health Connect, background tracking, widgets or app-store distribution from a PWA.

### Architecture decision record

Before installing dependencies, create `docs/architecture-decision-record.md` comparing:
- Current repository stack.
- React/Vite PWA.
- Next.js.
- Expo/React Native.
- Flutter (if already present).

Compare build complexity, free deployment compatibility, offline support, native capabilities, maintenance burden, performance and future migration cost. Recommend one stack and explain why. Avoid maintaining two clients in the MVP.

## 41. Open-source repositories and packages to evaluate

Use open-source code to accelerate development, but review license, activity, dependencies, security and compatibility before adding it. Do not install everything listed. Select only what solves an actual requirement.

### UI and design system

1. shadcn/ui — https://github.com/shadcn-ui/ui
   - Accessible, composable React components; copy components into the project and customise them.
   - Use as a foundation, not as the complete product design.

2. Radix UI — https://github.com/radix-ui/primitives
   - Accessible low-level interaction primitives for web.

3. Lucide — https://github.com/lucide-icons/lucide
   - Consistent open-source icons.

4. Motion — https://github.com/motiondivision/motion
   - Use for restrained transitions and micro-interactions.

5. Recharts — https://github.com/recharts/recharts
   - React chart components. Verify accessibility and mobile behaviour for each chart.

6. React Hook Form — https://github.com/react-hook-form/react-hook-form
   - Efficient forms with minimal unnecessary rendering.

7. Zod — https://github.com/colinhacks/zod
   - Runtime schema validation and typed form/API data.

8. TanStack Query — https://github.com/TanStack/query
   - Server-state fetching, caching and invalidation when needed.

9. Storybook — https://github.com/storybookjs/storybook
   - Optional component workbench for documenting and reviewing reusable UI. Do not add if it creates more overhead than value in the MVP.

10. Playwright — https://github.com/microsoft/playwright
    - Browser-based end-to-end tests.

### Fitness product research / codebase references

1. Skulpt — https://github.com/skulptapp/skulpt
   - Open-source local-first workout tracker built with React Native, Expo and SQLite.
   - Review its offline-first workout logging, exercise history and native platform ideas.
   - Repository license is GPL-3.0. Do not copy or integrate code into a proprietary/commercial codebase without understanding GPL obligations and obtaining appropriate legal advice. It may be used as a reference.

2. wger Flutter app — https://github.com/wger-project/flutter
   - Review workout, exercise, weight and diet tracking concepts.
   - Check the repository's current license and the main wger backend/API license before reusing code or data.

3. Health Track — https://github.com/codemate0/healthtrack
   - Review local-first nutrition, hydration, activity and mood tracking.
   - Check the exact repository license, maintenance status and dependency safety before reuse.

4. FitTrack v4 — https://github.com/sahand-git/fit_track_v4
   - Review the feature architecture for meals, macros, hydration, workouts and offline-first behaviour.
   - Verify license, code quality, secrets handling and whether it is maintained before reuse.

5. MacroTrack — https://github.com/EcSky19/Fitness_App
   - Review local-first nutrition and tracking patterns.
   - Verify license and audit AI/photo integrations before reuse.

### Dependency selection rules

For every dependency:
- Confirm official repository and package name.
- Confirm current maintenance/activity.
- Confirm license and commercial-use obligations.
- Review open issues and security advisories.
- Avoid archived, abandoned or suspicious packages.
- Prefer a small dependency set.
- Pin compatible versions via lockfile.
- Do not install multiple libraries that solve the same problem.
- Do not add an animation or chart library just because it is fashionable.
- Record decisions in `docs/dependencies.md`.

Do not download a whole app repository and merge it blindly. Reuse small, understood components only when the license permits. If a reference uses GPL-3.0, treat it as a reference-only option unless the project's licensing strategy is deliberately compatible.

## 42. Free-first hosting and infrastructure strategy

The founder wants to spend ₹0 initially. Design for this goal, but be honest: free tiers have quotas, eligibility rules, inactivity pauses, usage caps and terms that can change. “Free forever” must never be promised.

### Recommended initial arrangement

| Layer | Recommended option | Initial cost target | Important limitation |
|---|---|---:|---|
| Source control | GitHub Free | ₹0 | Public/private repo feature limits can change |
| Frontend hosting | Cloudflare Pages Free | ₹0 | Free quotas and platform rules apply |
| Preview / project URL | `project-name.pages.dev` | ₹0 | Platform subdomain, not a branded domain |
| Authentication | Supabase Auth Free | ₹0 | Quotas and email delivery constraints apply |
| Database | Supabase Postgres Free | ₹0 | Free project can pause after inactivity; limited storage and no automatic backups on Free |
| File storage | Supabase Storage Free or avoid uploads initially | ₹0 | Storage and egress quotas apply |
| Backend functions | Supabase Edge Functions or Cloudflare Workers Free, only if needed | ₹0 | Execution/request quotas apply |
| Analytics | Privacy-friendly self-hosted or free-tier option only after review | ₹0 target | Avoid sending sensitive health data |
| Error monitoring | Open-source local logs initially; evaluate free tier later | ₹0 target | Do not leak personal data in logs |
| Domain | Use provider subdomain initially | ₹0 | A custom `.com` / `.in` domain generally costs money |
| Email | Supabase's default auth email for development only | ₹0 target | Not suitable for dependable production email at scale; custom SMTP may cost money |
| AI | No AI dependency for core MVP; optional local/rule-based fallback | ₹0 | Hosted AI APIs usually have usage charges or changing free credits |

Official references to verify at implementation time:
- Cloudflare Pages limits: https://developers.cloudflare.com/pages/platform/limits/
- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Supabase pricing: https://supabase.com/pricing
- Vercel Hobby plan: https://vercel.com/docs/plans/hobby
- GitHub: https://github.com/pricing

### Important hosting decision

Prefer Cloudflare Pages for a free public web MVP, subject to checking current terms and quotas. Vercel Hobby is documented as intended for personal, non-commercial use, so do not assume it is the correct free plan for a commercial business. If the app requires server-side rendering or complex server logic, evaluate Cloudflare Workers/Pages compatibility and deployment complexity before selecting the stack.

For the simplest architecture, use a static React/Vite frontend and Supabase's managed APIs. Keep privileged operations server-side. Do not put secrets in frontend environment variables.

### Custom domain reality

A custom domain is generally not free. Do not waste time hunting unreliable “free domain” offers. Launch first on a provider subdomain. Buy a custom domain only after validating the product and when the founder approves the expense.

### Free-tier safety controls

- Set usage alerts where the provider offers them.
- Avoid enabling paid services or billing upgrades without explicit founder approval.
- Do not attach a payment card unless necessary and approved.
- Keep database queries efficient.
- Paginate long histories.
- Compress images and avoid storing large media in the MVP.
- Use a small curated food/exercise catalogue.
- Cache public, non-personal content.
- Avoid unnecessary cron jobs and background workers.
- Set request limits and rate limits.
- Keep AI features disabled unless a free/local provider is explicitly configured.
- Provide a clear warning before a service approaches a quota.
- Maintain exportable backups. Supabase Free does not include automatic backups; plan a manual export process and explain its limitations.
- Never use a free-tier database as the only copy of irreplaceable production health data.

### Deployment target

The first public beta should run at a provider subdomain, e.g. `your-app.pages.dev`, with:
- HTTPS.
- Supabase Auth.
- PostgreSQL with RLS.
- No paid APIs.
- No AI dependency for core functionality.
- No custom domain required.
- A PWA install experience where supported.

## 43. Security architecture: correct cryptography, not “SHA-256 everywhere”

Security must be designed correctly. Do not implement cryptography by guessing.

### Passwords and authentication

- Prefer Supabase Auth or another established authentication provider.
- Do not store plaintext passwords.
- Do not implement password storage yourself if using managed authentication.
- If the application ever owns password hashing, use Argon2id with unique random salts and parameters benchmarked for the server. scrypt is a fallback; bcrypt is a legacy-compatible option.
- **Do not use plain SHA-256 for password hashing.** SHA-256 is a fast general-purpose hash and is unsuitable for password storage because it enables rapid guessing.
- Do not invent a custom hash-and-salt scheme.
- Use secure password reset and email verification flows.
- Support MFA where available.
- Use secure session handling and rotate/revoke sessions appropriately.

Reference: OWASP Password Storage Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html

### Data protection

- HTTPS/TLS for all network traffic.
- Rely on reputable managed provider encryption at rest, and verify provider documentation.
- Use application-level encryption only for specific fields where the threat model justifies it; manage keys outside the database and never hardcode them.
- SHA-256 may be used for file integrity checks or content fingerprints, not as a substitute for encryption or password hashing.
- Use secure random identifiers and tokens.
- Never store access tokens or API secrets in source control.
- Keep secrets server-side.
- Use least-privilege service roles.
- Enable Row Level Security for every user-owned table.
- Test that User A cannot access User B's data.
- Validate all data on the server.
- Protect against SQL injection, XSS, CSRF, insecure direct object references and broken access control.
- Use secure headers and a restrictive Content Security Policy appropriate to the app.
- Apply rate limits to authentication, AI and public endpoints.
- Avoid logging food diaries, stress notes, weight, health conditions or credentials.
- Keep audit logs minimal and free of sensitive payloads.
- Make export and deletion workflows work end-to-end.
- Do not send personal wellness data to an AI vendor without clear disclosure, explicit user choice and a suitable data-processing/privacy review.

### Security standards and checklists

- OWASP Application Security Verification Standard: https://owasp.org/www-project-application-security-verification-standard/
- OWASP Cheat Sheet Series: https://cheatsheetseries.owasp.org/
- Supabase Row Level Security guidance: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase Auth documentation: https://supabase.com/docs/guides/auth

Create `docs/security-threat-model.md` and document:
- Assets and sensitive data.
- Trust boundaries.
- Threat actors and likely attacks.
- Access-control design.
- Key management.
- Data retention/deletion.
- Logging policy.
- Security tests.
- Known limitations of free hosting.

Do not claim “military-grade security”, “unhackable” or certifications that have not been independently achieved.

## 44. Token and AI-development cost optimisation

The founder uses an AI coding environment and wants to minimise token usage, tool calls and unnecessary code generation.

### Antigravity operating instructions

- Read the master PRD and this addendum once at the beginning of the project.
- Create a concise `AGENTS.md` or equivalent project instruction file containing architecture, coding conventions, design rules, security rules and current milestone.
- Create `docs/implementation-status.md` and update it after every milestone.
- Do not repeatedly paste the full PRD into every task.
- Refer to exact sections and files rather than restating the whole specification.
- Before editing, inspect only the files relevant to the task.
- Search for existing components before creating new ones.
- Reuse existing design tokens and components.
- Avoid rewriting working files without a clear reason.
- Make small, focused changes.
- Do not generate multiple alternative implementations unless asked.
- Avoid excessive explanatory comments and duplicate documentation.
- Use typed interfaces and shared schemas to prevent repeated rework.
- Run targeted tests first; run the full suite at milestone boundaries.
- Summarise changed files, test results and remaining issues concisely.
- Do not spend tokens generating decorative copy, large mock datasets or unused screens.
- Do not create fake features or placeholder buttons.
- Use deterministic calculations in code rather than asking an LLM to do arithmetic.
- Use rule-based meal/workout recommendations for MVP wherever possible.
- Do not call a hosted LLM for every dashboard render.
- Cache only non-sensitive, reusable outputs where appropriate.
- Never cache one user's private data in a shared public cache.
- Use structured AI output and small context windows.
- Retrieve only the relevant profile fields and current logs for an AI task.
- Redact unnecessary personal information before sending context to a model.
- Add request limits and a graceful no-AI mode.
- Track approximate AI usage/cost if a provider is added.

### Context files to create

- `AGENTS.md` — concise instructions for the coding agent.
- `docs/design-research.md` — benchmark findings.
- `docs/design-decisions.md` — design system and UX decisions.
- `docs/architecture-decision-record.md` — stack choice and rationale.
- `docs/dependencies.md` — dependencies, versions, licenses and purpose.
- `docs/security-threat-model.md` — security controls and risks.
- `docs/implementation-status.md` — completed, in progress and blocked work.
- `docs/free-tier-budget.md` — services, quotas, limits and cost exposure.
- `docs/testing-checklist.md` — repeatable QA checklist.

## 45. Performance and reliability targets

Set measurable targets and test them:
- Fast first meaningful render on a mid-range Android device and average mobile network.
- Avoid large JavaScript bundles; split routes and lazy-load secondary modules.
- Compress and resize images.
- Avoid loading chart libraries on screens that do not use charts.
- Keep dashboard queries bounded and indexed.
- Use optimistic UI only where rollback is safe.
- Persist critical logs reliably and show clear save status.
- Support intermittent connectivity for core logging where feasible.
- Use local caching carefully and reconcile conflicts predictably.
- Avoid duplicate writes when a user taps twice.
- Show a retry path for network failures.
- Do not lose an active workout when the app is backgrounded or refreshed.

Use Lighthouse or equivalent web audits for performance, accessibility, SEO and best practices. Test real mobile viewport sizes, not only desktop emulation.

## 46. Global readiness

Design the data model and UI for international users:
- Localised date, time, number and unit formatting.
- Metric and imperial units.
- Timezone-aware logs.
- Multi-currency only if pricing is introduced later.
- Food catalogue supports region, language, alternate names and source.
- Internationalisation-ready string files; do not hardcode text throughout components.
- Right-to-left layout capability for future languages.
- Avoid country-specific medical claims.
- Make privacy, consent, account export and deletion accessible.
- Support low-bandwidth users.
- Avoid relying on a single country's food catalogue or assumptions.

## 47. New implementation order

The earlier MVP phases remain, but use this stricter order:

**Milestone 0 — Inspect and research**
- Inspect current repo.
- Review benchmark apps and platform guidelines.
- Create design research and architecture decision documents.
- Check licenses and free-tier constraints.
- Do not install dependencies yet.

**Milestone 1 — Design prototype and design system**
- Create a polished, clickable prototype of onboarding, dashboard, food log and workout logger.
- Establish tokens, typography, components, navigation and responsive layouts.
- Test usability with realistic sample tasks.
- Do not connect AI or build all backend features yet.

**Milestone 2 — Technical foundation**
- Install only approved dependencies.
- Configure authentication, database, RLS, environment variables and migrations.
- Add tests and deployment preview.
- Verify data isolation.

**Milestone 3 — Core daily experience**
- Onboarding, calculations, dashboard, food logging, water, sleep and workout logging.
- Persist data.
- Test on mobile and desktop.

**Milestone 4 — Personalisation**
- Meal plans, workout plans, progress insights and weekly check-in logic.
- Make all assumptions transparent.
- User confirms any target changes.

**Milestone 5 — AI and optional advanced features**
- AI coach only after core app is stable.
- Food photo, barcode, voice and wearables only after separate feasibility, privacy, cost and accuracy reviews.

**Milestone 6 — Release readiness**
- Accessibility, performance, security, privacy, data export/deletion, error handling and deployment checks.
- Publish the beta on a free provider subdomain.
- Do not enable paid resources without explicit approval.

## 48. Mandatory Antigravity instruction: research, decide, then implement

Paste the following instruction into Antigravity after adding this updated document to the repository:

> Read `personalised_fitness_wellness_app_antigravity_prd.md` completely, including the Global Product Design Benchmark, Premium UX and Free-First Engineering Addendum.
>
> I want a globally competitive, premium-quality fitness and wellness application. Do not build a generic dashboard or a basic calorie calculator. First inspect the existing repository and identify the actual framework, current components, database, hosting and working features.
>
> **Research before implementation:** Review the Apple Design Awards 2025 winners/finalists, Google Play Best of 2025, Apple Human Interface Guidelines, Material Design 3, MacroFactor, Cronometer, Lose It!, MyFitnessPal and Lifesum. Review the open-source repositories and libraries listed in the PRD. Record findings in `docs/design-research.md`, with URLs, date reviewed, transferable design principles and what we will implement differently. Do not copy proprietary interfaces, assets or code.
>
> **Create an original premium design system:** Build a mobile-first responsive experience with excellent typography, spacing, visual hierarchy, clear navigation, accessible controls, polished charts, subtle motion, useful micro-interactions, dark/light themes and platform-appropriate behaviour. Prioritise fast food logging, one-tap hydration, easy workout set logging and a calm daily dashboard. Meet WCAG 2.2 AA as the web accessibility target. Respect reduced-motion preferences.
>
> **Inspect and select the technology:** Do not blindly change the existing stack. If the repository is empty and a web-first PWA is appropriate, evaluate React + TypeScript + Vite + Tailwind + shadcn/ui/Radix + Lucide + Supabase + Cloudflare Pages. If an existing Flutter or Expo project is already working, evaluate keeping it. Document the decision before installing packages.
>
> **Use open-source dependencies selectively:** Review package maintenance, license, security and compatibility. Use only the smallest necessary dependency set. Do not merge entire GitHub apps. Check GPL-3.0 obligations before reusing code from repositories such as Skulpt. Record dependencies and licenses in `docs/dependencies.md`.
>
> **Keep the initial operating cost at ₹0:** Prefer GitHub Free, Cloudflare Pages Free and Supabase Free, with the provider's free subdomain. Do not buy a domain, use paid APIs, activate paid plans, add billing or use services that can create unexpected charges without my explicit approval. Be honest about free-tier quotas, inactivity pauses, backup limitations and provider terms. A custom domain is not assumed to be free. The MVP must work without any paid AI API.
>
> **Implement security correctly:** Use managed authentication where possible, Supabase RLS on every user-owned table, HTTPS, server-side secrets, validation, rate limiting, secure headers, export/deletion and cross-user access tests. Never use plain SHA-256 for password storage. If password hashing is ever managed by our own server, prefer properly configured Argon2id. SHA-256 is for integrity fingerprints, not password protection. Follow OWASP guidance and create a threat model.
>
> **Optimise AI coding tokens and cost:** Read the PRD once, create a concise `AGENTS.md`, refer to exact sections instead of repeatedly copying the full document, inspect only relevant files, reuse components, make small changes, avoid redundant explanations and run targeted tests. Do not call AI for deterministic calculations. Do not use an LLM on every dashboard load. Keep the core app functional without AI.
>
> **Work in milestones:** First inspect and research; second create the design prototype and design system; third build the technical foundation; fourth implement core tracking; fifth add personalisation; sixth consider AI and advanced features; seventh complete security, accessibility, performance and release checks. Do not attempt the entire product in one uncontrolled generation.
>
> Before each milestone, tell me what you plan to change. After each milestone, run the app and tests, report what is genuinely working, what remains incomplete and any cost or security risk. Do not claim a feature is complete until it is implemented and tested. Start with repository inspection and research; do not install packages or rewrite the project before the architecture and design decisions are documented.

## 49. Release gate: do not launch until all are true

- [ ] Design research and architecture decisions are documented.
- [ ] The app has an original, consistent design system.
- [ ] Core flows work on a real mobile viewport.
- [ ] Food, workout, water and sleep logs persist correctly.
- [ ] No fake buttons or simulated integrations are presented as real.
- [ ] Allergies and safety rules are respected.
- [ ] Authentication and RLS have been tested.
- [ ] No secrets are exposed in the browser or repository.
- [ ] Account export and deletion work.
- [ ] Accessibility and reduced-motion checks pass.
- [ ] Performance is acceptable on a mid-range Android device.
- [ ] Free-tier limits and backup risks are documented.
- [ ] No paid service has been activated without approval.
- [ ] AI can be disabled without breaking the app.
- [ ] Privacy policy, terms and health disclaimers are ready for professional review.

**Final product standard:** The app should feel simple on the surface and sophisticated underneath. Every screen should earn its place. The user should be able to understand their day, log an action quickly, and receive useful guidance without being overwhelmed. Build for trust, consistency, accessibility and long-term usefulness—not visual gimmicks or feature count.

---

# PART L — INTELLIGENT PERSONALISATION AND ADAPTIVE WORKOUT RECOMMENDATION ENGINE

**This section is mandatory. It expands the earlier workout planner and AI coach requirements. If a previous section describes a generic workout template, this section defines how the final personalised recommendation system must work.**

## 50. Core principle: no one-size-fits-all workouts

The application must never give two users the same workout merely because they selected the same goal or train the same number of days.

A 40-year-old woman weighing 65 kg and a 25-year-old man weighing 75 kg may have different:
- Training histories and strength levels.
- Goals and exercise preferences.
- Injury histories and movement limitations.
- Available equipment and training time.
- Weekly training loads.
- Sleep, stress and recovery patterns.
- Exercise tolerance and progression rates.

The application must not assume that age or sex alone determines ability, recovery or workout selection. A trained 40-year-old may be more capable than a novice 25-year-old. Personalisation must use the user's actual training history, capacity, preferences and feedback.

The system must produce an individualised plan, explain why it selected that plan, and adapt it as new information becomes available.

## 51. Recommendation architecture: rules engine first, AI second

Do not let a general-purpose LLM invent a workout from scratch.

Use a hybrid architecture:

1. **Validated user profile:** confirmed details and preferences.
2. **Exercise and workout catalogue:** curated, reviewed exercise data.
3. **Deterministic safety and eligibility rules:** exclude unsuitable movements and unsafe loads.
4. **Training programme engine:** selects weekly structure, muscle groups, sets, rep ranges and recovery.
5. **Daily readiness/adaptation engine:** adjusts today's planned session using recent data.
6. **AI explanation layer:** explains the recommendation in friendly language and offers catalogue-approved alternatives.
7. **User confirmation:** user reviews and starts the session.
8. **Feedback loop:** actual performance, soreness and completion data inform future recommendations.

**The LLM is not the authority for exercise safety, calculations, recovery thresholds or medical decisions.** Those must be controlled by deterministic, tested application logic. The LLM may explain or rephrase approved results, but it must not override them.

### System flow

`User profile + goals + preferences`
→ `Training history and recent logs`
→ `Safety and eligibility checks`
→ `Weekly programme engine`
→ `Daily readiness assessment`
→ `Workout selection and dose adjustment`
→ `AI explanation`
→ `User approval`
→ `Workout log and feedback`
→ `Next recommendation`

## 52. User information required for workout personalisation

Collect information progressively. Do not force every user to complete a long medical questionnaire. Explain each question and make sensitive questions optional unless needed for a safe feature.

### 52.1 Core profile

- Age or age band; MVP is for adults aged 18+.
- Height and weight (optional for exercise selection; useful for some broader estimates, not a direct measure of strength).
- Sex-related information only where a specific calculation or user-selected health feature needs it; explain why.
- Preferred name and pronouns (optional).
- Country, timezone and measurement units.
- Main goal: muscle growth, strength, general fitness, endurance, mobility, fat loss/recomposition or maintenance.

Do not use sex or gender as a substitute for measuring ability. Do not infer gender identity from a physiological field.

### 52.2 Training background

- Training experience: beginner, returning after a break, intermediate or advanced.
- Months/years of consistent training (optional).
- Training frequency over the last 4–8 weeks.
- Familiarity with common exercises.
- Current programme, if any.
- Exercises performed recently.
- Recent sets, repetitions, loads and perceived effort.
- Recent personal records only if the user knows them; do not require one-rep max testing.

### 52.3 Goals and preferences

- Primary goal and optional secondary goal.
- Preferred activities: gym strength training, bodyweight, cardio, running, cycling, yoga, mobility, sport or mixed.
- Desired training days.
- Preferred session length.
- Preferred rest days.
- Preferred muscle groups or exercises.
- Exercises disliked or avoided.
- Training location and equipment available.

### 52.4 Equipment

Represent equipment in a structured catalogue:
- Full commercial gym.
- Home gym.
- Dumbbells and adjustable dumbbells.
- Barbells and plates.
- Bench.
- Cable machine.
- Resistance bands.
- Kettlebells.
- Pull-up bar.
- Cardio equipment.
- Bodyweight only.
- Other user-entered equipment.

Only recommend exercises that can be performed with the user's available equipment, or clearly label an alternative that requires additional equipment.

### 52.5 Movement limitations and safety

Ask whether the user has:
- A current injury or movement restriction.
- Pain during particular movements.
- A clinician-imposed exercise restriction.
- A recent operation or medical event affecting exercise.
- A condition or medication that may affect exercise tolerance (optional).

Do not ask the user to disclose unnecessary diagnoses. Do not infer a diagnosis from a limitation.

If a user reports chest pain, fainting, severe breathlessness, sudden neurological symptoms or other potentially serious symptoms during exercise, stop the workout flow and show appropriate urgent medical guidance. If pain is sharp, worsening or changes movement, advise stopping the provoking exercise and seeking qualified assessment.

For pregnancy, postpartum recovery, known cardiovascular conditions, significant injuries or clinician-imposed restrictions, do not generate a high-intensity or rehabilitation programme. Offer general low-risk logging and recommend qualified professional guidance.

### 52.6 Recovery and readiness inputs

Collect only what is useful:
- Sleep duration last night.
- Sleep quality self-rating.
- General energy rating.
- Muscle soreness by body region.
- Perceived fatigue.
- Stress rating (optional).
- Recent workout intensity and volume.
- Whether the user feels ready to train.
- Optional resting heart rate or wearable data only when the user explicitly connects a supported source.

Do not pretend self-reported readiness is a clinical measurement. Do not treat a wearable metric as a diagnosis.

### 52.7 Optional reproductive-health context

Only offer this to users who choose to provide it. Explain privacy and allow the feature to be disabled.

Optional context may include:
- Menstrual-cycle symptoms that the user says affect training.
- Pregnancy or postpartum status, where relevant.
- Perimenopause/menopause-related symptoms that the user chooses to report.

Rules:
- Never assume that every woman menstruates.
- Never infer cycle phase from age, sex or weight.
- Never automatically reduce training intensity based on a calendar prediction.
- Do not claim cycle-synchronised training is necessary or superior for everyone.
- Use the user's reported symptoms and preferences, not stereotypes.
- Do not make fertility or reproductive-health diagnoses.
- Treat this data as highly sensitive, collect minimally, keep it private and make deletion easy.

## 53. Workout recommendation engine

### 53.1 Exercise catalogue schema

Each exercise must have structured metadata:

- Unique exercise ID.
- Exercise name and common aliases.
- Primary muscle groups.
- Secondary muscle groups.
- Movement pattern: squat, hinge, push, pull, carry, lunge, rotation, locomotion, core or mobility.
- Equipment required.
- Skill/technical complexity.
- Beginner suitability.
- Instructions and setup.
- Common technique errors.
- Approved regressions and progressions.
- Substitution exercises.
- Range of motion considerations.
- Contraindication/limitation tags reviewed by a qualified professional.
- Exercise media reference, with usage rights.
- Content source and reviewer.
- Last reviewed date.
- Active/disabled status.

Do not use an LLM to invent a new exercise ID or claim an exercise has been clinically cleared. Only catalogue entries approved by the content process can be selected.

### 53.2 Weekly programme construction

Build the weekly programme before selecting today's exact session.

The programme engine must:
1. Identify the user's goal.
2. Determine the user's current training level.
3. Check available days and session duration.
4. Check equipment and exercise preferences.
5. Check safety exclusions.
6. Review recent training history.
7. Distribute muscle groups and movement patterns across the week.
8. Schedule rest or lower-load days.
9. Set an initial, conservative training volume.
10. Allow user edits and confirmation.

Possible programme templates are starting structures, not automatic prescriptions:
- Beginner: 2–3 full-body sessions.
- Intermediate: 3–4 sessions, such as upper/lower or full-body.
- Experienced: 4–5 sessions, such as upper/lower or push/pull/legs adapted to recovery and schedule.
- Limited time: 2–3 efficient full-body sessions.
- Daily activity preference: mix resistance training, low-intensity cardio, mobility and recovery rather than hard resistance training every day.

Never infer training level solely from age, weight or appearance.

### 53.3 Training dose

For each exercise, the programme engine selects:
- Number of working sets.
- Rep range.
- Target effort (RIR or RPE).
- Rest period.
- Exercise order.
- Progression rule.
- Optional warm-up guidance.

Use conservative defaults and adjust according to training experience and logged response. Do not prescribe maximal attempts or forced reps as a default.

A useful initial rule is to keep most working sets around 1–3 repetitions in reserve for users who understand the concept, while beginners may start farther from failure. These are configurable training guidelines, not universal medical rules.

The engine must account for total weekly work by muscle group and avoid adding volume merely because the user has selected more training days.

## 54. Daily readiness and recovery adaptation

A daily workout recommendation must consider both the planned programme and today's readiness.

### Inputs

- Planned workout for today.
- Recent muscle groups trained.
- Sets and effort over the previous sessions.
- Recent weekly training volume.
- Sleep duration and quality.
- User-reported soreness by muscle group.
- Energy and fatigue.
- Stress check-in (if enabled).
- Pain or movement limitation.
- User's schedule and available time.
- Recent workout completion and performance.

### Output options

The system may recommend one of these outcomes:

1. **Complete planned workout:** no meaningful reason to modify it.
2. **Reduced-volume workout:** fewer sets while retaining the key movement patterns.
3. **Lower-intensity session:** reduce effort or load target; user chooses actual weight.
4. **Alternative session:** choose another approved session that fits the programme and recovery context.
5. **Active recovery:** low-intensity movement or mobility, where appropriate.
6. **Rest day:** recommend recovery when accumulated fatigue or the user's own feedback warrants it.
7. **Stop and seek professional guidance:** when concerning symptoms or restrictions are reported.

Do not force a workout because a calendar says it is a training day.

### Readiness score policy

A readiness score is optional. If implemented:
- Show the inputs and their contribution.
- Label it as a non-clinical heuristic, not a biological measurement.
- Do not infer injury risk or hormonal status.
- Do not overreact to one poor night's sleep.
- Do not use a single score as the only decision-maker.
- Provide a plain-language explanation and let users correct inaccurate inputs.

Prefer a transparent status such as “Feeling ready”, “Consider an easier session” or “Recovery may be useful” over a pseudo-scientific score such as “Recovery 87.4%”.

### Example decision rules

These are initial configurable product rules to be validated, not clinical cut-offs:
- A user reports sharp pain in a movement: exclude that movement and show a safety message; do not diagnose.
- A user reports severe or unusual symptoms: stop the exercise flow and direct them to appropriate medical care.
- A muscle group was trained hard recently and is still notably sore: avoid another hard session for that muscle group; select a different session or recovery option.
- A user slept less than usual and reports low energy: consider reducing session volume or intensity; do not automatically cancel all training.
- Repeated performance decline plus high fatigue: suggest a lighter session or rest and review the programme.
- User reports feeling normal and recent training is progressing: follow the planned session.
- User has missed sessions: do not punish them with double volume or “make-up” workouts. Resume with a sensible next session.

All thresholds must be configurable, tested and reviewed by a qualified exercise professional before release.

## 55. Progression and adaptation over time

Use logged performance, not guesses.

### Double progression

Example:
- Exercise target: 3 sets of 8–12 reps.
- User records reps and load.
- When all sets reach the top of the range with the intended effort and good technique, suggest a small load increase.
- The user confirms the load.
- If reps or performance decline repeatedly, review fatigue, sleep, technique and programme volume before suggesting a change.

### Programme review

Review every 2–4 weeks or at a user-selected interval:
- Workout consistency.
- Completed sets and reps.
- Strength trend.
- Perceived effort.
- Soreness and fatigue patterns.
- Session duration.
- Goal progress.
- User satisfaction.

Do not change the entire plan every day. Keep a stable programme long enough to learn from it, while allowing daily adjustments for readiness and schedule.

### Deload logic

A deload may be suggested when multiple indicators point to accumulated fatigue, such as:
- Repeated performance decline.
- Persistent high fatigue.
- Poor recovery reports.
- High training volume over several weeks.
- User preference for a lighter week.

Do not schedule a deload solely because a fixed number of weeks elapsed. Explain why it is suggested and let the user accept or edit it.

## 56. Personalisation example: two different users

### Example A — Woman, 40 years old, 65 kg

These are illustrative inputs only:
- Age: 40.
- Weight: 65 kg.
- Goal: general strength and fitness.
- Experience: beginner (must be confirmed).
- Equipment: full gym.
- Availability: prefers daily activity.
- No known limitation reported (must not be interpreted as proof of medical clearance).
- Sleep: 6.5 hours.
- Today's energy: moderate.
- Soreness: legs moderately sore.

Possible recommendation if those inputs are confirmed:
- Do not assume she should lift heavily every day.
- If beginner, use a conservative 2–3 day full-body resistance programme initially.
- On other days, offer comfortable walking, light cardio or mobility according to preference and ability.
- Avoid another demanding leg session while the user reports meaningful leg soreness.
- Start with manageable sets and effort, then progress from actual logged performance.
- Ask whether the plan feels appropriate and adjust from feedback.

### Example B — Man, 25 years old, 75 kg

Illustrative inputs:
- Age: 25.
- Weight: 75 kg.
- Goal: muscle growth.
- Experience: intermediate (must be confirmed).
- Equipment: full gym.
- Availability: 5 days.
- Sleep: 8 hours.
- Energy: good.
- Recent training: consistent, with no reported soreness or limitations.

Possible recommendation:
- A 4–5 day resistance programme may be suitable if supported by his training history and recovery.
- Use an appropriate split, weekly volume and exercise selection.
- Progress from his own logged strength and effort.
- Include rest or low-intensity days.

**Important:** These example recommendations differ because of the assumed training experience, goals, sleep, soreness and schedule—not simply because one user is a woman and the other is a man. If the inputs change, the plan must change.

## 57. AI workout response contract

The AI must receive a compact, relevant, privacy-minimised context object. It should not receive the entire user's diary or all historical notes.

Example input:

```json
{
  "user_profile": {
    "age": 40,
    "weight_kg": 65,
    "goal": "general_strength",
    "experience": "beginner",
    "equipment": ["dumbbells", "machines"],
    "available_minutes": 45
  },
  "today": {
    "planned_session_id": "session_03",
    "sleep_hours": 6.5,
    "energy": "moderate",
    "soreness": {
      "legs": "moderate",
      "upper_body": "low"
    },
    "pain_or_restriction": []
  },
  "recent_training": {
    "last_sessions": [
      {
        "muscle_groups": ["legs"],
        "effort": "moderate",
        "days_ago": 1
      }
    ]
  },
  "eligible_exercise_ids": [
    "exercise_101",
    "exercise_102",
    "exercise_205"
  ]
}
```

The AI must return schema-validated structured output, for example:

```json
{
  "recommendation_type": "modified_session",
  "session_title": "Upper-body strength",
  "reason": "The user's legs were trained recently and are still moderately sore.",
  "warmup_minutes": 5,
  "exercises": [
    {
      "exercise_id": "exercise_101",
      "sets": 2,
      "rep_range": "8-12",
      "target_effort": "3_RIR",
      "rest_seconds": 90
    }
  ],
  "excluded_exercise_ids": [],
  "alternatives": ["exercise_102"],
  "safety_notes": [],
  "assumptions": ["No additional movement restriction was reported."],
  "requires_user_confirmation": true
}
```

This is a structural example, not a recommendation for a real individual. The application must validate every returned exercise ID against the eligible catalogue, check all safety constraints and reject unsupported fields or invented exercises.

If the AI response fails validation:
- Do not execute it.
- Retry once with a compact error description, or use a deterministic fallback.
- Show the planned safe session or ask the user to review their inputs.
- Never display malformed or unsafe output as a valid workout.

## 58. Randomness, variety and consistency

The app must not generate random workouts without regard to user history.

Use controlled variety:
- Maintain a stable weekly programme.
- Rotate between approved exercises with the same movement pattern and suitable equipment.
- Avoid repeating a hard session for the same muscle group too soon when recovery information suggests otherwise.
- Respect user favourites and disliked exercises.
- Avoid changing exercises every session without reason.
- Do not randomly change sets, loads or intensity.
- Do not randomise around safety exclusions.

Use a deterministic selection process where possible:
- Record the chosen programme and exercise IDs.
- Record why each exercise was selected.
- Use a controlled rotation among eligible alternatives.
- Keep a stable seed or rotation index for reproducibility.
- Allow the user to request a different approved alternative.
- Ensure that refreshing the screen does not silently generate a different workout.

A “Surprise me” option may be offered only among safe, eligible alternatives and must be clearly optional. It must never override programme balance, equipment, pain restrictions or recovery logic.

## 59. Personalisation quality and fairness testing

Create test personas and automated tests. The system must demonstrate that different user contexts produce appropriately different plans.

Test at least:
1. Beginner adult with no equipment.
2. Experienced adult with full gym.
3. User returning after a long break.
4. User with low sleep and high fatigue.
5. User with muscle soreness after a recent session.
6. User who reports pain or movement limitation.
7. User who prefers daily activity but needs recovery days.
8. Older adult with limited training experience.
9. Woman who voluntarily reports cycle-related symptoms.
10. User who does not provide sex-related information.
11. User with a clinician-imposed exercise restriction.
12. User who has missed several workouts.

### Required test assertions

- Equipment constraints are always obeyed.
- Excluded movements never appear.
- The system does not prescribe a hard session for a muscle group simply because it is on a calendar when the recovery rules say to avoid it.
- User age alone does not set the training level.
- Sex alone does not determine exercise selection or volume.
- Training experience changes programme complexity and starting dose.
- Recent training changes muscle-group selection and volume.
- Low readiness can produce a sensible adjustment, not a fabricated diagnosis.
- Daily activity preference does not force daily intense resistance training.
- User can edit or reject recommendations.
- AI cannot invent exercise catalogue IDs.
- Refreshing the page does not create a random new plan.
- A deterministic fallback works when the AI provider is unavailable.

Create a test report in `docs/workout-personalisation-test-report.md`.

## 60. Workout engine observability

For each recommendation, store a minimal, privacy-conscious record:
- Recommendation ID.
- User ID.
- Programme version.
- Date and timezone.
- Input features used (avoid copying sensitive free-text notes).
- Eligible exercise IDs.
- Selected exercise IDs.
- Recommendation type.
- Rule IDs that affected selection.
- AI model/provider version if used.
- User accepted, edited or rejected.
- Outcome feedback.

Provide an explanation panel:
- “Why this workout?”
- “What changed from your plan?”
- “Which information influenced today's suggestion?”
- “Edit this workout.”
- “Choose another approved exercise.”

Do not expose internal model chain-of-thought. Show concise, user-understandable reasons based on recorded rules and data.

## 61. Professional review and validation

Before public launch:
- Have the exercise catalogue, progression rules and training templates reviewed by a qualified exercise professional.
- Have safety messages and escalation flows reviewed by an appropriate health professional.
- Review nutrition and health content with appropriately qualified professionals.
- Validate the recommendation engine against test personas and real usability sessions.
- Do not claim that the AI is clinically validated unless a suitable validation study has actually been completed.
- Do not market it as a replacement for a personal trainer, physiotherapist, doctor or dietitian.

---

# PART M — FINAL MASTER INSTRUCTIONS FOR ANTIGRAVITY

## 62. Definitive build instruction

Use this full document as the single source of truth. It includes the original product requirements, global UI/UX research, design-system requirements, open-source evaluation, free-first deployment plan, security architecture, token optimisation and the adaptive personalisation engine.

The following rules are mandatory:

1. Do not create a generic workout generator.
2. Do not use random workouts as the default.
3. Do not give every user the same plan.
4. Do not personalise using age, sex or weight alone.
5. Do not let an LLM independently decide exercise safety, medical suitability, recovery thresholds or load progression.
6. Use a deterministic, testable recommendation engine and an approved exercise catalogue.
7. Use AI to explain, summarise and propose only catalogue-approved options.
8. Personalise using training experience, goal, schedule, equipment, history, performance, sleep, soreness, energy, preferences and reported limitations.
9. Make sensitive reproductive-health context optional, private and user-controlled.
10. Treat daily training as a preference for daily movement, not permission to prescribe intense training every day.
11. Keep the plan stable enough for progression; adapt today's session when user feedback warrants it.
12. Explain why a recommendation was made and let the user change it.
13. Provide a deterministic fallback when no AI API is available.
14. Test different user personas and prove that the engine responds appropriately.
15. Keep all earlier design, accessibility, security, privacy, token optimisation and zero-cost deployment requirements.

### Required implementation deliverables

- `src/engine/workoutPlanner` (or equivalent): deterministic weekly programme generation.
- `src/engine/readiness` (or equivalent): transparent daily adjustment rules.
- `src/engine/exerciseEligibility` (or equivalent): equipment and safety filters.
- `src/engine/progression` (or equivalent): performance-based progression suggestions.
- `src/engine/recommendationExplanation` (or equivalent): plain-language reasons.
- `src/data/exercises`: reviewed exercise catalogue.
- `src/schemas/workoutRecommendation`: validated input/output schemas.
- `docs/workout-personalisation-test-report.md`.
- Unit and integration tests for all critical rules.

Names may be adapted to the selected framework, but the separation of responsibilities must remain.

### First implementation task

Do not immediately build the entire AI engine. First:
1. Inspect the repository.
2. Read all sections of this master PRD.
3. Update the architecture decision record for the chosen stack.
4. Design the user profile and workout-history data model.
5. Draw the recommendation flow.
6. Define the exercise catalogue schema.
7. Create test personas and expected outcomes.
8. Present the plan for approval.
9. Then implement the deterministic workout engine and tests.
10. Add the AI explanation layer only after the deterministic engine passes.

**Success criterion:** Two users with different goals, experience, available equipment, training history and recovery signals should receive appropriately different, explainable workout recommendations. The system should be consistent, safe within its stated scope, testable and useful even with AI disabled.
