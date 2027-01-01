import { TaskCard } from "@/components/ui/task-card";
import { Task } from "@/lib/types";

export function TasksBoard({
  tasks,
  completedCount,
  onToggle,
}: {
  tasks: Task[];
  completedCount: number;
  onToggle: (taskId: number, checked: boolean) => void;
}) {
  const percent = tasks.length ? (completedCount / tasks.length) * 100 : 0;

  return (
    <section className="space-y-5" aria-labelledby="quest-missions">
      <div>
        <h2 id="quest-missions" className="font-[family-name:var(--font-display)] text-3xl">
          Suas missões
        </h2>
        <p className="text-base text-[var(--pixel-subtext)]">
          {completedCount} de {tasks.length} concluídas
        </p>
        <div
          className="mt-3 h-3 overflow-hidden rounded-full bg-[var(--pixel-muted)]"
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full bg-[var(--pixel-primary)] transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <div className="grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr))]">
        {tasks.map((task, index) => (
          <TaskCard key={task.id} task={task} index={index} onToggle={onToggle} />
        ))}
      </div>
    </section>
  );
}
