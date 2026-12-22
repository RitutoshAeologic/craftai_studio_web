import { expandPrompt, compileChatDelta } from "./backend-client";

export async function refineRemixPrompt({
  originalPrompt,
  userModifier,
}: {
  originalPrompt: string;
  userModifier: string;
}): Promise<string> {
  try {
    const res = await compileChatDelta({
      base_prompt: originalPrompt,
      user_instruction: userModifier,
      turn_count: 1,
      ai_model: "groq",
    });
    if (res?.compiled_prompt) return res.compiled_prompt;
  } catch (err) {
    console.warn("[refineRemixPrompt] Backend compileChatDelta notice:", err);
  }

  // Fallback — simple concatenation with quality boosters
  return `${originalPrompt}, ${userModifier}, 8k resolution, highly detailed, cinematic lighting, masterpiece`;
}

/**
 * Quick prompt enhancement for User 1 (Prompt Master)
 * Expands a short idea into high-fidelity diffusion keywords via Oracle backend
 */
export async function enhancePrompt(shortPrompt: string): Promise<string> {
  try {
    const res = await expandPrompt({
      raw_prompt: shortPrompt,
      ai_model: "gemini",
    });
    if (res?.master_prompt) return res.master_prompt;
  } catch (err) {
    console.warn("[enhancePrompt] Backend expandPrompt notice:", err);
  }

  return `${shortPrompt}, ultra detailed, 8k resolution, cinematic lighting, professional photography, masterpiece quality`;
}
