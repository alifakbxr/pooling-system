import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Box,
  Chip,
  CircularProgress,
  Alert,
  Pagination,
  Fab,
  Tooltip,
} from '@mui/material';
import {
  Add as AddIcon,
  Poll as PollIcon,
  Schedule as ScheduleIcon,
  People as PeopleIcon,
  Visibility as VisibilityIcon,
} from '@mui/icons-material';
import { format } from 'date-fns';
import { RootState } from '../store';
import { Poll } from '../types/poll';
import pollApiService from '../services/pollApi';
import PollSummaryChart from '../components/charts/PollSummaryChart';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state: RootState) => state.auth);

  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    loadPolls();
  }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadPolls = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await pollApiService.getPolls(page, 12);
      setPolls(response.data.polls);
      setTotalPages(response.data.pagination.pages);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load polls');
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (event: React.ChangeEvent<unknown>, value: number) => {
    setPage(value);
  };

  const handleViewPoll = (pollId: number) => {
    navigate(`/poll/${pollId}`);
  };

  const handleCreatePoll = () => {
    navigate('/create-poll');
  };

  const getStatusColor = (poll: Poll) => {
    if (!poll.is_active) return 'error';
    if (poll.expires_at && new Date(poll.expires_at) < new Date()) return 'warning';
    return 'success';
  };

  const getStatusText = (poll: Poll) => {
    if (!poll.is_active) return 'Inactive';
    if (poll.expires_at && new Date(poll.expires_at) < new Date()) return 'Expired';
    return 'Active';
  };

  if (loading) {
    return (
      <Container maxWidth="lg">
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Polls Dashboard
        </Typography>
        <Typography variant="subtitle1" color="text.secondary">
          Welcome back, {user?.first_name}! Here's what's happening with your polls.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {polls.length === 0 ? (
        <Box
          display="flex"
          flexDirection="column"
          alignItems="center"
          justifyContent="center"
          minHeight="400px"
          textAlign="center"
        >
          <PollIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h5" gutterBottom>
            No polls found
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Get started by creating your first poll
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleCreatePoll}
            size="large"
          >
            Create Your First Poll
          </Button>
        </Box>
      ) : (
        <>
          <Grid container spacing={3}>
            {polls.map((poll) => (
              <Grid item xs={12} sm={6} md={4} key={poll.id}>
                <Card
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'transform 0.2s',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: 4,
                    },
                  }}
                >
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box sx={{ mb: 2 }}>
                      <Typography variant="h6" component="h2" gutterBottom>
                        {poll.title}
                      </Typography>
                      <Chip
                        label={getStatusText(poll)}
                        color={getStatusColor(poll)}
                        size="small"
                        sx={{ mb: 1 }}
                      />
                    </Box>

                    {poll.description && (
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          mb: 2,
                          display: '-webkit-box',
                          WebkitLineClamp: 3,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {poll.description}
                      </Typography>
                    )}

                    <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body2" color="text.secondary">
                          <PeopleIcon sx={{ fontSize: 16, mr: 0.5, verticalAlign: 'middle' }} />
                          {poll.total_votes} votes
                        </Typography>
                        {poll.expires_at && (
                          <Typography variant="body2" color="text.secondary">
                            <ScheduleIcon sx={{ fontSize: 16, mr: 0.5, verticalAlign: 'middle' }} />
                            Expires: {format(new Date(poll.expires_at), 'MMM dd, yyyy')}
                          </Typography>
                        )}
                      </Box>
                      {poll.total_votes > 0 && (
                        <PollSummaryChart
                          results={{
                            poll_id: poll.id,
                            title: poll.title,
                            total_votes: poll.total_votes,
                            results: poll.options.map((option, index) => ({
                              option_id: option.id,
                              text: option.text,
                              votes: Math.floor((poll.total_votes / poll.options.length) * (Math.random() * 0.5 + 0.75)), // Mock data for demo
                              percentage: (100 / poll.options.length) * (Math.random() * 0.5 + 0.75),
                            })),
                            last_updated: new Date().toISOString(),
                          }}
                          size={80}
                          showLabels={false}
                        />
                      )}
                    </Box>

                    <Typography variant="caption" color="text.secondary">
                      Created by {poll.created_by_user?.username || 'Unknown'}
                    </Typography>
                  </CardContent>

                  <CardActions>
                    <Button
                      size="small"
                      startIcon={<VisibilityIcon />}
                      onClick={() => handleViewPoll(poll.id)}
                      fullWidth
                    >
                      View Results
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>

          {totalPages > 1 && (
            <Box display="flex" justifyContent="center" sx={{ mt: 4 }}>
              <Pagination
                count={totalPages}
                page={page}
                onChange={handlePageChange}
                color="primary"
                size="large"
              />
            </Box>
          )}
        </>
      )}

      <Tooltip title="Create New Poll" placement="left">
        <Fab
          color="primary"
          aria-label="create poll"
          onClick={handleCreatePoll}
          sx={{
            position: 'fixed',
            bottom: 16,
            right: 16,
          }}
        >
          <AddIcon />
        </Fab>
      </Tooltip>
    </Container>
  );
};

export default Dashboard;