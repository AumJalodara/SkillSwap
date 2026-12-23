import { expect, it, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import LessonPlan from '../components/LessonPlan';
import { renderWithProviders } from '../test/test-utils';
import api from '../services/api';

vi.mock('../services/api');

it('requests a plan only on demand and identifies a local template', async () => {
  vi.mocked(api.post).mockResolvedValue({ data: { source: 'template', steps: ['Demo', 'Try', 'Explain'] } });
  renderWithProviders(<LessonPlan id={7} />);
  expect(api.post).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Lesson planner'));
  fireEvent.click(screen.getByText('Create lesson plan'));
  expect(await screen.findByText('Practice template')).toBeInTheDocument();
  expect(api.post).toHaveBeenCalledWith('/sessions/7/plan');
  expect(screen.getAllByRole('listitem')).toHaveLength(3);
});
