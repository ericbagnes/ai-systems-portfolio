import { QuizAnswers } from '@/types/quiz';
import { getQuizValue } from '@/state/quiz-store';

export type QuizFieldType = 'single' | 'multi';

export interface QuizOption {
  value: string;
  label: string;
}

export interface QuizField {
  path: string;
  label: string;
  type: QuizFieldType;
  options: QuizOption[];
  minSelections?: number; // for multi, default 1
}

export interface QuizStepConfig {
  route: string;
  title: string;
  subtitle: string;
  fields: QuizField[];
}

export const QUIZ_STEPS: QuizStepConfig[] = [
  {
    route: 'interests',
    title: 'What lights you up?',
    subtitle: "Your passions, your hobbies — everything that pulls you in, even the stuff you'd do for free.",
    fields: [
      {
        path: 'interests',
        label: 'Passions & interests',
        type: 'multi',
        options: [
          { value: 'writing_content', label: 'Writing & storytelling' },
          { value: 'design_visual', label: 'Design & visual art' },
          { value: 'tech_building', label: 'Building tech & apps' },
          { value: 'teaching_coaching', label: 'Teaching & coaching' },
          { value: 'fitness_wellness', label: 'Fitness & wellness' },
          { value: 'food_cooking', label: 'Food & cooking' },
          { value: 'fashion_style', label: 'Fashion & style' },
          { value: 'organizing_admin', label: 'Organizing & systems' },
          { value: 'sales_persuasion', label: 'Sales & persuasion' },
          { value: 'animals_pets', label: 'Animals & pets' },
          { value: 'outdoors_manual', label: 'Outdoors & hands-on work' },
          { value: 'numbers_finance', label: 'Numbers & finance' },
          { value: 'photography', label: 'Photography & visual storytelling' },
          { value: 'music_audio', label: 'Music & audio' },
          { value: 'gaming', label: 'Gaming & esports culture' },
          { value: 'travel', label: 'Travel & exploring new places' },
          { value: 'beauty_selfcare', label: 'Beauty & self-care' },
          { value: 'diy_making', label: 'DIY & making things' },
          { value: 'cars_mechanics', label: 'Cars & mechanical tinkering' },
          { value: 'gardening', label: 'Gardening & growing things' },
          { value: 'reading_research', label: 'Reading & going down rabbit holes' },
          { value: 'performing_speaking', label: 'Performing & public speaking' },
          { value: 'volunteering_causes', label: 'Volunteering & causes you care about' },
          { value: 'money_game', label: 'Investing & the money game' },
        ],
      },
    ],
  },
  {
    route: 'strengths',
    title: 'What are you actually great at?',
    subtitle: 'Be honest, not humble — this is where your edge comes from.',
    fields: [
      {
        path: 'strengths',
        label: 'Strengths & skills',
        type: 'multi',
        options: [
          { value: 'communication', label: 'Communication' },
          { value: 'sales', label: 'Selling / persuading' },
          { value: 'organization', label: 'Organization' },
          { value: 'creativity', label: 'Creativity' },
          { value: 'technical_skills', label: 'Technical skills' },
          { value: 'people_skills', label: 'Reading people' },
          { value: 'discipline', label: 'Discipline & consistency' },
          { value: 'problem_solving', label: 'Problem solving' },
          { value: 'attention_to_detail', label: 'Attention to detail' },
          { value: 'physical_stamina', label: 'Physical stamina' },
          { value: 'leadership', label: 'Leading & motivating others' },
          { value: 'negotiation', label: 'Negotiating & closing deals' },
          { value: 'financial_literacy', label: 'Managing money well' },
          { value: 'adaptability', label: 'Adapting fast when things change' },
          { value: 'multitasking', label: 'Juggling multiple things at once' },
          { value: 'networking_skill', label: 'Building relationships & networking' },
          { value: 'time_management', label: 'Staying on schedule, always' },
          { value: 'resilience', label: 'Bouncing back from setbacks' },
          { value: 'research_skill', label: 'Digging deep & researching' },
          { value: 'confident_speaker', label: 'Speaking confidently in front of people' },
        ],
      },
    ],
  },
  {
    route: 'resources',
    title: 'What can you actually put in?',
    subtitle: "Time and money, realistically — not your best week. No shame in starting small.",
    fields: [
      {
        path: 'time_per_week',
        label: 'Free time per week',
        type: 'single',
        options: [
          { value: '<5', label: 'Under 5 hrs' },
          { value: '5-10', label: '5–10 hrs' },
          { value: '10-20', label: '10–20 hrs' },
          { value: '20+', label: '20+ hrs' },
        ],
      },
      {
        path: 'budget',
        label: 'Money you can put in to start',
        type: 'single',
        options: [
          { value: '0-50', label: '$0–50' },
          { value: '51-500', label: '$51–500' },
          { value: '501-2000', label: '$501–2,000' },
          { value: '2000+', label: '$2,000+' },
        ],
      },
      {
        path: 'tools_owned',
        label: 'What you already have',
        type: 'multi',
        options: [
          { value: 'laptop', label: 'Laptop' },
          { value: 'smartphone', label: 'Smartphone' },
          { value: 'car', label: 'Car' },
          { value: 'camera', label: 'Camera / good camera phone' },
          { value: 'storage_space', label: 'Storage space' },
          { value: 'design_software', label: 'Design software' },
          { value: 'craft_tools', label: 'Craft / maker tools' },
          { value: 'printer', label: 'Printer' },
          { value: 'drawing_tablet', label: 'Drawing tablet' },
          { value: 'microphone_audio', label: 'Microphone / audio gear' },
          { value: 'sewing_machine', label: 'Sewing machine' },
          { value: 'cleaning_equipment', label: 'Cleaning equipment' },
          { value: 'truck_or_van', label: 'Truck or van' },
          { value: 'home_office_setup', label: 'Dedicated home office' },
        ],
      },
    ],
  },
  {
    route: 'leverage',
    title: "What's already working in your favor?",
    subtitle: 'Your edge — network, assets, anything you can lean on to move faster.',
    fields: [
      {
        path: 'leverage.network_size',
        label: 'Your network',
        type: 'single',
        options: [
          { value: 'small', label: 'Small — a few people' },
          { value: 'medium', label: 'Medium — decent reach' },
          { value: 'large', label: 'Large — well connected' },
        ],
      },
      {
        path: 'leverage.has_audience',
        label: 'Do you have any kind of online audience?',
        type: 'single',
        options: [
          { value: 'yes', label: 'Yes' },
          { value: 'no', label: 'Not yet' },
        ],
      },
      {
        path: 'leverage.assets',
        label: 'Assets you can use',
        type: 'multi',
        minSelections: 0,
        options: [
          { value: 'car', label: 'Car' },
          { value: 'storage_space', label: 'Storage space' },
          { value: 'camera_equipment', label: 'Camera equipment' },
          { value: 'existing_audience', label: 'Existing audience' },
          { value: 'industry_contacts', label: 'Industry contacts' },
          { value: 'spare_room', label: 'Spare room / garage' },
          { value: 'savings_capital', label: 'Savings to invest' },
          { value: 'certifications', label: 'A certification or license' },
          { value: 'mentor_or_partner', label: 'A mentor or business partner' },
          { value: 'email_list', label: 'An email list' },
          { value: 'website_domain', label: 'A website or domain' },
          { value: 'portfolio_of_work', label: 'A portfolio of past work' },
        ],
      },
    ],
  },
  {
    route: 'location-age',
    title: 'Where are you starting from?',
    subtitle: "This shapes what's actually practical for you — and what's about to work in your favor.",
    fields: [
      {
        path: 'location_type',
        label: 'Where you live',
        type: 'single',
        options: [
          { value: 'urban', label: 'Urban' },
          { value: 'suburban', label: 'Suburban' },
          { value: 'rural', label: 'Rural' },
        ],
      },
      {
        path: 'remote_preference',
        label: 'Remote vs. local work',
        type: 'single',
        options: [
          { value: 'remote_only', label: 'Remote only' },
          { value: 'remote_preferred', label: 'Prefer remote' },
          { value: 'local_ok', label: 'Local work is fine' },
        ],
      },
      {
        path: 'age_range',
        label: 'Age range',
        type: 'single',
        options: [
          { value: '13-17', label: '13–17' },
          { value: '18-24', label: '18–24' },
          { value: '25-34', label: '25–34' },
          { value: '35-44', label: '35–44' },
          { value: '45-54', label: '45–54' },
          { value: '55+', label: '55+' },
        ],
      },
      {
        path: 'country',
        label: 'Country',
        type: 'single',
        options: [
          { value: 'US', label: 'United States' },
          { value: 'PH', label: 'Philippines' },
          { value: 'GB', label: 'United Kingdom' },
          { value: 'CA', label: 'Canada' },
          { value: 'AU', label: 'Australia' },
          { value: 'IN', label: 'India' },
          { value: 'OTHER', label: 'Somewhere else' },
        ],
      },
    ],
  },
  {
    route: 'experience',
    title: "What's your background?",
    subtitle: 'Past work counts, even if it feels unrelated — every job taught you something you can use.',
    fields: [
      {
        path: 'work_experience',
        label: 'Work experience',
        type: 'multi',
        options: [
          { value: 'retail', label: 'Retail' },
          { value: 'food_service', label: 'Food service' },
          { value: 'office_admin', label: 'Office / admin' },
          { value: 'customer_service', label: 'Customer service' },
          { value: 'skilled_trade', label: 'Skilled trade' },
          { value: 'healthcare', label: 'Healthcare' },
          { value: 'education', label: 'Education' },
          { value: 'sales', label: 'Sales' },
          { value: 'tech_it', label: 'Tech / IT' },
          { value: 'hospitality', label: 'Hospitality' },
          { value: 'warehouse_logistics', label: 'Warehouse / logistics' },
          { value: 'creative_media', label: 'Creative / media' },
          { value: 'finance_accounting', label: 'Finance / accounting' },
          { value: 'freelance_gig_work', label: 'Freelance / gig work' },
          { value: 'none_yet', label: 'No work experience yet' },
        ],
      },
    ],
  },
  {
    route: 'risk-horizon',
    title: 'Last stretch.',
    subtitle: 'How you want to play this — your call, no wrong answer.',
    fields: [
      {
        path: 'risk_tolerance',
        label: 'Risk tolerance',
        type: 'single',
        options: [
          { value: 'low', label: 'Low — keep it safe' },
          { value: 'medium', label: 'Medium' },
          { value: 'high', label: 'High — go big' },
        ],
      },
      {
        path: 'time_horizon',
        label: 'What you need right now',
        type: 'single',
        options: [
          { value: 'need_income_fast', label: 'Income fast' },
          { value: 'build_steadily', label: 'Build steadily' },
          { value: 'long_term_scale', label: 'Long-term, willing to wait' },
        ],
      },
    ],
  },
];

export function isFieldComplete(field: QuizField, answers: QuizAnswers): boolean {
  const value = getQuizValue(answers, field.path);
  if (field.type === 'multi') {
    const min = field.minSelections ?? 1;
    return Array.isArray(value) && value.length >= min;
  }
  return typeof value === 'string' && value.length > 0;
}

export function isStepComplete(step: QuizStepConfig, answers: QuizAnswers): boolean {
  return step.fields.every((field) => isFieldComplete(field, answers));
}
