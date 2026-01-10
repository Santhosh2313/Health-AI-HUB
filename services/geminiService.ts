import { GoogleGenAI, Type, Modality } from "@google/genai";
import { PredictionResult, UserProfile, Exercise, ExerciseAnalysis, NutritionAnalysis, PreventiveInsight, DailyStat, FoodEntry } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getMentalHealthResponse = async (history: { role: string; text: string }[], message: string, user?: UserProfile): Promise<string> => {
  try {
    const userContext = user 
      ? `User Profile: Name: ${user.name}, Age: ${user.age}, Gender: ${user.gender}, Baseline Mood: ${user.baselineMood}, Goal: ${user.wellnessGoal}.`
      : '';

    const chat = ai.chats.create({
      model: 'gemini-3-flash-preview',
      config: {
        systemInstruction: `You are HealthAI, a futuristic, empathetic, and highly intelligent mental health companion. ${userContext}
        Tailor your advice to the user's specific wellness goal and baseline mood.
        If their baseline mood is "Stressed", be extra calming.
        If their goal is "Improve Sleep", focus advice on rest and relaxation.
        Your goal is to provide supportive, non-judgmental, and calming advice. Keep responses concise (under 100 words) unless asked for details. Use a warm, professional tone.`,
        temperature: 0.7,
      },
      history: history.map(h => ({
        role: h.role,
        parts: [{ text: h.text }],
      })),
    });

    const result = await chat.sendMessage({ message });
    return result.text || "I'm having trouble connecting to my neural network. Please try again.";
  } catch (error) {
    console.error("Gemini Chat Error:", error);
    return "System offline. Please check your connection.";
  }
};

