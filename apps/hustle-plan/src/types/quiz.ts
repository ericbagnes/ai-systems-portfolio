export interface QuizAnswers {
  interests: string[];
  strengths: string[];
  time_per_week: '' | '<5' | '5-10' | '10-20' | '20+';
  budget: '' | '0-50' | '51-500' | '501-2000' | '2000+';
  tools_owned: string[];
  leverage: {
    network_size: '' | 'small' | 'medium' | 'large';
    has_audience: '' | 'yes' | 'no';
    assets: string[];
  };
  location_type: '' | 'urban' | 'suburban' | 'rural';
  remote_preference: '' | 'remote_only' | 'remote_preferred' | 'local_ok';
  age_range: '' | '13-17' | '18-24' | '25-34' | '35-44' | '45-54' | '55+';
  country: '' | 'US' | 'PH' | 'GB' | 'CA' | 'AU' | 'IN' | 'OTHER';
  work_experience: string[];
  risk_tolerance: '' | 'low' | 'medium' | 'high';
  time_horizon: '' | 'need_income_fast' | 'build_steadily' | 'long_term_scale';
}

export const EMPTY_ANSWERS: QuizAnswers = {
  interests: [],
  strengths: [],
  time_per_week: '',
  budget: '',
  tools_owned: [],
  leverage: { network_size: '', has_audience: '', assets: [] },
  location_type: '',
  remote_preference: '',
  age_range: '',
  country: '',
  work_experience: [],
  risk_tolerance: '',
  time_horizon: '',
};
