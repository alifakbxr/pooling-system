import { AxiosResponse } from 'axios';
import {
  Poll,
  PollResults,
  CreatePollRequest,
  UpdatePollRequest,
  PollListResponse,
  VoteRequest,
  VoteResponse,
  VoteHistoryResponse
} from '../types/poll';
import apiService from './api';

class PollApiService {
  // Poll CRUD operations
  async getPolls(page = 1, limit = 10): Promise<AxiosResponse<PollListResponse>> {
    return apiService.get(`/polls?page=${page}&limit=${limit}`);
  }

  async getPoll(pollId: number): Promise<AxiosResponse<{ poll: Poll }>> {
    return apiService.get(`/polls/${pollId}`);
  }

  async createPoll(pollData: CreatePollRequest): Promise<AxiosResponse<{ poll: Poll }>> {
    return apiService.post('/polls', pollData);
  }

  async updatePoll(pollId: number, pollData: UpdatePollRequest): Promise<AxiosResponse<{ poll: Poll }>> {
    return apiService.put(`/polls/${pollId}`, pollData);
  }

  async deletePoll(pollId: number): Promise<AxiosResponse<{ message: string }>> {
    return apiService.delete(`/polls/${pollId}`);
  }

  // Poll results
  async getPollResults(pollId: number): Promise<AxiosResponse<{ results: PollResults }>> {
    return apiService.get(`/polls/${pollId}/results`);
  }

  // Voting
  async submitVote(pollId: number, voteData: VoteRequest): Promise<AxiosResponse<{ vote: VoteResponse; message: string }>> {
    return apiService.post(`/polls/${pollId}/vote`, voteData);
  }

  async getVoteHistory(page = 1, limit = 10): Promise<AxiosResponse<VoteHistoryResponse>> {
    return apiService.get(`/votes/history?page=${page}&limit=${limit}`);
  }

  async getUserVoteForPoll(pollId: number): Promise<AxiosResponse<{ vote: VoteResponse }>> {
    return apiService.get(`/polls/${pollId}/vote`);
  }

  async deleteVote(pollId: number): Promise<AxiosResponse<{ message: string }>> {
    return apiService.delete(`/polls/${pollId}/vote`);
  }

  // Utility methods
  generateOptionId(index: number): string {
    return `option_${index + 1}`;
  }

  validatePollData(pollData: CreatePollRequest): string[] {
    const errors: string[] = [];

    if (!pollData.title.trim()) {
      errors.push('Poll title is required');
    }

    if (pollData.title.length > 255) {
      errors.push('Poll title must be less than 255 characters');
    }

    if (!pollData.options || pollData.options.length < 2) {
      errors.push('Poll must have at least 2 options');
    }

    if (pollData.options.some(option => !option.text.trim())) {
      errors.push('All poll options must have text');
    }

    if (pollData.expires_at) {
      const expiryDate = new Date(pollData.expires_at);
      const now = new Date();
      if (expiryDate <= now) {
        errors.push('Expiry date must be in the future');
      }
    }

    return errors;
  }

  formatPollForDisplay(poll: Poll): Poll {
    return {
      ...poll,
      options: poll.options.map((option, index) => ({
        ...option,
        color: this.getOptionColor(index),
      })),
    };
  }

  private getOptionColor(index: number): string {
    const colors = [
      '#1976d2', // Blue
      '#dc004e', // Pink
      '#388e3c', // Green
      '#f57c00', // Orange
      '#7b1fa2', // Purple
      '#d32f2f', // Red
      '#0288d1', // Light Blue
      '#689f38', // Light Green
      '#f57f17', // Amber
      '#512da8', // Deep Purple
    ];
    return colors[index % colors.length];
  }
}

// Create and export singleton instance
export const pollApiService = new PollApiService();
export default pollApiService;