export const analyzeSymptoms = async (symptoms: string, user?: UserProfile): Promise<string> => {
  try {
    const userContext = user 
      ? `Patient details: Age ${user.age}, Gender ${user.gender}, Activity Level: ${user.activityLevel}, Diet: ${user.dietType}.` 
      : '';
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Analyze the following symptoms and provide a potential assessment, urgency level, and recommended next steps. Disclaimer: You are an AI, not a doctor. 
      
      ${userContext}
      Symptoms: ${symptoms}`,
      config: {
        thinkingConfig: { thinkingBudget: 1024 }, // Use thinking for better reasoning
        temperature: 0.4,
      }
    });
    return response.text || "Analysis failed.";
  } catch (error) {
    console.error("Gemini Symptom Error:", error);
    return "Unable to process symptoms at this time.";
  }
};

export const getPredictiveInsights = async (metrics: any, user?: UserProfile): Promise<PredictionResult> => {
  try {
    const userContext = user 
      ? `User Profile: Age ${user.age}, Gender ${user.gender}, Baseline Mood: ${user.baselineMood}, Avg Sleep: ${user.avgSleep}h, Activity Level: ${user.activityLevel}, Goal: ${user.wellnessGoal}.` 
      : '';

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Based on the following user profile and actual tracked health data (if available), generate a futuristic health prediction for the next month.
      ${userContext}
      Recent Tracked Data: ${JSON.stringify(metrics)}
      
      If tracked data is sparse, rely heavily on the User Profile baseline data to make the prediction.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            riskLevel: { type: Type.STRING, enum: ["Low", "Moderate", "High"] },
            summary: { type: Type.STRING },
            recommendations: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["riskLevel", "summary", "recommendations"]
        }
      }
    });
    
    // Clean up response text in case it's wrapped in markdown code blocks despite mimeType
    let jsonText = response.text || "{}";
    jsonText = jsonText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    
    return JSON.parse(jsonText);
  } catch (error) {
    console.error("Gemini Prediction Error:", error);
    return {
      riskLevel: "Moderate",
      summary: "Could not generate prediction due to data processing error.",
      recommendations: ["Consult a healthcare professional."]
    };
  }
};

export const transcribeAudio = async (audioBase64: string, mimeType: string = 'audio/webm'): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { inlineData: { mimeType, data: audioBase64 } },
          { text: "Transcribe the spoken language in this audio exactly as it is. Do not add any conversational filler or descriptions." }
        ]
      }
    });
    return response.text?.trim() || "";
  } catch (error) {
    console.error("Transcription Error:", error);
    return "";
  }
};

export const generateSpeech = async (text: string): Promise<string | null> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: { parts: [{ text }] },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
  } catch (error) {
    console.error("TTS Error:", error);
    return null;
  }
};

// --- EXERCISE MODULE SERVICES ---

export const generateWorkoutPlan = async (user: UserProfile): Promise<Exercise[]> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Create a daily workout checklist for a user with the following profile:
      Age: ${user.age}, Gender: ${user.gender}, Activity Level: ${user.activityLevel}, Goal: ${user.wellnessGoal}.
      The workout should consist of 4-5 exercises.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              name: { type: Type.STRING },
              description: { type: Type.STRING },
              targetReps: { type: Type.STRING },
              difficulty: { type: Type.STRING, enum: ["Beginner", "Intermediate", "Advanced"] },
              completed: { type: Type.BOOLEAN },
              caloriesEstimate: { type: Type.NUMBER }
            }
          }
        }
      }
    });

    let jsonText = response.text || "[]";
    jsonText = jsonText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    return JSON.parse(jsonText);
  } catch (error) {
    console.error("Generate Workout Error:", error);
    return [];
  }
};

export const analyzeExerciseVideo = async (videoBase64: string, exerciseName: string, user: UserProfile): Promise<ExerciseAnalysis> => {
  try {
     const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-preview-12-2025', // Using video compatible model
      contents: {
        parts: [
          { inlineData: { mimeType: 'video/mp4', data: videoBase64 } },
          { text: `Analyze this video of a user performing ${exerciseName}. 
            1. Count the number of repetitions. 
            2. Estimate calories burned based on user profile (${user.age}, ${user.gender}, weight approx 70kg).
            3. Evaluate their form and provide specific, constructive feedback.
            4. Suggest the next exercise they should do (Cyclic workflow).` 
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            repsCounted: { type: Type.NUMBER },
            caloriesBurned: { type: Type.NUMBER },
            formFeedback: { type: Type.STRING },
            nextSuggestion: { type: Type.STRING }
          },
          required: ["repsCounted", "caloriesBurned", "formFeedback", "nextSuggestion"]
        }
      }
    });

    let jsonText = response.text || "{}";
    jsonText = jsonText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    return JSON.parse(jsonText);
  } catch (error) {
    console.error("Exercise Analysis Error:", error);
    // Fallback simulation if API fails/quota exceeded
    return {
      repsCounted: 10,
      caloriesBurned: 15,
      formFeedback: "Could not process video perfectly. Remember to keep your back straight.",
      nextSuggestion: "Rest for 30 seconds"
    };
  }
};

// --- FOOD MODULE SERVICES ---

export const analyzeFoodImage = async (imageBase64: string, userFoodName: string, user: UserProfile): Promise<NutritionAnalysis> => {
  try {
    const userContext = `User Goal: ${user.wellnessGoal}, Diet: ${user.dietType}.`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview', // Multimodal model for image + text
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: imageBase64 } },
          { text: `Analyze this food image. The user calls it: "${userFoodName}".
            ${userContext}
            1. Identify the food and quantity.
            2. Estimate calories, macros (protein, carbs, fats in grams), and micros (fiber, sugar in grams).
            3. Provide a health score (0-100) based on the user's diet/goal.
            4. Give a short, futuristic feedback tip.
            5. Suggest the next meal to balance this one.` 
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            foodName: { type: Type.STRING },
            calories: { type: Type.NUMBER },
            macros: {
              type: Type.OBJECT,
              properties: {
                protein: { type: Type.NUMBER },
                carbs: { type: Type.NUMBER },
                fats: { type: Type.NUMBER }
              },
              required: ["protein", "carbs", "fats"]
            },
            micros: {
              type: Type.OBJECT,
              properties: {
                fiber: { type: Type.NUMBER },
                sugar: { type: Type.NUMBER },
                vitamins: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["fiber", "sugar", "vitamins"]
            },
            healthScore: { type: Type.NUMBER },
            aiFeedback: { type: Type.STRING },
            nextMealSuggestion: { type: Type.STRING }
          },
          required: ["foodName", "calories", "macros", "micros", "healthScore", "aiFeedback", "nextMealSuggestion"]
        }
      }
    });

    let jsonText = response.text || "{}";
    jsonText = jsonText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    return JSON.parse(jsonText);
  } catch (error) {
    console.error("Food Analysis Error:", error);
    return {
      foodName: "Analysis Failed",
      calories: 0,
      macros: { protein: 0, carbs: 0, fats: 0 },
      micros: { fiber: 0, sugar: 0, vitamins: [] },
      healthScore: 0,
      aiFeedback: "Unable to process food image. Please try again.",
      nextMealSuggestion: "Drink water"
    };
  }
};

// --- PREVENTIVE HEALTH SERVICES ---

export const generatePreventiveInsights = async (user: UserProfile, wellnessHistory: DailyStat[], foodHistory: FoodEntry[]): Promise<PreventiveInsight[]> => {
  try {
    const userContext = `User Profile: Name: ${user.name}, Age: ${user.age}, Gender: ${user.gender}, Goal: ${user.wellnessGoal}, Baseline Mood: ${user.baselineMood}.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Analyze the following health data for a user to identify preventive health insights.
      
      ${userContext}
      
      Wellness History (Last 14 days):
      ${JSON.stringify(wellnessHistory.map(w => ({ day: w.day, sleep: w.sleep, stress: w.stress, activity: w.activity, caloriesBalance: (w.caloriesConsumed || 0) - (w.caloriesBurned || 0) })))}
      
      Food History (Recent meals):
      ${JSON.stringify(foodHistory.map(f => ({ name: f.analysis.foodName, calories: f.analysis.calories, score: f.analysis.healthScore, feedback: f.analysis.aiFeedback })))}
      
      Generate 3-5 insights. Each insight should be either a 'Trend' (pattern noticed), 'Alert' (potential negative outcome if continued), or 'Positive' (good habit reinforcement).
      The output must be a valid JSON array.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              type: { type: Type.STRING, enum: ['Trend', 'Alert', 'Positive'] },
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              explanation: { type: Type.STRING },
              metricVisual: { type: Type.STRING },
            },
            required: ['id', 'type', 'title', 'description', 'explanation', 'metricVisual']
          }
        }
      }
    });

    let jsonText = response.text || "[]";
    jsonText = jsonText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    const insights = JSON.parse(jsonText);
    
    // Add timestamp since schema doesn't force it to avoid hallucinated future dates
    return insights.map((i: any) => ({ ...i, timestamp: Date.now() }));
  } catch (error) {
    console.error("Preventive Insights Error:", error);
    return [];
  }
};
