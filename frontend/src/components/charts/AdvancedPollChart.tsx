import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart,
  ComposedChart,
  Legend,
} from 'recharts';
import {
  Box,
  Typography,
  Paper,
  ToggleButton,
  ToggleButtonGroup,
  Chip,
  IconButton,
  Menu,
  MenuItem,
} from '@mui/material';
import {
  MoreVert as MoreVertIcon,
  GetApp as DownloadIcon,
  Share as ShareIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { PollResults } from '../../types/poll';

interface AdvancedPollChartProps {
  results: PollResults;
  height?: number;
  showControls?: boolean;
  animated?: boolean;
  onRefresh?: () => void;
}

type ChartType = 'bar' | 'pie' | 'line' | 'area' | 'composed';

const AdvancedPollChart: React.FC<AdvancedPollChartProps> = ({
  results,
  height = 400,
  showControls = true,
  animated = true,
  onRefresh,
}) => {
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  // Prepare enhanced data for charts
  const chartData = useMemo(() => {
    return results.results.map((result, index) => ({
      name: result.text,
      votes: result.votes,
      percentage: result.percentage,
      fill: getOptionColor(index),
      // Add additional metrics for composed chart
      totalVotes: results.total_votes,
      rank: index + 1,
    }));
  }, [results.results, results.total_votes]);

  const handleChartTypeChange = (
    event: React.MouseEvent<HTMLElement>,
    newChartType: ChartType | null
  ) => {
    if (newChartType !== null) {
      setChartType(newChartType);
    }
  };

  const handleMenuClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleDownload = () => {
    // In a real implementation, this would trigger a download
    console.log('Download chart as PNG');
    handleMenuClose();
  };

  const handleShare = () => {
    // In a real implementation, this would open a share dialog
    if (navigator.share) {
      navigator.share({
        title: 'Poll Results',
        text: `Check out these poll results: ${results.title}`,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
    }
    handleMenuClose();
  };


  const renderChart = () => {
    const commonProps = {
      data: chartData,
      margin: { top: 20, right: 30, left: 20, bottom: 60 },
    };

    switch (chartType) {
      case 'bar':
        return (
          <BarChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="name"
              angle={-45}
              textAnchor="end"
              height={80}
              fontSize={12}
            />
            <YAxis />
            <Bar
              dataKey="votes"
              radius={[4, 4, 0, 0]}
              animationDuration={animated ? 1000 : 0}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        );

      case 'pie':
        return (
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percentage }) => `${name}: ${percentage.toFixed(1)}%`}
              outerRadius={100}
              dataKey="votes"
              animationDuration={animated ? 1000 : 0}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Pie>
          </PieChart>
        );

      case 'line':
        return (
          <LineChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Line
              type="monotone"
              dataKey="votes"
              stroke="#8884d8"
              strokeWidth={3}
              dot={{ fill: '#8884d8', strokeWidth: 2, r: 6 }}
              animationDuration={animated ? 1000 : 0}
            />
          </LineChart>
        );

      case 'area':
        return (
          <AreaChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Area
              type="monotone"
              dataKey="votes"
              stroke="#8884d8"
              fill="#8884d8"
              fillOpacity={0.6}
              animationDuration={animated ? 1000 : 0}
            />
          </AreaChart>
        );

      case 'composed':
        return (
          <ComposedChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis yAxisId="left" />
            <YAxis yAxisId="right" orientation="right" />
            <Legend />
            <Bar
              yAxisId="left"
              dataKey="votes"
              fill="#8884d8"
              animationDuration={animated ? 1000 : 0}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="percentage"
              stroke="#82ca9d"
              strokeWidth={2}
              animationDuration={animated ? 1000 : 0}
            />
          </ComposedChart>
        );

    }
  };

  return (
    <Paper sx={{ p: 2, height: '100%', position: 'relative' }}>
      <Box sx={{ mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">
          {results.title} ({results.total_votes} total votes)
        </Typography>

        {showControls && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ToggleButtonGroup
              value={chartType}
              exclusive
              onChange={handleChartTypeChange}
              aria-label="chart type"
              size="small"
            >
              <ToggleButton value="bar" aria-label="bar chart">
                Bar
              </ToggleButton>
              <ToggleButton value="pie" aria-label="pie chart">
                Pie
              </ToggleButton>
              <ToggleButton value="line" aria-label="line chart">
                Line
              </ToggleButton>
              <ToggleButton value="area" aria-label="area chart">
                Area
              </ToggleButton>
              <ToggleButton value="composed" aria-label="composed chart">
                Mixed
              </ToggleButton>
            </ToggleButtonGroup>

            <IconButton size="small" onClick={handleMenuClick}>
              <MoreVertIcon />
            </IconButton>

            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleMenuClose}
            >
              {onRefresh && (
                <MenuItem onClick={onRefresh}>
                  <RefreshIcon sx={{ mr: 1 }} />
                  Refresh
                </MenuItem>
              )}
              <MenuItem onClick={handleDownload}>
                <DownloadIcon sx={{ mr: 1 }} />
                Download PNG
              </MenuItem>
              <MenuItem onClick={handleShare}>
                <ShareIcon sx={{ mr: 1 }} />
                Share
              </MenuItem>
            </Menu>
          </Box>
        )}
      </Box>

      {/* Results summary */}
      <Box sx={{ mb: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        {results.results.map((result, index) => (
          <Chip
            key={result.option_id}
            label={`${result.text}: ${result.votes} (${result.percentage.toFixed(1)}%)`}
            size="small"
            sx={{
              backgroundColor: getOptionColor(index),
              color: 'white',
              '& .MuiChip-label': { fontWeight: 'bold' }
            }}
          />
        ))}
      </Box>

      <Box sx={{ width: '100%', height: height - 120 }}>
        <ResponsiveContainer width="100%" height="100%">
          {renderChart()}
        </ResponsiveContainer>
      </Box>
    </Paper>
  );
};

// Helper function to get colors for chart elements
function getOptionColor(index: number): string {
  const colors = [
    '#8884d8', // Blue
    '#82ca9d', // Green
    '#ffc658', // Yellow
    '#ff7c7c', // Red
    '#8dd1e1', // Light Blue
    '#d084d0', // Purple
    '#87d068', // Light Green
    '#ffb347', // Orange
    '#ff6b6b', // Light Red
    '#4ecdc4', // Teal
  ];
  return colors[index % colors.length];
}

export default AdvancedPollChart;