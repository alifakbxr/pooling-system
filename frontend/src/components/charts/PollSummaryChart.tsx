import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Box, Typography, Paper } from '@mui/material';
import { PollResults } from '../../types/poll';

interface PollSummaryChartProps {
  results: PollResults;
  size?: number;
  showLabels?: boolean;
}

const PollSummaryChart: React.FC<PollSummaryChartProps> = ({
  results,
  size = 120,
  showLabels = false,
}) => {
  // Prepare data for the pie chart
  const chartData = results.results.map((result, index) => ({
    name: result.text,
    value: result.votes,
    percentage: result.percentage,
    fill: getOptionColor(index),
  }));

  const renderCustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <Paper sx={{ p: 1, boxShadow: 2 }}>
          <Typography variant="body2" fontWeight="bold">
            {data.name}
          </Typography>
          <Typography variant="body2">
            {data.value} votes ({data.percentage?.toFixed(1) || 0}%)
          </Typography>
        </Paper>
      );
    }
    return null;
  };

  return (
    <Box sx={{ position: 'relative', width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={size * 0.2}
            outerRadius={size * 0.4}
            paddingAngle={2}
            dataKey="value"
            animationDuration={800}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
          </Pie>
          <Tooltip content={renderCustomTooltip} />
        </PieChart>
      </ResponsiveContainer>

      {showLabels && (
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
          }}
        >
          <Typography variant="h6" fontWeight="bold">
            {results.total_votes}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Total Votes
          </Typography>
        </Box>
      )}
    </Box>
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

export default PollSummaryChart;