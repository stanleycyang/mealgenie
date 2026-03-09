# 🥗 MealGenie

**AI-powered meal tracking that's 10x better than MyFitnessPal.**

Snap a photo → GPT-4o vision identifies food, calories, and nutrients → automatically logged. No barcode scanning tedium, no manual search, just instant nutrition insights.

## 📸 Features

- **Zero-friction logging** — Snap a photo, done.
- **AI food recognition** — GPT-4o vision identifies food items, portions, calories, and macros
- **Beautiful, modern UI** — Premium wellness aesthetic with dark mode
- **Smart insights** — Daily summaries, macro tracking, weekly trends
- **Goal-aware coaching** — Set targets for weight loss, muscle gain, or maintenance
- **Streak system** — Gamified consistency tracking

## 🏗️ Architecture

**Monorepo:**
- `/apps/mobile` — Expo React Native app (TypeScript)
- `/apps/api` — Next.js 15 API backend (TypeScript)
- `/supabase/migrations` — Database schema

**Stack:**
- **Mobile:** Expo SDK 52, React Native, Expo Router, TanStack Query, Zustand, NativeWind
- **API:** Next.js 15 App Router, Supabase JS v2, OpenAI SDK (GPT-4o vision)
- **Database:** Supabase (PostgreSQL with RLS)
- **AI:** OpenAI GPT-4o vision for meal analysis

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- pnpm 9+
- Supabase account
- OpenAI API key
- iOS Simulator (Mac) or Android Emulator

### 1. Clone & Install

```bash
git clone <repo-url>
cd mealgenie
pnpm install
```

### 2. Set Up Supabase

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Run the migration SQL:
   ```bash
   # Copy the contents of supabase/migrations/001_initial.sql
   # Paste into Supabase SQL Editor and run
   ```
3. Get your API keys from **Project Settings → API**

### 3. Configure Environment Variables

**API (.env.local):**
```bash
cd apps/api
cp .env.example .env.local
# Edit .env.local with your keys:
# SUPABASE_URL=https://your-project.supabase.co
# SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
# NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
# NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
# OPENAI_API_KEY=sk-your-openai-api-key
```

**Mobile (.env):**
```bash
cd apps/mobile
cp .env.example .env
# Edit .env with:
# EXPO_PUBLIC_API_URL=http://localhost:3001
# EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
# EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Run the Backend

```bash
cd apps/api
pnpm dev
# API runs on http://localhost:3001
```

### 5. Run the Mobile App

```bash
cd apps/mobile
pnpm start
# Press 'i' for iOS, 'a' for Android
```

### 6. Create an Account

1. Open the app in simulator
2. Tap "Sign up"
3. Enter email, password, and name
4. Check your email for confirmation link
5. Sign in

### 7. Snap Your First Meal!

1. Tap the **Snap** tab
2. Grant camera permissions
3. Position your meal in the scan ring
4. Tap the shutter button
5. Watch GPT-4o analyze your meal in seconds ✨

## 📦 Project Structure

```
mealgenie/
├── apps/
│   ├── api/                    # Next.js API backend
│   │   ├── app/api/
│   │   │   ├── analyze/        # POST /api/analyze - GPT-4o vision
│   │   │   ├── meals/          # GET/POST /api/meals
│   │   │   ├── goals/          # GET/PUT /api/goals
│   │   │   └── summary/        # GET /api/summary
│   │   ├── lib/
│   │   │   ├── supabase.ts     # Supabase admin client
│   │   │   ├── openai.ts       # GPT-4o vision wrapper
│   │   │   ├── auth.ts         # Auth helpers
│   │   │   └── database.types.ts
│   │   └── package.json
│   └── mobile/                 # Expo mobile app
│       ├── app/
│       │   ├── (tabs)/         # Tab navigation
│       │   │   ├── index.tsx   # Today dashboard
│       │   │   ├── snap.tsx    # Camera snap screen
│       │   │   ├── history.tsx # Meal history
│       │   │   ├── goals.tsx   # Goal settings
│       │   │   └── profile.tsx # Profile & stats
│       │   ├── auth/
│       │   │   └── login.tsx   # Login/signup
│       │   └── meal/[id].tsx   # Meal detail modal
│       ├── components/
│       │   ├── CalorieRing.tsx
│       │   ├── MacroBar.tsx
│       │   ├── MealCard.tsx
│       │   └── ScanRing.tsx
│       ├── lib/
│       │   ├── api.ts          # API client
│       │   ├── supabase.ts     # Supabase client
│       │   └── store.ts        # Zustand stores
│       ├── constants/
│       │   └── Colors.ts       # Design system
│       └── package.json
└── supabase/
    └── migrations/
        └── 001_initial.sql     # DB schema
