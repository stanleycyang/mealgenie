-- MealGenie Database Schema
-- Run this in your Supabase SQL editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- USERS (extends Supabase auth.users)
-- ============================================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  streak_days INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_logged_date DATE,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- USER GOALS
-- ============================================================
CREATE TYPE goal_type AS ENUM ('weight_loss', 'muscle_gain', 'maintain', 'athletic_performance');

CREATE TABLE public.user_goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  goal_type goal_type NOT NULL DEFAULT 'maintain',
  daily_calorie_target INTEGER NOT NULL DEFAULT 2000,
  protein_target_g INTEGER NOT NULL DEFAULT 150,
  carbs_target_g INTEGER NOT NULL DEFAULT 200,
  fat_target_g INTEGER NOT NULL DEFAULT 65,
  fiber_target_g INTEGER NOT NULL DEFAULT 30,
  current_weight_kg DECIMAL(5,2),
  target_weight_kg DECIMAL(5,2),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, is_active) -- only one active goal per user
);

-- ============================================================
-- MEAL LOGS (one per meal/photo)
-- ============================================================
CREATE TABLE public.meal_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  photo_url TEXT,
  photo_storage_path TEXT,
  meal_name TEXT, -- optional user override
  meal_type TEXT CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  total_calories INTEGER NOT NULL DEFAULT 0,
  total_protein_g DECIMAL(8,2) NOT NULL DEFAULT 0,
  total_carbs_g DECIMAL(8,2) NOT NULL DEFAULT 0,
  total_fat_g DECIMAL(8,2) NOT NULL DEFAULT 0,
  total_fiber_g DECIMAL(8,2) NOT NULL DEFAULT 0,
  analysis_notes TEXT, -- GPT-4o notes
  ai_confidence DECIMAL(3,2), -- 0.0 to 1.0 overall confidence
  is_verified BOOLEAN NOT NULL DEFAULT FALSE, -- user confirmed accuracy
  notes TEXT, -- user notes
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_meal_logs_user_date ON public.meal_logs(user_id, logged_at DESC);

-- ============================================================
-- MEAL FOODS (individual food items within a meal)
-- ============================================================
CREATE TABLE public.meal_foods (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  meal_log_id UUID NOT NULL REFERENCES public.meal_logs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  portion_description TEXT, -- e.g. "1 cup", "2 slices"
  quantity DECIMAL(8,2) NOT NULL DEFAULT 1,
  unit TEXT, -- grams, oz, cup, piece, etc.
  calories INTEGER NOT NULL DEFAULT 0,
  protein_g DECIMAL(8,2) NOT NULL DEFAULT 0,
  carbs_g DECIMAL(8,2) NOT NULL DEFAULT 0,
  fat_g DECIMAL(8,2) NOT NULL DEFAULT 0,
  fiber_g DECIMAL(8,2) NOT NULL DEFAULT 0,
  sugar_g DECIMAL(8,2),
  sodium_mg DECIMAL(8,2),
  saturated_fat_g DECIMAL(8,2),
  cholesterol_mg DECIMAL(8,2),
  vitamin_c_mg DECIMAL(8,2),
  calcium_mg DECIMAL(8,2),
  iron_mg DECIMAL(8,2),
  potassium_mg DECIMAL(8,2),
  confidence_score DECIMAL(3,2), -- GPT-4o confidence for this item
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_meal_foods_meal_log ON public.meal_foods(meal_log_id);

-- ============================================================
-- DAILY SUMMARIES (materialized per day for fast dashboard queries)
-- ============================================================
CREATE TABLE public.daily_summaries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  summary_date DATE NOT NULL,
  total_calories INTEGER NOT NULL DEFAULT 0,
  total_protein_g DECIMAL(8,2) NOT NULL DEFAULT 0,
  total_carbs_g DECIMAL(8,2) NOT NULL DEFAULT 0,
  total_fat_g DECIMAL(8,2) NOT NULL DEFAULT 0,
  total_fiber_g DECIMAL(8,2) NOT NULL DEFAULT 0,
  meal_count INTEGER NOT NULL DEFAULT 0,
  water_ml INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, summary_date)
);

CREATE INDEX idx_daily_summaries_user_date ON public.daily_summaries(user_id, summary_date DESC);

