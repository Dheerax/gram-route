import { GoogleGenerativeAI } from "@google/generative-ai";

const genai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const validateReport = async (title, description) => {
    try {
        const model = genai.getGenerativeModel({model: "gemini-1.5-flash"});

        const prompt = `
        Analyze this infrastructure report for legitimacy and extract location information:
        Title: ${title}
        Description: ${description}
        
        Look for any location mentions like street names, neighborhoods, cities, landmarks, or areas.
        
        Respond ONLY with valid JSON:
        {
          "isLegit": true/false,
          "confidence": 85,
          "reason": "Brief explanation",
          "extractedLocation": "Full address/location mentioned or null"
        }
      `;

    const result = await model.generateContent(prompt);
    const response = result.response.text();
    console.log("AI Response:", response);

    // Clean up response to ensure valid JSON
    const cleanResponse = response.replace(/```json|```/g, '').trim();
    
    return JSON.parse(cleanResponse);
    } catch (error) {
        console.error("AI validation error : ", error);

        return {
            isLegit: true,
            confidence: 50,
            reason: "AI validation failed",
            extractedLocation: null
        };
    }
};