```

## 🎨 Design System

**Color Palette:**
- Deep forest green (`#1A3C34`) — primary brand
- Warm cream (`#FFF8F0`) — text
- Vibrant orange (`#FF6B35`) — accents, calories
- Dark backgrounds (`#0F1F1A`, `#0A1512`) — cards, inputs

**Macro Colors:**
- Protein: Blue (`#60A5FA`)
- Carbs: Yellow (`#FACC15`)
- Fat: Orange (`#FB923C`)

## 🧠 How AI Analysis Works

1. User snaps a photo via Expo Camera
2. Image resized to 1024px max, compressed to 80% quality
3. Base64 encoded and sent to `/api/analyze`
4. API forwards to OpenAI GPT-4o vision with structured prompt
5. GPT-4o returns JSON:
   ```json
   {
     "foods": [
       {
         "name": "Grilled Salmon Fillet",
         "portion": "6 oz",
         "calories": 350,
         "protein_g": 40,
         "carbs_g": 0,
         "fat_g": 20,
         "fiber_g": 0,
         "confidence": 0.95
       }
     ],
     "total_calories": 350,
     "analysis_notes": "Salmon appears grilled with minimal oil..."
   }
   ```
6. API saves to Supabase (meal_logs + meal_foods tables)
7. Mobile app shows results in modal with beautiful UI

## 🔐 Security

- Row-Level Security (RLS) enabled on all Supabase tables
- Users can only access their own data
- Supabase handles auth (JWT tokens, email verification)
- API validates all inputs with Zod schemas
- Service role key used only server-side (never exposed to client)

## 🚢 Deployment

**Backend (Vercel):**
```bash
cd apps/api
vercel --prod
# Add environment variables in Vercel dashboard
```

**Mobile (EAS):**
```bash
cd apps/mobile
eas build --platform ios
eas build --platform android
eas submit --platform ios
eas submit --platform android
```

## 📊 Database Schema

**Tables:**
- `profiles` — User profiles, streaks
- `user_goals` — Calorie/macro targets
- `meal_logs` — Meal photos + summaries
- `meal_foods` — Individual food items in meals
- `daily_summaries` — Materialized daily totals (auto-updated via trigger)

**Triggers:**
- Auto-update daily summaries when meals change
- Auto-update streak when new meal logged

## 🛠️ Development Tips

- Run `pnpm type-check` to catch TypeScript errors
- Use `expo start --clear` to reset Metro bundler cache
- API logs OpenAI responses for debugging
- Test camera on real device (simulator camera is limited)
- Use Expo Go for quick iteration, dev builds for full features

## 📝 Roadmap

- [ ] Photo upload from gallery (not just camera)
- [ ] Meal photo editing before analysis
- [ ] Barcode scanner fallback for packaged foods
- [ ] Social features (share meals, challenges)
- [ ] Apple Health / Google Fit integration
- [ ] Push notifications for meal reminders
- [ ] Meal planning and recipes
- [ ] Export data (CSV, PDF reports)

## 🐛 Known Issues

- Camera permissions must be granted manually on first launch
- GPT-4o vision can misidentify complex meals (confidence score helps)
- Offline mode not yet supported
- No web version yet (mobile-only)

## 🤝 Contributing

Contributions welcome! Please open an issue before starting major work.

## 📄 License

MIT

---

**Built with ❤️ by the MealGenie team**

_Snap. Track. Reach your goals._
