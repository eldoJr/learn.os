import { z } from "zod";

export const questionSchema = z
  .object({
    type: z.enum(["SINGLE_CHOICE", "MULTIPLE_CHOICE", "TRUE_FALSE"]).default("SINGLE_CHOICE"),
    text: z.string().trim().min(3).max(1000),
    explanation: z.string().trim().max(1000).nullish(),
    options: z.array(z.object({ text: z.string().trim().min(1).max(500), isCorrect: z.boolean() })).min(2).max(8),
  })
  .superRefine((q, ctx) => {
    const correct = q.options.filter((o) => o.isCorrect).length;
    if (q.type === "TRUE_FALSE" && q.options.length !== 2) ctx.addIssue({ code: "custom", message: "TRUE_FALSE needs exactly 2 options" });
    if (q.type !== "MULTIPLE_CHOICE" && correct !== 1) ctx.addIssue({ code: "custom", message: "Exactly one option must be correct" });
    if (q.type === "MULTIPLE_CHOICE" && correct < 1) ctx.addIssue({ code: "custom", message: "At least one option must be correct" });
  });

export type QuestionInput = z.infer<typeof questionSchema>;

export const toQuestionCreate = (questions: QuestionInput[]) =>
  questions.map((q, position) => ({
    type: q.type,
    text: q.text,
    explanation: q.explanation ?? null,
    position,
    options: { create: q.options.map((o) => ({ text: o.text, isCorrect: o.isCorrect })) },
  }));
