export interface Quote {
  text: string;
  author: string;
}

export type QuoteTheme = 'kickoff' | 'success';

// Kept short and to widely-documented, uncontested attributions — no "internet famous" quotes
// with disputed sourcing.
const QUOTES: Record<QuoteTheme, Quote[]> = {
  kickoff: [
    { text: 'The way to get started is to quit talking and begin doing.', author: 'Walt Disney' },
    { text: "You don't have to be great to start, but you have to start to be great.", author: 'Zig Ziglar' },
    { text: 'A journey of a thousand miles begins with a single step.', author: 'Lao Tzu' },
    { text: 'The best time to plant a tree was 20 years ago. The second best time is now.', author: 'Chinese Proverb' },
    { text: 'Well done is better than well said.', author: 'Benjamin Franklin' },
  ],
  success: [
    { text: 'Success is the sum of small efforts, repeated day in and day out.', author: 'Robert Collier' },
    { text: "It always seems impossible until it's done.", author: 'Nelson Mandela' },
    { text: 'The future belongs to those who believe in the beauty of their dreams.', author: 'Eleanor Roosevelt' },
    { text: "Hard work beats talent when talent doesn't work hard.", author: 'Tim Notke' },
    { text: 'The only way to do great work is to love what you do.', author: 'Steve Jobs' },
  ],
};

export function getRandomQuote(theme: QuoteTheme): Quote {
  const bank = QUOTES[theme];
  return bank[Math.floor(Math.random() * bank.length)];
}
