import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { VoteRequest, VoteResponse, VoteHistoryResponse } from '../../types/poll';
import pollApiService from '../../services/pollApi';

interface VoteState {
  votes: VoteResponse[];
  userVotes: Map<number, VoteResponse>; // pollId -> vote
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

const initialState: VoteState = {
  votes: [],
  userVotes: new Map(),
  loading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  },
};

// Async thunks
export const submitVote = createAsyncThunk(
  'votes/submitVote',
  async ({ pollId, voteData }: { pollId: number; voteData: VoteRequest }, { rejectWithValue }) => {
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

export const fetchVoteHistory = createAsyncThunk(
  'votes/fetchVoteHistory',
  async ({ page = 1, limit = 10 }: { page?: number; limit?: number }, { rejectWithValue }) => {
    try {
      const response = await pollApiService.getVoteHistory(page, limit);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || 'Failed to fetch vote history'
      );
    }
  }
);

export const fetchUserVoteForPoll = createAsyncThunk(
  'votes/fetchUserVoteForPoll',
  async (pollId: number, { rejectWithValue }) => {
    try {
      const response = await pollApiService.getUserVoteForPoll(pollId);
      return { pollId, vote: response.data.vote };
    } catch (error: any) {
      // User hasn't voted yet, this is expected
      return { pollId, vote: null };
    }
  }
);

export const deleteUserVote = createAsyncThunk(
  'votes/deleteUserVote',
  async (pollId: number, { rejectWithValue }) => {
    try {
      await pollApiService.deleteVote(pollId);
      return pollId;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.error || 'Failed to delete vote'
      );
    }
  }
);

const voteSlice = createSlice({
  name: 'votes',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setUserVote: (state, action: PayloadAction<{ pollId: number; vote: VoteResponse | null }>) => {
      const { pollId, vote } = action.payload;
      if (vote) {
        state.userVotes.set(pollId, vote);
      } else {
        state.userVotes.delete(pollId);
      }
    },
    clearUserVote: (state, action: PayloadAction<number>) => {
      state.userVotes.delete(action.payload);
    },
    clearAllUserVotes: (state) => {
      state.userVotes.clear();
    },
  },
  extraReducers: (builder) => {
    builder
      // Submit Vote
      .addCase(submitVote.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(submitVote.fulfilled, (state, action) => {
        state.loading = false;
        const vote = action.payload.vote;
        if (vote) {
          state.votes.unshift(vote);
          state.userVotes.set(vote.poll_id, vote);
        }
        state.error = null;
      })
      .addCase(submitVote.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Fetch Vote History
      .addCase(fetchVoteHistory.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchVoteHistory.fulfilled, (state, action: PayloadAction<VoteHistoryResponse>) => {
        state.loading = false;
        state.votes = action.payload.votes;
        state.pagination = action.payload.pagination;
        state.error = null;
      })
      .addCase(fetchVoteHistory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Fetch User Vote for Poll
      .addCase(fetchUserVoteForPoll.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUserVoteForPoll.fulfilled, (state, action) => {
        state.loading = false;
        const { pollId, vote } = action.payload;
        if (vote) {
          state.userVotes.set(pollId, vote);
        } else {
          state.userVotes.delete(pollId);
        }
        state.error = null;
      })
      .addCase(fetchUserVoteForPoll.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Delete User Vote
      .addCase(deleteUserVote.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteUserVote.fulfilled, (state, action) => {
        state.loading = false;
        state.userVotes.delete(action.payload);
        // Remove from votes list
        state.votes = state.votes.filter(vote => vote.poll_id !== action.payload);
        state.error = null;
      })
      .addCase(deleteUserVote.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const {
  clearError,
  setUserVote,
  clearUserVote,
  clearAllUserVotes,
} = voteSlice.actions;

export default voteSlice.reducer;