import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Card,
  CardContent,
  Box,
  Button,
  Alert,
  CircularProgress,
  Chip,
  RadioGroup,
  FormControlLabel,
  Radio,
  Checkbox,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  HowToVote as VoteIcon,
  Schedule as ScheduleIcon,
  People as PeopleIcon,
  Lock as LockIcon,
  LockOpen as LockOpenIcon,
  Wifi as WifiIcon,
  WifiOff as WifiOffIcon,
} from '@mui/icons-material';
import { format } from 'date-fns';
import { Poll, PollResults, VoteRequest } from '../types/poll';
import pollApiService from '../services/pollApi';
import { usePollWebSocket } from '../hooks/useWebSocket';
import AdvancedPollChart from '../components/charts/AdvancedPollChart';

const PollDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [poll, setPoll] = useState<Poll | null>(null);
  const [results, setResults] = useState<PollResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [hasVoted, setHasVoted] = useState(false);
  const [userVote, setUserVote] = useState<string | null>(null);

  // WebSocket integration - use stable poll ID
  const pollId = id ? parseInt(id) : 0;
  const { isConnected } = usePollWebSocket(pollId);

  const loadPoll = useCallback(async () => {
    if (!id) return;

    try {
      setLoading(true);
      setError(null);

      const pollId = parseInt(id);
      const [pollResponse, resultsResponse] = await Promise.all([
        pollApiService.getPoll(pollId),
        pollApiService.getPollResults(pollId),
      ]);

      const pollData = pollApiService.formatPollForDisplay(pollResponse.data.poll);
      setPoll(pollData);
      setResults(resultsResponse.data.results);

      // Check if user has already voted
      try {
        const voteResponse = await pollApiService.getUserVoteForPoll(pollId);
        setHasVoted(true);
        setUserVote(voteResponse.data.vote.option_id);
      } catch (err) {
        // User hasn't voted yet
        setHasVoted(false);
        setUserVote(null);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load poll');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      loadPoll();
    }
  }, [id, loadPoll]);

  const handleOptionSelect = (optionId: string) => {
    if (poll?.allow_multiple_votes) {
      setSelectedOptions(prev =>
        prev.includes(optionId)
          ? prev.filter(id => id !== optionId)
          : [...prev, optionId]
      );
    } else {
      setSelectedOptions([optionId]);
    }
  };

  const handleVote = async () => {
    if (!poll || selectedOptions.length === 0) return;

    try {
      setVoting(true);
      setError(null);

      // Submit vote for each selected option
      for (const optionId of selectedOptions) {
        const voteData: VoteRequest = { option_id: optionId };
        await pollApiService.submitVote(poll.id, voteData);
      }

      setHasVoted(true);
      await loadPoll(); // Reload poll data to get updated results
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to submit vote');
    } finally {
      setVoting(false);
    }
  };

  const canVote = () => {
    if (!poll) return false;
    if (hasVoted && !poll.allow_multiple_votes) return false;
    if (!poll.is_active) return false;
    if (poll.expires_at && new Date(poll.expires_at) < new Date()) return false;
    return true;
  };

  if (loading) {
    return (
      <Container maxWidth="md">
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (error || !poll) {
    return (
      <Container maxWidth="md">
        <Alert severity="error" sx={{ mt: 2 }}>
          {error || 'Poll not found'}
        </Alert>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/dashboard')}
          sx={{ mt: 2 }}
        >
          Back to Dashboard
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="md">
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate('/dashboard')}
        sx={{ mb: 3 }}
      >
        Back to Dashboard
      </Button>

      <Card>
        <CardContent>
          <Box sx={{ mb: 3 }}>
            <Typography variant="h4" component="h1" gutterBottom>
              {poll.title}
            </Typography>

            <Box sx={{ display: 'flex', gap: 1, mb: 2, alignItems: 'center' }}>
              <Chip
                label={poll.is_active ? 'Active' : 'Inactive'}
                color={poll.is_active ? 'success' : 'error'}
              />
              <Chip
                icon={poll.is_anonymous ? <LockIcon /> : <LockOpenIcon />}
                label={poll.is_anonymous ? 'Anonymous' : 'Public'}
                variant="outlined"
              />
              {poll.allow_multiple_votes && (
                <Chip
                  label="Multiple Votes Allowed"
                  variant="outlined"
                  color="primary"
                />
              )}
              <Chip
                icon={isConnected ? <WifiIcon /> : <WifiOffIcon />}
                label={isConnected ? 'Live' : 'Offline'}
                color={isConnected ? 'success' : 'default'}
                variant="outlined"
                size="small"
              />
            </Box>

            {poll.description && (
              <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                {poll.description}
              </Typography>
            )}

            <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
              <Typography variant="body2" color="text.secondary">
                <PeopleIcon sx={{ fontSize: 16, mr: 0.5, verticalAlign: 'middle' }} />
                {poll.total_votes} total votes
              </Typography>
              {poll.expires_at && (
                <Typography variant="body2" color="text.secondary">
                  <ScheduleIcon sx={{ fontSize: 16, mr: 0.5, verticalAlign: 'middle' }} />
                  Expires: {format(new Date(poll.expires_at), 'MMM dd, yyyy HH:mm')}
                </Typography>
              )}
            </Box>

            <Typography variant="caption" color="text.secondary">
              Created by {poll.created_by_user?.username || 'Unknown'} on{' '}
              {format(new Date(poll.created_at), 'MMM dd, yyyy')}
            </Typography>
          </Box>

          {canVote() && !hasVoted && (
            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" gutterBottom>
                Cast Your Vote
              </Typography>

              {poll.allow_multiple_votes ? (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Select all options that apply
                </Typography>
              ) : (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Select one option
                </Typography>
              )}

              {poll.allow_multiple_votes ? (
                <Box>
                  {poll.options.map((option) => (
                    <FormControlLabel
                      key={option.id}
                      control={
                        <Checkbox
                          checked={selectedOptions.includes(option.id)}
                          onChange={() => handleOptionSelect(option.id)}
                        />
                      }
                      label={option.text}
                      sx={{ display: 'block', mb: 1 }}
                    />
                  ))}
                </Box>
              ) : (
                <RadioGroup value={selectedOptions[0] || ''} onChange={(e: any) => setSelectedOptions([e.target.value])}>
                  {poll.options.map((option) => (
                    <FormControlLabel
                      key={option.id}
                      value={option.id}
                      control={<Radio />}
                      label={option.text}
                      sx={{ mb: 1 }}
                    />
                  ))}
                </RadioGroup>
              )}

              <Button
                variant="contained"
                startIcon={<VoteIcon />}
                onClick={handleVote}
                disabled={selectedOptions.length === 0 || voting}
                sx={{ mt: 2 }}
              >
                {voting ? 'Submitting Vote...' : 'Submit Vote'}
              </Button>
            </Box>
          )}

          {hasVoted && (
            <Alert severity="info" sx={{ mb: 3 }}>
              You have already voted in this poll.
              {userVote && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="body2">
                    Your vote: {poll.options.find(opt => opt.id === userVote)?.text}
                  </Typography>
                </Box>
              )}
            </Alert>
          )}

          {results && (
            <Box sx={{ mt: 4 }}>
              <AdvancedPollChart
                results={results}
                height={400}
                showControls={true}
                animated={true}
                onRefresh={() => loadPoll()}
              />
            </Box>
          )}
        </CardContent>
      </Card>
    </Container>
  );
};

export default PollDetail;