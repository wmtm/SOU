"use client";
import { useState, useTransition } from "react";
import type { QuizQuestion } from "@/content/lessons";
import { recordLesson } from "@/app/actions/learn";
import { btn, cx } from "@/components/ui";

export function Quiz({ slug, questions }: { slug: string; questions: QuizQuestion[] }) {
  const [answers, setAnswers] = useState<(number | null)[]>(questions.map(() => null));
  const [submitted, setSubmitted] = useState(false);
  const [pending, start] = useTransition();
  const score = answers.filter((a, i) => a === questions[i].answer).length;
  return (
    <div className="space-y-5">
      {questions.map((q, qi) => (
        <fieldset key={qi}>
          <legend className="mb-2 font-medium">{q.q}</legend>
          <div className="space-y-2">
            {q.choices.map((c, ci) => {
              const chosen = answers[qi] === ci;
              const correct = q.answer === ci;
              return (
                <label
                  key={ci}
                  className={cx(
                    "flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm",
                    !submitted && chosen && "border-lagoon-500 bg-lagoon-50",
                    submitted && correct && "border-emerald-400 bg-emerald-50",
                    submitted && chosen && !correct && "border-orange-300 bg-loss-bg",
                    !chosen && !(submitted && correct) && "border-line bg-white",
                  )}
                >
                  <input type="radio" name={`q${qi}`} disabled={submitted} checked={chosen} onChange={() => setAnswers(answers.map((a, i) => (i === qi ? ci : a)))} className="accent-lagoon-600" />
                  {c}
                  {submitted && correct && <span className="ml-auto">✓ bonne réponse</span>}
                  {submitted && chosen && !correct && <span className="ml-auto">✗</span>}
                </label>
              );
            })}
          </div>
          {submitted && <p className="mt-1 text-sm text-muted">💡 {q.why}</p>}
        </fieldset>
      ))}
      {!submitted ? (
        <button
          className={btn.primary}
          disabled={answers.some((a) => a == null) || pending}
          onClick={() => {
            setSubmitted(true);
            start(() => recordLesson(slug, answers.filter((a, i) => a === questions[i].answer).length, questions.length));
          }}
        >
          Vérifier mes réponses
        </button>
      ) : (
        <div className="rounded-xl bg-coin-100 p-3 font-semibold">
          {score}/{questions.length} {score === questions.length ? "— parfait, un peu opulents en savoir ! 🪙" : "— relisez l'explication et réessayez plus tard."}
          <button className={btn.ghost + " ml-2"} onClick={() => { setSubmitted(false); setAnswers(questions.map(() => null)); }}>
            Recommencer
          </button>
        </div>
      )}
    </div>
  );
}
