
export enum AppState {
  WELCOME = 'WELCOME',
  IDLE = 'IDLE',
  GENERATING_QUOTES = 'GENERATING_QUOTES',
  SELECTING_QUOTE = 'SELECTING_QUOTE',
  EDITING_POST = 'EDITING_POST',
  GENERATING_VIDEO = 'GENERATING_VIDEO',
}

export interface Quote {
  text: string;
  author: string;
  category: string;
}

export interface GeneratedImage {
  url: string; // Base64 or Blob URL
  mimeType: string;
}

export enum AspectRatio {
  SQUARE = '1:1',
  PORTRAIT = '4:5',
  STORY = '9:16',
}

export enum FontStyle {
  CINZEL = 'Cinzel',
  DANCING = 'Dancing Script',
  VIBES = 'Great Vibes',
  PLAYFAIR = 'Playfair Display',
  MONTSERRAT = 'Montserrat',
}

export type HorizontalAlign = 'left' | 'center' | 'right';
export type VerticalAlign = 'top' | 'middle' | 'bottom';

export interface PostConfig {
  quote: Quote;
  backgroundImage?: string;
  aspectRatio: AspectRatio;
  fontStyle: FontStyle;
  fontSize: number;
  overlayOpacity: number;
  textColor: string;
  showAuthor?: boolean; // New property
  // Watermark Configuration
  watermarkText?: string;
  watermarkOpacity?: number;
  watermarkFontSize?: number;
  watermarkFont?: string;
  watermarkHorizontalAlign?: HorizontalAlign;
  watermarkVerticalAlign?: VerticalAlign;
  watermarkShadow?: boolean;
}

export type ChatMessage = {
  role: 'user' | 'model';
  text: string;
};