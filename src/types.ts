export interface Task {
  id: string;
  description: string;
  state: "new" | "done";
}

export interface Column {
  name: string;
  list: Task[];
}
