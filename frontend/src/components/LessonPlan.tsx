import { useMutation } from '@tanstack/react-query';
import api from '../services/api';

type Plan = { source: 'ai' | 'template'; steps: string[] };

export default function LessonPlan({ id }: { id: number }) {
  const plan = useMutation({
    mutationFn: async () => (await api.post<Plan>('/sessions/' + id + '/plan')).data
  });

  return (
    <details className="mt-3 max-w-md text-sm text-slate-700">
      <summary className="cursor-pointer font-semibold text-indigo-700">Lesson planner</summary>
      {plan.data ? (
        <div className="mt-2 rounded-xl bg-indigo-50 p-4" aria-live="polite">
          <p className="font-semibold">{plan.data.source === 'ai' ? 'AI draft' : 'Practice template'}</p>
          <ol className="mt-2 list-decimal space-y-2 pl-5">
            {plan.data.steps.map((step, i) => <li key={i}>{step}</li>)}
          </ol>
        </div>
      ) : (
        <>
          <p className="my-2">When AI is enabled, Groq receives the skill and duration. Otherwise you get a practice template.</p>
          <button className="rounded-lg bg-indigo-600 px-3 py-2 text-white disabled:opacity-60"
            disabled={plan.isPending} onClick={() => plan.mutate()}>
            {plan.isPending ? 'Preparing...' : 'Create lesson plan'}
          </button>
          {plan.isError && <p role="alert">Could not load the plan. Please retry.</p>}
        </>
      )}
    </details>
  );
}
