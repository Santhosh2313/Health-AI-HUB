export enum AppTab {
  HOME = 'HOME',
  MENTAL_HEALTH = 'MENTAL_HEALTH',
  SYMPTOM_CHECKER = 'SYMPTOM_CHECKER',
  WELLNESS = 'WELLNESS',
  PREDICTIVE = 'PREDICTIVE',
  PREVENTIVE_HEALTH = 'PREVENTIVE_HEALTH',
  COMMUNITY = 'COMMUNITY',
  EXERCISE = 'EXERCISE',
  FOOD = 'FOOD',
}

export interface UserProfile {
  id?: string; // Supabase UUID
  // Identity
  email: string;
  name: string;
  age: string;
  gender: string;
  password?: string; // Used for form state, not stored in profile table
  
  // Baseline / Habits
  baselineMood: string; 
  avgSleep: string; 
  activityLevel: string; 
  dietType: string; 
  
  // Goals
  wellnessGoal: string; 
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface HealthMetric {
  name: string;
  value: number;
  fullMark: number;
}

export interface DailyStat {
  id?: string; // DB ID
  day: string;
  sleep: number;
  stress: number;
  activity: number;
  caloriesBurned?: number;
  workoutsCompleted?: number;
  caloriesConsumed?: number;
}

export interface PredictionResult {
  riskLevel: 'Low' | 'Moderate' | 'High';
  summary: string;
  recommendations: string[];
}

// Exercise Module Types
export interface Exercise {
  id: string;
  name: string;
  description: string;
  targetReps: string; 
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  completed: boolean;
  caloriesEstimate: number;
}

export interface ExerciseAnalysis {
  repsCounted: number;
  caloriesBurned: number;
  formFeedback: string;
  nextSuggestion: string;
}

export interface WorkoutSession {
  date: string;
  exercises: Exercise[];
  totalCalories: number;
  totalDurationMinutes: number;
}

// Food Module Types
export interface NutritionAnalysis {
  foodName: string;
  calories: number;
  macros: {
    protein: number;
    carbs: number;
    fats: number;
  };
  micros: {
    fiber: number;
    sugar: number;
    vitamins: string[];
  };
  healthScore: number; 
  aiFeedback: string;
  nextMealSuggestion: string;
}

export interface FoodEntry {
  id: string;
  timestamp: number;
  image: string; // base64
  analysis: NutritionAnalysis;
}

export interface PreventiveInsight {
  id: string;
  type: 'Trend' | 'Alert' | 'Positive';
  title: string;
  description: string;
  explanation: string; 
  metricVisual: string; 
  timestamp: number;
}