-- ============================================================
-- FUNCTION: Update daily summary after meal insert/update
-- ============================================================
CREATE OR REPLACE FUNCTION update_daily_summary()
RETURNS TRIGGER AS $$
DECLARE
  meal_date DATE;
BEGIN
  meal_date := DATE(COALESCE(NEW.logged_at, OLD.logged_at));
  
  INSERT INTO public.daily_summaries (user_id, summary_date, total_calories, total_protein_g, total_carbs_g, total_fat_g, total_fiber_g, meal_count)
  SELECT 
    user_id,
    DATE(logged_at),
    SUM(total_calories),
    SUM(total_protein_g),
    SUM(total_carbs_g),
    SUM(total_fat_g),
    SUM(total_fiber_g),
    COUNT(*)
  FROM public.meal_logs
  WHERE user_id = COALESCE(NEW.user_id, OLD.user_id)
    AND DATE(logged_at) = meal_date
  GROUP BY user_id, DATE(logged_at)
  ON CONFLICT (user_id, summary_date)
  DO UPDATE SET
    total_calories = EXCLUDED.total_calories,
    total_protein_g = EXCLUDED.total_protein_g,
    total_carbs_g = EXCLUDED.total_carbs_g,
    total_fat_g = EXCLUDED.total_fat_g,
    total_fiber_g = EXCLUDED.total_fiber_g,
    meal_count = EXCLUDED.meal_count,
    updated_at = NOW();
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_update_daily_summary
  AFTER INSERT OR UPDATE OR DELETE ON public.meal_logs
  FOR EACH ROW EXECUTE FUNCTION update_daily_summary();

-- ============================================================
-- FUNCTION: Update streak on profile
-- ============================================================
CREATE OR REPLACE FUNCTION update_streak()
RETURNS TRIGGER AS $$
DECLARE
  yesterday DATE;
  profile_rec RECORD;
BEGIN
  yesterday := CURRENT_DATE - INTERVAL '1 day';
  
  SELECT * INTO profile_rec FROM public.profiles WHERE id = NEW.user_id;
  
  IF profile_rec.last_logged_date = yesterday OR profile_rec.last_logged_date = CURRENT_DATE THEN
    -- Continue streak
    IF profile_rec.last_logged_date != CURRENT_DATE THEN
      UPDATE public.profiles SET
        streak_days = streak_days + 1,
        longest_streak = GREATEST(longest_streak, streak_days + 1),
        last_logged_date = CURRENT_DATE,
        updated_at = NOW()
      WHERE id = NEW.user_id;
    END IF;
  ELSE
    -- Reset streak
    UPDATE public.profiles SET
      streak_days = 1,
      last_logged_date = CURRENT_DATE,
      updated_at = NOW()
    WHERE id = NEW.user_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_update_streak
  AFTER INSERT ON public.meal_logs
  FOR EACH ROW EXECUTE FUNCTION update_streak();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_foods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_summaries ENABLE ROW LEVEL SECURITY;

-- Profiles: users can only see/edit their own
CREATE POLICY "profiles_self" ON public.profiles FOR ALL USING (auth.uid() = id);

-- Goals: users can only see/edit their own
CREATE POLICY "goals_self" ON public.user_goals FOR ALL USING (auth.uid() = user_id);

-- Meal logs: users can only see/edit their own
CREATE POLICY "meal_logs_self" ON public.meal_logs FOR ALL USING (auth.uid() = user_id);

-- Meal foods: users can see foods in their own meals
CREATE POLICY "meal_foods_self" ON public.meal_foods FOR ALL 
  USING (EXISTS (SELECT 1 FROM public.meal_logs WHERE id = meal_log_id AND user_id = auth.uid()));

-- Daily summaries: users can only see their own
CREATE POLICY "daily_summaries_self" ON public.daily_summaries FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- FUNCTION: Auto-create profile on user signup
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  );
  
  -- Create default goals
  INSERT INTO public.user_goals (user_id)
  VALUES (NEW.id);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- STORAGE BUCKETS (run in Supabase dashboard or via CLI)
-- ============================================================
-- INSERT INTO storage.buckets (id, name, public) VALUES ('meal-photos', 'meal-photos', true);
-- CREATE POLICY "meal_photos_upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'meal-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
-- CREATE POLICY "meal_photos_read" ON storage.objects FOR SELECT USING (bucket_id = 'meal-photos');
