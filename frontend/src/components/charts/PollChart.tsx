import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart,
} from 'recharts';
import { Box, Typography, Paper, ToggleButton, ToggleButtonGroup } from '@mui/material';
import {
  BarChart as BarChartIcon,
  PieChart as PieChartIcon,
  ShowChart as LineChartIcon,
} from '@mui/icons-material';
import { PollResults } from '../../types/poll';

interface PollChartProps {
  results: PollResults;
  height?: number;
  showTitle?: boolean;
  animated?: boolean;
}

type ChartType = 'bar' | 'pie' | 'line' | 'area';

const PollChart: React.FC<PollChartProps> = ({
  results,
  height = 300,
  showTitle = true,
  animated = true,
}) => {
  const [chartType, setChartType] = React.useState<ChartType>('bar');

  // Prepare data for charts
  const chartData = useMemo(() => {
    return results.results.map((result) => ({
      name: result.text,
      votes: result.votes,
      percentage: result.percentage,
      fill: getOptionColor(results.results.indexOf(result)),
    }));
  }, [results.results]);

  const handleChartTypeChange = (
    event: React.MouseEvent<HTMLElement>,
    newChartType: ChartType | null
  ) => {
    if (newChartType !== null) {
      setChartType(newChartType);
    }
  };

  const renderChart = () => {
    switch (chartType) {
      case 'bar':
        return (
          <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="name"
              angle={-45}
              textAnchor="end"
              height={80}
              fontSize={12}
            />
            <YAxis />
            <Tooltip
              formatter={(value: number, name: string) => [
                `${value} votes (${((value / results.total_votes) * 100).toFixed(1)}%)`,
                name,
              ]}
            />
            <Bar
              dataKey="votes"
              fill="#8884d8"
              radius={[4, 4, 0, 0]}
              animationDuration={animated ? 1000 : 0}
            />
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
              label={({ name, percentage }: any) => `${name}: ${percentage.toFixed(1)}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="votes"
              animationDuration={animated ? 1000 : 0}
            >
              {chartData.map((entry: any, index: number) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number) => [
                `${value} votes (${((value / results.total_votes) * 100).toFixed(1)}%)`,
              ]}
            />
          </PieChart>
        );

      case 'line':
        return (
          <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip
              formatter={(value: number, name: string) => [
                `${value} votes`,
                name,
              ]}
            />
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
          <AreaChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip
              formatter={(value: number, name: string) => [
                `${value} votes`,
                name,
              ]}
            />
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

      default:
        return <div>Invalid chart type</div>;
    }
  };

  return (
    <Paper sx={{ p: 2, height: '100%' }}>
      {showTitle && (
        <Box sx={{ mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6">
            Poll Results ({results.total_votes} total votes)
          </Typography>

          <ToggleButtonGroup
            value={chartType}
            exclusive
            onChange={handleChartTypeChange}
            aria-label="chart type"
            size="small"
          >
            <ToggleButton value="bar" aria-label="bar chart">
              <BarChartIcon fontSize="small" />
            </ToggleButton>
            <ToggleButton value="pie" aria-label="pie chart">
              <PieChartIcon fontSize="small" />
            </ToggleButton>
            <ToggleButton value="line" aria-label="line chart">
              <LineChartIcon fontSize="small" />
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
      )}

      <Box sx={{ width: '100%', height: height - (showTitle ? 80 : 20) }}>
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

export default PollChart;