import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Poll, PollResults, CreatePollRequest, UpdatePollRequest, PollListResponse } from '../../types/poll';
import pollApiService from '../../services/pollApi';

interface PollState {
  polls: Poll[];
  currentPoll: Poll | null;
  pollResults: PollResults | null;
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  filters: {
    status?: 'active' | 'inactive' | 'expired';
    sortBy?: 'created_at' | 'title' | 'total_votes';
    sortOrder?: 'asc' | 'desc';
  };
}

const initialState: PollState = {
  polls: [],
  currentPoll: null,
  pollResults: null,
  loading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 12,
    total: 0,
    pages: 0,
  },
  filters: {
    sortBy: 'created_at',
    sortOrder: 'desc',
  },
};

// Async thunks
export const fetchPolls = createAsyncThunk(
  'polls/fetchPolls',
  async ({ page = 1, limit = 12 }: { page?: number; limit?: number }, { rejectWithValue }) => {
    try {
      const response = await pollApiService.getPolls(page, limit);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || 'Failed to fetch polls'
      );
    }
  }
);

export const fetchPollById = createAsyncThunk(
  'polls/fetchPollById',
  async (pollId: number, { rejectWithValue }) => {
    try {
      const response = await pollApiService.getPoll(pollId);
      return response.data.poll;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || 'Failed to fetch poll'
      );
    }
  }
);

export const createPoll = createAsyncThunk(
  'polls/createPoll',
  async (pollData: CreatePollRequest, { rejectWithValue }) => {
    try {
      const response = await pollApiService.createPoll(pollData);
      return response.data.poll;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || 'Failed to create poll'
      );
    }
  }
);

export const updatePoll = createAsyncThunk(
  'polls/updatePoll',
  async ({ pollId, pollData }: { pollId: number; pollData: UpdatePollRequest }, { rejectWithValue }) => {
    try {
      const response = await pollApiService.updatePoll(pollId, pollData);
      return response.data.poll;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || 'Failed to update poll'
      );
    }
  }
);

export const deletePoll = createAsyncThunk(
  'polls/deletePoll',
  async (pollId: number, { rejectWithValue }) => {
    try {
      await pollApiService.deletePoll(pollId);
      return pollId;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || 'Failed to delete poll'
      );
    }
  }
);

export const fetchPollResults = createAsyncThunk(
  'polls/fetchPollResults',
  async (pollId: number, { rejectWithValue }) => {
    try {
      const response = await pollApiService.getPollResults(pollId);
      return response.data.results;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || 'Failed to fetch poll results'
      );
    }
  }
);

export const submitVote = createAsyncThunk(
  'polls/submitVote',
  async ({ pollId, voteData }: { pollId: number; voteData: any }, { rejectWithValue }) => {
    try {
      const response = await pollApiService.submitVote(pollId, voteData);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || 'Failed to submit vote'
      );
    }
  }
);

const pollSlice = createSlice({
  name: 'polls',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setCurrentPoll: (state, action: PayloadAction<Poll | null>) => {
      state.currentPoll = action.payload;
    },
    clearCurrentPoll: (state) => {
      state.currentPoll = null;
    },
    setFilters: (state, action: PayloadAction<Partial<PollState['filters']>>) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearFilters: (state) => {
      state.filters = initialState.filters;
    },
    setPagination: (state, action: PayloadAction<Partial<PollState['pagination']>>) => {
      state.pagination = { ...state.pagination, ...action.payload };
    },
    updatePollInList: (state, action: PayloadAction<Poll>) => {
      const index = state.polls.findIndex(poll => poll.id === action.payload.id);
      if (index !== -1) {
        state.polls[index] = action.payload;
      }
    },
    removePollFromList: (state, action: PayloadAction<number>) => {
      state.polls = state.polls.filter(poll => poll.id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Polls
      .addCase(fetchPolls.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPolls.fulfilled, (state, action: PayloadAction<PollListResponse>) => {
        state.loading = false;
        state.polls = action.payload.polls;
        state.pagination = action.payload.pagination;
        state.error = null;
      })
      .addCase(fetchPolls.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Fetch Poll By ID
      .addCase(fetchPollById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPollById.fulfilled, (state, action: PayloadAction<Poll>) => {
        state.loading = false;
        state.currentPoll = action.payload;
        state.error = null;
      })
      .addCase(fetchPollById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Create Poll
      .addCase(createPoll.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createPoll.fulfilled, (state, action: PayloadAction<Poll>) => {
        state.loading = false;
        state.polls.unshift(action.payload); // Add to beginning of list
        state.error = null;
      })
      .addCase(createPoll.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Update Poll
      .addCase(updatePoll.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updatePoll.fulfilled, (state, action: PayloadAction<Poll>) => {
        state.loading = false;
        // Update in polls list
        const index = state.polls.findIndex(poll => poll.id === action.payload.id);
        if (index !== -1) {
          state.polls[index] = action.payload;
        }
        // Update current poll if it's the same
        if (state.currentPoll?.id === action.payload.id) {
          state.currentPoll = action.payload;
        }
        state.error = null;
      })
      .addCase(updatePoll.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Delete Poll
      .addCase(deletePoll.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deletePoll.fulfilled, (state, action: PayloadAction<number>) => {
        state.loading = false;
        state.polls = state.polls.filter(poll => poll.id !== action.payload);
        if (state.currentPoll?.id === action.payload) {
          state.currentPoll = null;
        }
        state.error = null;
      })
      .addCase(deletePoll.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Fetch Poll Results
      .addCase(fetchPollResults.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPollResults.fulfilled, (state, action: PayloadAction<PollResults>) => {
        state.loading = false;
        state.pollResults = action.payload;
        state.error = null;
      })
      .addCase(fetchPollResults.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Submit Vote
      .addCase(submitVote.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(submitVote.fulfilled, (state, action) => {
        state.loading = false;
        // Update poll vote count in the list
        const poll = state.polls.find(p => p.id === action.payload.vote.poll_id);
        if (poll) {
          poll.total_votes += 1;
        }
        // Update current poll if it's the same
        if (state.currentPoll?.id === action.payload.vote.poll_id) {
          state.currentPoll.total_votes += 1;
        }
        state.error = null;
      })
      .addCase(submitVote.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const {
  clearError,
  setCurrentPoll,
  clearCurrentPoll,
  setFilters,
  clearFilters,
  setPagination,
  updatePollInList,
  removePollFromList,
} = pollSlice.actions;

export default pollSlice.reducer;