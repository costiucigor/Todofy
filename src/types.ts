export interface Subtask {
  id: string;
  text: string;
  done: boolean;
}

export interface Task {
  id: string;
  description: string;
  state: "new" | "done";
  createdAt: number;
  // When the task was ticked off; done tasks are cleared once their column's period is over
  doneAt?: number;
  notes?: string;
  subtasks?: Subtask[];
  // Time of the reminder notification (ms since epoch)
  remindAt?: number;
  // Page the task was saved from with the context menu
  url?: string;
}

export interface Column {
  name: ColumnName;
  list: Task[];
}

export type ColumnName = "Today" | "Week" | "Month";

export interface TaskData {
  columns: Column[];
  // Last change in any tab or on any device, so the newest copy wins
  updatedAt: number;
  // Week and month keys whose "move open tasks" offer was already answered
  offered: { week?: string; month?: string };
  // Day key → tasks ticked off that day
  doneByDay: Record<string, number>;
}
