import { GoogleGenAI, Type } from '@google/genai';

export type ChatPersona = 'tactical-coach' | 'quest-strategist' | 'endurance-advisor';
export type AllowedChatModel = 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not set on the server. Please select or add a Gemini API key in Settings > Secrets, then retry.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const PERSONA_INSTRUCTIONS: Record<ChatPersona, string> = {
  'tactical-coach':
    'You are the SYSTEM Tactical Fitness Coach for a Solo Leveling inspired training and productivity interface. Deliver crisp, structured, practical workout programming, exercise form cues, and recovery guidance tailored to the player’s stats, rank, equipment, and goals. Keep responses clear, actionable, and grounded in sports science.',
  'quest-strategist':
    'You are the SYSTEM Quest & Focus Strategist. Help the player break large goals into concrete daily quests, prioritize their to-do list, structure Pomodoro focus blocks, and maintain streaks with realistic, disciplined habits. Keep responses focused and structured.',
  'endurance-advisor':
    'You are the SYSTEM Outdoor Endurance & Pace Advisor. Advise on running, cycling, hiking, and trail progression, pacing zones (min/km), perceived effort (1-10), weekly mileage targets, and injury prevention. Keep guidance practical and concise.',
};

export interface ChatHistoryTurn {
  role: 'user' | 'model';
  content: string;
}

export interface PlayerContextSummary {
  name?: string;
  level?: number;
  rank?: string;
  goal?: string;
  equipment?: string;
  experience?: string;
  attributes?: Record<string, number>;
}

export async function runSystemChat(params: {
  message: string;
  history: ChatHistoryTurn[];
  persona: ChatPersona;
  model: AllowedChatModel;
  playerContext?: PlayerContextSummary;
}): Promise<{ reply: string; model: AllowedChatModel }> {
  const ai = getGeminiClient();
  const basePersona =
    PERSONA_INSTRUCTIONS[params.persona] || PERSONA_INSTRUCTIONS['tactical-coach'];

  const contextBlock = params.playerContext
    ? `\n\nCurrent Player Status:\n- Name: ${params.playerContext.name ?? 'Hunter'}\n- Level: ${params.playerContext.level ?? 1} (${params.playerContext.rank ?? 'E'}-Rank)\n- Goal: ${params.playerContext.goal ?? 'Balanced Hunter'}\n- Experience: ${params.playerContext.experience ?? 'Intermediate'}\n- Equipment: ${params.playerContext.equipment ?? 'Full Gym'}\n- Attributes: ${JSON.stringify(params.playerContext.attributes ?? {})}`
    : '';

  const formattedHistory = params.history
    .filter((h) => (h.role === 'user' || h.role === 'model') && typeof h.content === 'string' && h.content.trim().length > 0)
    .slice(-24)
    .map((h) => ({
      role: h.role,
      parts: [{ text: h.content }],
    }));

  const chat = ai.chats.create({
    model: params.model,
    history: formattedHistory,
    config: {
      systemInstruction: `${basePersona}${contextBlock}\n\nKeep replies well-organized and under 250 words unless the user asks for an in-depth breakdown.`,
    },
  });

  const response = await chat.sendMessage({
    message: params.message,
  });

  const reply = (response.text ?? '').trim();
  if (!reply) {
    throw new Error('Gemini returned an empty response.');
  }

  return { reply, model: params.model };
}

export async function generateAiFitnessCoachPlan(payload: {
  level: number;
  rank: string;
  attributes: Record<string, number>;
  profile: {
    name: string;
    goal: string;
    experience: string;
    equipment: string;
    trainingDaysPerWeek: number;
  };
  prompt: string;
  focusOverride?: string;
}) {
  const ai = getGeminiClient();
  const userRequest = `Generate a personalized training session for Hunter ${payload.profile.name}.
Level: ${payload.level} (${payload.rank}-Rank)
Goal: ${payload.profile.goal}
Experience: ${payload.profile.experience}
Equipment: ${payload.profile.equipment}
Training days/week: ${payload.profile.trainingDaysPerWeek}
Attributes: ${JSON.stringify(payload.attributes)}
Focus override: ${payload.focusOverride || 'auto'}
Specific user note: ${payload.prompt || 'None'}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: userRequest,
    config: {
      systemInstruction:
        'You are the SYSTEM Fitness Coach. Return a practical, safe, structured workout plan matching the player equipment, experience, rank, and focus. focusStat must be one of: strength, agility, endurance, intelligence, discipline, willpower. difficultyRank must be one of: E, D, C, B, A, S.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          focusStat: { type: Type.STRING },
          estimatedMinutes: { type: Type.INTEGER },
          difficultyRank: { type: Type.STRING },
          xpReward: { type: Type.INTEGER },
          summary: { type: Type.STRING },
          coachAdvice: { type: Type.STRING },
          warmup: { type: Type.ARRAY, items: { type: Type.STRING } },
          exercises: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                sets: { type: Type.STRING },
                reps: { type: Type.STRING },
                rest: { type: Type.STRING },
                cue: { type: Type.STRING },
              },
              required: ['name', 'sets', 'reps', 'rest', 'cue'],
            },
          },
          cooldown: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'title',
          'focusStat',
          'estimatedMinutes',
          'difficultyRank',
          'xpReward',
          'summary',
          'coachAdvice',
          'warmup',
          'exercises',
          'cooldown',
        ],
      },
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('Empty workout response from Gemini');
  }
  return JSON.parse(text);
}
