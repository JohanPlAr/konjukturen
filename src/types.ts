export type Regime = 'Contraction' | 'Slowdown' | 'Normal' | 'Expansion' | 'Overheating';

export interface MonthlyObservation {
  date: string;
  overallIndex: number;
  temperature: number;
  gdpGrowth: number;
  unemployment: number;
  cpif: number;
  policyRate: number;
  verticals: Record<string, number>;
}

export interface CycleData {
  updatedAt: string;
  source: string;
  methodology: string;
  months: MonthlyObservation[];
}

export interface VerticalDefinition {
  slug: string;
  name: string;
  swedishName: string;
  shortName: string;
  color: string;
  description: string;
}

export const VERTICALS: VerticalDefinition[] = [
  {
    slug: 'manufacturing',
    name: 'Manufacturing',
    swedishName: 'Tillverkningsindustri',
    shortName: 'Industry',
    color: '#3175c8',
    description: 'Sweden’s export engine and industrial backbone.',
  },
  {
    slug: 'construction',
    name: 'Construction',
    swedishName: 'Byggverksamhet',
    shortName: 'Construction',
    color: '#c88a37',
    description: 'A forward-looking read on building activity and investment.',
  },
  {
    slug: 'retail',
    name: 'Retail trade',
    swedishName: 'Detaljhandel',
    shortName: 'Retail',
    color: '#718f67',
    description: 'A pulse check on household-facing commerce.',
  },
  {
    slug: 'services',
    name: 'Private services',
    swedishName: 'Tjänstesektor',
    shortName: 'Services',
    color: '#8b76b8',
    description: 'Business services, transport, hospitality and more.',
  },
  {
    slug: 'households',
    name: 'Households',
    swedishName: 'Hushåll',
    shortName: 'Households',
    color: '#ca7180',
    description: 'How Swedish households feel about the economy ahead.',
  },
];
