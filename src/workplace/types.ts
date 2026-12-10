export type Mood = "roast" | "win" | "confession";
export type Reaction = "laugh" | "same" | "cheer";
export interface Company {
  id: string;
  name: string;
  initials: string;
  color: string;
  description: string;
}
export interface Channel {
  id: string;
  name: string;
  description: string;
  icon: string;
}
export interface Poll {
  options: string[];
  counts: number[];
  myVote: number | null;
  total: number;
}
export interface Post {
  id: string;
  title: string;
  body: string;
  company: string;
  channel: string;
  mood: Mood;
  author: string;
  source: "editorial" | "community";
  createdAt: number;
  updatedAt: number;
  status: "published" | "removed" | "held";
  mine: boolean;
  reactions: Record<Reaction, number>;
  myReaction: Reaction | null;
  commentCount: number;
  poll: Poll | null;
}
export interface Comment {
  id: string;
  postId: string;
  body: string;
  author: string;
  createdAt: number;
  mine: boolean;
  status: "published" | "removed" | "held";
  source: "community" | "editorial";
}
export interface Draft {
  id: string;
  title: string;
  body: string;
  company: string;
  channel: string;
  mood: Mood;
  options: string[];
}
export interface Feed {
  posts: Post[];
  nextOffset: number | null;
  total: number;
}
export interface Session {
  token: string;
}
export interface LocalPreferences {
  followed: string[];
  saved: string[];
  hidden: string[];
}
export interface SeedPost {
  id: string;
  title: string;
  body: string;
  company: string;
  channel: string;
  mood: Mood;
  options?: string[];
  comments?: string[];
}
