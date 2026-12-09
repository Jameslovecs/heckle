export type Tone = 'gentle' | 'spicy' | 'savage';
export type Category = 'work' | 'dating' | 'tech' | 'money' | 'daily' | 'food';
export interface Persona { id: string; name: string; handle: string; inspiration: string; role: string; bio: string; color: string; ink: string; initial: string; voice: string; }
export interface Reply { id: string; personaId: string | 'you'; text: string; origin?: 'ai' | 'instant'; }
export interface Roast { id: string; topic: string; category: Category; tone: Tone; posts: Reply[]; createdAt: number; source: 'editorial' | 'instant' | 'ai' | 'mixed'; fallback?: boolean; }
export interface Preferences { tone: Tone; clean: boolean; }
export interface AppState { version: 1; roasts: Roast[]; saved: string[]; liked: string[]; following: string[]; hidden: string[]; preferences: Preferences; }
