import { getDashboardStats } from '../services/dashboardService.js';

export async function dashboardStats(_request, response) {
  const data = await getDashboardStats();
  response.json({ data });
}
