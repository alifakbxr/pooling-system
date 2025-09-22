import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Card,
  CardContent,
  TextField,
  Button,
  Box,
  Alert,
  Switch,
  FormControlLabel,
  IconButton,
  Grid,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  Save as SaveIcon,
} from '@mui/icons-material';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { CreatePollRequest, PollOption } from '../types/poll';
import pollApiService from '../services/pollApi';

const validationSchema = Yup.object({
  title: Yup.string()
    .min(3, 'Title must be at least 3 characters')
    .max(255, 'Title must be less than 255 characters')
    .required('Title is required'),
  description: Yup.string()
    .max(2000, 'Description must be less than 2000 characters'),
  options: Yup.array()
    .of(
      Yup.object({
        id: Yup.string(),
        text: Yup.string()
          .min(1, 'Option text is required')
          .max(100, 'Option text must be less than 100 characters')
          .required('Option text is required'),
      })
    )
    .min(2, 'At least 2 options are required')
    .max(10, 'Maximum 10 options allowed'),
  is_anonymous: Yup.boolean(),
  allow_multiple_votes: Yup.boolean(),
  expires_at: Yup.date()
    .nullable()
    .min(new Date(), 'Expiry date must be in the future'),
});

const CreatePoll: React.FC = () => {
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formik = useFormik({
    initialValues: {
      title: '',
      description: '',
      options: [
        { id: 'option_1', text: '' },
        { id: 'option_2', text: '' },
      ] as PollOption[],
      is_anonymous: false,
      allow_multiple_votes: false,
      expires_at: '',
    },
    validationSchema,
    onSubmit: async (values) => {
      try {
        setSubmitting(true);
        setError(null);

        // Filter out empty options
        const validOptions = values.options.filter(option => option.text.trim());

        if (validOptions.length < 2) {
          setError('At least 2 options are required');
          return;
        }

        const pollData: CreatePollRequest = {
          title: values.title,
          description: values.description,
          options: validOptions,
          is_anonymous: values.is_anonymous,
          allow_multiple_votes: values.allow_multiple_votes,
          expires_at: values.expires_at || undefined,
        };

        const response = await pollApiService.createPoll(pollData);
        navigate(`/poll/${response.data.poll.id}`);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to create poll');
      } finally {
        setSubmitting(false);
      }
    },
  });

  const addOption = () => {
    if (formik.values.options.length >= 10) return;

    const newOption: PollOption = {
      id: pollApiService.generateOptionId(formik.values.options.length),
      text: '',
    };

    formik.setFieldValue('options', [...formik.values.options, newOption]);
  };

  const removeOption = (index: number) => {
    if (formik.values.options.length <= 2) return;

    const newOptions = formik.values.options.filter((_, i) => i !== index);
    formik.setFieldValue('options', newOptions);
  };

  const updateOption = (index: number, text: string) => {
    const newOptions = [...formik.values.options];
    newOptions[index] = { ...newOptions[index], text };
    formik.setFieldValue('options', newOptions);
  };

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
          <Typography variant="h4" component="h1" gutterBottom>
            Create New Poll
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={formik.handleSubmit}>
            <TextField
              fullWidth
              id="title"
              name="title"
              label="Poll Title"
              value={formik.values.title}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.title && Boolean(formik.errors.title)}
              helperText={formik.touched.title && formik.errors.title}
              sx={{ mb: 3 }}
              required
            />

            <TextField
              fullWidth
              id="description"
              name="description"
              label="Description (Optional)"
              multiline
              rows={3}
              value={formik.values.description}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.description && Boolean(formik.errors.description)}
              helperText={formik.touched.description && formik.errors.description}
              sx={{ mb: 3 }}
            />

            <Typography variant="h6" gutterBottom>
              Poll Options
            </Typography>

            {formik.values.options.map((option, index) => (
              <Box key={option.id} sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <TextField
                  fullWidth
                  label={`Option ${index + 1}`}
                  value={option.text}
                  onChange={(e: any) => updateOption(index, e.target.value)}
                  onBlur={formik.handleBlur}
                  error={
                    formik.touched.options?.[index]?.text &&
                    Boolean(formik.errors.options?.[index])
                  }
                  helperText={
                    formik.touched.options?.[index]?.text &&
                    (typeof formik.errors.options?.[index] === 'string'
                      ? formik.errors.options?.[index]
                      : undefined)
                  }
                  required
                />
                {formik.values.options.length > 2 && (
                  <IconButton
                    onClick={() => removeOption(index)}
                    color="error"
                    sx={{ ml: 1 }}
                  >
                    <DeleteIcon />
                  </IconButton>
                )}
              </Box>
            ))}

            {formik.values.options.length < 10 && (
              <Button
                startIcon={<AddIcon />}
                onClick={addOption}
                variant="outlined"
                sx={{ mb: 3 }}
              >
                Add Option
              </Button>
            )}

            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={12} sm={6}>
                <FormControlLabel
                  control={
                    <Switch
                      id="is_anonymous"
                      name="is_anonymous"
                      checked={formik.values.is_anonymous}
                      onChange={formik.handleChange}
                    />
                  }
                  label="Anonymous Voting"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControlLabel
                  control={
                    <Switch
                      id="allow_multiple_votes"
                      name="allow_multiple_votes"
                      checked={formik.values.allow_multiple_votes}
                      onChange={formik.handleChange}
                    />
                  }
                  label="Allow Multiple Votes"
                />
              </Grid>
            </Grid>

            <TextField
              fullWidth
              id="expires_at"
              name="expires_at"
              label="Expiry Date (Optional)"
              type="datetime-local"
              value={formik.values.expires_at}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.expires_at && Boolean(formik.errors.expires_at)}
              helperText={formik.touched.expires_at && formik.errors.expires_at}
              sx={{ mb: 3 }}
              InputLabelProps={{
                shrink: true,
              }}
            />

            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
              <Button
                variant="outlined"
                onClick={() => navigate('/dashboard')}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                startIcon={<SaveIcon />}
                disabled={submitting}
              >
                {submitting ? 'Creating Poll...' : 'Create Poll'}
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
};

export default CreatePoll;