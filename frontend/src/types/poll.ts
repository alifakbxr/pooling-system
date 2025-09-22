export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'admin' | 'moderator' | 'user';
  is_active: boolean;
  created_at: string;
}

export interface PollOption {
  id: string;
  text: string;
  color?: string;
}

export interface Poll {
  id: number;
  title: string;
  description: string;
  options: PollOption[];
  created_by: number;
  created_by_user?: {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
  };
  is_active: boolean;
  is_anonymous: boolean;
  allow_multiple_votes: boolean;
  expires_at?: string;
  total_votes: number;
  created_at: string;
  updated_at: string;
}

export interface PollResults {
  poll_id: number;
  title: string;
  total_votes: number;
  results: OptionResult[];
  last_updated: string;
}

export interface OptionResult {
  option_id: string;
  text: string;
  votes: number;
  percentage: number;
}

export interface CreatePollRequest {
  title: string;
  description: string;
  options: PollOption[];
  is_anonymous: boolean;
  allow_multiple_votes: boolean;
  expires_at?: string;
}

export interface UpdatePollRequest {
  title?: string;
  description?: string;
  options?: PollOption[];
  is_active?: boolean;
  is_anonymous?: boolean;
  allow_multiple_votes?: boolean;
  expires_at?: string;
}

export interface VoteRequest {
  option_id: string;
}

export interface VoteResponse {
  id: number;
  poll_id: number;
  option_id: string;
  timestamp: string;
  created_at: string;
}

export interface PollListResponse {
  polls: Poll[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface VoteHistoryResponse {
  votes: VoteResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}