export interface Hustle {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  category: string;
  description: string;
  startup_cost_range: string;
  income_range: string;
}

export interface RoadmapStep {
  title: string;
  description: string;
}

export interface RoadmapPhase {
  phase_order: number;
  phase_title: string;
  phase_timeframe: string;
  steps: RoadmapStep[];
}
