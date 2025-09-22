import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Alert,
  CircularProgress,
  Tabs,
  Tab,
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Block as BlockIcon,
  CheckCircle as CheckCircleIcon,
  People as PeopleIcon,
  Poll as PollIcon,
  Analytics as AnalyticsIcon,
  Settings as SettingsIcon,
} from '@mui/icons-material';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { User, Poll } from '../types/poll';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`admin-tabpanel-${index}`}
      aria-labelledby={`admin-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

const AdminPanel: React.FC = () => {
  const { user } = useSelector((state: RootState) => state.auth);
  const [tabValue, setTabValue] = useState(0);
  const [users, setUsers] = useState<User[]>([]);
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(false);

  // Mock data for demonstration
  useEffect(() => {
    loadMockData();
  }, []);

  const loadMockData = () => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setUsers([
        {
          id: 1,
          username: 'admin',
          email: 'admin@example.com',
          first_name: 'Admin',
          last_name: 'User',
          role: 'admin',
          is_active: true,
          created_at: new Date().toISOString(),
        },
        {
          id: 2,
          username: 'moderator1',
          email: 'mod1@example.com',
          first_name: 'Mod',
          last_name: 'One',
          role: 'moderator',
          is_active: true,
          created_at: new Date().toISOString(),
        },
        {
          id: 3,
          username: 'user1',
          email: 'user1@example.com',
          first_name: 'John',
          last_name: 'Doe',
          role: 'user',
          is_active: false,
          created_at: new Date().toISOString(),
        },
      ]);

      setPolls([
        {
          id: 1,
          title: 'Sample Poll 1',
          description: 'This is a sample poll for testing',
          options: [
            { id: '1', text: 'Option 1' },
            { id: '2', text: 'Option 2' },
          ],
          created_by: 1,
          created_by_user: {
            id: 1,
            username: 'admin',
            first_name: 'Admin',
            last_name: 'User',
          },
          is_active: true,
          is_anonymous: false,
          allow_multiple_votes: false,
          total_votes: 25,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ]);

      setLoading(false);
    }, 1000);
  };

  const handleTabChange = (event: any, newValue: number) => {
    setTabValue(newValue);
  };

  const handleUserStatusChange = (userId: number, isActive: boolean) => {
    setUsers(users.map(u => u.id === userId ? { ...u, is_active: isActive } : u));
  };

  const handlePollStatusChange = (pollId: number, isActive: boolean) => {
    setPolls(polls.map(p => p.id === pollId ? { ...p, is_active: isActive } : p));
  };

  if (!user || user.role !== 'admin') {
    return (
      <Container maxWidth="lg">
        <Alert severity="error" sx={{ mt: 4 }}>
          Access denied. Admin privileges required.
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Admin Panel
        </Typography>
        <Typography variant="subtitle1" color="text.secondary">
          Manage users, polls, and system settings
        </Typography>
      </Box>


      <Paper sx={{ width: '100%', mb: 2 }}>
        <Tabs
          value={tabValue}
          onChange={handleTabChange}
          aria-label="admin tabs"
          variant="fullWidth"
        >
          <Tab icon={<PeopleIcon />} label="Users" />
          <Tab icon={<PollIcon />} label="Polls" />
          <Tab icon={<AnalyticsIcon />} label="Analytics" />
          <Tab icon={<SettingsIcon />} label="Settings" />
        </Tabs>

        <TabPanel value={tabValue} index={0}>
          <Typography variant="h6" gutterBottom>
            User Management
          </Typography>
          {loading ? (
            <CircularProgress />
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Username</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Role</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>{user.username}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Chip
                          label={user.role}
                          color={user.role === 'admin' ? 'error' : user.role === 'moderator' ? 'warning' : 'default'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={user.is_active ? 'Active' : 'Inactive'}
                          color={user.is_active ? 'success' : 'error'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <IconButton
                          onClick={() => handleUserStatusChange(user.id, !user.is_active)}
                          color={user.is_active ? 'error' : 'success'}
                        >
                          {user.is_active ? <BlockIcon /> : <CheckCircleIcon />}
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <Typography variant="h6" gutterBottom>
            Poll Management
          </Typography>
          {loading ? (
            <CircularProgress />
          ) : (
            <Grid container spacing={3}>
              {polls.map((poll) => (
                <Grid item xs={12} md={6} key={poll.id}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        {poll.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {poll.description}
                      </Typography>
                      <Box sx={{ mb: 2 }}>
                        <Chip
                          label={poll.is_active ? 'Active' : 'Inactive'}
                          color={poll.is_active ? 'success' : 'error'}
                          size="small"
                          sx={{ mr: 1 }}
                        />
                        <Chip
                          label={`${poll.total_votes} votes`}
                          color="primary"
                          size="small"
                        />
                      </Box>
                      <Typography variant="caption" color="text.secondary">
                        Created by {poll.created_by_user?.username}
                      </Typography>
                    </CardContent>
                    <CardActions>
                      <Button size="small" startIcon={<EditIcon />}>
                        Edit
                      </Button>
                      <Button
                        size="small"
                        startIcon={poll.is_active ? <BlockIcon /> : <CheckCircleIcon />}
                        onClick={() => handlePollStatusChange(poll.id, !poll.is_active)}
                      >
                        {poll.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                      <Button size="small" color="error" startIcon={<DeleteIcon />}>
                        Delete
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          <Typography variant="h6" gutterBottom>
            System Analytics
          </Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" color="primary">
                    {users.length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Users
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" color="primary">
                    {polls.length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Active Polls
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" color="primary">
                    {polls.reduce((sum, poll) => sum + poll.total_votes, 0)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Votes
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>

        <TabPanel value={tabValue} index={3}>
          <Typography variant="h6" gutterBottom>
            System Settings
          </Typography>
          <Alert severity="info">
            System settings functionality will be implemented in the next phase.
          </Alert>
        </TabPanel>
      </Paper>
    </Container>
  );
};

export default AdminPanel;