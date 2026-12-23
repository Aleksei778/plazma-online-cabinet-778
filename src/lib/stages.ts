export const stages = [
  { id: "received", label: "Принята", title: "Заявка принята" },
  { id: "matching", label: "Подбор товаров", title: "Подбираем товары" },
  { id: "review", label: "Согласование", title: "Проверьте предложение" },
  { id: "confirmed", label: "Подтверждена", title: "Заявка подтверждена" },
] as const;

export type Stage = (typeof stages)[number]["id"];

export function isStage(value: unknown): value is Stage {
  return stages.some(({ id }) => id === value);
}

export function stageUrl(stage: Stage) {
  return stage === "matching" ? "/" : `/?stage=${stage}`;
}
