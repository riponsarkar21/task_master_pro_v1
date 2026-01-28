
export enum ShiftType {
  A = 'A',
  B = 'B',
  C = 'C',
  G = 'G',
  CUSTOM = 'CUSTOM'
}

export enum AppPermission {
  DASHBOARD = 'Dashboard',
  USERS = 'Users',
  SHIFTS = 'Patterns',
  TASKS = 'Tasks',
  GOALS = 'Goals',
  DOCS = 'Docs',
  TRACKER = 'Task Tracker'
}

export interface Shift {
  id: string;
  label: string;
  type: ShiftType;
  startTime: string;
  endTime: string;
}

export interface User {
  id: string;
  userId: string;
  username: string;
  password?: string;
  mobile: string;
  email: string;
  designation: string;
  section: string;
  department: string;
  image: string;
  permissions: AppPermission[];
  isActive: boolean;
}

export interface Task {
  id: string;
  title: string;
  assignedShiftIds: string[];
  assignedUserId: string; // Changed from assignedUserIds to track individual progress
  isActive: boolean;
  isCompleted: boolean;
  createdAt: number;
}

// Added missing Responsibility interface definition
export interface Responsibility {
  id: string;
  title: string;
  assignedShiftIds: string[];
  assignedUserIds: string[];
  isActive: boolean;
  createdAt: number;
}

export enum GoalCategory {
  THREE_DAY = '3-Day',
  WEEKLY = 'Weekly',
  MONTHLY = 'Monthly',
  YEARLY = 'Yearly',
  CUSTOM = 'Custom'
}

export interface GoalStep {
  id: string;
  title: string;
  completed: boolean;
}

export interface Goal {
  id: string;
  title: string;
  category: GoalCategory;
  deadline: string;
  assignedUserId: string; // Track individual goal progress
  steps: GoalStep[];
  completed: boolean;
  points: number;
}

export interface Document {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: number;
}

export interface UserStats {
  points: number;
  level: number;
  completedTasks: number;
  quizzesTaken: number;
}

export interface AppData {
  shifts: Shift[];
  users: User[];
  tasks: Task[];
  goals: Goal[];
  documents: Document[];
  stats: UserStats;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}
