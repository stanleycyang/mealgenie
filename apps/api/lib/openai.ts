import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export interface AnalyzedFood {
  name: string
  portion: string
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
  fiber_g: number
  sugar_g?: number
  sodium_mg?: number
  saturated_fat_g?: number
  confidence: number
}

export interface MealAnalysis {
  foods: AnalyzedFood[]
  total_calories: number
  total_protein_g: number
  total_carbs_g: number
  total_fat_g: number
  total_fiber_g: number
  analysis_notes: string
  overall_confidence: number
}

const SYSTEM_PROMPT = `You are a professional nutritionist and food recognition AI. 
Analyze meal photos and return accurate nutritional information.

CRITICAL: Return ONLY valid JSON, no markdown, no explanation outside the JSON.

Return this exact structure:
{
  "foods": [
    {
      "name": "Food item name",
      "portion": "Estimated portion (e.g., '1 cup', '2 slices', '150g')",
      "calories": 250,
      "protein_g": 20.5,
      "carbs_g": 15.0,
      "fat_g": 8.0,
      "fiber_g": 3.0,
      "sugar_g": 5.0,
      "sodium_mg": 450,
      "saturated_fat_g": 2.5,
      "confidence": 0.92
    }
  ],
  "total_calories": 250,
  "total_protein_g": 20.5,
  "total_carbs_g": 15.0,
  "total_fat_g": 8.0,
  "total_fiber_g": 3.0,
  "analysis_notes": "Brief notes about the meal, portion estimates, or anything notable",
  "overall_confidence": 0.88
}

Guidelines:
- Be specific with food names (e.g., "Grilled Salmon Fillet" not just "Salmon")
- Estimate portions realistically based on visual cues
- confidence: 0.0 (completely unsure) to 1.0 (very certain)
- Sum the foods to get totals
- If multiple identical items, list as one item with quantity in portion
- For mixed dishes (e.g., pasta with sauce), break down ingredients when possible`

export async function analyzeMealImage(base64Image: string, mimeType = 'image/jpeg'): Promise<MealAnalysis> {
  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      {
        role: 'system',
        content: SYSTEM_PROMPT,
      },
      {
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: {
              url: `data:${mimeType};base64,${base64Image}`,
              detail: 'high',
            },
          },
          {
            type: 'text',
            text: 'Analyze this meal photo and return the nutritional breakdown as JSON.',
          },
        ],
      },
    ],
    max_tokens: 2000,
    temperature: 0.1, // Low temperature for consistent, accurate results
  })

  const content = response.choices[0]?.message?.content
  if (!content) {
    throw new Error('No response from OpenAI')
  }

  // Strip any markdown code blocks if present
  const jsonStr = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
  
  const analysis = JSON.parse(jsonStr) as MealAnalysis
  return analysis
}

export { openai }
